import { and, eq, isNull, sql } from "drizzle-orm";

import { getDb } from "@/server/db";
import {
  activities,
  automationRuns,
  automationRules,
  itemValues,
  outboxEvents,
} from "@/server/db/schema";

const pollIntervalMs = 1000;
const realtimeUrl = process.env.REALTIME_URL;
const sharedSecret = process.env.REALTIME_SHARED_SECRET;

async function emitRealtime(room: string, event: string, payload: unknown) {
  if (!realtimeUrl || !sharedSecret) return;
  await fetch(`${realtimeUrl}/emit`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${sharedSecret}`,
    },
    body: JSON.stringify({ room, event, payload }),
  }).catch(() => {});
}

async function processOutboxOnce() {
  const db = getDb();
  const rows = await db
    .select()
    .from(outboxEvents)
    .where(isNull(outboxEvents.processedAt))
    .orderBy(outboxEvents.createdAt)
    .limit(25);

  for (const ev of rows) {
    try {
      // Enqueue automations based on outbox payload (simple MVP)
      if (ev.topic === "item.updated" && ev.workspaceId && ev.boardId) {
        const payload =
          typeof ev.payload === "object" && ev.payload !== null
            ? (ev.payload as Record<string, unknown>)
            : null;
        const itemId = typeof payload?.itemId === "string" ? payload.itemId : null;
        const columnId = typeof payload?.columnId === "string" ? payload.columnId : null;
        const value =
          typeof payload?.value === "object" && payload.value !== null
            ? (payload.value as Record<string, unknown>)
            : null;
        const status = typeof payload?.status === "string" ? payload.status : null;

        if (itemId && (columnId || status)) {
          const rules = await db
            .select()
            .from(automationRules)
            .where(
              and(
                eq(automationRules.workspaceId, ev.workspaceId),
                eq(automationRules.boardId, ev.boardId),
                eq(automationRules.enabled, true),
              ),
            )
            .limit(100);

          for (const r of rules) {
            const trigger =
              typeof r.trigger === "object" && r.trigger !== null
                ? (r.trigger as Record<string, unknown>)
                : null;
            if (!trigger || trigger.type !== "status_changed") continue;

            const trigCol = typeof trigger.columnId === "string" ? trigger.columnId : null;
            const toStatus = typeof trigger.toStatus === "string" ? trigger.toStatus : null;
            if (!toStatus) continue;

            const matched =
              (trigCol && columnId && trigCol === columnId && typeof value?.status === "string" && value.status === toStatus) ||
              (trigCol && columnId && trigCol === columnId && status === toStatus);

            if (!matched) continue;

            await db.insert(automationRuns).values({
              ruleId: r.id,
              status: "queued",
              input: {
                workspaceId: ev.workspaceId,
                boardId: ev.boardId,
                itemId,
                eventId: ev.id,
                topic: ev.topic,
                payload: ev.payload,
              },
            });
          }
        }
      }

      const workspaceRoom = ev.workspaceId ? `w:${ev.workspaceId}` : null;
      const boardRoom = ev.boardId ? `b:${ev.boardId}` : null;

      if (boardRoom) await emitRealtime(boardRoom, ev.topic, ev.payload);
      if (workspaceRoom) await emitRealtime(workspaceRoom, ev.topic, ev.payload);

      await db
        .update(outboxEvents)
        .set({ processedAt: sql`now()` })
        .where(eq(outboxEvents.id, ev.id));
    } catch (e) {
      const message = e instanceof Error ? e.message : "unknown error";
      await db
        .update(outboxEvents)
        .set({ attempts: sql`${outboxEvents.attempts} + 1`, lastError: message })
        .where(eq(outboxEvents.id, ev.id));
    }
  }
}

function formatYmd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function processAutomationRunsOnce() {
  const db = getDb();
  const runRows = await db
    .select({
      runId: automationRuns.id,
      ruleId: automationRuns.ruleId,
      input: automationRuns.input,
      action: automationRules.action,
      workspaceId: automationRules.workspaceId,
      boardId: automationRules.boardId,
    })
    .from(automationRuns)
    .innerJoin(automationRules, eq(automationRules.id, automationRuns.ruleId))
    .where(eq(automationRuns.status, "queued"))
    .orderBy(automationRuns.createdAt)
    .limit(10);

  for (const row of runRows) {
    const input =
      typeof row.input === "object" && row.input !== null ? (row.input as Record<string, unknown>) : {};
    const itemId = typeof input.itemId === "string" ? input.itemId : null;
    if (!itemId) {
      await db.update(automationRuns).set({ status: "failed", error: "missing itemId" }).where(eq(automationRuns.id, row.runId));
      continue;
    }

    await db.update(automationRuns).set({ status: "running" }).where(eq(automationRuns.id, row.runId));

    try {
      const action =
        typeof row.action === "object" && row.action !== null ? (row.action as Record<string, unknown>) : null;
      if (!action || typeof action.type !== "string") throw new Error("invalid action");

      if (action.type === "set_date") {
        const columnId = typeof action.columnId === "string" ? action.columnId : null;
        const daysFromNow = typeof action.daysFromNow === "number" ? action.daysFromNow : 0;
        if (!columnId) throw new Error("missing columnId");

        const due = new Date();
        due.setDate(due.getDate() + Math.trunc(daysFromNow));
        const date = formatYmd(due);

        await db
          .insert(itemValues)
          .values({ itemId, columnId, value: { date }, updatedAt: sql`now()` })
          .onConflictDoUpdate({
            target: [itemValues.itemId, itemValues.columnId],
            set: { value: { date }, updatedAt: sql`now()` },
          });

        await db.insert(activities).values({
          workspaceId: row.workspaceId,
          boardId: row.boardId,
          itemId,
          actorId: null,
          type: "automation.set_date",
          data: { columnId, date, ruleId: row.ruleId, runId: row.runId },
        });

        await db.insert(outboxEvents).values({
          topic: "item.updated",
          workspaceId: row.workspaceId,
          boardId: row.boardId,
          payload: { itemId, columnId, value: { date }, automationRunId: row.runId },
        });
      } else if (action.type === "notify") {
        const message = typeof action.message === "string" ? action.message : "Automation triggered";
        await db.insert(activities).values({
          workspaceId: row.workspaceId,
          boardId: row.boardId,
          itemId,
          actorId: null,
          type: "automation.notify",
          data: { message, ruleId: row.ruleId, runId: row.runId },
        });

        await db.insert(outboxEvents).values({
          topic: "automation.triggered",
          workspaceId: row.workspaceId,
          boardId: row.boardId,
          payload: { itemId, message, automationRunId: row.runId },
        });
      } else {
        throw new Error(`unsupported action: ${action.type}`);
      }

      await db
        .update(automationRuns)
        .set({ status: "success", finishedAt: sql`now()` })
        .where(eq(automationRuns.id, row.runId));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "unknown error";
      await db
        .update(automationRuns)
        .set({ status: "failed", error: msg, finishedAt: sql`now()` })
        .where(eq(automationRuns.id, row.runId));
    }
  }
}

async function main() {
  console.log("[worker] started");

  let running = false;
  setInterval(() => {
    if (running) return;
    running = true;
    Promise.resolve()
      .then(async () => {
        await processOutboxOnce();
        await processAutomationRunsOnce();
      })
      .finally(() => {
        running = false;
      });
  }, pollIntervalMs);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

