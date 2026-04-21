"use server";

import { db } from "@/app/lib/prisma";
import { ensureUserTable } from "@/app/lib/db-init";
import {
  getDatabaseUnavailableMessage,
  isDatabaseConnectivityError,
} from "@/app/lib/db-errors";
import { auth, currentUser } from "@clerk/nextjs/server";
import { generateTextWithGemini } from "@/app/lib/gemini";

let ensureResumesTablePromise = null;

async function withTimeout(promise, timeoutMs = 1800) {
  let timeoutHandle;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutHandle = setTimeout(() => reject(new Error("Timed out")), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutHandle);
  }
}

async function ensureResumesTable() {
  if (!ensureResumesTablePromise) {
    ensureResumesTablePromise = db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS resumes (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE,
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  try {
    await ensureResumesTablePromise;
  } catch (error) {
    ensureResumesTablePromise = null;
    throw error;
  }
}

async function getCurrentUser() {
  const authData = await auth();
  const userId = authData?.userId;
  if (!userId) throw new Error("Unauthorized");

  try {
    await ensureUserTable();

    let clerk = null;
    try {
      clerk = await withTimeout(currentUser(), 1800);
    } catch {
      clerk = null;
    }

    const email = clerk?.emailAddresses?.[0]?.emailAddress || `${userId}@placeholder.local`;

    return db.user.upsert({
      where: { clerkUserId: userId },
      update: {
        email,
        name: clerk?.fullName ?? null,
        imageUrl: clerk?.imageUrl ?? null,
      },
      create: {
        clerkUserId: userId,
        email,
        name: clerk?.fullName ?? null,
        imageUrl: clerk?.imageUrl ?? null,
        skills: [],
      },
      select: { id: true },
    });
  } catch (error) {
    if (isDatabaseConnectivityError(error)) {
      throw new Error(getDatabaseUnavailableMessage());
    }
    throw error;
  }
}

export async function getResume() {
  const user = await getCurrentUser();
  await ensureResumesTable();

  const rows = await db.$queryRaw`
    SELECT
      id,
      user_id AS "userId",
      content,
      created_at AS "createdAt",
      updated_at AS "updatedAt"
    FROM resumes
    WHERE user_id = ${user.id}
    LIMIT 1;
  `;

  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

export async function saveResume(content = "") {
  const user = await getCurrentUser();
  await ensureResumesTable();

  const safeContent = String(content || "").trim();
  if (!safeContent) {
    throw new Error("Resume content is required");
  }

  const rows = await db.$queryRaw`
    INSERT INTO resumes (id, user_id, content)
    VALUES (${crypto.randomUUID()}, ${user.id}, ${safeContent})
    ON CONFLICT (user_id)
    DO UPDATE SET
      content = EXCLUDED.content,
      updated_at = NOW()
    RETURNING
      id,
      user_id AS "userId",
      content,
      created_at AS "createdAt",
      updated_at AS "updatedAt";
  `;

  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

export async function improveWithAI(data = {}) {
  const current = String(data?.current || "").trim();
  if (!current) throw new Error("Current description is required");

  const type = String(data?.type || "experience");

  const prompt = `
Improve the following ${type} resume bullet/description.
Keep it concise, professional, and achievement-oriented.
Return only the improved text.

Text:
${current}
`;

  try {
    const improved = await generateTextWithGemini(prompt);
    return improved || current;
  } catch (error) {
    console.error("Error improving resume description:", error);
    return current;
  }
}

function formatEntries(entries = [], sectionTitle = "Section") {
  if (!Array.isArray(entries) || entries.length === 0) return "";

  const lines = entries.map((entry) => {
    const title = String(entry?.title || "").trim();
    const org = String(entry?.organization || "").trim();
    const start = String(entry?.startDate || "").trim();
    const end = String(entry?.endDate || "").trim();
    const current = Boolean(entry?.current);
    const description = String(entry?.description || "").trim();
    const period = start
      ? `${start} - ${current ? "Present" : end || "Present"}`
      : "";

    return [
      `### ${title}${org ? ` - ${org}` : ""}`,
      period ? period : null,
      description || null,
    ]
      .filter(Boolean)
      .join("\n\n");
  });

  return `## ${sectionTitle}\n\n${lines.join("\n\n")}`;
}

function buildResumeMarkdownFromData(data = {}) {
  const fullName = String(data?.fullName || "Candidate").trim();
  const contactInfo = data?.contactInfo || {};
  const summary = String(data?.summary || "").trim();
  const skills = String(data?.skills || "").trim();

  const contactParts = [];
  if (contactInfo?.email) contactParts.push(`Email: ${contactInfo.email}`);
  if (contactInfo?.mobile) contactParts.push(`Phone: ${contactInfo.mobile}`);
  if (contactInfo?.linkedin) {
    contactParts.push(`[LinkedIn](${contactInfo.linkedin})`);
  }
  if (contactInfo?.twitter) {
    contactParts.push(`[Twitter](${contactInfo.twitter})`);
  }

  return [
    `# ${fullName}`,
    contactParts.length ? contactParts.join(" | ") : null,
    summary ? `## Professional Summary\n\n${summary}` : null,
    skills ? `## Skills\n\n${skills}` : null,
    formatEntries(data?.experience, "Work Experience"),
    formatEntries(data?.education, "Education"),
    formatEntries(data?.projects, "Projects"),
  ]
    .filter(Boolean)
    .join("\n\n");
}

function hasMeaningfulResumeData(data = {}) {
  const contactInfo = data?.contactInfo || {};
  return Boolean(
    String(data?.fullName || "").trim() ||
      String(data?.summary || "").trim() ||
      String(data?.skills || "").trim() ||
      String(contactInfo?.email || "").trim() ||
      String(contactInfo?.mobile || "").trim() ||
      String(contactInfo?.linkedin || "").trim() ||
      String(contactInfo?.twitter || "").trim() ||
      (Array.isArray(data?.experience) && data.experience.length > 0) ||
      (Array.isArray(data?.education) && data.education.length > 0) ||
      (Array.isArray(data?.projects) && data.projects.length > 0)
  );
}

export async function generateResumeWithAI(data = {}) {
  const baseMarkdown = hasMeaningfulResumeData(data)
    ? buildResumeMarkdownFromData(data)
    : "";
  const targetRole = String(data?.targetRole || "").trim();
  const customPrompt = String(data?.customPrompt || "").trim();
  const previousContent = String(data?.previousContent || "").trim();

  if (!baseMarkdown && !customPrompt && !previousContent) {
    throw new Error("Add resume details or write an AI prompt before generating");
  }

  const prompt = `
Rewrite and improve this resume in clean markdown.
Keep it ATS-friendly, concise, and achievement-focused.
Do not invent fake companies, dates, or claims.
Use the provided details only.
${targetRole ? `Optimize for role: ${targetRole}` : ""}
${customPrompt ? `User instruction: ${customPrompt}` : ""}

${baseMarkdown ? `Resume draft:\n${baseMarkdown}` : ""}
${previousContent ? `Previous resume/version from user:\n${previousContent}` : ""}
`;

  try {
    const generated = await generateTextWithGemini(prompt);
    return generated || previousContent || baseMarkdown;
  } catch (error) {
    console.error("Error generating resume with AI:", error);
    return previousContent || baseMarkdown;
  }
}
