import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb } from "@/server/db";
import { memberRole, workspaceMembers } from "@/server/db/schema";

export type Role = (typeof memberRole.enumValues)[number];

const roleRank: Record<Role, number> = {
  owner: 4,
  admin: 3,
  member: 2,
  viewer: 1,
};

export async function getWorkspaceRole(userId: string, workspaceId: string) {
  const db = getDb();
  const row = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.workspaceId, workspaceId)))
    .limit(1);

  return row[0]?.role ?? null;
}

export async function requireWorkspaceRole(
  userId: string,
  workspaceId: string,
  minimumRole: Role,
) {
  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) return false;
  return roleRank[role] >= roleRank[minimumRole];
}

