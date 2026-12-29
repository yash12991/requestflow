import "server-only";

import { AppError } from "@/lib/errors";
import { verifyPassword } from "@/lib/password";

import {
  generateSessionToken,
  hashSessionToken,
  getSessionExpiry,
} from "@/lib/auth/token";

import { findUserByEmail } from "@/repositories/user.repository";

import {
  createSession,
  findValidSession,
  deleteSession,
} from "@/repositories/session.repository";

import type { LoginInput } from "@/lib/validations/auth";

export async function login(input: LoginInput) {
const user = await findUserByEmail(input.email);

const passwordHash =
  user?.passwordHash ?? DUMMY_PASSWORD_HASH;

const isPasswordValid = await verifyPassword(
  input.password,
  passwordHash,
);

if (!user || !isPasswordValid) {
  throw new AppError(
    "Invalid email or password",
    401,
    "INVALID_CREDENTIALS",
  );
}

  const isPasswordValid = await verifyPassword(
    input.password,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = getSessionExpiry();

  await createSession({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  return {
    token,
    expiresAt,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function getAuthenticatedUser(token: string) {
  const tokenHash = hashSessionToken(token);

  const session = await findValidSession(tokenHash);

  if (!session) {
    throw new AppError("Authentication required", 401, "UNAUTHENTICATED");
  }

  return session.user;
}

export async function logout(token: string) {
  const tokenHash = hashSessionToken(token);

  await deleteSession(tokenHash);
}
