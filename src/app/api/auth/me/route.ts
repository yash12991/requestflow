import {
  successResponse,
  errorResponse,
} from "@/lib/api-response";

import { requireAuth } from "@/lib/auth/guards";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireAuth();

    const response = successResponse({ user });

    response.headers.set("Cache-Control", "no-store");

    return response;
  } catch (error) {
    const response = errorResponse(error);

    response.headers.set("Cache-Control", "no-store");

    return response;
  }
}