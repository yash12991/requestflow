import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { AppError } from "@/lib/errors";
import { Workspace } from "@/components/workspace";

async function Content({
  mode,
  id,
}: {
  mode: "dashboard" | "list" | "new" | "detail";
  id?: string;
}) {
  await connection();
  let user;
  try {
    user = await requireAuth();
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 401)
      redirect("/login");
    throw error;
  }
  if (mode === "new" && user.role !== "CREATOR") redirect("/requests");
  return (
    <Workspace
      key={`${user.id}:${mode}:${id ?? ""}`}
      user={user}
      mode={mode}
      id={id}
    />
  );
}
export function ProtectedPage(props: {
  mode: "dashboard" | "list" | "new" | "detail";
  id?: string;
}) {
  return (
    <Suspense
      fallback={<main className="loading">Loading your workspace…</main>}
    >
      <Content {...props} />
    </Suspense>
  );
}
