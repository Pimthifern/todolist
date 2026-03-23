"use server";

import { revalidatePath } from "next/cache";
import { upsertCellAction } from "../server-actions";

export async function moveKanbanItemAction(
  workspaceId: string,
  boardId: string,
  itemId: string,
  statusColumnId: string,
  nextStatus: string,
) {
  const formData = new FormData();
  formData.set("status", nextStatus);

  await upsertCellAction(workspaceId, boardId, itemId, statusColumnId, formData);

  revalidatePath(`/app/w/${workspaceId}/b/${boardId}`);
  revalidatePath(`/app/w/${workspaceId}/b/${boardId}/kanban`);
}