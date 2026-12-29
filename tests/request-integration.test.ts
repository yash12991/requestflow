import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
vi.mock("server-only", () => ({}));
const folder = mkdtempSync(join(tmpdir(), "requestflow-test-"));
process.env.DATABASE_URL = `file:${join(folder, "test.db")}`;
let prisma: typeof import("../src/lib/prisma").prisma;
let service: typeof import("../src/services/request.service");
let auth: typeof import("../src/services/auth.service");
const creator = {
  id: "creator",
  name: "Creator",
  email: "creator@test.invalid",
  role: "CREATOR" as const,
};
const other = {
  id: "other",
  name: "Other",
  email: "other@test.invalid",
  role: "CREATOR" as const,
};
const reviewer = {
  id: "reviewer",
  name: "Reviewer",
  email: "reviewer@test.invalid",
  role: "REVIEWER" as const,
};
beforeAll(async () => {
  const db = new Database(join(folder, "test.db"));
  for (const name of [
    "20261228234313_init",
    "20261228235035_restrict_reviewer_deletion",
  ]) {
    db.exec(
      readFileSync(join("prisma/migrations", name, "migration.sql"), "utf8"),
    );
  }
  db.close();
  ({ prisma } = await import("../src/lib/prisma"));
  service = await import("../src/services/request.service");
  auth = await import("../src/services/auth.service");
  const { hashPassword } = await import("../src/lib/password");
  const passwordHash = await hashPassword("test-password");
  for (const user of [creator, other, reviewer])
    await prisma.user.create({ data: { ...user, passwordHash } });
}, 30000);
afterAll(async () => {
  if (prisma) await prisma.$disconnect();
  rmSync(folder, { recursive: true, force: true });
});
describe("request service with isolated SQLite", () => {
  it("enforces ownership, roles and private drafts", async () => {
    const draft = await service.createRequest(creator, {
      title: "Laptop",
      description: "Need a laptop",
    });
    await expect(service.getRequest(other, draft.id)).rejects.toMatchObject({
      statusCode: 404,
    });
    await expect(service.getRequest(reviewer, draft.id)).rejects.toMatchObject({
      statusCode: 404,
    });
    await expect(
      service.transitionRequest(other, draft.id, "SUBMITTED"),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(() =>
      service.createRequest(reviewer, { title: "x", description: "x" }),
    ).toThrow();
    await expect(
      service.transitionRequest(creator, draft.id, "APPROVED"),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
  it("supports submission and review with reviewer metadata", async () => {
    const draft = await service.createRequest(creator, {
      title: "Access",
      description: "Access needed",
    });
    await service.transitionRequest(creator, draft.id, "SUBMITTED");
    const approved = await service.transitionRequest(
      reviewer,
      draft.id,
      "APPROVED",
    );
    expect(approved).toMatchObject({
      status: "APPROVED",
      reviewedBy: reviewer.id,
    });
    expect(approved.reviewedAt).toBeInstanceOf(Date);
    await expect(
      service.transitionRequest(reviewer, draft.id, "REJECTED"),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
  it("denies creator review and reviewer cancellation", async () => {
    const draft = await service.createRequest(creator, {
      title: "Permissions",
      description: "test",
    });
    await service.transitionRequest(creator, draft.id, "SUBMITTED");
    await expect(
      service.transitionRequest(creator, draft.id, "APPROVED"),
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      service.transitionRequest(reviewer, draft.id, "CANCELLED"),
    ).rejects.toMatchObject({ statusCode: 403 });
  });
  it("prevents concurrent decisions from both succeeding", async () => {
    const draft = await service.createRequest(creator, {
      title: "Concurrent",
      description: "Decision",
    });
    await service.transitionRequest(creator, draft.id, "SUBMITTED");
    const outcomes = await Promise.allSettled([
      service.transitionRequest(reviewer, draft.id, "APPROVED"),
      service.transitionRequest(creator, draft.id, "CANCELLED"),
    ]);
    expect(outcomes.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(outcomes.filter((x) => x.status === "rejected")).toHaveLength(1);
  });
  it("filters and paginates only visible records", async () => {
    await service.createRequest(other, {
      title: "Private other",
      description: "hidden",
    });
    const result = await service.listRequests(creator, {
      page: 1,
      pageSize: 1,
      search: "Access",
    });
    expect(result.pagination.total).toBe(1);
    expect(result.items[0].title).toBe("Access");
  });
  it("supports rejection and both cancellation paths", async () => {
    const first = await service.createRequest(creator, {
      title: "Reject",
      description: "test",
    });
    await service.transitionRequest(creator, first.id, "SUBMITTED");
    expect(
      (await service.transitionRequest(reviewer, first.id, "REJECTED")).status,
    ).toBe("REJECTED");
    const second = await service.createRequest(creator, {
      title: "Cancel",
      description: "test",
    });
    expect(
      (await service.transitionRequest(creator, second.id, "CANCELLED")).status,
    ).toBe("CANCELLED");
    const third = await service.createRequest(creator, {
      title: "Cancel submitted",
      description: "test",
    });
    await service.transitionRequest(creator, third.id, "SUBMITTED");
    expect(
      (await service.transitionRequest(creator, third.id, "CANCELLED")).status,
    ).toBe("CANCELLED");
    await expect(service.getRequest(reviewer, third.id)).rejects.toMatchObject({
      statusCode: 404,
    });
  });
  it("authenticates, rejects invalid sessions and invalidates logout", async () => {
    await expect(
      auth.login({ email: creator.email, password: "incorrect" }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      auth.login({ email: "missing@test.invalid", password: "incorrect" }),
    ).rejects.toMatchObject({ statusCode: 401 });
    const result = await auth.login({
      email: creator.email,
      password: "test-password",
    });
    expect(result.user).not.toHaveProperty("passwordHash");
    expect((await auth.getAuthenticatedUser(result.token)).id).toBe(creator.id);
    await auth.logout(result.token);
    await expect(auth.getAuthenticatedUser(result.token)).rejects.toMatchObject(
      { statusCode: 401 },
    );
    await expect(
      auth.getAuthenticatedUser("invalid-token"),
    ).rejects.toMatchObject({ statusCode: 401 });
  }, 15000);
  it("rejects expired sessions", async () => {
    const { hashSessionToken } = await import("../src/lib/auth/token");
    await prisma.session.create({
      data: {
        userId: creator.id,
        tokenHash: hashSessionToken("expired-test-token"),
        expiresAt: new Date(0),
      },
    });
    await expect(
      auth.getAuthenticatedUser("expired-test-token"),
    ).rejects.toMatchObject({ statusCode: 401 });
  });
});
