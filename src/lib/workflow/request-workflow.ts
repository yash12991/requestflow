import { RequestStatus, Role } from "@/generated/prisma/enums";
import { AppError } from "@/lib/errors";

type Transition = { from: RequestStatus; to: RequestStatus; role: Role };
const transitions: readonly Transition[] = [
  { from: "DRAFT", to: "SUBMITTED", role: "CREATOR" },
  { from: "DRAFT", to: "CANCELLED", role: "CREATOR" },
  { from: "SUBMITTED", to: "CANCELLED", role: "CREATOR" },
  { from: "SUBMITTED", to: "APPROVED", role: "REVIEWER" },
  { from: "SUBMITTED", to: "REJECTED", role: "REVIEWER" },
];

export function allowedActions(
  status: RequestStatus,
  role: Role,
): RequestStatus[] {
  return transitions
    .filter((rule) => rule.from === status && rule.role === role)
    .map((rule) => rule.to);
}

export function validateTransition(
  from: RequestStatus,
  to: RequestStatus,
  role: Role,
): void {
  const applicable = transitions.filter(
    (rule) => rule.from === from && rule.to === to,
  );
  if (applicable.length === 0)
    throw new AppError(
      "This status transition is not allowed",
      409,
      "INVALID_TRANSITION",
    );
  if (!applicable.some((rule) => rule.role === role))
    throw new AppError("You cannot perform this action", 403, "FORBIDDEN");
}
