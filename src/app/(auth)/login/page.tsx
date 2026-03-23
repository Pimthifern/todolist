import { redirect } from "next/navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/server/auth/session";
import { requestOtpAction, verifyOtpAction } from "./server-actions";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/app");

  const params = await searchParams;
  const email = typeof params.email === "string" ? params.email : "";
  const sent = params.sent === "1";
  const error = typeof params.error === "string" ? params.error : "";

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-sm text-muted-foreground">
            Email OTP (self-host). Dev inbox: Mailhog at{" "}
            <a className="underline" href="http://localhost:8025">
              http://localhost:8025
            </a>
          </p>
        </header>

        {sent ? (
          <div className="rounded-lg border bg-card px-3 py-2 text-sm">
            Code sent. Check Mailhog or server logs.
          </div>
        ) : null}
        {error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error === "invalid_code"
              ? "Invalid or expired code. Request a new one and try again."
              : "Sign-in failed."}
          </div>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Request code</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={requestOtpAction} className="space-y-3">
              <Input
                type="email"
                name="email"
                placeholder="you@example.com"
                defaultValue={email}
                required
              />
              <Button type="submit" className="w-full">
                Send code
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Verify code</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={verifyOtpAction} className="space-y-3">
              <Input
                type="email"
                name="email"
                placeholder="you@example.com"
                defaultValue={email}
                required
              />
              <Input
                name="code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                placeholder="6-digit code"
                autoComplete="one-time-code"
                maxLength={6}
                required
              />
              <Button type="submit" className="w-full">
                Sign in
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

