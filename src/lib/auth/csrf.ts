import "server-only";

import { AppError } from "@/lib/errors";

export function requireSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");

  const allowedOrigin = process.env.APP_ORIGIN;

  if (!allowedOrigin) {
    throw new Error("APP_ORIGIN is not configured");
  }

  if (origin !== allowedOrigin) {
    throw new AppError(
      "Request origin is not allowed",
      403,
      "INVALID_ORIGIN",
    );
  }
}