import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { getDb } from "@/server/db";
import { boards, workspaceMembers } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function AppHome() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const db = getDb();

  const membership = await db
    .select({ workspaceId: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, user.id))
    .limit(1);

  const workspaceId = membership[0]?.workspaceId;

  // เดิม redirect("/login") ทำให้ loop
  if (!workspaceId) redirect("/app/workspaces");

  const board = await db
    .select({ id: boards.id })
    .from(boards)
    .where(eq(boards.workspaceId, workspaceId))
    .limit(1);

  if (board[0]?.id) redirect(`/app/w/${workspaceId}/b/${board[0].id}`);

  redirect(`/app/w/${workspaceId}`);
}