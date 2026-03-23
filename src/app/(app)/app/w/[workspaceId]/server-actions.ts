"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import {
  boards,
  columns,
  itemValues,
  items,
  workspaceMembers,
} from "@/server/db/schema";

function asString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

async function requireWorkspaceMember(workspaceId: string) {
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

  return { db, user };
}

export async function createBoardAction(
  workspaceId: string,
  formData: FormData,
) {
  const { db } = await requireWorkspaceMember(workspaceId);

  const name = asString(formData.get("name"));
  if (!name) {
    throw new Error("Board name is required");
  }

  const insertedBoard = await db
    .insert(boards)
    .values({
      workspaceId,
      name,
    })
    .returning({
      id: boards.id,
    });

  const boardId = insertedBoard[0]?.id;
  if (!boardId) {
    throw new Error("Create board failed");
  }

  await db.insert(columns).values([
    {
      boardId,
      name: "สถานะ",
      type: "status",
      order: 1,
      config: {
        options: ["Todo", "Doing", "Done"],
      },
    },
    {
      boardId,
      name: "กำหนดส่ง",
      type: "date",
      order: 2,
      config: {},
    },
    {
      boardId,
      name: "ความสำคัญ",
      type: "status",
      order: 3,
      config: {
        options: ["Low", "Medium", "High"],
      },
    },
    {
      boardId,
      name: "ผู้รับผิดชอบ",
      type: "text",
      order: 4,
      config: {},
    },
  ]);

  revalidatePath(`/app/w/${workspaceId}`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/kanban`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/timeline`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/calendar`);
}

export async function renameBoardAction(
  workspaceId: string,
  boardId: string,
  formData: FormData,
) {
  const { db } = await requireWorkspaceMember(workspaceId);

  const name = asString(formData.get("name"));
  if (!name) {
    throw new Error("Board name is required");
  }

  await db
    .update(boards)
    .set({ name })
    .where(and(eq(boards.id, boardId), eq(boards.workspaceId, workspaceId)));

  revalidatePath(`/app/w/${workspaceId}`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}`);
}

export async function deleteBoardAction(workspaceId: string, boardId: string) {
  try {
    const { db } = await requireWorkspaceMember(workspaceId);

    console.log("deleteBoardAction called:", { workspaceId, boardId });

    const boardItems = await db
      .select({ id: items.id })
      .from(items)
      .where(eq(items.boardId, boardId));

    const itemIds = boardItems.map((item) => item.id);

    if (itemIds.length > 0) {
      await db.delete(itemValues).where(inArray(itemValues.itemId, itemIds));
      await db.delete(items).where(eq(items.boardId, boardId));
    }

    await db.delete(columns).where(eq(columns.boardId, boardId));

    const deletedBoards = await db
      .delete(boards)
      .where(and(eq(boards.id, boardId), eq(boards.workspaceId, workspaceId)))
      .returning({ id: boards.id });

    console.log("deletedBoards:", deletedBoards);

    if (deletedBoards.length === 0) {
      throw new Error("Delete board failed or board not found");
    }

    revalidatePath(`/app/w/${workspaceId}`);
  } catch (error) {
    console.error("deleteBoardAction error:", error);
    throw error;
  }
}