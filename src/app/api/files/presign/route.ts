import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";

import { getCurrentUser } from "@/server/auth/session";
import { requireWorkspaceRole } from "@/server/auth/rbac";
import { getDb } from "@/server/db";
import { fileLinks, fileObjects, items } from "@/server/db/schema";
import { presignPutObject } from "@/server/files/s3";

type Body = {
  workspaceId: string;
  boardId: string;
  itemId: string;
  filename: string;
  contentType: string;
  size: number;
};

function isBody(value: unknown): value is Body {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.workspaceId === "string" &&
    typeof r.boardId === "string" &&
    typeof r.itemId === "string" &&
    typeof r.filename === "string" &&
    typeof r.contentType === "string" &&
    typeof r.size === "number"
  );
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const raw = (await req.json().catch(() => null)) as unknown;
  if (!isBody(raw)) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const ok = await requireWorkspaceRole(user.id, raw.workspaceId, "member");
  if (!ok) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const bucket = process.env.S3_BUCKET ?? "todolist";
  const safeName = raw.filename.replace(/[^\w.\-]+/g, "_").slice(0, 120) || "file";
  const key = `${raw.workspaceId}/${raw.itemId}/${Date.now()}-${safeName}`;

  const db = getDb();
  const itemRow = await db
    .select({ id: items.id })
    .from(items)
    .where(and(eq(items.id, raw.itemId), eq(items.boardId, raw.boardId)))
    .limit(1);

  if (itemRow.length === 0) {
    return NextResponse.json({ error: "item_not_found" }, { status: 404 });
  }

  const file = (
    await db
      .insert(fileObjects)
      .values({
        workspaceId: raw.workspaceId,
        bucket,
        key,
        mimeType: raw.contentType,
        size: Math.max(0, Math.floor(raw.size)),
        originalName: raw.filename.slice(0, 255),
        createdBy: user.id,
        createdAt: sql`now()`,
      })
      .returning()
  )[0]!;

  await db.insert(fileLinks).values({
    fileId: file.id,
    itemId: raw.itemId,
  });

  const uploadUrl = await presignPutObject({
    bucket,
    key,
    contentType: raw.contentType,
    expiresInSeconds: 60,
  });

  const publicBase = process.env.S3_PUBLIC_URL;
  const publicUrl = publicBase ? `${publicBase.replace(/\/$/, "")}/${encodeURIComponent(key)}` : null;

  return NextResponse.json({ fileId: file.id, key, uploadUrl, publicUrl });
}

