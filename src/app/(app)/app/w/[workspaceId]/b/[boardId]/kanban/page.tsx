import { redirect } from "next/navigation";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";

import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { columns, itemValues, items, workspaceMembers } from "@/server/db/schema";
import { KanbanBoard } from "./ui";

export const dynamic = "force-dynamic";

type StatusColumnConfig = {
  options?: string[];
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) return null;
  return value as Record<string, unknown>;
}

function getStatusOptions(config: unknown) {
  const rec = asRecord(config) as StatusColumnConfig | null;
  const options = Array.isArray(rec?.options)
    ? rec.options.filter((x) => typeof x === "string")
    : [];

  return options.length ? options : ["Todo", "Doing", "Done"];
}

export default async function KanbanPage({
  params,
}: {
  params: Promise<{ workspaceId: string; boardId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaceId, boardId } = await params;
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

  const statusCol = await db
    .select({
      id: columns.id,
      config: columns.config,
    })
    .from(columns)
    .where(and(eq(columns.boardId, boardId), eq(columns.type, "status")))
    .orderBy(asc(columns.order))
    .limit(1);

  if (statusCol.length === 0) {
    return (
      <div className="rounded-[28px] border border-dashed border-gray-200 bg-white px-6 py-16 text-center shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">
          ยังไม่มีคอลัมน์สถานะ
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          มุมมอง Kanban ต้องใช้คอลัมน์ประเภท status เพื่อจัดกลุ่มงานเป็นแต่ละคอลัมน์
        </p>

        <a
          href={`/app/w/${workspaceId}/b/${boardId}`}
          className="mt-6 inline-flex h-11 items-center rounded-2xl border border-gray-300 px-5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          กลับไปที่ Table
        </a>
      </div>
    );
  }

  const statusColumnId = statusCol[0]!.id;
  const lanes = getStatusOptions(statusCol[0]!.config);

  const rowItems = await db
    .select({
      id: items.id,
      title: items.title,
      order: items.order,
    })
    .from(items)
    .where(and(eq(items.boardId, boardId), isNull(items.parentId)))
    .orderBy(asc(items.order), asc(items.createdAt))
    .limit(500);

  const ids = rowItems.map((i) => i.id);

  const values =
    ids.length === 0
      ? []
      : await db
          .select({
            itemId: itemValues.itemId,
            value: itemValues.value,
          })
          .from(itemValues)
          .where(
            and(
              eq(itemValues.columnId, statusColumnId),
              inArray(itemValues.itemId, ids),
            ),
          );

  const statusByItem = new Map<string, string>();

  for (const v of values) {
    const rec = asRecord(v.value);
    const s = typeof rec?.status === "string" ? rec.status : "";
    if (s) statusByItem.set(v.itemId, s);
  }

  const itemsByLane: Record<string, { id: string; title: string }[]> = {};

  for (const lane of lanes) {
    itemsByLane[lane] = [];
  }

  for (const it of rowItems) {
    const lane = statusByItem.get(it.id) ?? lanes[0]!;
    if (!itemsByLane[lane]) itemsByLane[lane] = [];
    itemsByLane[lane]!.push({ id: it.id, title: it.title });
  }

  return (
    <KanbanBoard
      workspaceId={workspaceId}
      boardId={boardId}
      statusColumnId={statusColumnId}
      lanes={lanes}
      itemsByLane={itemsByLane}
    />
  );
}