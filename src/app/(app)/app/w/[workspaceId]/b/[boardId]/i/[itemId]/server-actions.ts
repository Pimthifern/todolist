"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";

import { getCurrentUser } from "@/server/auth/session";
import { requireWorkspaceRole } from "@/server/auth/rbac";
import { logActivity } from "@/server/activity";
import { getDb } from "@/server/db";
import { comments, items, outboxEvents } from "@/server/db/schema";

export async function addCommentAction(
  workspaceId: string,
  boardId: string,
  itemId: string,
  formData: FormData,
) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const ok = await requireWorkspaceRole(user.id, workspaceId, "member");
  if (!ok) redirect(`/app/w/${workspaceId}/b/${boardId}/i/${itemId}`);

  const body = String(formData.get("body") ?? "").trim().slice(0, 5000);
  if (!body) return;

  const db = getDb();
  const comment = (
    await db
      .insert(comments)
      .values({ itemId, authorId: user.id, body })
      .returning()
  )[0]!;

  await db.insert(outboxEvents).values({
    topic: "comment.created",
    workspaceId,
    boardId,
    payload: { commentId: comment.id, itemId, body },
  });

  await logActivity({
    workspaceId,
    boardId,
    itemId,
    actorId: user.id,
    type: "comment.created",
    data: { commentId: comment.id },
  });

  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/i/${itemId}`);
}

export async function updateTitleAction(
  workspaceId: string,
  boardId: string,
  itemId: string,
  formData: FormData,
) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const ok = await requireWorkspaceRole(user.id, workspaceId, "member");
  if (!ok) redirect(`/app/w/${workspaceId}/b/${boardId}/i/${itemId}`);

  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  if (!title) return;

  const db = getDb();
  await db
    .update(items)
    .set({ title, updatedAt: sql`now()` })
    .where(and(eq(items.id, itemId), eq(items.boardId, boardId)));

  await logActivity({
    workspaceId,
    boardId,
    itemId,
    actorId: user.id,
    type: "item.title.updated",
    data: { title },
  });

  await db.insert(outboxEvents).values({
    topic: "item.updated",
    workspaceId,
    boardId,
    payload: { itemId, title },
  });

  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/i/${itemId}`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}`);
}

