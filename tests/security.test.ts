import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { loginSchema } from "../src/lib/validations/auth";
import {
  generateSessionToken,
  hashSessionToken,
  getSessionExpiry,
} from "../src/lib/auth/token";
import { hashPassword, verifyPassword } from "../src/lib/password";
import { requireSameOrigin } from "../src/lib/auth/csrf";
import {
  checkLoginRateLimit,
  resetLoginRateLimit,
} from "../src/lib/auth/rate-limit";

describe("authentication primitives", () => {
  it("normalizes emails, preserves passwords, rejects extra fields and long UTF-8 passwords", () => {
    expect(
      loginSchema.parse({ email: " A@Example.com ", password: " pass " }),
    ).toEqual({ email: "a@example.com", password: " pass " });
    expect(
      loginSchema.safeParse({
        email: "a@example.com",
        password: "a",
        role: "REVIEWER",
      }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({
        email: "a@example.com",
        password: "é".repeat(37),
      }).success,
    ).toBe(false);
  });
  it("generates opaque tokens and hashes them", () => {
    const token = generateSessionToken();
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(hashSessionToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashSessionToken(token)).not.toBe(token);
    expect(getSessionExpiry().getTime() - Date.now()).toBeGreaterThan(
      604799000,
    );
  });
  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("sample password");
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(await verifyPassword("sample password", hash)).toBe(true);
    expect(await verifyPassword("incorrect", hash)).toBe(false);
  });
  it("rejects missing or foreign origins", () => {
    vi.stubEnv("APP_ORIGIN", "http://localhost:3000");
    expect(() =>
      requireSameOrigin(
        new Request("http://localhost:3000", {
          headers: { origin: "http://localhost:3000" },
        }),
      ),
    ).not.toThrow();
    expect(() =>
      requireSameOrigin(new Request("http://localhost:3000")),
    ).toThrow();
    expect(() =>
      requireSameOrigin(
        new Request("http://localhost:3000", {
          headers: { origin: "https://other.example" },
        }),
      ),
    ).toThrow();
    vi.unstubAllEnvs();
  });
  it("limits attempts and resets", () => {
    const key = "test@example.invalid";
    resetLoginRateLimit(key);
    for (let i = 0; i < 5; i++) checkLoginRateLimit(key);
    expect(() => checkLoginRateLimit(key)).toThrow();
    resetLoginRateLimit(key);
    expect(() => checkLoginRateLimit(key)).not.toThrow();
    resetLoginRateLimit(key);
  });
});
