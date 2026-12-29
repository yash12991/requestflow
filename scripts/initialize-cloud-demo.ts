import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { createClient } from "@libsql/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  const password = process.env.DEMO_PASSWORD;
  if (
    !url ||
    !authToken ||
    !password ||
    process.env.INITIALIZE_EMPTY_DEMO_DB !== "yes"
  ) {
    throw new Error(
      "An isolated cloud database, demo password, and explicit initialization flag are required",
    );
  }
  if (
    !url.startsWith("libsql://") ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error(
      "Expected a remote libSQL database and a password of at most 72 bytes",
    );
  }

  const db = createClient({ url, authToken });
  const prisma = new PrismaClient({
    adapter: new PrismaLibSql({ url, authToken }),
  });
  try {
    const existing = await db.execute(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
    );
    if (existing.rows.length)
      throw new Error("Database is not empty; refusing to initialize");
    const original = await readFile(
      "prisma/migrations/20261228234313_init/migration.sql",
      "utf8",
    );
    const previous =
      'FOREIGN KEY ("reviewedBy") REFERENCES "User" ("id") ON DELETE SET NULL';
    const corrected =
      'FOREIGN KEY ("reviewedBy") REFERENCES "User" ("id") ON DELETE RESTRICT';
    if (!original.includes(previous))
      throw new Error("Unexpected migration contents; refusing to initialize");
    await db.executeMultiple(original.replace(previous, corrected));
    for (const user of [
      {
        name: "Employee One",
        email: "employee@example.com",
        role: "CREATOR" as const,
      },
      {
        name: "Employee Two",
        email: "employee2@example.com",
        role: "CREATOR" as const,
      },
      {
        name: "Manager",
        email: "manager@example.com",
        role: "REVIEWER" as const,
      },
    ]) {
      await prisma.user.create({
        data: { ...user, passwordHash: await bcrypt.hash(password, 12) },
      });
    }
    console.log("Initialized an isolated demo database with three users.");
  } finally {
    await prisma.$disconnect();
    db.close();
  }
}

main().catch(() => {
  console.error(
    "Cloud demo initialization failed; check the deployment configuration.",
  );
  process.exitCode = 1;
});
