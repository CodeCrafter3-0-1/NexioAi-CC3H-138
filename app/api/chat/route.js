import { NextResponse } from "next/server";
import { generateTextWithGemini } from "@/app/lib/gemini";

const FALLBACK_REPLY =
  "I can help with resume bullets, interview prep, or cover letters. Tell me your target role and 2-3 skills.";

function getFallbackByIntent(message) {
  const text = String(message || "").toLowerCase();

  if (text.includes("resume")) {
    return "For resume impact, share your role, 1 project, and the measurable result. I will convert it into ATS-ready bullet points.";
  }

  if (text.includes("interview")) {
    return "For interview prep, start with: role, years of experience, and top technologies. I can generate focused practice questions.";
  }

  if (text.includes("cover letter")) {
    return "For a strong cover letter, share the job title, company, and one achievement you want highlighted.";
  }

  return FALLBACK_REPLY;
}

export async function POST(req) {
  try {
    const body = await req.json();
    const message = String(body?.message || "").trim();

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const prompt = `
You are NEXIO AI, a helpful career assistant inside a job-prep platform.
Respond in 3-6 lines, concise and practical.
Focus on resume, interview, career strategy, and cover letters.
If the user asks vague questions, ask one clarifying question.

User message:
${message}
`.trim();

    const aiText = await generateTextWithGemini(prompt);
    const reply = aiText || getFallbackByIntent(message);

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Chat API failed:", error);
    return NextResponse.json({ reply: FALLBACK_REPLY });
  }
}
