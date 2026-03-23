import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { users, workspaceMembers } from "@/server/db/schema";
import { addMemberAction, updateMemberRoleAction } from "./server-actions";

export const dynamic = "force-dynamic";

export default async function MembersPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaceId } = await params;
  const db = getDb();

  const membership = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.userId, user.id), eq(workspaceMembers.workspaceId, workspaceId)))
    .limit(1);

  if (membership.length === 0) redirect("/app/workspaces");

  const rows = await db
    .select({
      userId: users.id,
      email: users.email,
      role: workspaceMembers.role,
    })
    .from(workspaceMembers)
    .innerJoin(users, eq(users.id, workspaceMembers.userId))
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .orderBy(users.email);

  const canManage = membership[0]!.role === "owner" || membership[0]!.role === "admin";

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight">Members</h1>
          <p className="text-sm text-muted-foreground">Workspace: {workspaceId}</p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/app/workspaces" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Workspaces
          </a>
          <a href={`/app/w/${workspaceId}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Back
          </a>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add member</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={addMemberAction.bind(null, workspaceId)} className="flex gap-2">
            <Input
              type="email"
              name="email"
              placeholder="member@example.com"
              required
              disabled={!canManage}
            />
            <Button type="submit" disabled={!canManage}>
              Add
            </Button>
          </form>
          {!canManage ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Only owners/admins can manage members.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Current members</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <ul className="space-y-2">
            {rows.map((m) => (
              <li
                key={m.userId}
                className="flex items-center justify-between rounded-lg border px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{m.email}</div>
                  <div className="text-xs text-muted-foreground">{m.userId}</div>
                </div>
                <form
                  action={updateMemberRoleAction.bind(null, workspaceId, m.userId)}
                  className="flex items-center gap-2"
                >
                  <select
                    name="role"
                    defaultValue={m.role}
                    disabled={!canManage || m.userId === user.id}
                    className="h-8 rounded-md border bg-background px-2 text-sm"
                  >
                    <option value="owner">owner</option>
                    <option value="admin">admin</option>
                    <option value="member">member</option>
                    <option value="viewer">viewer</option>
                  </select>
                  <Button type="submit" variant="outline" size="sm" disabled={!canManage}>
                    Update
                  </Button>
                </form>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            MVP behavior: adding member by email will create the user if missing (no invite
            acceptance yet).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

