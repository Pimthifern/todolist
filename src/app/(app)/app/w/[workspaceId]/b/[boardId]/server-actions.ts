"use server";

import { and, eq, isNull, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import {
  columns,
  itemValues,
  items,
  workspaceMembers,
} from "@/server/db/schema";

function asString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value : "";
}

const allowedColumnTypes = [
  "text",
  "status",
  "person",
  "date",
  "number",
  "tag",
] as const;

type ColumnType = (typeof allowedColumnTypes)[number];

function isColumnType(value: string): value is ColumnType {
  return allowedColumnTypes.includes(value as ColumnType);
}

function revalidateBoardViews(workspaceId: string, boardId: string) {
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/kanban`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/timeline`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/calendar`);
}

async function requireBoardMember(workspaceId: string) {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }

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

  if (member.length === 0) {
    throw new Error("Forbidden");
  }

  return { user, db };
}

export async function createItemAction(
  workspaceId: string,
  boardId: string,
  formData: FormData,
) {
  const { db, user } = await requireBoardMember(workspaceId);

  const title = asString(formData.get("title")).trim();
  if (!title) {
    throw new Error("Title is required");
  }

  const orderRow = await db
    .select({ maxOrder: max(items.order) })
    .from(items)
    .where(and(eq(items.boardId, boardId), isNull(items.parentId)));

  const nextOrder = (orderRow[0]?.maxOrder ?? 0) + 1;

  await db.insert(items).values({
    boardId,
    title,
    order: nextOrder,
    parentId: null,
    createdBy: user.id,
  });

  revalidateBoardViews(workspaceId, boardId);
}

export async function updateItemTitleAction(
  workspaceId: string,
  boardId: string,
  itemId: string,
  formData: FormData,
) {
  const { db } = await requireBoardMember(workspaceId);

  const title = asString(formData.get("title")).trim();
  if (!title) {
    throw new Error("Title is required");
  }

  await db
    .update(items)
    .set({
      title,
      updatedAt: new Date(),
    })
    .where(and(eq(items.id, itemId), eq(items.boardId, boardId)));

  revalidateBoardViews(workspaceId, boardId);
}

export async function deleteItemAction(
  workspaceId: string,
  boardId: string,
  itemId: string,
) {
  const { db } = await requireBoardMember(workspaceId);

  await db.delete(itemValues).where(eq(itemValues.itemId, itemId));

  await db
    .delete(items)
    .where(and(eq(items.id, itemId), eq(items.boardId, boardId)));

  revalidateBoardViews(workspaceId, boardId);
}

export async function createColumnAction(
  workspaceId: string,
  boardId: string,
  formData: FormData,
) {
  const { db } = await requireBoardMember(workspaceId);

  const name = asString(formData.get("name")).trim();
  const rawType = asString(formData.get("type")).trim();

  if (!name) {
    throw new Error("Column name is required");
  }

  if (!rawType) {
    throw new Error("Column type is required");
  }

  if (!isColumnType(rawType)) {
    throw new Error("Invalid column type");
  }

  const existingColumn = await db
    .select({ id: columns.id })
    .from(columns)
    .where(and(eq(columns.boardId, boardId), eq(columns.name, name)))
    .limit(1);

  if (existingColumn.length > 0) {
    throw new Error("Column name already exists");
  }

  const type: ColumnType = rawType;

  const orderRow = await db
    .select({ maxOrder: max(columns.order) })
    .from(columns)
    .where(eq(columns.boardId, boardId));

  const nextOrder = (orderRow[0]?.maxOrder ?? 0) + 1;

  let config: Record<string, unknown> = {};

  if (type === "status") {
    config = {
      options: ["Todo", "Doing", "Done", "Blocked"],
    };
  }

  await db.insert(columns).values({
    boardId,
    name,
    type,
    order: nextOrder,
    config,
  });

  revalidateBoardViews(workspaceId, boardId);
}

export async function ensureDefaultColumnsAction(
  workspaceId: string,
  boardId: string,
) {
  const { db } = await requireBoardMember(workspaceId);

  const existingColumns = await db
    .select({
      id: columns.id,
      name: columns.name,
      type: columns.type,
      order: columns.order,
    })
    .from(columns)
    .where(eq(columns.boardId, boardId));

  const hasStatus = existingColumns.some(
    (column) => column.name === "สถานะ" || column.type === "status",
  );
  const hasDate = existingColumns.some(
    (column) => column.name === "กำหนดส่ง" || column.type === "date",
  );
  const hasPriority = existingColumns.some(
    (column) => column.name === "ความสำคัญ",
  );
  const hasAssignee = existingColumns.some(
    (column) => column.name === "ผู้รับผิดชอบ",
  );

  const maxOrderValue = existingColumns.reduce((acc, column) => {
    return typeof column.order === "number" && column.order > acc
      ? column.order
      : acc;
  }, 0);

  const newColumns: {
    boardId: string;
    name: string;
    type: ColumnType;
    order: number;
    config: Record<string, unknown>;
  }[] = [];

  let nextOrder = maxOrderValue + 1;

  if (!hasStatus) {
    newColumns.push({
      boardId,
      name: "สถานะ",
      type: "status",
      order: nextOrder++,
      config: {
        options: ["Todo", "Doing", "Done"],
      },
    });
  }

  if (!hasDate) {
    newColumns.push({
      boardId,
      name: "กำหนดส่ง",
      type: "date",
      order: nextOrder++,
      config: {},
    });
  }

  if (!hasPriority) {
    newColumns.push({
      boardId,
      name: "ความสำคัญ",
      type: "status",
      order: nextOrder++,
      config: {
        options: ["Low", "Medium", "High"],
      },
    });
  }

  if (!hasAssignee) {
    newColumns.push({
      boardId,
      name: "ผู้รับผิดชอบ",
      type: "text",
      order: nextOrder++,
      config: {},
    });
  }

  if (newColumns.length > 0) {
    await db.insert(columns).values(newColumns);
  }

  revalidateBoardViews(workspaceId, boardId);
}

export async function upsertCellAction(
  workspaceId: string,
  boardId: string,
  itemId: string,
  columnId: string,
  formData: FormData,
) {
  const { db } = await requireBoardMember(workspaceId);

  const targetColumn = await db
    .select({
      id: columns.id,
      type: columns.type,
      config: columns.config,
    })
    .from(columns)
    .where(eq(columns.id, columnId))
    .limit(1);

  if (targetColumn.length === 0) {
    throw new Error("Column not found");
  }

  let value: Record<string, unknown> = {};

  if (formData.has("status")) {
    const status = asString(formData.get("status")).trim();

    const config =
      typeof targetColumn[0]!.config === "object" && targetColumn[0]!.config !== null
        ? (targetColumn[0]!.config as Record<string, unknown>)
        : {};

    const options = Array.isArray(config.options)
      ? config.options.filter((item): item is string => typeof item === "string")
      : [];

    if (options.length > 0 && status && !options.includes(status)) {
      throw new Error("Invalid status value");
    }

    value = {
      status,
    };
  } else if (formData.has("date")) {
    const date = asString(formData.get("date")).trim();

    if (date && Number.isNaN(Date.parse(date))) {
      throw new Error("Invalid date");
    }

    value = {
      date,
    };
  } else if (formData.has("number")) {
    const raw = asString(formData.get("number")).trim();
    const parsed = raw === "" ? null : Number(raw);

    if (raw !== "" && !Number.isFinite(parsed)) {
      throw new Error("Invalid number");
    }

    value = {
      number: parsed,
    };
  } else {
    value = {
      text: asString(formData.get("text")).trim(),
    };
  }

  const existing = await db
    .select({ itemId: itemValues.itemId })
    .from(itemValues)
    .where(
      and(eq(itemValues.itemId, itemId), eq(itemValues.columnId, columnId)),
    )
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(itemValues)
      .set({
        value,
        updatedAt: new Date(),
      })
      .where(
        and(eq(itemValues.itemId, itemId), eq(itemValues.columnId, columnId)),
      );
  } else {
    await db.insert(itemValues).values({
      itemId,
      columnId,
      value,
    });
  }

  await db
    .update(items)
    .set({ updatedAt: new Date() })
    .where(and(eq(items.id, itemId), eq(items.boardId, boardId)));

  revalidateBoardViews(workspaceId, boardId);
}

export async function deleteColumnByNameAction(
  workspaceId: string,
  boardId: string,
  columnName: string,
) {
  const { db } = await requireBoardMember(workspaceId);

  const targetColumn = await db
    .select({ id: columns.id })
    .from(columns)
    .where(
      and(
        eq(columns.boardId, boardId),
        eq(columns.name, columnName),
      ),
    )
    .limit(1);

  if (!targetColumn[0]) return;

  await db
    .delete(itemValues)
    .where(eq(itemValues.columnId, targetColumn[0].id));

  await db
    .delete(columns)
    .where(eq(columns.id, targetColumn[0].id));

  revalidateBoardViews(workspaceId, boardId);
}