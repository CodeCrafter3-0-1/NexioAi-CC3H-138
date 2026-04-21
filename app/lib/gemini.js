import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";

const MODEL_CANDIDATES = [
  "gemini-1.5-flash",
  "gemini-1.5-flash-8b",
  "gemini-1.5-pro",
  "gemini-2.0-flash-exp",
];

const client = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

function isModelAvailabilityError(error) {
  const message = String(error?.message || "").toLowerCase();
  return (
    message.includes("404") ||
    message.includes("not found") ||
    message.includes("not supported for generatecontent") ||
    message.includes("api version")
  );
}

function isQuotaOrRateLimitError(error) {
  const message = String(error?.message || "").toLowerCase();
  return (
    message.includes("429") ||
    message.includes("quota") ||
    message.includes("rate limit") ||
    message.includes("resource_exhausted") ||
    message.includes("too many requests")
  );
}

export async function generateTextWithGemini(prompt) {
  if (!client) return null;

  let lastError = null;

  for (const modelName of MODEL_CANDIDATES) {
    try {
      const model = client.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = result?.response?.text?.();
      if (typeof text === "string" && text.trim()) {
        return text.trim();
      }
    } catch (error) {
      lastError = error;
      if (isModelAvailabilityError(error) || isQuotaOrRateLimitError(error)) {
        continue;
      }
      break;
    }
  }

  if (lastError) {
    console.error("Gemini generation failed for all candidate models:", lastError);
  }

  return null;
}

export async function extractTextWithGeminiVision({ buffer, mimeType, maxChars = 20000 } = {}) {
  if (!buffer || !Buffer.isBuffer(buffer) || !mimeType) return null;

  const data = buffer.toString("base64");
  const prompt = `
Extract all readable text from this resume document.
Rules:
- Return plain text only.
- Preserve line breaks where possible.
- Do not add commentary.
- If text is not readable, return empty text.
`.trim();

  let lastError = null;
  if (client) {
    for (const modelName of MODEL_CANDIDATES) {
      try {
        const model = client.getGenerativeModel({ model: modelName });
        const result = await model.generateContent({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data,
                  },
                },
              ],
            },
          ],
        });

        const text = String(result?.response?.text?.() || "").trim();
        if (text) {
          return text.slice(0, Math.max(1000, Number(maxChars) || 20000));
        }
      } catch (error) {
        lastError = error;
        if (isModelAvailabilityError(error) || isQuotaOrRateLimitError(error)) {
          continue;
        }
        break;
      }
    }
  }

  if (openaiClient) {
    try {
      const result = await openaiClient.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${data}`,
                },
              },
            ],
          },
        ],
        max_tokens: 1800,
      });

      const text = String(result?.choices?.[0]?.message?.content || "").trim();
      if (text) {
        return text.slice(0, Math.max(1000, Number(maxChars) || 20000));
      }
    } catch (error) {
      lastError = error;
      console.error("OpenAI vision OCR fallback failed:", error);
    }
  }

  if (lastError && client) {
    console.error("Gemini vision OCR failed for all candidate models:", lastError);
  }

  return null;
}
