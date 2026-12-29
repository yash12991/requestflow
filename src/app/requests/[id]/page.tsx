import { Suspense } from "react";
import { ProtectedPage } from "@/components/protected-page";
async function RequestContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProtectedPage mode="detail" id={id} />;
}
export default function RequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<main className="loading">Loading request…</main>}>
      <RequestContent params={params} />
    </Suspense>
  );
}
