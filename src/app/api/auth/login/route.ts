import { successResponse, errorResponse } from "@/lib/api-response";
import {
  checkLoginRateLimit,
  resetLoginRateLimit,
} from "@/lib/auth/rate-limit";
import { parseJsonBody } from "@/lib/request";
import { loginSchema } from "@/lib/validations/auth";
import { login, logout } from "@/services/auth.service";
import { getSessionCookie, setSessionCookie } from "@/lib/auth/cookies";

import { requireSameOrigin } from "@/lib/auth/csrf";

export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const body = await parseJsonBody(request);

    const input = loginSchema.parse(body);

    checkLoginRateLimit(input.email);

    const previousToken = await getSessionCookie();
    const result = await login(input);
    if (previousToken) await logout(previousToken);

    resetLoginRateLimit(input.email);

    await setSessionCookie(result.token, result.expiresAt);

    return successResponse({
      user: result.user,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
