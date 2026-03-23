import { redirect } from "next/navigation";
import { and, asc, desc, eq, ilike, inArray, isNull } from "drizzle-orm";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { columns, itemValues, items, workspaceMembers } from "@/server/db/schema";
import { StatusCell } from "./status-cell";
import { AutoSubmitInput } from "./cell-input";
import { ConfirmDeleteItemButton } from "@/app/(app)/app/w/[workspaceId]/b/[boardId]/confirm-delete-item-button";
import {
  createColumnAction,
  createItemAction,
  deleteItemAction,
  ensureDefaultColumnsAction,
  updateItemTitleAction,
  upsertCellAction,
} from "./server-actions";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function getString(sp: SearchParams, key: string) {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

export default async function BoardTablePage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string; boardId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaceId, boardId } = await params;
  const sp = await searchParams;

  const q = getString(sp, "q").slice(0, 100);
  const sort = getString(sp, "sort");
  const dir = getString(sp, "dir") === "asc" ? "asc" : "desc";
  const editId = getString(sp, "edit");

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

  const cols = await db
    .select({
      id: columns.id,
      name: columns.name,
      type: columns.type,
      config: columns.config,
      order: columns.order,
    })
    .from(columns)
    .where(eq(columns.boardId, boardId))
    .orderBy(asc(columns.order));

  const visibleCols = cols;

  const hasStatusColumn = cols.some(
    (col) => col.name === "สถานะ" || col.type === "status",
  );
  const hasDateColumn = cols.some(
    (col) => col.name === "กำหนดส่ง" || col.type === "date",
  );
  const hasPriorityColumn = cols.some((col) => col.name === "ความสำคัญ");
  const hasAssigneeColumn = cols.some((col) => col.name === "ผู้รับผิดชอบ");

  const hasAllDefaultColumns =
    hasStatusColumn && hasDateColumn && hasPriorityColumn && hasAssigneeColumn;

  const orderBy =
    sort === "createdAt"
      ? dir === "asc"
        ? asc(items.createdAt)
        : desc(items.createdAt)
      : dir === "asc"
        ? asc(items.updatedAt)
        : desc(items.updatedAt);

  const baseWhere = and(eq(items.boardId, boardId), isNull(items.parentId));
  const where = q ? and(baseWhere, ilike(items.title, `%${q}%`)) : baseWhere;

  const rows = await db
    .select({
      id: items.id,
      title: items.title,
      createdAt: items.createdAt,
      updatedAt: items.updatedAt,
    })
    .from(items)
    .where(where)
    .orderBy(orderBy)
    .limit(200);

  const rowIds = rows.map((r) => r.id);

  const values =
    rowIds.length === 0
      ? []
      : await db
          .select({
            itemId: itemValues.itemId,
            columnId: itemValues.columnId,
            value: itemValues.value,
          })
          .from(itemValues)
          .where(inArray(itemValues.itemId, rowIds));

  const valueMap = new Map<string, unknown>();
  for (const v of values) {
    valueMap.set(`${v.itemId}:${v.columnId}`, v.value);
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-8">
      <Card className="overflow-hidden rounded-[28px] border border-gray-200 bg-white shadow-sm">
        <CardHeader className="gap-6 border-b border-gray-100 bg-white px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-1.5">
              <CardTitle className="text-3xl font-semibold tracking-tight text-gray-900">
                Table
              </CardTitle>
              <p className="text-sm text-gray-500">
                Manage tasks, update fields, and keep your board organized.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 lg:w-auto lg:max-w-[720px] lg:items-end">
              {!hasAllDefaultColumns ? (
                <form action={ensureDefaultColumnsAction.bind(null, workspaceId, boardId)}>
                  <Button
                    type="submit"
                    variant="outline"
                    className="h-11 rounded-2xl border-gray-300 px-5 text-sm font-medium"
                  >
                    เติมคอลัมน์มาตรฐาน
                  </Button>
                </form>
              ) : null}

              <form
                action=""
                className="flex w-full flex-col gap-3 md:flex-row md:flex-wrap lg:w-auto lg:justify-end"
              >
                <Input
                  name="q"
                  placeholder="Search items..."
                  defaultValue={q}
                  className="h-11 w-full rounded-2xl border-gray-300 bg-white md:w-[280px]"
                />

                <select
                  name="sort"
                  defaultValue={sort || "updatedAt"}
                  className="h-11 rounded-2xl border border-gray-300 bg-white px-4 text-sm text-gray-700 outline-none transition focus:ring-2 focus:ring-black/10"
                >
                  <option value="updatedAt">Updated</option>
                  <option value="createdAt">Created</option>
                </select>

                <select
                  name="dir"
                  defaultValue={dir}
                  className="h-11 rounded-2xl border border-gray-300 bg-white px-4 text-sm text-gray-700 outline-none transition focus:ring-2 focus:ring-black/10"
                >
                  <option value="desc">Desc</option>
                  <option value="asc">Asc</option>
                </select>

                <Button
                  type="submit"
                  variant="outline"
                  className="h-11 rounded-2xl border-gray-300 px-5 text-sm font-medium"
                >
                  Filter
                </Button>
              </form>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 bg-white p-5 sm:p-6">
          <form
            action={createItemAction.bind(null, workspaceId, boardId)}
            className="grid gap-3 lg:grid-cols-[1fr_auto]"
          >
            <Input
              name="title"
              placeholder="✍️ เพิ่มงานใหม่..."
              required
              maxLength={200}
              className="h-12 rounded-2xl border-gray-300 bg-white text-sm placeholder:text-gray-400 focus:ring-2 focus:ring-black/10"
            />
            <Button
              type="submit"
              className="h-12 rounded-2xl bg-gray-950 px-6 text-sm font-medium text-white hover:bg-gray-800"
            >
              + เพิ่มงาน
            </Button>
          </form>

          <Separator className="bg-gray-100" />

          <div className="overflow-x-auto rounded-[24px] border border-gray-200">
            <table className="w-full min-w-[980px] table-fixed text-sm">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-200">
                  <th className="w-[28%] px-4 py-3 text-left text-sm font-semibold text-gray-700">
                    Item
                  </th>

                  {visibleCols.map((c) => (
                    <th
                      key={c.id}
                      className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
                    >
                      {c.name}
                    </th>
                  ))}

                  <th className="w-[170px] px-4 py-3 text-left text-sm font-semibold text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      className="px-4 py-10 text-center text-sm text-gray-500"
                      colSpan={2 + visibleCols.length}
                    >
                      No items yet. Add your first item above.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => {
                    const deleteFormId = `delete-item-form-${r.id}`;

                    return (
                      <tr
                        key={r.id}
                        className="border-t border-gray-100 align-top transition hover:bg-gray-50/70"
                      >
                        <td className="px-4 py-3.5">
                          {editId === r.id ? (
                            <form
                              action={updateItemTitleAction.bind(
                                null,
                                workspaceId,
                                boardId,
                                r.id,
                              )}
                              className="flex flex-wrap items-center gap-2"
                            >
                              <Input
                                name="title"
                                defaultValue={r.title}
                                maxLength={200}
                                className="h-10 min-w-[220px] rounded-xl border-gray-300 bg-white"
                              />

                              <Button
                                type="submit"
                                variant="outline"
                                className="h-10 rounded-xl border-gray-300 px-4 text-sm font-medium"
                              >
                                Save
                              </Button>

                              <a
                                href={`/app/w/${workspaceId}/b/${boardId}`}
                                className="text-sm text-gray-500 hover:text-gray-700"
                              >
                                Cancel
                              </a>
                            </form>
                          ) : (
                            <span className="line-clamp-2 text-sm font-medium text-gray-900">
                              {r.title}
                            </span>
                          )}
                        </td>

                        {visibleCols.map((c) => (
                          <td key={c.id} className="px-4 py-3.5">
                            <CellEditor
                              workspaceId={workspaceId}
                              boardId={boardId}
                              itemId={r.id}
                              column={{
                                id: c.id,
                                type: c.type,
                                config: c.config,
                                name: c.name,
                              }}
                              value={valueMap.get(`${r.id}:${c.id}`)}
                            />
                          </td>
                        ))}

                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={`/app/w/${workspaceId}/b/${boardId}?edit=${r.id}`}
                              className="inline-flex h-10 items-center rounded-xl border border-gray-300 px-3.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                              Edit
                            </a>

                            <form
                              id={deleteFormId}
                              action={deleteItemAction.bind(
                                null,
                                workspaceId,
                                boardId,
                                r.id,
                              )}
                            >
                              <ConfirmDeleteItemButton
                                title={r.title}
                                formId={deleteFormId}
                              />
                            </form>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <Separator className="bg-gray-100" />

          <form
            action={createColumnAction.bind(null, workspaceId, boardId)}
            className="grid gap-3 lg:grid-cols-[1fr_180px_auto]"
          >
            <Input
              name="name"
              placeholder="New column name"
              required
              maxLength={80}
              className="h-12 rounded-2xl border-gray-300 bg-white"
            />

            <select
              name="type"
              className="h-12 rounded-2xl border border-gray-300 bg-white px-4 text-sm text-gray-700 outline-none transition focus:ring-2 focus:ring-black/10"
            >
              <option value="text">text</option>
              <option value="status">status</option>
              <option value="date">date</option>
              <option value="number">number</option>
            </select>

            <Button
              type="submit"
              variant="outline"
              className="h-12 rounded-2xl border-gray-300 px-5 text-sm font-medium"
            >
              Add column
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

type ColumnMeta = {
  id: string;
  name: string;
  type: string;
  config: unknown;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) return null;
  return value as Record<string, unknown>;
}

function CellEditor({
  workspaceId,
  boardId,
  itemId,
  column,
  value,
}: {
  workspaceId: string;
  boardId: string;
  itemId: string;
  column: ColumnMeta;
  value: unknown;
}) {
  const type = String(column.type);
  const v = asRecord(value) ?? {};

  if (type === "status") {
    const config = asRecord(column.config) ?? {};
    const optRaw = config.options;
    const options = Array.isArray(optRaw)
      ? optRaw.filter((x): x is string => typeof x === "string")
      : [];

    const fallback = ["Todo", "Doing", "Done", "Blocked"];
    const list = options.length ? options : fallback;
    const current = typeof v.status === "string" ? v.status : "";

    return (
      <StatusCell
        defaultValue={current}
        options={list}
        action={upsertCellAction.bind(null, workspaceId, boardId, itemId, column.id)}
      />
    );
  }

  if (type === "date") {
    const current = typeof v.date === "string" ? v.date : "";

    return (
      <form action={upsertCellAction.bind(null, workspaceId, boardId, itemId, column.id)}>
        <AutoSubmitInput type="date" name="date" defaultValue={current} />
      </form>
    );
  }

  if (type === "number") {
    const current =
      typeof v.number === "number" && Number.isFinite(v.number)
        ? String(v.number)
        : "";

    return (
      <form action={upsertCellAction.bind(null, workspaceId, boardId, itemId, column.id)}>
        <AutoSubmitInput type="number" name="number" defaultValue={current} />
      </form>
    );
  }

  const current = typeof v.text === "string" ? v.text : "";

  return (
    <form action={upsertCellAction.bind(null, workspaceId, boardId, itemId, column.id)}>
      <AutoSubmitInput name="text" defaultValue={current} />
    </form>
  );
}