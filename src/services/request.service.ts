import "server-only";
import type { RequestStatus } from "@/generated/prisma/enums";
import { AppError } from "@/lib/errors";
import { validateTransition } from "@/lib/workflow/request-workflow";
import type { CreateRequestInput, ListQuery } from "@/lib/validations/request";
import type { AuthenticatedUser } from "@/types/auth";
import {
  createDraft,
  findVisibleRequest,
  listVisibleRequests,
  updateStatusConditionally,
} from "@/repositories/request.repository";

export function createRequest(
  user: AuthenticatedUser,
  input: CreateRequestInput,
) {
  if (user.role !== "CREATOR")
    throw new AppError("You cannot create requests", 403, "FORBIDDEN");
  return createDraft(user.id, input);
}
export function listRequests(user: AuthenticatedUser, query: ListQuery) {
  return listVisibleRequests(user, query);
}
export async function getRequest(user: AuthenticatedUser, id: string) {
  const request = await findVisibleRequest(id, user);
  if (!request)
    throw new AppError("Request not found", 404, "REQUEST_NOT_FOUND");
  return request;
}
export async function transitionRequest(
  user: AuthenticatedUser,
  id: string,
  target: RequestStatus,
) {
  const current = await getRequest(user, id);
  validateTransition(current.status, target, user.role);
  const updated = await updateStatusConditionally(
    id,
    user,
    current.status,
    target,
  );
  if (updated.count !== 1)
    throw new AppError(
      "Request changed. Refresh and try again",
      409,
      "CONFLICT",
    );
  return getRequest(user, id);
}
