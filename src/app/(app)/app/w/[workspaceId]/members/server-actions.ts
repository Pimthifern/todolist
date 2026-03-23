"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { users, workspaceMembers } from "@/server/db/schema";
import { requireWorkspaceRole } from "@/server/auth/rbac";
import type { Role } from "@/server/auth/rbac";

export async function addMemberAction(workspaceId: string, formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const canManage = await requireWorkspaceRole(user.id, workspaceId, "admin");
  if (!canManage) redirect(`/app/w/${workspaceId}/members`);

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@")) return;

  const db = getDb();
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const member =
    existing[0] ??
    (
      await db
        .insert(users)
        .values({ email })
        .returning()
    )[0]!;

  await db
    .insert(workspaceMembers)
    .values({ workspaceId, userId: member.id, role: "member" })
    .onConflictDoNothing();

  redirect(`/app/w/${workspaceId}/members`);
}

export async function updateMemberRoleAction(
  workspaceId: string,
  memberUserId: string,
  formData: FormData,
) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const canManage = await requireWorkspaceRole(user.id, workspaceId, "admin");
  if (!canManage) redirect(`/app/w/${workspaceId}/members`);

  const role = String(formData.get("role") ?? "");
  if (!["owner", "admin", "member", "viewer"].includes(role)) return;

  const db = getDb();
  await db
    .update(workspaceMembers)
    .set({ role: role as Role })
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, memberUserId)));

  redirect(`/app/w/${workspaceId}/members`);
}

