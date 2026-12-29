import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { Role } from "../src/generated/prisma/enums";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured");
}

const adapter = new PrismaBetterSqlite3({
  url: databaseUrl,
});

const prisma = new PrismaClient({ adapter });

const demoUsers = [
  {
    name: "Employee One",
    email: "employee@example.com",
    role: Role.CREATOR,
  },
  {
    name: "Employee Two",
    email: "employee2@example.com",
    role: Role.CREATOR,
  },
  {
    name: "Manager",
    email: "manager@example.com",
    role: Role.REVIEWER,
  },
];

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seeding is disabled in production");
  }
  const password = process.env.DEMO_PASSWORD;

  if (!password) {
    throw new Error("DEMO_PASSWORD is not configured");
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Demo password exceeds bcrypt's byte limit");
  }

  for (const user of demoUsers) {
    await prisma.user.upsert({
      where: {
        email: user.email,
      },
      update: {},
      create: {
        ...user,
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
  }

  console.log("Demo users seeded successfully.");
}

main()
  .catch((error: unknown) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
