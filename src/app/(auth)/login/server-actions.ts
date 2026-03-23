"use server";

import { redirect } from "next/navigation";

import { requestEmailOtp, verifyEmailOtp } from "@/server/auth/passwordless";
import { setSessionCookie } from "@/server/auth/session";

export async function requestOtpAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  await requestEmailOtp(email);
  redirect(`/login?email=${encodeURIComponent(email)}&sent=1`);
}

export async function verifyOtpAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const code = String(formData.get("code") ?? "");
  try {
    const { sessionId } = await verifyEmailOtp(email, code);
    await setSessionCookie(sessionId);
    redirect("/app");
  } catch (err) {
    console.error("[auth] verify OTP failed", err);
    redirect(`/login?email=${encodeURIComponent(email)}&error=invalid_code`);
  }
}

