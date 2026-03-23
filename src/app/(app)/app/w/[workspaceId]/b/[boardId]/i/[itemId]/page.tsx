import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { activities, comments, fileLinks, fileObjects, items, users, workspaceMembers } from "@/server/db/schema";
import { addCommentAction, updateTitleAction } from "./server-actions";
import { FileUploader } from "./file-uploader";
import { RealtimeBridge } from "@/components/realtime-bridge";

export const dynamic = "force-dynamic";

export default async function ItemPage({
  params,
}: {
  params: Promise<{ workspaceId: string; boardId: string; itemId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspaceId, boardId, itemId } = await params;
  const db = getDb();

  const member = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, user.id)))
    .limit(1);
  if (member.length === 0) redirect("/app/workspaces");

  const item = await db
    .select({ id: items.id, title: items.title, createdAt: items.createdAt, updatedAt: items.updatedAt })
    .from(items)
    .where(and(eq(items.id, itemId), eq(items.boardId, boardId)))
    .limit(1);

  if (item.length === 0) redirect(`/app/w/${workspaceId}/b/${boardId}`);

  const commentRows = await db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      authorEmail: users.email,
    })
    .from(comments)
    .leftJoin(users, eq(users.id, comments.authorId))
    .where(eq(comments.itemId, itemId))
    .orderBy(desc(comments.createdAt))
    .limit(100);

  const activityRows = await db
    .select({
      id: activities.id,
      type: activities.type,
      data: activities.data,
      createdAt: activities.createdAt,
      actorEmail: users.email,
    })
    .from(activities)
    .leftJoin(users, eq(users.id, activities.actorId))
    .where(and(eq(activities.itemId, itemId), eq(activities.boardId, boardId)))
    .orderBy(desc(activities.createdAt))
    .limit(100);

  const fileRows = await db
    .select({
      id: fileObjects.id,
      originalName: fileObjects.originalName,
      key: fileObjects.key,
      bucket: fileObjects.bucket,
      createdAt: fileObjects.createdAt,
    })
    .from(fileLinks)
    .innerJoin(fileObjects, eq(fileObjects.id, fileLinks.fileId))
    .where(eq(fileLinks.itemId, itemId))
    .orderBy(desc(fileObjects.createdAt))
    .limit(50);

  const publicBase = process.env.S3_PUBLIC_URL?.replace(/\/$/, "") ?? null;

  return (
    <div className="space-y-6">
      <RealtimeBridge workspaceId={workspaceId} boardId={boardId} />
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight">Item</h1>
          <p className="text-sm text-muted-foreground">{itemId}</p>
        </div>
        <a
          href={`/app/w/${workspaceId}/b/${boardId}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Back to board
        </a>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Title</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateTitleAction.bind(null, workspaceId, boardId, itemId)} className="flex gap-2">
            <Input name="title" defaultValue={item[0]!.title} maxLength={200} />
            <Button type="submit" variant="outline">
              Save
            </Button>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">
            Updated: {item[0]!.updatedAt.toISOString()}
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Comments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <div className="text-sm font-medium">Attachments</div>
              <FileUploader
                workspaceId={workspaceId}
                boardId={boardId}
                itemId={itemId}
                onUploaded={() => window.location.reload()}
              />
              {fileRows.length === 0 ? (
                <p className="text-xs text-muted-foreground">No files.</p>
              ) : (
                <ul className="space-y-1">
                  {fileRows.map((f) => {
                    const href = publicBase ? `${publicBase}/${encodeURIComponent(f.key)}` : null;
                    return (
                      <li key={f.id} className="text-sm">
                        {href ? (
                          <a className="underline" href={href} target="_blank" rel="noreferrer">
                            {f.originalName ?? f.key}
                          </a>
                        ) : (
                          <span>{f.originalName ?? f.key}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <Separator />
            <form action={addCommentAction.bind(null, workspaceId, boardId, itemId)} className="space-y-2">
              <Textarea name="body" placeholder="Write a comment..." required />
              <Button type="submit">Post</Button>
            </form>
            <Separator />
            {commentRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No comments yet.</p>
            ) : (
              <ul className="space-y-3">
                {commentRows.map((c) => (
                  <li key={c.id} className="rounded-lg border bg-card px-3 py-2">
                    <div className="text-xs text-muted-foreground">
                      {c.authorEmail ?? "unknown"} · {c.createdAt.toISOString()}
                    </div>
                    <div className="whitespace-pre-wrap text-sm">{c.body}</div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {activityRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            ) : (
              <ul className="space-y-2">
                {activityRows.map((a) => (
                  <li key={a.id} className="rounded-lg border bg-card px-3 py-2 text-sm">
                    <div className="text-xs text-muted-foreground">
                      {a.actorEmail ?? "system"} · {a.createdAt.toISOString()}
                    </div>
                    <div className="font-medium">{a.type}</div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

