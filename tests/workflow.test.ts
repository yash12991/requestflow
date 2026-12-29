import { describe, expect, it } from "vitest";
import { RequestStatus, Role } from "../src/generated/prisma/enums";
import {
  allowedActions,
  validateTransition,
} from "../src/lib/workflow/request-workflow";
import {
  createRequestSchema,
  listQuerySchema,
  updateStatusSchema,
} from "../src/lib/validations/request";

const valid = new Set([
  "DRAFT:SUBMITTED:CREATOR",
  "DRAFT:CANCELLED:CREATOR",
  "SUBMITTED:CANCELLED:CREATOR",
  "SUBMITTED:APPROVED:REVIEWER",
  "SUBMITTED:REJECTED:REVIEWER",
]);
describe("request workflow", () => {
  for (const from of Object.values(RequestStatus))
    for (const to of Object.values(RequestStatus))
      for (const role of Object.values(Role)) {
        it(`${role}: ${from} → ${to}`, () => {
          const allowed = valid.has(`${from}:${to}:${role}`);
          expect(allowedActions(from, role).includes(to)).toBe(allowed);
          if (allowed)
            expect(() => validateTransition(from, to, role)).not.toThrow();
          else expect(() => validateTransition(from, to, role)).toThrow();
        });
      }
});
describe("request validation", () => {
  it("trims input and rejects missing, blank and oversized fields", () => {
    expect(
      createRequestSchema.parse({ title: " Laptop ", description: " Needed " }),
    ).toMatchObject({ title: "Laptop", description: "Needed" });
    for (const data of [
      {},
      { title: " ", description: "a" },
      { title: "a", description: " " },
      { title: "x".repeat(121), description: "ok" },
      { title: "x", description: "x".repeat(2001) },
    ])
      expect(createRequestSchema.safeParse(data).success).toBe(false);
  });
  it("rejects privileged fields, invalid categories, statuses and pagination", () => {
    expect(
      createRequestSchema.safeParse({
        title: "a",
        description: "b",
        status: "APPROVED",
      }).success,
    ).toBe(false);
    expect(
      createRequestSchema.safeParse({
        title: "a",
        description: "b",
        category: "INVALID",
      }).success,
    ).toBe(false);
    expect(updateStatusSchema.safeParse({ status: "INVALID" }).success).toBe(
      false,
    );
    expect(
      updateStatusSchema.safeParse({ status: "DRAFT", reviewedBy: "x" })
        .success,
    ).toBe(false);
    for (const page of ["0", "-1", "abc"])
      expect(listQuerySchema.safeParse({ page }).success).toBe(false);
    expect(listQuerySchema.safeParse({ pageSize: "101" }).success).toBe(false);
  });
});
