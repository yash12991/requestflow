import "server-only";

import { prisma } from "@/lib/prisma";

type CreateSessionInput = {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};

export async function createSession(
  input: CreateSessionInput
) {
  return prisma.session.create({
    data: input,
    select: {
      id: true,
      expiresAt: true,
    },
  });
}


export async function findValidSession(
  tokenHash: string
) {
  return prisma.session.findUnique({
    where: {
      tokenHash,
      expiresAt: {
        gt: new Date(),
      },
    },
    select: {
      id: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });
}


export async function deleteSession(
  tokenHash: string
) {
  return prisma.session.deleteMany({
    where: {
      tokenHash,
    },
  });
}


export async function deleteExpiredSessions() {
  return prisma.session.deleteMany({
    where: {
      expiresAt: {
        lte: new Date(),
      },
    },
  });
}


