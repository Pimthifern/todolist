import Link from "next/link";
import { redirect } from "next/navigation";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { columns, itemValues, items, workspaceMembers } from "@/server/db/schema";
import { ensureDefaultColumnsAction } from "../server-actions";

export const dynamic = "force-dynamic";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) return null;
  return value as Record<string, unknown>;
}

function parseDateOnly(value: string) {
  const parts = value.split("-").map(Number);
  if (parts.length !== 3) return null;

  const [year, month, day] = parts;
  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function parseDate(value: unknown) {
  const rec = asRecord(value);
  const s = typeof rec?.date === "string" ? rec.date : null;
  if (!s) return null;
  return parseDateOnly(s);
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

function toDayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function parseMonthParam(month?: string) {
  if (!month) return new Date();

  const match = month.match(/^(\d{4})-(\d{2})$/);
  if (!match) return new Date();

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;

  if (monthIndex < 0 || monthIndex > 11) return new Date();

  return new Date(year, monthIndex, 1);
}

function formatMonthParam(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function isSameDate(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default async function CalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string; boardId: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaceId, boardId } = await params;
  const sp = await searchParams;
  const db = getDb();

  const member = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, user.id),
      ),
    )
    .limit(1);

  if (member.length === 0) redirect("/app");

  const dateCol = await db
    .select({ id: columns.id, name: columns.name })
    .from(columns)
    .where(and(eq(columns.boardId, boardId), eq(columns.type, "date")))
    .orderBy(asc(columns.order))
    .limit(1);

  if (dateCol.length === 0) {
    return (
      <Card className="rounded-[28px] border border-dashed border-gray-200 bg-white shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-semibold text-gray-900">
            Calendar
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-2">
            <p className="text-base font-medium text-gray-900">
              ยังไม่มีคอลัมน์วันที่
            </p>
            <p className="text-sm text-gray-500">
              มุมมอง Calendar ต้องใช้คอลัมน์ประเภท date เพื่อแสดงงานตามวัน
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form action={ensureDefaultColumnsAction.bind(null, workspaceId, boardId)}>
              <Button
                type="submit"
                variant="outline"
                className="h-11 rounded-2xl border-gray-300 px-5 text-sm font-medium"
              >
                เติมคอลัมน์มาตรฐาน
              </Button>
            </form>

            <Link
              href={`/app/w/${workspaceId}/b/${boardId}`}
              className="inline-flex h-11 items-center rounded-2xl border border-gray-300 px-5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              กลับไปที่ Table
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statusCol = await db
    .select({ id: columns.id })
    .from(columns)
    .where(and(eq(columns.boardId, boardId), eq(columns.type, "status")))
    .orderBy(asc(columns.order))
    .limit(1);

  const currentMonth = parseMonthParam(sp.month);
  const start = startOfMonth(currentMonth);
  const end = endOfMonth(currentMonth);

  const prevMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() - 1,
    1,
  );
  const nextMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    1,
  );

  const rows = await db
    .select({ id: items.id, title: items.title })
    .from(items)
    .where(and(eq(items.boardId, boardId), isNull(items.parentId)))
    .limit(500);

  const ids = rows.map((r) => r.id);

  const dateValues =
    ids.length === 0
      ? []
      : await db
          .select({ itemId: itemValues.itemId, value: itemValues.value })
          .from(itemValues)
          .where(
            and(
              eq(itemValues.columnId, dateCol[0]!.id),
              inArray(itemValues.itemId, ids),
            ),
          );

  const statusValues =
    ids.length === 0 || statusCol.length === 0
      ? []
      : await db
          .select({ itemId: itemValues.itemId, value: itemValues.value })
          .from(itemValues)
          .where(
            and(
              eq(itemValues.columnId, statusCol[0]!.id),
              inArray(itemValues.itemId, ids),
            ),
          );

  const rowMap = new Map(rows.map((r) => [r.id, r]));
  const statusByItem = new Map<string, string>();

  for (const v of statusValues) {
    const rec = asRecord(v.value);
    const s = typeof rec?.status === "string" ? rec.status : "";
    if (s) statusByItem.set(v.itemId, s);
  }

  const itemsByDay = new Map<string, { id: string; title: string; done: boolean }[]>();

  for (const v of dateValues) {
    const d = parseDate(v.value);
    if (!d) continue;
    if (d < start || d > end) continue;

    const key = toDayKey(d);
    const it = rowMap.get(v.itemId);
    if (!it) continue;

    const status = statusByItem.get(it.id)?.trim().toLowerCase() ?? "";
    const done = status === "done";

    const arr = itemsByDay.get(key) ?? [];
    arr.push({ id: it.id, title: it.title, done });
    itemsByDay.set(key, arr);
  }

  const days: Date[] = [];
  for (let day = 1; day <= end.getDate(); day++) {
    days.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
  }

  const today = new Date();
  const basePath = `/app/w/${workspaceId}/b/${boardId}/calendar`;

  return (
    <Card className="rounded-[28px] border border-gray-200 bg-white shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-base font-semibold text-gray-900">
          Calendar ({dateCol[0]!.name}) —{" "}
          {currentMonth.toLocaleString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </CardTitle>

        <div className="flex items-center gap-2">
          <Link
            href={`${basePath}?month=${formatMonthParam(prevMonth)}`}
            className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-50"
          >
            ←
          </Link>

          <Link
            href={`${basePath}?month=${formatMonthParam(new Date())}`}
            className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-50"
          >
            Today
          </Link>

          <Link
            href={`${basePath}?month=${formatMonthParam(nextMonth)}`}
            className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-50"
          >
            →
          </Link>
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-7 gap-2">
          {days.map((d) => {
            const key = toDayKey(d);
            const list = itemsByDay.get(key) ?? [];
            const isToday = isSameDate(d, today);

            return (
              <div
                key={key}
                className={[
                  "min-h-24 rounded-2xl border p-2 transition-colors",
                  isToday
                    ? "border-blue-300 bg-blue-50/70 shadow-sm"
                    : "bg-card",
                ].join(" ")}
              >
                <div className="mb-1">
                  <span
                    className={[
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs",
                      isToday
                        ? "bg-blue-600 font-bold text-white"
                        : "text-muted-foreground",
                    ].join(" ")}
                  >
                    {d.getDate()}
                  </span>
                </div>

                <ul className="mt-1 space-y-1">
                  {list.slice(0, 3).map((it) => (
                    <li key={it.id} className="truncate text-xs">
                      <div className="flex items-start gap-1.5">
                        {it.done ? (
                          <span className="mt-0.5 text-[10px] font-semibold text-emerald-600">
                            ✓
                          </span>
                        ) : null}

                        <span
                          className={
                            it.done
                              ? "truncate text-gray-500 line-through"
                              : "truncate text-gray-900"
                          }
                        >
                          {it.title}
                        </span>
                      </div>
                    </li>
                  ))}

                  {list.length > 3 ? (
                    <li className="text-xs text-muted-foreground">
                      +{list.length - 3} more
                    </li>
                  ) : null}
                </ul>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}