import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/app/lib/prisma";
import { ensureUserTable } from "@/app/lib/db-init";
import { isDatabaseConnectivityError } from "@/app/lib/db-errors";

export async function checkUser() {
  const user = await currentUser();

  if (!user) return null;

  try {
    await ensureUserTable();

    const email =
      user.emailAddresses?.[0]?.emailAddress || `${user.id}@placeholder.local`;

    const dbUser = await db.user.upsert({
      where: { clerkUserId: user.id },
      update: {
        email,
        name: user.fullName,
        imageUrl: user.imageUrl,
      },
      create: {
        clerkUserId: user.id,
        email,
        name: user.fullName,
        imageUrl: user.imageUrl,
        skills: [],
      },
    });

    return dbUser;
  } catch (error) {
    if (isDatabaseConnectivityError(error)) {
      return null;
    }
    throw error;
  }
}
