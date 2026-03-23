import { redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { boards, workspaceMembers } from "@/server/db/schema";
import {
  createBoardAction,
  deleteBoardAction,
  renameBoardAction,
} from "./server-actions";

export const dynamic = "force-dynamic";

export default async function WorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceId: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaceId } = await params;
  const sp = await searchParams;
  const editId = typeof sp.edit === "string" ? sp.edit : "";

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

  if (member.length === 0) redirect("/app");

  const boardRows = await db
    .select({
      id: boards.id,
      name: boards.name,
      createdAt: boards.createdAt,
    })
    .from(boards)
    .where(eq(boards.workspaceId, workspaceId))
    .orderBy(asc(boards.createdAt));

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-8">
        <section className="border-b border-gray-200 pb-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-500">Workspace</p>

            <h1 className="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
              My Boards
            </h1>

            <p className="max-w-2xl text-sm text-gray-500 sm:text-base">
              Create boards, organize your work, and pick up where you left off.
            </p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="rounded-[28px] border border-gray-200 bg-white shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl font-semibold text-gray-900">
                Create Board
              </CardTitle>
            </CardHeader>

            <CardContent>
              <form
                action={createBoardAction.bind(null, workspaceId)}
                className="grid gap-3 sm:grid-cols-[1fr_auto]"
              >
                <Input
                  name="name"
                  placeholder="Board name"
                  required
                  maxLength={100}
                  className="h-12 rounded-2xl border-gray-300 bg-white text-sm"
                />

                <Button
                  type="submit"
                  className="h-12 rounded-2xl bg-gray-950 px-6 text-sm font-medium text-white hover:bg-gray-800"
                >
                  Create
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="rounded-[28px] border border-gray-200 bg-gray-50 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-xl font-semibold text-gray-900">
                Overview
              </CardTitle>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-gray-200 bg-white p-4">
                  <p className="text-sm text-gray-500">Boards</p>
                  <p className="mt-2 text-2xl font-semibold text-gray-900">
                    {boardRows.length}
                  </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-4">
                  <p className="text-sm text-gray-500">Role</p>
                  <p className="mt-2 text-2xl font-semibold text-gray-900">
                    {member[0]?.role === "owner"
                      ? "Owner"
                      : member[0]?.role === "member"
                        ? "Member"
                        : member[0]?.role ?? "-"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section>
          <Card className="overflow-visible rounded-[28px] border border-gray-200 bg-white shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <CardTitle className="text-xl font-semibold text-gray-900">
                    Your Boards
                  </CardTitle>
                  <p className="mt-1 text-sm text-gray-500">
                    Open a board to continue your work
                  </p>
                </div>

                <p className="text-sm text-gray-400">
                  {boardRows.length} boards
                </p>
              </div>
            </CardHeader>

            <CardContent className="overflow-visible">
              {boardRows.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-6 py-12 text-center">
                  <p className="text-sm font-medium text-gray-700">
                    No boards yet
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Create your first board to get started
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {boardRows.map((board) => {
                    const isEditing = editId === board.id;

                    return (
                      <div
                        key={board.id}
                        className="relative overflow-visible rounded-2xl border border-gray-200 bg-white px-5 py-4 transition hover:border-gray-300"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <form
                                action={renameBoardAction.bind(
                                  null,
                                  workspaceId,
                                  board.id,
                                )}
                                className="flex flex-col gap-3 sm:flex-row sm:items-center"
                              >
                                <Input
                                  name="name"
                                  defaultValue={board.name}
                                  required
                                  maxLength={100}
                                  className="h-11 rounded-2xl border-gray-300 bg-white text-sm"
                                />

                                <div className="flex items-center gap-2">
                                  <Button
                                    type="submit"
                                  >
                                    Save
                                  </Button>

                                  <a
                                    href={`/app/w/${workspaceId}`}
                                  >
                                    Cancel
                                  </a>
                                </div>
                              </form>
                            ) : (
                              <>
                                <h3 className="truncate text-base font-medium text-gray-900">
                                  {board.name}
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                  Open board
                                </p>
                              </>
                            )}

                          </div>

                          {!isEditing ? (
                            <div className="flex items-center gap-2">
                              <a
                                href={`/app/w/${workspaceId}/b/${board.id}`}
                              >
                                Open
                              </a>

                              <details className="relative">
                                <summary>⋯</summary>

                                <div>
                                  <a
                                    href={`/app/w/${workspaceId}?edit=${board.id}`}
                                  >
                                    Rename
                                  </a>

                                  <form
                                    action={deleteBoardAction.bind(
                                      null,
                                      workspaceId,
                                      board.id,
                                    )}
                                  >
                                    <button type="submit">
                                      Delete
                                    </button>
                                  </form>
                                </div>
                              </details>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}