import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { buttonVariants } from "@/components/ui/button-variants";
import { RealtimeBridge } from "@/components/realtime-bridge";
import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { boards, workspaceMembers } from "@/server/db/schema";
import { BoardTabs } from "./board-tabs";

export const dynamic = "force-dynamic";

export default async function BoardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceId: string; boardId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaceId, boardId } = await params;
  const db = getDb();

  const member = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, user.id)))
    .limit(1);

  if (member.length === 0) redirect("/app/workspaces");

  const board = await db
    .select({ name: boards.name })
    .from(boards)
    .where(and(eq(boards.id, boardId), eq(boards.workspaceId, workspaceId)))
    .limit(1);

  if (board.length === 0) redirect(`/app/w/${workspaceId}`);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <header className="space-y-5 border-b border-gray-200 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
                {board[0]!.name}
              </h1>
              <p className="text-sm text-gray-500">Board</p>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={`/app/w/${workspaceId}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Back
              </a>
            </div>
          </div>

          <BoardTabs workspaceId={workspaceId} boardId={boardId} />
        </header>

        <RealtimeBridge workspaceId={workspaceId} boardId={boardId} />
        {children}
      </div>
    </div>
  );
}