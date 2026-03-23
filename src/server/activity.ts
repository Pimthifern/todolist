import "server-only";

import { getDb } from "@/server/db";
import { activities } from "@/server/db/schema";

export async function logActivity(input: {
  workspaceId: string;
  boardId?: string | null;
  itemId?: string | null;
  actorId?: string | null;
  type: string;
  data?: Record<string, unknown>;
}) {
  const db = getDb();
  await db.insert(activities).values({
    workspaceId: input.workspaceId,
    boardId: input.boardId ?? null,
    itemId: input.itemId ?? null,
    actorId: input.actorId ?? null,
    type: input.type,
    data: input.data ?? {},
  });
}

