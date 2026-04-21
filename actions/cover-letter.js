"use server";

import { db } from "@/app/lib/prisma";
import { ensureUserTable } from "@/app/lib/db-init";
import {
  getDatabaseUnavailableMessage,
  isDatabaseConnectivityError,
} from "@/app/lib/db-errors";
import { auth, currentUser } from "@clerk/nextjs/server";
import { generateTextWithGemini } from "@/app/lib/gemini";

let ensureCoverLettersTablePromise = null;

async function ensureCoverLettersTable() {
  if (!ensureCoverLettersTablePromise) {
    ensureCoverLettersTablePromise = (async () => {
      await db.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS cover_letters (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          content TEXT NOT NULL,
          job_description TEXT NOT NULL,
          company_name TEXT NOT NULL,
          job_title TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'completed',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await db.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_cover_letters_user_id_created_at
        ON cover_letters(user_id, created_at DESC);
      `);
    })();
  }

  try {
    await ensureCoverLettersTablePromise;
  } catch (error) {
    ensureCoverLettersTablePromise = null;
    throw error;
  }
}

async function getCurrentUser() {
  const authData = await auth();
  const userId = authData?.userId || (await currentUser())?.id;
  if (!userId) throw new Error("Unauthorized");

  try {
    await ensureUserTable();

    const clerk = await currentUser();
    const email =
      clerk?.emailAddresses?.[0]?.emailAddress ||
      `${userId}@placeholder.local`;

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
      select: {
        id: true,
        skills: true,
      },
    });
  } catch (error) {
    if (isDatabaseConnectivityError(error)) {
      throw new Error(getDatabaseUnavailableMessage());
    }
    throw error;
  }
}

export async function generateCoverLetter(data) {
  const companyName = String(data?.companyName || "").trim();
  const jobTitle = String(data?.jobTitle || "").trim();
  const jobDescription = String(data?.jobDescription || "").trim();
  const whyCompany = String(data?.whyCompany || "").trim();
  const achievements = String(data?.achievements || "").trim();
  const candidateName = String(data?.candidateName || "").trim();

  if (!companyName || !jobTitle || !jobDescription || !whyCompany || !achievements || !candidateName) {
    throw new Error("All cover letter fields are required");
  }

  const user = await getCurrentUser();

  const prompt = `
    Write a professional cover letter for a ${jobTitle} position at ${companyName}.
    
    About the candidate:
    - Name: ${candidateName}
    - Skills: ${(Array.isArray(user.skills) && user.skills.length ? user.skills : ["General software engineering"]).join(", ")}
    - Why this company: ${whyCompany}
    - Measurable achievements: ${achievements}
    
    Job Description:
    ${jobDescription}
    
    Requirements:
    1. Use a professional, enthusiastic tone
    2. Highlight relevant skills and experience
    3. Show understanding of the company's needs
    4. Keep it concise (max 400 words)
    5. Use proper business letter formatting in markdown
    6. Include specific examples of achievements
    7. Relate candidate's background to job requirements
    8. Include a clear "why this company" line specific to ${companyName} using this context: "${whyCompany}"
    9. Include 1-2 measurable outcomes (numbers, impact, or scale) using this context: "${achievements}"
    10. End with a strong, interview-oriented closing call-to-action
    11. Sign off with the candidate name: ${candidateName}
    
    Format the letter in markdown.
  `;

  try {
    await ensureCoverLettersTable();

    let content = await generateTextWithGemini(prompt);
    if (!content) {
      content = `# ${jobTitle} Application - ${companyName}

Dear Hiring Manager,

I am writing to express my interest in the ${jobTitle} position at ${companyName}. My background in software development and problem-solving aligns well with the role requirements.

I am particularly excited about ${companyName} because ${whyCompany}.

From the job description, I understand that this role requires strong technical execution, collaboration, and ownership. I bring practical experience delivering reliable features, improving quality, and working effectively with cross-functional teams.

In my recent work, I delivered measurable outcomes including ${achievements}.

Thank you for your time and consideration. I would welcome the opportunity to discuss in an interview how I can contribute to ${companyName} as a ${jobTitle}.

Sincerely,  
${candidateName}`;
    }

    const id = crypto.randomUUID();

    const createdRows = await db.$queryRaw`
      INSERT INTO cover_letters (
        id,
        user_id,
        content,
        job_description,
        company_name,
        job_title,
        status
      )
      VALUES (
        ${id},
        ${user.id},
        ${content},
        ${jobDescription},
        ${companyName},
        ${jobTitle},
        'completed'
      )
      RETURNING
        id,
        user_id AS "userId",
        content,
        job_description AS "jobDescription",
        company_name AS "companyName",
        job_title AS "jobTitle",
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt";
    `;

    return Array.isArray(createdRows) && createdRows.length ? createdRows[0] : null;
  } catch (error) {
    console.error("Error generating cover letter:", error);
    throw new Error("Could not generate cover letter right now. Please try again.");
  }
}

export async function getCoverLetters() {
  const user = await getCurrentUser();
  await ensureCoverLettersTable();

  const rows = await db.$queryRaw`
    SELECT
      id,
      user_id AS "userId",
      content,
      job_description AS "jobDescription",
      company_name AS "companyName",
      job_title AS "jobTitle",
      status,
      created_at AS "createdAt",
      updated_at AS "updatedAt"
    FROM cover_letters
    WHERE user_id = ${user.id}
    ORDER BY created_at DESC;
  `;

  return Array.isArray(rows) ? rows : [];
}

export async function getCoverLetter(id) {
  if (!id || typeof id !== "string") {
    throw new Error("Invalid cover letter id");
  }

  const user = await getCurrentUser();
  await ensureCoverLettersTable();

  const rows = await db.$queryRaw`
    SELECT
      id,
      user_id AS "userId",
      content,
      job_description AS "jobDescription",
      company_name AS "companyName",
      job_title AS "jobTitle",
      status,
      created_at AS "createdAt",
      updated_at AS "updatedAt"
    FROM cover_letters
    WHERE id = ${id} AND user_id = ${user.id}
    LIMIT 1;
  `;

  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

export async function deleteCoverLetter(id) {
  if (!id || typeof id !== "string") {
    throw new Error("Invalid cover letter id");
  }

  const user = await getCurrentUser();
  await ensureCoverLettersTable();

  const rows = await db.$queryRaw`
    DELETE FROM cover_letters
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING id;
  `;

  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Cover letter not found");
  }

  return { success: true };
}
