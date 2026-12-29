import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionCookie } from "@/lib/auth/cookies";
import { getAuthenticatedUser } from "@/services/auth.service";
import { AppError } from "@/lib/errors";
import { LoginForm } from "@/components/login-form";
async function LoginContent() {
  await connection();
  const token = await getSessionCookie();
  if (token) {
    let valid = false;
    try {
      await getAuthenticatedUser(token);
      valid = true;
    } catch (error) {
      if (!(error instanceof AppError && error.statusCode === 401)) throw error;
    }
    if (valid) redirect("/dashboard");
  }
  return <LoginForm />;
}
export default function LoginPage() {
  return (
    <Suspense fallback={<main className="loading">Loading…</main>}>
      <LoginContent />
    </Suspense>
  );
}
