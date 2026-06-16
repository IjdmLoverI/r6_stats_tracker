import { PrismaClient } from "@prisma/client";

// Singleton Prisma client. If DATABASE_URL is absent, `prisma` is null and
// callers must treat persistence as best-effort (the app still works on
// provider + cache data alone). This keeps local/dev runs zero-dependency.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | null | undefined;
};

function createClient(): PrismaClient | null {
  if (!process.env.DATABASE_URL) return null;
  try {
    return new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  } catch {
    return null;
  }
}

export const prisma: PrismaClient | null =
  globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export const isDbEnabled = () => prisma !== null;
