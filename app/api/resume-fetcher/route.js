import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/app/lib/prisma";
import { ensureUserTable } from "@/app/lib/db-init";
import { extractTextFromFile } from "@/lib/file-utils";
import { extractSkills } from "@/lib/ai-utils";

function hasMeaningfulResumeText(text = "") {
  const raw = String(text || "");
  const compact = raw.replace(/\s+/g, " ").trim();
  if (compact.length < 20) return false;

  const alphaCount = (compact.match(/[A-Za-z]/g) || []).length;
  return alphaCount >= 8;
}

function cleanPhone(phone = "") {
  const value = String(phone || "").trim();
  if (!value) return "";

  // Remove trailing page markers/noise like "-- 2" or "- 1 of 2".
  const stripped = value
    .replace(/\s*--?\s*\d+\s*$/i, "")
    .replace(/\s*[-]{1,2}\s*\d+(?:\s+of\s+\d+)?\s*$/i, "")
    .trim();

  const digitCount = (stripped.match(/\d/g) || []).length;
  if (digitCount < 8) return "";

  return stripped;
}

function parseResumeDetails(text = "", skills = []) {
  const raw = String(text || "");
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const emailMatch = raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi);
  const phoneMatch = raw.match(/(?:\+?\d[\d\s().-]{7,}\d)/g);
  const urlMatches = raw.match(/https?:\/\/[^\s)]+/gi) || [];
  const linkedin = urlMatches.find((url) => /linkedin\.com/i.test(url)) || "";
  const github = urlMatches.find((url) => /github\.com/i.test(url)) || "";

  const probableName =
    lines.find(
      (line) =>
        line.length > 2 &&
        line.length < 60 &&
        !/@|https?:\/\/|\d{3,}/i.test(line) &&
        /^[a-zA-Z.\-'\s]+$/.test(line)
    ) || "";

  return {
    name: probableName,
    email: emailMatch?.[0] || "",
    phone: cleanPhone(phoneMatch?.[0] || ""),
    linkedin,
    github,
    skills,
  };
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const upgradeProfile = String(formData.get("upgradeProfile") || "0") === "1";

    if (!file) {
      return NextResponse.json({ error: "Please upload a resume file." }, { status: 400 });
    }

    const extractedResumeText = await extractTextFromFile(file);
    if (!hasMeaningfulResumeText(extractedResumeText)) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this PDF. Please upload a clearer text-readable PDF.",
        },
        { status: 400 }
      );
    }

    const skills = await extractSkills(extractedResumeText);
    const resumeData = parseResumeDetails(extractedResumeText, skills);

    let profileUpdated = false;
    let profileMessage = "";

    if (upgradeProfile) {
      const { userId } = await auth();
      if (!userId) {
        profileMessage = "Sign in required to upgrade profile.";
      } else {
        await ensureUserTable();
        const clerk = await currentUser();
        const email = clerk?.emailAddresses?.[0]?.emailAddress || `${userId}@placeholder.local`;

        if (Array.isArray(skills) && skills.length > 0) {
          await db.user.upsert({
            where: { clerkUserId: userId },
            update: { skills },
            create: {
              clerkUserId: userId,
              email,
              name: clerk?.fullName ?? null,
              imageUrl: clerk?.imageUrl ?? null,
              skills,
            },
          });

          profileUpdated = true;
          profileMessage = "Profile upgraded with extracted skills.";
        } else {
          profileMessage = "Resume parsed, but no clear skills detected to upgrade profile.";
        }
      }
    }

    return NextResponse.json({
      skills,
      resumeData,
      extractedResumeText,
      profileUpdated,
      profileMessage: profileMessage || "Resume fetched successfully.",
    });
  } catch (error) {
    console.error("Resume fetcher API error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch resume data." },
      { status: 500 }
    );
  }
}
