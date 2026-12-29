import {
  successResponse,
  errorResponse,
} from "@/lib/api-response";

import { parseJsonBody } from "@/lib/request";
import { loginSchema } from "@/lib/validations/auth";
import { login } from "@/services/auth.service";
import { setSessionCookie } from "@/lib/auth/cookies";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);

    const input = loginSchema.parse(body);

    const result = await login(input);

    await setSessionCookie(
      result.token,
      result.expiresAt,
    );

    return successResponse({
      user: result.user,
    });
  } catch (error) {
    return errorResponse(error);
  }
}