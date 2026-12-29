import "server-only";

import { createHash, randomBytes } from "node:crypto";

import {
  SESSION_DURATION_SECONDS,
  SESSION_TOKEN_BYTES,
} from "./constants";

export function generateSessionToken(): string {
  return randomBytes(SESSION_TOKEN_BYTES)
    .toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function getSessionExpiry(): Date {
  return new Date(
    Date.now() + SESSION_DURATION_SECONDS * 1000
  );
}