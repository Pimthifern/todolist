import "server-only";

import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { and, eq, gt, isNull, sql } from "drizzle-orm";

import { getDb } from "@/server/db";
import { emailOtps, sessions, users, workspaceMembers, workspaces } from "@/server/db/schema";

function hashOtp(email: string, code: string) {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret) throw new Error("AUTH_SESSION_SECRET is not set");
  return crypto
    .createHash("sha256")
    .update(`${secret}:${email.toLowerCase()}:${code}`)
    .digest("hex");
}

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function getTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 1025);
  const secure = String(process.env.SMTP_SECURE ?? "false") === "true";
  const user = process.env.SMTP_USER || undefined;
  const pass = process.env.SMTP_PASS || undefined;

  if (!host) throw new Error("SMTP_HOST is not set");

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user && pass ? { user, pass } : undefined,
  });
}

export async function requestEmailOtp(emailRaw: string) {
  const email = emailRaw.trim().toLowerCase();
  if (!email.includes("@")) throw new Error("Invalid email");

  const db = getDb();
  const code = generateCode();
  const codeHash = hashOtp(email, code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db.insert(emailOtps).values({
    email,
    codeHash,
    expiresAt,
  });

  const from = process.env.SMTP_FROM ?? "no-reply@localhost";
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";

  try {
    const transport = getTransport();
    await transport.sendMail({
      to: email,
      from,
      subject: "Your login code",
      text: `Your login code is: ${code}\n\nThis code expires in 10 minutes.\n\nApp: ${appUrl}`,
    });
  } catch (err) {
    // Dev-friendly fallback: show code in server logs when SMTP isn't configured.
    if (process.env.NODE_ENV !== "production") {
      console.error("[auth] failed to send email OTP", err);
      console.log(`[auth] OTP for ${email}: ${code}`);
      return;
    }
    throw err;
  }
}

export async function verifyEmailOtp(emailRaw: string, codeRaw: string) {
  const email = emailRaw.trim().toLowerCase();
  const code = codeRaw.trim();
  if (code.length !== 6) throw new Error("Invalid code");

  const db = getDb();
  const now = new Date();
  const codeHash = hashOtp(email, code);

  const otp = await db
    .select()
    .from(emailOtps)
    .where(
      and(
        eq(emailOtps.email, email),
        eq(emailOtps.codeHash, codeHash),
        isNull(emailOtps.consumedAt),
        gt(emailOtps.expiresAt, now),
      ),
    )
    .limit(1);

  if (otp.length === 0) throw new Error("Invalid or expired code");

  await db
    .update(emailOtps)
    .set({ consumedAt: sql`now()` })
    .where(eq(emailOtps.id, otp[0]!.id));

  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user =
    existing[0] ??
    (
      await db
        .insert(users)
        .values({ email })
        .returning()
    )[0]!;

  const session = (
    await db
      .insert(sessions)
      .values({
        userId: user.id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      })
      .returning()
  )[0]!;

  // Ensure user has at least one workspace
  const memberships = await db
    .select()
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, user.id))
    .limit(1);

  if (memberships.length === 0) {
    const ws = (
      await db
        .insert(workspaces)
        .values({ name: "My Workspace" })
        .returning()
    )[0]!;
    await db.insert(workspaceMembers).values({
      workspaceId: ws.id,
      userId: user.id,
      role: "owner",
    });
  }

  return { userId: user.id, sessionId: session.id };
}

