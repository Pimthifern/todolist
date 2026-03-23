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

function parseDate(value: unknown) {
  const rec = asRecord(value);
  const s = typeof rec?.date === "string" ? rec.date : null;
  if (!s) return null;

  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;

  return d;
}

export default async function TimelinePage({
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
            Timeline
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-2">
            <p className="text-base font-medium text-gray-900">
              ยังไม่มีคอลัมน์วันที่
            </p>
            <p className="text-sm text-gray-500">
              มุมมอง Timeline ต้องใช้คอลัมน์ประเภท date เพื่อเรียงงานตามลำดับเวลา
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

  const rows = await db
    .select({ id: items.id, title: items.title })
    .from(items)
    .where(and(eq(items.boardId, boardId), isNull(items.parentId)))
    .limit(500);

  const ids = rows.map((r) => r.id);

  const values =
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

  const dueByItem = new Map<string, Date>();
  for (const v of values) {
    const d = parseDate(v.value);
    if (d) dueByItem.set(v.itemId, d);
  }

  const itemsWithDue = rows
    .map((r) => ({ ...r, due: dueByItem.get(r.id) ?? null }))
    .filter((r) => r.due)
    .sort((a, b) => (a.due!.getTime() < b.due!.getTime() ? -1 : 1));

  return (
    <Card className="rounded-[28px] border border-gray-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold text-gray-900">
          Timeline ({dateCol[0]!.name})
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        {itemsWithDue.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-6 py-10 text-center">
            <p className="text-sm font-medium text-gray-700">
              ยังไม่มีงานที่กำหนดวันที่
            </p>
            <p className="mt-1 text-sm text-gray-500">
              เพิ่มวันที่ให้รายการใน Table เพื่อให้ Timeline แสดงผล
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {itemsWithDue.map((it) => (
              <li
                key={it.id}
                className="rounded-2xl border border-gray-200 bg-white px-4 py-3"
              >
                <div className="text-sm font-medium text-gray-900">{it.title}</div>
                <div className="mt-1 text-xs text-gray-500">
                  {it.due!.toDateString()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}