"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/app/lib/prisma";
import { ensureUserTable } from "@/app/lib/db-init";
import { isDatabaseConnectivityError } from "@/app/lib/db-errors";
import { generateTextWithGemini } from "@/app/lib/gemini";
import { fetchVerifiedMarketInsights } from "@/app/lib/market-data";

const SALARY_FLOOR = 25000;
const SALARY_CEILING = 500000;
const MAX_GROWTH_RATE = 30;
const INSIGHTS_STALE_HOURS = 2;

const PROFILES = {
  frontend: {
    keywords: ["react", "next", "javascript", "typescript", "css", "tailwind", "vue", "angular", "ui", "frontend"],
    roles: [
      { role: "Frontend Developer", min: 70000, median: 105000, max: 145000 },
      { role: "React Engineer", min: 85000, median: 120000, max: 160000 },
      { role: "UI Engineer", min: 78000, median: 112000, max: 150000 },
      { role: "Web Performance Engineer", min: 90000, median: 130000, max: 170000 },
      { role: "Design Systems Engineer", min: 95000, median: 138000, max: 180000 },
      { role: "Product Frontend Lead", min: 110000, median: 150000, max: 195000 },
    ],
    trends: ["Composable UI", "Design systems", "Core Web Vitals", "SSR & edge rendering", "Type-safe frontends"],
    recommended: ["Accessibility", "System Design", "Testing", "Performance Optimization", "State Management"],
  },
  backend: {
    keywords: ["node", "java", "spring", "python", "django", "express", "api", "backend", "microservices", "sql"],
    roles: [
      { role: "Backend Developer", min: 80000, median: 118000, max: 155000 },
      { role: "API Engineer", min: 90000, median: 125000, max: 165000 },
      { role: "Microservices Engineer", min: 98000, median: 138000, max: 178000 },
      { role: "Platform Engineer", min: 102000, median: 145000, max: 188000 },
      { role: "Distributed Systems Engineer", min: 115000, median: 160000, max: 205000 },
      { role: "Backend Lead", min: 120000, median: 168000, max: 215000 },
    ],
    trends: ["API security", "Event-driven systems", "gRPC adoption", "Observability", "High-throughput services"],
    recommended: ["System Design", "Caching", "Message Queues", "Database Tuning", "Security Best Practices"],
  },
  data: {
    keywords: ["data", "ml", "ai", "python", "pandas", "numpy", "sql", "tensorflow", "pytorch", "analytics"],
    roles: [
      { role: "Data Analyst", min: 70000, median: 98000, max: 132000 },
      { role: "Data Scientist", min: 92000, median: 135000, max: 180000 },
      { role: "ML Engineer", min: 105000, median: 150000, max: 195000 },
      { role: "Analytics Engineer", min: 95000, median: 140000, max: 182000 },
      { role: "Applied AI Engineer", min: 112000, median: 162000, max: 210000 },
      { role: "AI Solutions Architect", min: 125000, median: 178000, max: 225000 },
    ],
    trends: ["LLM integration", "Data governance", "MLOps", "Real-time analytics", "Synthetic data"],
    recommended: ["Feature Engineering", "Model Evaluation", "Prompt Engineering", "MLOps", "Data Storytelling"],
  },
  devops: {
    keywords: ["devops", "docker", "kubernetes", "aws", "azure", "gcp", "terraform", "ci/cd", "sre", "cloud"],
    roles: [
      { role: "DevOps Engineer", min: 90000, median: 128000, max: 168000 },
      { role: "Cloud Engineer", min: 95000, median: 135000, max: 175000 },
      { role: "SRE", min: 105000, median: 148000, max: 190000 },
      { role: "Infrastructure Engineer", min: 98000, median: 142000, max: 182000 },
      { role: "Platform Reliability Engineer", min: 112000, median: 156000, max: 198000 },
      { role: "DevOps Lead", min: 120000, median: 165000, max: 210000 },
    ],
    trends: ["Platform engineering", "IaC standardization", "FinOps", "Service mesh", "Release automation"],
    recommended: ["Kubernetes", "Observability", "Incident Response", "Cost Optimization", "Security Automation"],
  },
  general: {
    keywords: [],
    roles: [
      { role: "Software Engineer", min: 80000, median: 115000, max: 150000 },
      { role: "Data Scientist", min: 90000, median: 135000, max: 180000 },
      { role: "DevOps Engineer", min: 95000, median: 125000, max: 160000 },
      { role: "Frontend Developer", min: 75000, median: 105000, max: 140000 },
      { role: "Backend Developer", min: 85000, median: 120000, max: 155000 },
      { role: "Project Manager", min: 88000, median: 135000, max: 170000 },
    ],
    trends: ["AI adoption", "Cloud migration", "Automation", "Remote collaboration", "Upskilling"],
    recommended: ["System Design", "Leadership", "Data Analysis", "CI/CD", "Prompt Engineering"],
  },
};

function toTitle(str) {
  return String(str)
    .trim()
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

function normalizeSkills(skills = []) {
  return [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];
}

function inferProfile(skills, industry = "General") {
  const text = `${skills.join(" ")} ${industry}`.toLowerCase();
  const scored = Object.entries(PROFILES).map(([key, value]) => {
    const score = value.keywords.reduce((acc, kw) => (text.includes(kw) ? acc + 1 : acc), 0);
    return { key, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  return best && best.score > 0 ? PROFILES[best.key] : PROFILES.general;
}

function toSkillSet(skills = []) {
  return new Set(
    normalizeSkills(skills).map((skill) => String(skill).toLowerCase())
  );
}

function scoreRoleFit(role, skillSet) {
  const roleText = String(role?.role || "").toLowerCase();
  const signals = Array.from(skillSet).filter(
    (skill) => skill.length > 1 && (roleText.includes(skill) || skill.includes(roleText))
  );
  const salaryWeight = Number(role?.median || 0) >= 140000 ? 8 : Number(role?.median || 0) >= 100000 ? 5 : 2;
  const fitScore = Math.max(35, Math.min(96, signals.length * 14 + salaryWeight + 32));
  return {
    role: role?.role || "Generalist",
    fitScore,
    median: Number(role?.median || 0),
    matchSignals: signals.slice(0, 3),
  };
}

function buildRoleFitScores(skills = [], profile = PROFILES.general, verified = null) {
  const skillSet = toSkillSet(skills);
  const seedRoles =
    Array.isArray(verified?.salaryRanges) && verified.salaryRanges.length
      ? verified.salaryRanges
      : profile.roles;

  return seedRoles
    .map((role) => scoreRoleFit(role, skillSet))
    .sort((a, b) => b.fitScore - a.fitScore)
    .slice(0, 5);
}

function buildOpportunityWindows({ verified, roleFitScores }) {
  const hasVerified = verified?.hasVerifiedMarketData === true;
  const growth = Number(verified?.growthRate || 0);
  const demand = String(verified?.demandLevel || "Low");
  const topRole = roleFitScores?.[0]?.role || "Software Engineer";

  if (hasVerified && demand === "High" && growth >= 5) {
    return [
      { label: "Immediate Window (0-30 days)", action: `Prioritize applications for ${topRole} roles now.` },
      { label: "Momentum Window (30-90 days)", action: "Use weekly portfolio proof updates to improve callback rates." },
      { label: "Compensation Window (90-180 days)", action: "Negotiate using verified demand + salary evidence." },
    ];
  }

  if (hasVerified && demand === "Medium") {
    return [
      { label: "Preparation Window (0-45 days)", action: "Close top skill gaps before mass applications." },
      { label: "Selective Window (45-120 days)", action: "Apply to focused companies where your fit score is highest." },
      { label: "Leverage Window (120-180 days)", action: "Use project outcomes to reposition for higher bands." },
    ];
  }

  return [
    { label: "Foundation Window (0-60 days)", action: "Build 2 strong portfolio proofs aligned to target role." },
    { label: "Signal Window (60-120 days)", action: "Increase visible proof: GitHub, case studies, interview reps." },
    { label: "Transition Window (120-180 days)", action: "Target lateral opportunities and internal referrals." },
  ];
}

function buildRiskAlerts({ hasVerified, growthRate, demandLevel, recommendedSkills = [] }) {
  const alerts = [];

  if (!hasVerified) {
    alerts.push("Live market metrics unavailable. Treat numeric projections as directional only.");
  }

  if (hasVerified && Number(growthRate) <= 0) {
    alerts.push("Posting momentum is flat/negative. Prioritize differentiation and referrals.");
  }

  if (String(demandLevel || "").toLowerCase() === "low") {
    alerts.push("Demand appears low for current query. Consider adjacent role positioning.");
  }

  if (Array.isArray(recommendedSkills) && recommendedSkills.length >= 4) {
    alerts.push("Skill-gap breadth is high. Focus on top 2 skills first to avoid dilution.");
  }

  return alerts.slice(0, 3);
}

function buildActionRoadmap({ topSkills = [], recommendedSkills = [] }) {
  const focusA = recommendedSkills[0] || topSkills[0] || "System Design";
  const focusB = recommendedSkills[1] || topSkills[1] || "Interview Practice";
  const focusC = recommendedSkills[2] || topSkills[2] || "Portfolio";

  return [
    { phase: "Days 1-30", goal: `Depth sprint on ${focusA} with measurable weekly outputs.` },
    { phase: "Days 31-60", goal: `Ship 2 proof artifacts using ${focusA} + ${focusB}.` },
    { phase: "Days 61-90", goal: `Target role-focused interview loops and refine with ${focusC}.` },
  ];
}

function computeConfidenceScore({ hasVerified, topSkills = [], keyTrends = [], recommendedSkills = [] }) {
  const base = hasVerified ? 72 : 52;
  const skillBonus = Math.min(12, topSkills.length * 2);
  const trendBonus = Math.min(8, keyTrends.length);
  const recBonus = Math.min(8, recommendedSkills.length);
  return Math.max(35, Math.min(98, base + skillBonus + trendBonus + recBonus));
}

function buildEstimatedMarketSnapshot(profile = PROFILES.general, skills = []) {
  const skillCount = Array.isArray(skills) ? skills.length : 0;
  const salaryRanges = (Array.isArray(profile?.roles) ? profile.roles : PROFILES.general.roles)
    .slice(0, 6)
    .map((role) => ({
      role: role.role,
      min: Number(role.min || 0),
      median: Number(role.median || 0),
      max: Number(role.max || 0),
      location: "US",
    }));

  const growthRate = Math.round(Math.max(1, Math.min(18, 3 + skillCount * 1.5)) * 10) / 10;
  const demandLevel = skillCount >= 5 ? "High" : skillCount >= 2 ? "Medium" : "Low";
  const marketOutlook = growthRate >= 8 ? "Positive" : growthRate >= 4 ? "Neutral" : "Negative";
  const baseMonthly = Math.max(1200, 900 + skillCount * 550);
  const baseWeekly = Math.round(baseMonthly / 4.2);
  const baseDaily = Math.max(20, Math.round(baseWeekly / 7));

  const roleMomentum = salaryRanges.slice(0, 5).map((row, index) => ({
    role: row.role,
    weeklyCount: Math.max(35, baseWeekly - index * 18),
    monthlyCount: Math.max(180, baseMonthly - index * 75),
    velocity: Math.max(-6, Math.round((growthRate - index * 1.2) * 10) / 10),
  }));

  return {
    salaryRanges,
    growthRate,
    demandLevel,
    marketOutlook,
    marketPulse: {
      last30dCount: baseMonthly,
      last7dCount: baseWeekly,
      last24hCount: baseDaily,
    },
    roleMomentum,
  };
}

function enrichInsights(base, context = {}) {
  const profile = context.profile || PROFILES.general;
  const skills = normalizeSkills(context.skills || []);
  const verifiedLike = {
    salaryRanges: base.salaryRanges,
    growthRate: base.growthRate,
    demandLevel: base.demandLevel,
    hasVerifiedMarketData: base.hasVerifiedMarketData,
  };

  const roleFitScores = buildRoleFitScores(skills, profile, verifiedLike);
  const opportunityWindows = buildOpportunityWindows({
    verified: verifiedLike,
    roleFitScores,
  });
  const riskAlerts = buildRiskAlerts({
    hasVerified: base.hasVerifiedMarketData,
    growthRate: base.growthRate,
    demandLevel: base.demandLevel,
    recommendedSkills: base.recommendedSkills,
  });
  const actionRoadmap = buildActionRoadmap({
    topSkills: base.topSkills,
    recommendedSkills: base.recommendedSkills,
  });
  const confidenceScore = computeConfidenceScore({
    hasVerified: base.hasVerifiedMarketData,
    topSkills: base.topSkills,
    keyTrends: base.keyTrends,
    recommendedSkills: base.recommendedSkills,
  });

  return {
    ...base,
    confidenceScore,
    roleFitScores,
    opportunityWindows,
    riskAlerts,
    actionRoadmap,
  };
}

function buildHeuristicInsights(rawSkills = [], industry = "General", region = "US") {
  const skills = normalizeSkills(rawSkills);
  const profile = inferProfile(skills, industry);
  const estimatedMarket = buildEstimatedMarketSnapshot(profile, skills);

  const topSkills = mergeDistinct(skills.map(toTitle), profile.recommended, 6);

  const existing = new Set(skills.map((s) => s.toLowerCase()));
  const recommendedSkills = profile.recommended.filter((s) => !existing.has(s.toLowerCase())).slice(0, 6);

  return enrichInsights({
    industry: toTitle(industry || "General"),
    region: String(region || "US").toUpperCase(),
    salaryRanges: estimatedMarket.salaryRanges,
    growthRate: estimatedMarket.growthRate,
    demandLevel: estimatedMarket.demandLevel,
    topSkills,
    marketOutlook: estimatedMarket.marketOutlook,
    keyTrends: profile.trends.slice(0, 5),
    recommendedSkills: recommendedSkills.length ? recommendedSkills : profile.recommended.slice(0, 6),
    marketPulse: estimatedMarket.marketPulse,
    roleMomentum: estimatedMarket.roleMomentum,
    hasVerifiedMarketData: false,
    dataQuality: "estimated",
    sourceSummary:
      "Showing estimated market analytics from your current skill profile and role mapping. Connect verified source for live market numbers.",
    lastUpdated: new Date().toISOString(),
    nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  }, { skills, profile });
}

function sanitizeAIResponse(parsed, fallback) {
  return {
    industry: fallback.industry,
    region: fallback.region,
    salaryRanges: fallback.salaryRanges,
    growthRate: fallback.growthRate,
    demandLevel: fallback.demandLevel,
    topSkills: Array.isArray(parsed?.topSkills) && parsed.topSkills.length ? parsed.topSkills.slice(0, 6) : fallback.topSkills,
    marketOutlook: fallback.marketOutlook,
    keyTrends: Array.isArray(parsed?.keyTrends) && parsed.keyTrends.length ? parsed.keyTrends.slice(0, 5) : fallback.keyTrends,
    recommendedSkills:
      Array.isArray(parsed?.recommendedSkills) && parsed.recommendedSkills.length
        ? parsed.recommendedSkills.slice(0, 6)
        : fallback.recommendedSkills,
    dataQuality: "estimated",
    sourceSummary:
      "Showing estimated market analytics from your current skill profile and role mapping. Connect verified source for live market numbers.",
    hasVerifiedMarketData: false,
    lastUpdated: new Date().toISOString(),
    nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

function mergeDistinct(primary = [], secondary = [], limit = 8) {
  const merged = [...primary, ...secondary]
    .map((item) => String(item || "").trim())
    .filter(Boolean);
  return [...new Set(merged)].slice(0, limit);
}

function shouldBackfillLegacyInsights(insights = {}) {
  const noSalaryData =
    !Array.isArray(insights?.salaryRanges) || insights.salaryRanges.length === 0;
  const noDemand =
    String(insights?.demandLevel || "").toLowerCase() === "unavailable";
  const noOutlook =
    String(insights?.marketOutlook || "").toLowerCase() === "unavailable";
  const noGrowth = !Number.isFinite(Number(insights?.growthRate));
  return noSalaryData || noDemand || noOutlook || noGrowth;
}

function upgradeLegacyEstimatedInsights(insights = {}, context = {}) {
  const industry = String(context?.industry || insights?.industry || "General");
  const region = String(context?.region || insights?.region || "US");
  const skills = Array.isArray(context?.skills) ? context.skills : [];
  const heuristic = buildHeuristicInsights(skills, industry, region);

  if (!shouldBackfillLegacyInsights(insights)) {
    return {
      ...insights,
      sourceSummary:
        insights?.hasVerifiedMarketData === true
          ? insights?.sourceSummary
          : insights?.sourceSummary || heuristic.sourceSummary,
    };
  }

  return {
    ...heuristic,
    ...insights,
    industry: heuristic.industry,
    region: heuristic.region,
    salaryRanges:
      Array.isArray(insights?.salaryRanges) && insights.salaryRanges.length > 0
        ? insights.salaryRanges
        : heuristic.salaryRanges,
    growthRate:
      Number.isFinite(Number(insights?.growthRate)) &&
      Number(insights?.growthRate) > 0
        ? Number(insights.growthRate)
        : heuristic.growthRate,
    demandLevel:
      String(insights?.demandLevel || "").toLowerCase() !== "unavailable"
        ? insights.demandLevel
        : heuristic.demandLevel,
    marketOutlook:
      String(insights?.marketOutlook || "").toLowerCase() !== "unavailable"
        ? insights.marketOutlook
        : heuristic.marketOutlook,
    marketPulse:
      insights?.marketPulse && typeof insights.marketPulse === "object"
        ? insights.marketPulse
        : heuristic.marketPulse,
    roleMomentum:
      Array.isArray(insights?.roleMomentum) && insights.roleMomentum.length > 0
        ? insights.roleMomentum
        : heuristic.roleMomentum,
    topSkills: mergeDistinct(insights?.topSkills || [], heuristic.topSkills, 8),
    keyTrends: mergeDistinct(insights?.keyTrends || [], heuristic.keyTrends, 6),
    recommendedSkills: mergeDistinct(
      insights?.recommendedSkills || [],
      heuristic.recommendedSkills,
      8
    ),
    sourceSummary:
      insights?.hasVerifiedMarketData === true
        ? insights?.sourceSummary || heuristic.sourceSummary
        : heuristic.sourceSummary,
    dataQuality:
      insights?.hasVerifiedMarketData === true
        ? insights?.dataQuality || "verified"
        : "estimated",
    hasVerifiedMarketData: insights?.hasVerifiedMarketData === true,
  };
}

function safeParseJSON(text) {
  if (!text) return null;
  const trimmed = String(text).trim();
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) return null;

  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

function isValidSalaryRanges(list) {
  if (!Array.isArray(list) || list.length !== 6) return false;
  return list.every((row) => {
    const min = Number(row?.min);
    const median = Number(row?.median);
    const max = Number(row?.max);
    return (
      typeof row?.role === "string" &&
      row.role.trim().length >= 3 &&
      Number.isFinite(min) &&
      Number.isFinite(median) &&
      Number.isFinite(max) &&
      min >= SALARY_FLOOR &&
      max <= SALARY_CEILING &&
      min <= median &&
      median <= max
    );
  });
}

function isSafeInsightsShape(parsed) {
  if (!parsed || typeof parsed !== "object") return false;

  if (parsed.salaryRanges && !isValidSalaryRanges(parsed.salaryRanges)) return false;

  if (
    parsed.growthRate !== undefined &&
    (!Number.isFinite(Number(parsed.growthRate)) ||
      Number(parsed.growthRate) < 0 ||
      Number(parsed.growthRate) > MAX_GROWTH_RATE)
  ) {
    return false;
  }

  if (parsed.demandLevel !== undefined && !["High", "Medium", "Low"].includes(parsed.demandLevel)) {
    return false;
  }

  if (parsed.marketOutlook !== undefined && !["Positive", "Neutral", "Negative"].includes(parsed.marketOutlook)) {
    return false;
  }

  const listFields = ["topSkills", "keyTrends", "recommendedSkills"];
  for (const field of listFields) {
    if (parsed[field] !== undefined) {
      if (!Array.isArray(parsed[field])) return false;
      if (!parsed[field].every((item) => typeof item === "string" && item.trim().length > 1)) {
        return false;
      }
    }
  }

  return true;
}

function isStale(lastUpdated) {
  if (!lastUpdated) return true;
  const timestamp = new Date(lastUpdated).getTime();
  if (!Number.isFinite(timestamp)) return true;
  return Date.now() - timestamp > INSIGHTS_STALE_HOURS * 60 * 60 * 1000;
}

async function ensureInsightsTable() {
  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS user_market_insights (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      industry TEXT NOT NULL DEFAULT 'General',
      region TEXT NOT NULL DEFAULT 'US',
      insights_json JSONB NOT NULL,
      has_verified_market_data BOOLEAN NOT NULL DEFAULT false,
      data_quality TEXT NOT NULL DEFAULT 'estimated',
      source_summary TEXT,
      last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      next_update TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await db.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_user_market_insights_user_industry_region
    ON user_market_insights(user_id, industry, region);
  `);
}

function normalizeIndustry(value) {
  const input = String(value || "General").trim();
  return input.length ? toTitle(input) : "General";
}

function normalizeRegion(value) {
  const input = String(value || "US").trim().toUpperCase();
  return input.length ? input : "US";
}

function rowToInsights(row) {
  if (!row) return null;
  const payload = row.insightsJson && typeof row.insightsJson === "object" ? row.insightsJson : {};
  return {
    ...payload,
    industry: row.industry || payload.industry || "General",
    region: row.region || payload.region || "US",
    hasVerifiedMarketData: row.hasVerifiedMarketData === true,
    dataQuality: row.dataQuality || payload.dataQuality || "estimated",
    sourceSummary: row.sourceSummary || payload.sourceSummary || "",
    lastUpdated: row.lastUpdated ? new Date(row.lastUpdated).toISOString() : payload.lastUpdated,
    nextUpdate: row.nextUpdate ? new Date(row.nextUpdate).toISOString() : payload.nextUpdate,
  };
}

async function getCachedInsights({ userId, industry, region }) {
  const rows = await db.$queryRaw`
    SELECT
      id,
      user_id AS "userId",
      industry,
      region,
      insights_json AS "insightsJson",
      has_verified_market_data AS "hasVerifiedMarketData",
      data_quality AS "dataQuality",
      source_summary AS "sourceSummary",
      last_updated AS "lastUpdated",
      next_update AS "nextUpdate"
    FROM user_market_insights
    WHERE user_id = ${userId}
      AND industry = ${industry}
      AND region = ${region}
    LIMIT 1;
  `;

  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

async function upsertInsights({ userId, industry, region, insights }) {
  const hasVerified = insights?.hasVerifiedMarketData === true;
  const dataQuality = String(insights?.dataQuality || (hasVerified ? "verified" : "estimated"));
  const sourceSummary = String(insights?.sourceSummary || "");
  const lastUpdated = insights?.lastUpdated ? new Date(insights.lastUpdated) : new Date();
  const nextUpdate = insights?.nextUpdate ? new Date(insights.nextUpdate) : new Date(Date.now() + 24 * 60 * 60 * 1000);

  await db.$queryRaw`
    INSERT INTO user_market_insights (
      id,
      user_id,
      industry,
      region,
      insights_json,
      has_verified_market_data,
      data_quality,
      source_summary,
      last_updated,
      next_update,
      updated_at
    )
    VALUES (
      ${crypto.randomUUID()},
      ${userId},
      ${industry},
      ${region},
      ${JSON.stringify(insights)}::jsonb,
      ${hasVerified},
      ${dataQuality},
      ${sourceSummary},
      ${lastUpdated},
      ${nextUpdate},
      NOW()
    )
    ON CONFLICT (user_id, industry, region)
    DO UPDATE SET
      insights_json = EXCLUDED.insights_json,
      has_verified_market_data = EXCLUDED.has_verified_market_data,
      data_quality = EXCLUDED.data_quality,
      source_summary = EXCLUDED.source_summary,
      last_updated = EXCLUDED.last_updated,
      next_update = EXCLUDED.next_update,
      updated_at = NOW();
  `;
}

async function getOrCreateInsightUser(clerkUserId) {
  const existing = await db.user.findUnique({
    where: { clerkUserId },
    select: { id: true, skills: true },
  });
  if (existing) return existing;

  const clerk = await currentUser();
  const email = clerk?.emailAddresses?.[0]?.emailAddress || `${clerkUserId}@placeholder.local`;

  return db.user.create({
    data: {
      clerkUserId,
      email,
      name: clerk?.fullName ?? null,
      imageUrl: clerk?.imageUrl ?? null,
      skills: [],
    },
    select: { id: true, skills: true },
  });
}

export async function generateAIInsights(input = {}) {
  const { skills = [], industry = "General", region = "US" } = input;
  const fallback = buildHeuristicInsights(skills, industry, region);
  const profile = inferProfile(normalizeSkills(skills), industry);

  const verified = await fetchVerifiedMarketInsights({
    skills: normalizeSkills(skills),
    industry,
    region,
    roleSeeds: profile.roles.map((r) => r.role),
  });

  try {
    const prompt = `
You are a market analyst. Return ONLY JSON:
{
  "topSkills":["string"],
  "keyTrends":["string"],
  "recommendedSkills":["string"]
}

Tailor strongly to these skills: ${JSON.stringify(skills)}
Industry context: ${industry}
Region context: ${region}
Provide exactly 6 top skills, 5 trends, 6 recommended skills.
Do not include salary, growth, demand level, or outlook.
`;

    const text = await generateTextWithGemini(prompt);
    if (!text) {
      const mergedTopSkills = mergeDistinct(
        verified?.verifiedTopSkills || [],
        fallback.topSkills,
        8
      );
      const mergedTrends = mergeDistinct(
        verified?.verifiedKeyTrends || [],
        fallback.keyTrends,
        6
      );

      return enrichInsights({
        ...fallback,
        ...(verified || {}),
        topSkills: mergedTopSkills,
        keyTrends: mergedTrends,
        dataQuality: verified?.hasVerifiedMarketData ? "mixed" : "estimated",
        sourceSummary:
          verified?.sourceSummary ||
          "Showing estimated market analytics from your current skill profile and role mapping. Connect verified source for live market numbers.",
        hasVerifiedMarketData: verified?.hasVerifiedMarketData === true,
      }, { skills, profile });
    }

    const cleaned = text.replace(/```(?:json)?\n?/g, "").trim();
    const parsed = safeParseJSON(cleaned);
    if (!isSafeInsightsShape(parsed)) {
      const mergedTopSkills = mergeDistinct(
        verified?.verifiedTopSkills || [],
        fallback.topSkills,
        8
      );
      const mergedTrends = mergeDistinct(
        verified?.verifiedKeyTrends || [],
        fallback.keyTrends,
        6
      );

      return enrichInsights({
        ...fallback,
        ...(verified || {}),
        topSkills: mergedTopSkills,
        keyTrends: mergedTrends,
        dataQuality: verified?.hasVerifiedMarketData ? "mixed" : "estimated",
        sourceSummary:
          verified?.sourceSummary ||
          "Showing estimated market analytics from your current skill profile and role mapping. Connect verified source for live market numbers.",
        hasVerifiedMarketData: verified?.hasVerifiedMarketData === true,
      }, { skills, profile });
    }

    const aiOnly = sanitizeAIResponse(parsed, fallback);
    const mergedTopSkills = mergeDistinct(
      verified?.verifiedTopSkills || [],
      aiOnly.topSkills,
      8
    );
    const mergedTrends = mergeDistinct(
      verified?.verifiedKeyTrends || [],
      aiOnly.keyTrends,
      6
    );

    return enrichInsights({
      ...aiOnly,
      ...(verified || {}),
      topSkills: mergedTopSkills,
      keyTrends: mergedTrends,
      dataQuality: verified?.hasVerifiedMarketData ? "mixed" : "estimated",
      sourceSummary:
        verified?.sourceSummary ||
        "Showing estimated market analytics from your current skill profile and role mapping. Connect verified source for live market numbers.",
      hasVerifiedMarketData: verified?.hasVerifiedMarketData === true,
    }, { skills, profile });
  } catch {
    const mergedTopSkills = mergeDistinct(
      verified?.verifiedTopSkills || [],
      fallback.topSkills,
      8
    );
    const mergedTrends = mergeDistinct(
      verified?.verifiedKeyTrends || [],
      fallback.keyTrends,
      6
    );

    return enrichInsights({
      ...fallback,
      ...(verified || {}),
      topSkills: mergedTopSkills,
      keyTrends: mergedTrends,
      dataQuality: verified?.hasVerifiedMarketData ? "mixed" : "estimated",
      sourceSummary:
        verified?.sourceSummary ||
        "Showing estimated market analytics from your current skill profile and role mapping. Connect verified source for live market numbers.",
      hasVerifiedMarketData: verified?.hasVerifiedMarketData === true,
    }, { skills, profile });
  }
}

export async function getIndustryInsights(input = {}) {
  const industry = normalizeIndustry(input?.industry);
  const region = normalizeRegion(input?.region);
  const forceRefresh = input?.forceRefresh === true;

  const { userId } = await auth();
  if (!userId) {
    return buildHeuristicInsights([], industry, region);
  }

  let user = null;
  let skills = [];
  let resolvedUserId = null;
  let cachedRow = null;

  try {
    await ensureUserTable();
    await ensureInsightsTable();

    user = await getOrCreateInsightUser(userId);
    skills = Array.isArray(user?.skills) ? user.skills : [];
    resolvedUserId = user.id;
    cachedRow = await getCachedInsights({ userId: resolvedUserId, industry, region });
  } catch (error) {
    if (isDatabaseConnectivityError(error)) {
      return buildHeuristicInsights([], industry, region);
    }
    throw error;
  }

  if (!forceRefresh && cachedRow && !isStale(cachedRow.lastUpdated)) {
    const cached = upgradeLegacyEstimatedInsights(rowToInsights(cachedRow), {
      skills,
      industry,
      region,
    });
    if (cached) return cached;
  }

  try {
    const fresh = await generateAIInsights({ skills, industry, region });
    await upsertInsights({ userId: resolvedUserId, industry, region, insights: fresh });
    return fresh;
  } catch (error) {
    if (cachedRow) {
      const fallback = upgradeLegacyEstimatedInsights(rowToInsights(cachedRow), {
        skills,
        industry,
        region,
      });
      if (fallback) return fallback;
    }

    return buildHeuristicInsights(skills, industry, region);
  }
}
