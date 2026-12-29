import "server-only";

import { AppError } from "@/lib/errors";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 10_000;

type RateLimitEntry = {
  attempts: number;
  expiresAt: number;
};

const attempts = new Map<string, RateLimitEntry>();

export function checkLoginRateLimit(key: string): void {
  const now = Date.now();

  const entry = attempts.get(key);

  if (entry && entry.expiresAt > now) {
    if (entry.attempts >= MAX_ATTEMPTS) {
      throw new AppError(
        "Too many login attempts. Try again later.",
        429,
        "RATE_LIMIT_EXCEEDED",
      );
    }

    entry.attempts++;
    return;
  }

  if (attempts.size >= MAX_ENTRIES) {
    for (const [storedKey, value] of attempts) {
      if (value.expiresAt <= now) {
        attempts.delete(storedKey);
      }
    }

    if (attempts.size >= MAX_ENTRIES) {
      throw new AppError(
        "Too many requests. Try again later.",
        429,
        "RATE_LIMIT_EXCEEDED",
      );
    }
  }

  attempts.set(key, {
    attempts: 1,
    expiresAt: now + WINDOW_MS,
  });
}

export function resetLoginRateLimit(key: string): void {
  attempts.delete(key);
}
