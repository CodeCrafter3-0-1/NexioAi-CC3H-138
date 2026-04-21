import { db } from "@/app/lib/prisma";
import { inngest } from "./client";
import { generateTextWithGemini } from "@/app/lib/gemini";

export const helloWorld = inngest.createFunction(
  { id: "hello-world" },
  { event: "test/hello.world" },
  async ({ event, step }) => {
    await step.sleep("wait-a-moment", "1s");
    return { message: `Hello ${event?.data?.email || "there"}!` };
  }
);

export const generateIndustryInsights = inngest.createFunction(
  { id: "generate-industry-insights", name: "Generate Industry Insights" },
  { cron: "0 0 * * 0" },
  async ({ step }) => {
    if (!db?.industryInsight) {
      return { skipped: true, reason: "industryInsight model not available in current schema" };
    }

    const industries = await step.run("fetch-industries", async () => {
      return db.industryInsight.findMany({ select: { industry: true } });
    });

    for (const { industry } of industries) {
      const insights = await step.run(`generate-${industry}-insights`, async () => {
        const prompt = `
Analyze the ${industry} industry and return ONLY JSON with keys:
salaryRanges, growthRate, demandLevel, topSkills, marketOutlook, keyTrends, recommendedSkills.
`;

        const text = (await generateTextWithGemini(prompt)) || "{}";
        const cleaned = text.replace(/```(?:json)?\n?/g, "").trim();
        return JSON.parse(cleaned);
      });

      await step.run(`update-${industry}-insights`, async () => {
        await db.industryInsight.update({
          where: { industry },
          data: {
            ...insights,
            lastUpdated: new Date(),
            nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        });
      });
    }

    return { success: true, total: industries.length };
  }
);
