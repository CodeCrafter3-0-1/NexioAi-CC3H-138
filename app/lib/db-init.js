import { db } from "@/app/lib/prisma";

let ensureUserTablePromise = null;

export async function ensureUserTable() {
  if (!ensureUserTablePromise) {
    ensureUserTablePromise = db.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "User" (
          "id" TEXT PRIMARY KEY,
          "clerkUserId" TEXT NOT NULL UNIQUE,
          "email" TEXT NOT NULL UNIQUE,
          "name" TEXT,
          "imageUrl" TEXT,
          "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);
  }

  try {
    await ensureUserTablePromise;
  } catch (error) {
    // Reset cached promise so transient DB errors do not break all future requests.
    ensureUserTablePromise = null;
    throw error;
  }
}
