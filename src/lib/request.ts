import { AppError } from "@/lib/errors";

const MAX_JSON_BODY_BYTES = 16 * 1024;

export async function parseJsonBody(request: Request): Promise<unknown> {
  const mediaType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (mediaType !== "application/json") {
    throw new AppError(
      "Expected application/json",
      415,
      "UNSUPPORTED_MEDIA_TYPE",
    );
  }

  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > MAX_JSON_BODY_BYTES) {
          await reader.cancel().catch(() => {});
          throw new AppError(
            "Request body is too large",
            413,
            "PAYLOAD_TOO_LARGE",
          );
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const body: unknown = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    );
    return body;
  } catch {
    throw new AppError("Invalid JSON body", 400, "INVALID_JSON");
  }
}
