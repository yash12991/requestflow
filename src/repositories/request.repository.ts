import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { RequestStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import type { CreateRequestInput, ListQuery } from "@/lib/validations/request";
import type { AuthenticatedUser } from "@/types/auth";

const requestSelect = {
  id: true,
  title: true,
  description: true,
  category: true,
  status: true,
  createdBy: true,
  reviewedBy: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
  creator: { select: { id: true, name: true, email: true } },
  reviewer: { select: { id: true, name: true } },
} satisfies Prisma.RequestSelect;

function visibleWhere(user: AuthenticatedUser): Prisma.RequestWhereInput {
  return user.role === "CREATOR"
    ? { createdBy: user.id }
    : { status: { in: ["SUBMITTED", "APPROVED", "REJECTED"] } };
}
export function createDraft(userId: string, input: CreateRequestInput) {
  return prisma.request.create({
    data: { ...input, createdBy: userId, status: "DRAFT" },
    select: requestSelect,
  });
}
export function findVisibleRequest(id: string, user: AuthenticatedUser) {
  return prisma.request.findFirst({
    where: { id, ...visibleWhere(user) },
    select: requestSelect,
  });
}
export async function listVisibleRequests(
  user: AuthenticatedUser,
  query: ListQuery,
) {
  const where: Prisma.RequestWhereInput = {
    AND: [
      visibleWhere(user),
      ...(query.status ? [{ status: query.status }] : []),
      ...(query.category ? [{ category: query.category }] : []),
      ...(query.search
        ? [
            {
              OR: [
                { title: { contains: query.search } },
                { description: { contains: query.search } },
              ],
            },
          ]
        : []),
    ],
  };
  const [items, total] = await prisma.$transaction([
    prisma.request.findMany({
      where,
      select: requestSelect,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.request.count({ where }),
  ]);
  return {
    items,
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}
export function updateStatusConditionally(
  id: string,
  user: AuthenticatedUser,
  from: RequestStatus,
  to: RequestStatus,
) {
  return prisma.request.updateMany({
    where: {
      id,
      status: from,
      ...(user.role === "CREATOR" ? { createdBy: user.id } : {}),
    },
    data: {
      status: to,
      ...(user.role === "REVIEWER"
        ? { reviewedBy: user.id, reviewedAt: new Date() }
        : {}),
    },
  });
}
