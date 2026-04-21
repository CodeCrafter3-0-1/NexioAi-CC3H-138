"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { db } from "@/app/lib/prisma";
import { ensureUserTable } from "@/app/lib/db-init";
import {
  getDatabaseUnavailableMessage,
  isDatabaseConnectivityError,
} from "@/app/lib/db-errors";

function normalizeSkills(skills) {
  if (Array.isArray(skills)) {
    return [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))].slice(0, 30);
  }

  if (typeof skills === "string") {
    return [...new Set(skills.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 30);
  }

  return [];
}

async function resolveClerkUserId() {
  const { userId } = await auth();
  if (userId) return userId;

  const user = await currentUser();
  return user?.id ?? null;
}

async function getOrCreateUser(clerkUserId) {
  try {
    await ensureUserTable();

    const existing = await db.user.findUnique({
      where: { clerkUserId },
      select: { id: true, skills: true },
    });

    if (existing) return existing;

    const clerkUser = await currentUser();
    const email =
      clerkUser?.emailAddresses?.[0]?.emailAddress || `${clerkUserId}@placeholder.local`;

    return db.user.create({
      data: {
        clerkUserId,
        email,
        name: clerkUser?.fullName ?? null,
        imageUrl: clerkUser?.imageUrl ?? null,
        skills: [],
      },
      select: { id: true, skills: true },
    });
  } catch (error) {
    if (isDatabaseConnectivityError(error)) {
      throw new Error(getDatabaseUnavailableMessage());
    }
    throw error;
  }
}

export async function updateUser(data) {
  const resolvedUserId = await resolveClerkUserId();
  if (!resolvedUserId) throw new Error("Unauthorized");

  try {
    const user = await getOrCreateUser(resolvedUserId);
    const hasSkillsField =
      data && Object.prototype.hasOwnProperty.call(data, "skills");
    const normalizedSkills = normalizeSkills(data?.skills);

    // Guard against accidental wipes when empty/undefined payload is sent.
    if (!hasSkillsField || normalizedSkills.length === 0) {
      return { success: true, user, preserved: true };
    }

    const updatedUser = await db.user.update({
      where: { id: user.id },
      data: {
        skills: normalizedSkills,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/onboarding");

    return { success: true, user: updatedUser };
  } catch (error) {
    console.error("Error updating user profile:", error);
    throw new Error("Failed to update profile");
  }
}

export async function getUserOnboardingStatus() {
  const resolvedUserId = await resolveClerkUserId();

  if (!resolvedUserId) {
    return { isAuthenticated: false, isOnboarded: false };
  }

  try {
    const user = await getOrCreateUser(resolvedUserId);
    return {
      isAuthenticated: true,
      isOnboarded: Array.isArray(user.skills) && user.skills.length > 0,
    };
  } catch {
    return { isAuthenticated: true, isOnboarded: false };
  }
}
