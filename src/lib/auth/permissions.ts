import "server-only";

import { AppError } from "@/lib/errors";
import type { AuthenticatedUser } from "@/types/auth";

export function requireOwnership(
  user: AuthenticatedUser,
  ownerId: string,
): void {
  if (user.id !== ownerId) {
    throw new AppError(
      "Request not found",
      404,
      "REQUEST_NOT_FOUND",
    );
  }
}