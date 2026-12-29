import {
  successResponse,
  errorResponse,
} from "@/lib/api-response";

import {
  getSessionCookie,
  clearSessionCookie,
} from "@/lib/auth/cookies";

import { logout } from "@/services/auth.service";

export const runtime = "nodejs";

export async function POST() {
  try {
    const token = await getSessionCookie();

    if (token) {
      await logout(token);
    }

    await clearSessionCookie();

    return successResponse({
      message: "Logged out successfully",
    });
  } catch (error) {
    return errorResponse(error);
  }
}