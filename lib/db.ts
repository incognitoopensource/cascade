import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { cascadePrisma?: PrismaClient };

export const db =
  globalForPrisma.cascadePrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.cascadePrisma = db;
}
