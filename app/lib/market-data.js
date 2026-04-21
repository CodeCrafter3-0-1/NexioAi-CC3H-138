const ADZUNA_BASE_URL = "https://api.adzuna.com/v1/api/jobs";

const REGION_TO_ADZUNA_COUNTRY = {
  US: "us",
  GB: "gb",
  IN: "in",
  CA: "ca",
  AU: "au",
};

const SKILL_KEYWORDS = [
  "javascript",
  "typescript",
  "react",
  "next.js",
  "node.js",
  "python",
  "java",
  "sql",
  "postgresql",
  "mongodb",
  "docker",
  "kubernetes",
  "aws",
  "azure",
  "gcp",
  "terraform",
  "ci/cd",
  "microservices",
  "api",
  "system design",
  "machine learning",
  "llm",
  "data engineering",
  "pytorch",
  "tensorflow",
];

function normalizeTitle(title) {
  return String(title || "")
    .split("|")[0]
    .split("-")[0]
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9+.#/\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function buildRoleSalaryRanges(results = [], region = "US") {
  const buckets = new Map();

  for (const item of results) {
    const min = Number(item?.salary_min);
    const max = Number(item?.salary_max);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max <= 0 || min > max) continue;

    const role = normalizeTitle(item?.title);
    if (!role || role.length < 3) continue;

    if (!buckets.has(role)) {
      buckets.set(role, { role, minValues: [], maxValues: [] });
    }

    const row = buckets.get(role);
    row.minValues.push(min);
    row.maxValues.push(max);
  }

  return Array.from(buckets.values())
    .map((row) => {
      const min = Math.round(Math.min(...row.minValues));
      const max = Math.round(Math.max(...row.maxValues));
      const median = Math.round((min + max) / 2);
      return { role: row.role, min, median, max, location: String(region || "US").toUpperCase() };
    })
    .sort((a, b) => b.median - a.median)
    .slice(0, 6);
}

function toDemandLevel(count30d) {
  if (count30d >= 5000) return "High";
  if (count30d >= 1500) return "Medium";
  return "Low";
}

function toMarketOutlook(momentum) {
  if (!Number.isFinite(momentum)) return "Neutral";
  if (momentum >= 5) return "Positive";
  if (momentum <= -5) return "Negative";
  return "Neutral";
}

function countRoleFrequency(results = []) {
  const freq = new Map();
  for (const item of results) {
    const role = normalizeTitle(item?.title);
    if (!role) continue;
    freq.set(role, (freq.get(role) || 0) + 1);
  }
  return freq;
}

function buildRoleMomentum(monthlyResults = [], weeklyResults = []) {
  const monthlyFreq = countRoleFrequency(monthlyResults);
  const weeklyFreq = countRoleFrequency(weeklyResults);
  const roles = [...new Set([...monthlyFreq.keys(), ...weeklyFreq.keys()])];

  const rows = roles
    .map((role) => {
      const monthly = monthlyFreq.get(role) || 0;
      const weekly = weeklyFreq.get(role) || 0;
      const projectedMonthly = weekly * (30 / 7);
      const velocity = monthly > 0 ? ((projectedMonthly - monthly) / monthly) * 100 : 0;
      return {
        role,
        weeklyCount: weekly,
        monthlyCount: monthly,
        velocity: Math.round(clamp(velocity, -100, 150) * 10) / 10,
      };
    })
    .filter((item) => item.weeklyCount > 0 || item.monthlyCount > 0)
    .sort((a, b) => b.velocity - a.velocity || b.weeklyCount - a.weeklyCount)
    .slice(0, 5);

  return rows;
}

function extractTrendingSkills(results = []) {
  const counter = new Map();

  for (const item of results) {
    const blob = normalizeText(`${item?.title || ""} ${item?.description || ""}`);
    if (!blob) continue;

    for (const keyword of SKILL_KEYWORDS) {
      const normalizedKeyword = normalizeText(keyword);
      if (!normalizedKeyword) continue;
      if (blob.includes(normalizedKeyword)) {
        counter.set(keyword, (counter.get(keyword) || 0) + 1);
      }
    }
  }

  return Array.from(counter.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([skill]) => skill);
}

function buildVerifiedTrends({ monthlyResults = [], weeklyResults = [] }) {
  const roleMomentum = buildRoleMomentum(monthlyResults, weeklyResults);

  const momentumTrends = roleMomentum.slice(0, 3).map((row) => {
    if (row.velocity >= 10) {
      return `${row.role} demand accelerating (${row.velocity}% velocity).`;
    }
    if (row.velocity <= -10) {
      return `${row.role} demand cooling (${row.velocity}% velocity).`;
    }
    return `${row.role} demand stable with steady hiring activity.`;
  });

  return {
    roleMomentum,
    verifiedKeyTrends: momentumTrends,
    verifiedTopSkills: extractTrendingSkills(weeklyResults.length ? weeklyResults : monthlyResults),
  };
}

async function fetchAdzunaSearch({ appId, appKey, what, maxDaysOld, countryCode }) {
  const params = new URLSearchParams({
    app_id: appId,
    app_key: appKey,
    what,
    results_per_page: "50",
    content_type: "application/json",
  });

  if (Number.isFinite(maxDaysOld)) {
    params.set("max_days_old", String(maxDaysOld));
  }

  const url = `${ADZUNA_BASE_URL}/${countryCode}/search/1?${params.toString()}`;
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) return null;
  return response.json();
}

export async function fetchVerifiedMarketInsights({
  skills = [],
  industry = "General",
  region = "US",
  roleSeeds = [],
} = {}) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return null;

  const countryCode = REGION_TO_ADZUNA_COUNTRY[String(region || "US").toUpperCase()] || "us";

  const queryParts = [
    ...skills.slice(0, 3).map((s) => String(s).trim()).filter(Boolean),
    ...roleSeeds.slice(0, 2).map((s) => String(s).trim()).filter(Boolean),
    String(industry || "").trim(),
  ].filter(Boolean);

  const what = queryParts.join(" ");
  if (!what) return null;

  try {
    const [monthlyData, weeklyData, dailyData] = await Promise.all([
      fetchAdzunaSearch({ appId, appKey, what, maxDaysOld: 30, countryCode }),
      fetchAdzunaSearch({ appId, appKey, what, maxDaysOld: 7, countryCode }),
      fetchAdzunaSearch({ appId, appKey, what, maxDaysOld: 1, countryCode }),
    ]);

    if (!monthlyData || !weeklyData) return null;

    const monthlyResults = Array.isArray(monthlyData.results) ? monthlyData.results : [];
    const weeklyResults = Array.isArray(weeklyData.results) ? weeklyData.results : [];
    const dailyResults = Array.isArray(dailyData?.results) ? dailyData.results : [];

    const salaryRanges = buildRoleSalaryRanges(monthlyResults, region);
    if (!salaryRanges.length) return null;

    const monthlyCount = Number(monthlyData.count || 0);
    const weeklyCount = Number(weeklyData.count || 0);
    const dailyCount = Number(dailyData?.count || 0);

    const projectedMonthlyFromWeekly = weeklyCount * (30 / 7);
    const momentum =
      monthlyCount > 0
        ? clamp(((projectedMonthlyFromWeekly - monthlyCount) / monthlyCount) * 100, -25, 25)
        : 0;

    const trendSignals = buildVerifiedTrends({
      monthlyResults,
      weeklyResults,
    });

    return {
      salaryRanges,
      growthRate: Math.round(momentum * 10) / 10,
      demandLevel: toDemandLevel(monthlyCount),
      marketOutlook: toMarketOutlook(momentum),
      hasVerifiedMarketData: true,
      verifiedTopSkills: trendSignals.verifiedTopSkills,
      verifiedKeyTrends: trendSignals.verifiedKeyTrends,
      roleMomentum: trendSignals.roleMomentum,
      marketPulse: {
        last30dCount: monthlyCount,
        last7dCount: weeklyCount,
        last24hCount: dailyCount,
      },
      sourceSummary: `Live verified from Adzuna ${String(region || "US").toUpperCase()} jobs API (${monthlyCount.toLocaleString()} last 30d, ${weeklyCount.toLocaleString()} last 7d, ${dailyCount.toLocaleString()} last 24h).`,
    };
  } catch (error) {
    console.error("Verified market data fetch failed:", error);
    return null;
  }
}
