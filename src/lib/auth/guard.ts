import "server-only";

import { AppError } from "@/lib/errors";
import { getSessionCookie } from "./cookies";
import { getAuthenticatedUser } from "@/services/auth.service";

import type { AuthenticatedUser } from "@/types/auth";
import type { Role } from "@/generated/prisma/enums";

export async function requireAuth(): Promise<AuthenticatedUser> {
  const token = await getSessionCookie();

  if (!token) {
    throw new AppError(
      "Authentication required",
      401,
      "UNAUTHENTICATED",
    );
  }

  return getAuthenticatedUser(token);
}


export function requireRole(
  user: AuthenticatedUser,
  ...allowedRoles: Role[]
): void {
  if (!allowedRoles.includes(user.role)) {
    throw new AppError(
      "You do not have permission to perform this action",
      403,
      "FORBIDDEN",
    );
  }
}