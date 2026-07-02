import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { createClient } from "@libsql/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient() {
  const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "file:./dev.db";

  // Turso / remote LibSQL
  if (url.startsWith("libsql://")) {
    const libsql = createClient({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN || "",
    });
    return new PrismaClient({ adapter: new PrismaLibSQL(libsql) });
  }

  // Local SQLite (dev)
  return new PrismaClient();
}

export const db = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
