"use server";

import { db } from "@/app/lib/prisma";
import { ensureUserTable } from "@/app/lib/db-init";
import { auth, currentUser } from "@clerk/nextjs/server";

let ensureTablePromise = null;

const QUIZ_PROVIDER = "quizapi";
const QUIZ_API_URL = process.env.INTERVIEW_QUIZ_API_URL || "https://quizapi.io/api/v1/questions";
const QUIZ_API_KEY = process.env.INTERVIEW_QUIZ_API_KEY || "";
const QUIZ_SIZE = 10;
const QUIZ_TIMEOUT_MS = 12000;
const QUIZ_RETRIES = 2;
const QUIZ_BACKOFF_MS = 450;
const QUIZ_CACHE_MAX_AGE_MS = 20 * 60 * 1000;
const QUIZ_VERSION = "v2.0";

const DIFFICULTY_PLAN = [
  { difficulty: "easy", count: 3 },
  { difficulty: "medium", count: 4 },
  { difficulty: "hard", count: 3 },
];

const DEFAULT_TAGS = ["code", "linux", "sql", "devops", "docker"];
const quizCache = new Map();

const SKILL_TAG_MAP = {
  javascript: "javascript",
  typescript: "typescript",
  react: "react",
  "next.js": "nextjs",
  nextjs: "nextjs",
  node: "nodejs",
  nodejs: "nodejs",
  express: "nodejs",
  html: "html",
  css: "css",
  python: "python",
  java: "java",
  php: "php",
  go: "go",
  golang: "go",
  csharp: "csharp",
  "c#": "csharp",
  sql: "sql",
  mysql: "sql",
  postgresql: "sql",
  postgres: "sql",
  mongodb: "mongodb",
  docker: "docker",
  kubernetes: "kubernetes",
  linux: "linux",
  devops: "devops",
  git: "code",
  api: "code",
  backend: "code",
  frontend: "react",
  aws: "cloud",
  azure: "cloud",
  gcp: "cloud",
  cloud: "cloud",
};

function makeAppError(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

function logInterviewEvent(event, payload = {}) {
  try {
    console.info(
      JSON.stringify({
        scope: "interview-prep",
        event,
        timestamp: new Date().toISOString(),
        ...payload,
      })
    );
  } catch {
    // Do not break user flow for logging failures.
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toInteger(value, fallback = 0) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.round(parsed));
}

function shuffleArray(values = []) {
  const arr = [...values];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function decodeHtml(text) {
  return String(text || "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function normalizeSkill(skill) {
  return String(skill || "").trim().toLowerCase();
}

function normalizeDifficulty(input = "") {
  const value = String(input || "").trim().toLowerCase();
  if (value === "easy" || value === "medium" || value === "hard") return value;
  return "medium";
}

function getSkillsTags(skills = []) {
  const mapped = new Set();

  for (const rawSkill of skills) {
    const skill = normalizeSkill(rawSkill);
    if (!skill) continue;

    if (SKILL_TAG_MAP[skill]) {
      mapped.add(SKILL_TAG_MAP[skill]);
      continue;
    }

    for (const [keyword, mappedTag] of Object.entries(SKILL_TAG_MAP)) {
      if (skill.includes(keyword)) {
        mapped.add(mappedTag);
        break;
      }
    }
  }

  return [...mapped];
}

function buildRequestedTags(skills = []) {
  const skillTags = getSkillsTags(skills);
  const tags = [...new Set([...skillTags, ...DEFAULT_TAGS])];
  return tags.slice(0, 5);
}

function getCacheKey(tags = []) {
  return tags.length ? tags.join("|") : "default";
}

function readQuizCache(cacheKey) {
  const cached = quizCache.get(cacheKey);
  if (!cached) return null;

  const ageMs = Date.now() - cached.createdAt;
  if (ageMs > QUIZ_CACHE_MAX_AGE_MS) {
    quizCache.delete(cacheKey);
    return null;
  }

  return cached;
}

function writeQuizCache(cacheKey, questions = [], meta = {}) {
  quizCache.set(cacheKey, {
    createdAt: Date.now(),
    questions,
    meta,
  });
}

async function fetchWithRetry(url, options, config = {}) {
  const retries = toInteger(config.retries, QUIZ_RETRIES);
  const timeoutMs = toInteger(config.timeoutMs, QUIZ_TIMEOUT_MS);
  const backoffMs = toInteger(config.backoffMs, QUIZ_BACKOFF_MS);

  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.ok) return response;

      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        const text = await response.text();
        throw makeAppError(
          "INTERVIEW_API_BAD_REQUEST",
          "Interview API rejected the request.",
          { status: response.status, body: text.slice(0, 220) }
        );
      }

      const text = await response.text();
      throw makeAppError(
        "INTERVIEW_API_RESPONSE_ERROR",
        "Interview API returned a non-success status.",
        { status: response.status, body: text.slice(0, 220), attempt }
      );
    } catch (error) {
      clearTimeout(timeout);
      lastError = error;
      if (attempt < retries) {
        await sleep(backoffMs * (attempt + 1));
      }
    }
  }

  throw lastError || makeAppError("INTERVIEW_API_UNKNOWN", "Interview API request failed.");
}

function normalizeQuestion(raw, fallbackTag = "General") {
  if (!raw || typeof raw !== "object") return null;

  const question = decodeHtml(raw.question).trim();
  if (!question) return null;

  const answers = raw.answers || {};
  const correctness = raw.correct_answers || {};

  const optionPairs = Object.entries(answers)
    .map(([key, value]) => [key, decodeHtml(value).trim()])
    .filter(([, value]) => value.length > 0);

  if (optionPairs.length < 2) return null;

  const correctKeyWithSuffix = Object.entries(correctness).find(
    ([, value]) => String(value || "").toLowerCase() === "true"
  )?.[0];
  const correctKey = correctKeyWithSuffix
    ? correctKeyWithSuffix.replace(/_correct$/, "")
    : null;

  const correctAnswer = correctKey ? decodeHtml(answers[correctKey]).trim() : "";
  if (!correctAnswer) return null;

  const options = [...new Set(optionPairs.map(([, value]) => value))];
  if (!options.includes(correctAnswer)) options.push(correctAnswer);
  if (options.length < 2) return null;

  const tags = Array.isArray(raw.tags)
    ? raw.tags.map((tag) => String(tag?.name || "").trim()).filter(Boolean)
    : [];

  const topic = tags[0] || fallbackTag || "General";

  return {
    questionId: raw.id || null,
    question,
    options: shuffleArray(options).slice(0, 6),
    correctAnswer,
    explanation:
      decodeHtml(raw.description).trim() ||
      `Review ${topic} fundamentals and retry similar questions.`,
    topic,
    tags,
    difficulty: normalizeDifficulty(raw.difficulty),
    source: QUIZ_PROVIDER,
  };
}

async function fetchQuizApiBatch({ tag = "", difficulty = "medium", limit = 8 }) {
  if (!QUIZ_API_KEY) {
    throw makeAppError(
      "INTERVIEW_API_KEY_MISSING",
      "Interview API key is missing. Set INTERVIEW_QUIZ_API_KEY in your environment."
    );
  }

  const params = new URLSearchParams({
    limit: String(limit),
    difficulty: normalizeDifficulty(difficulty),
    include_answers: "true",
  });

  if (tag) params.set("tags", tag);

  const response = await fetchWithRetry(
    `${QUIZ_API_URL}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${QUIZ_API_KEY}`,
        "X-Api-Key": QUIZ_API_KEY,
      },
      cache: "no-store",
    },
    {
      retries: QUIZ_RETRIES,
      timeoutMs: QUIZ_TIMEOUT_MS,
      backoffMs: QUIZ_BACKOFF_MS,
    }
  );

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw makeAppError("INTERVIEW_API_BAD_PAYLOAD", "Interview API response shape is invalid.");
  }

  return data.map((item) => normalizeQuestion(item, tag)).filter(Boolean);
}

function dedupeQuestions(questions = []) {
  const seen = new Set();
  const unique = [];

  for (const question of questions) {
    const idPart = question.questionId ? `id:${question.questionId}` : "";
    const textPart = String(question.question || "").toLowerCase().trim();
    const key = `${idPart}|${textPart}`;
    if (!textPart || seen.has(key)) continue;
    seen.add(key);
    unique.push(question);
  }

  return unique;
}

function selectQuestionsWithDifficultyPlan(questions = []) {
  const pool = dedupeQuestions(questions);
  const byDifficulty = {
    easy: pool.filter((q) => normalizeDifficulty(q.difficulty) === "easy"),
    medium: pool.filter((q) => normalizeDifficulty(q.difficulty) === "medium"),
    hard: pool.filter((q) => normalizeDifficulty(q.difficulty) === "hard"),
  };

  const selected = [];

  for (const plan of DIFFICULTY_PLAN) {
    const bucket = shuffleArray(byDifficulty[plan.difficulty] || []);
    selected.push(...bucket.slice(0, plan.count));
  }

  if (selected.length < QUIZ_SIZE) {
    const selectedKeys = new Set(
      selected.map((q) => `${q.questionId || ""}|${String(q.question).toLowerCase()}`)
    );
    const remaining = shuffleArray(pool).filter((q) => {
      const key = `${q.questionId || ""}|${String(q.question).toLowerCase()}`;
      return !selectedKeys.has(key);
    });
    selected.push(...remaining.slice(0, QUIZ_SIZE - selected.length));
  }

  return shuffleArray(dedupeQuestions(selected)).slice(0, QUIZ_SIZE);
}

function buildGenerationJobs(tags = []) {
  const effectiveTags = tags.length ? tags.slice(0, 3) : ["code"];
  const jobs = [];

  for (const difficulty of DIFFICULTY_PLAN.map((x) => x.difficulty)) {
    for (const tag of effectiveTags) {
      jobs.push({
        tag,
        difficulty,
        limit: 8,
      });
    }
  }

  return jobs;
}

function summarizeFailures(settled = []) {
  return settled
    .filter((result) => result.status === "rejected")
    .map((result) => String(result.reason?.code || result.reason?.message || "unknown_error"))
    .slice(0, 5);
}

function buildImprovementTip(wrongAnswers = []) {
  if (!wrongAnswers.length) {
    return "Strong attempt. Keep practicing mixed-difficulty sets to maintain consistency.";
  }

  const topicCounts = wrongAnswers.reduce((acc, item) => {
    const topic = String(item.topic || "core concepts");
    acc[topic] = (acc[topic] || 0) + 1;
    return acc;
  }, {});

  const topTopics = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([topic]) => topic);

  if (!topTopics.length) {
    return "Focus on fundamentals from your incorrect answers and retake another timed quiz.";
  }

  return `Focus next on ${topTopics.join(" and ")}. Practice 15-20 minutes daily, then attempt another mixed quiz.`;
}

function buildEmergencyQuiz(tags = []) {
  const tagLabel = tags[0] || "software engineering";
  const base = [
    {
      topic: tagLabel,
      difficulty: "easy",
      question: "What is the primary purpose of version control in a team project?",
      options: ["Track changes and collaborate safely", "Replace testing", "Increase CPU speed", "Avoid code reviews"],
      correctAnswer: "Track changes and collaborate safely",
      explanation: "Version control keeps history, supports collaboration, and enables safe rollback.",
    },
    {
      topic: tagLabel,
      difficulty: "easy",
      question: "Which HTTP method is generally idempotent?",
      options: ["GET", "POST", "PATCH", "CONNECT"],
      correctAnswer: "GET",
      explanation: "Idempotent methods can be repeated without changing server state further.",
    },
    {
      topic: tagLabel,
      difficulty: "easy",
      question: "What does a unit test validate?",
      options: ["A small isolated behavior", "Whole infrastructure", "Network throughput only", "UI colors only"],
      correctAnswer: "A small isolated behavior",
      explanation: "Unit tests validate small isolated logic for faster defect detection.",
    },
    {
      topic: tagLabel,
      difficulty: "medium",
      question: "What is the best first step in performance optimization?",
      options: ["Measure and profile", "Rewrite entire module", "Disable logging", "Increase retries blindly"],
      correctAnswer: "Measure and profile",
      explanation: "Profiling finds real bottlenecks before making risky changes.",
    },
    {
      topic: tagLabel,
      difficulty: "medium",
      question: "Why is input validation critical in APIs?",
      options: ["Prevents invalid data and common security issues", "Makes deployment faster only", "Eliminates all bugs", "Removes need for auth"],
      correctAnswer: "Prevents invalid data and common security issues",
      explanation: "Validation reduces attack surface and protects data quality.",
    },
    {
      topic: tagLabel,
      difficulty: "medium",
      question: "What is a strong caching strategy for hot reads?",
      options: ["Cache frequently accessed immutable or slow-to-compute data", "Cache everything forever", "Never cache any endpoint", "Cache only errors"],
      correctAnswer: "Cache frequently accessed immutable or slow-to-compute data",
      explanation: "Targeted caching reduces latency and load without stale-data chaos.",
    },
    {
      topic: tagLabel,
      difficulty: "hard",
      question: "What is the tradeoff of eventual consistency in distributed systems?",
      options: ["Higher availability with temporary stale reads", "Guaranteed instant consistency globally", "No network partition impact", "No replication delay"],
      correctAnswer: "Higher availability with temporary stale reads",
      explanation: "Eventual consistency tolerates partitions but allows temporary divergence.",
    },
    {
      topic: tagLabel,
      difficulty: "hard",
      question: "Why monitor P95/P99 latency instead of only average latency?",
      options: ["Tail latencies better represent real user pain", "Averages are always enough", "Percentiles reduce traffic", "Percentiles disable timeouts"],
      correctAnswer: "Tail latencies better represent real user pain",
      explanation: "High percentiles expose outliers that averages hide.",
    },
    {
      topic: tagLabel,
      difficulty: "hard",
      question: "Which design helps horizontal scaling most?",
      options: ["Stateless services with externalized state", "Tight local session memory only", "Single giant process", "Manual deployment without autoscaling"],
      correctAnswer: "Stateless services with externalized state",
      explanation: "Stateless services are easier to replicate and distribute.",
    },
    {
      topic: tagLabel,
      difficulty: "medium",
      question: "What should be included in an incident postmortem?",
      options: ["Timeline, root cause, impact, corrective actions", "Only who made mistake", "Only logs dump", "Only final fix commit"],
      correctAnswer: "Timeline, root cause, impact, corrective actions",
      explanation: "A blameless postmortem focuses on learning and prevention.",
    },
  ];

  return shuffleArray(base).map((q, idx) => ({
    questionId: `fallback-${idx + 1}`,
    source: "fallback",
    tags,
    ...q,
  }));
}

async function ensureAssessmentTable() {
  if (!ensureTablePromise) {
    ensureTablePromise = (async () => {
      await db.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS interview_assessments (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          quiz_score DOUBLE PRECISION NOT NULL,
          questions JSONB NOT NULL,
          category TEXT NOT NULL,
          improvement_tip TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await db.$executeRawUnsafe(`
        ALTER TABLE interview_assessments
        ADD COLUMN IF NOT EXISTS attempt_no INTEGER NOT NULL DEFAULT 1,
        ADD COLUMN IF NOT EXISTS duration_sec INTEGER,
        ADD COLUMN IF NOT EXISTS source_provider TEXT,
        ADD COLUMN IF NOT EXISTS generation_meta JSONB,
        ADD COLUMN IF NOT EXISTS quiz_version TEXT,
        ADD COLUMN IF NOT EXISTS client_context JSONB;
      `);

      await db.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_interview_assessments_user_id_created_at
        ON interview_assessments(user_id, created_at DESC);
      `);

      await db.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_interview_assessments_user_id_attempt_no
        ON interview_assessments(user_id, attempt_no DESC);
      `);
    })();
  }

  try {
    await ensureTablePromise;
  } catch (error) {
    ensureTablePromise = null;
    throw error;
  }
}

async function getOrCreateUserByClerkId(clerkUserId) {
  await ensureUserTable();

  const existing = await db.user.findUnique({
    where: { clerkUserId },
    select: { id: true, skills: true, name: true },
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
    select: { id: true, skills: true, name: true },
  });
}

async function resolveClerkUserId() {
  const authData = await auth();
  if (authData?.userId) return authData.userId;

  const clerk = await currentUser();
  return clerk?.id ?? null;
}

async function getCurrentUser(options = { required: true }) {
  try {
    const userId = await resolveClerkUserId();
    if (!userId) {
      if (options.required) throw new Error("Unauthorized");
      return null;
    }

    return getOrCreateUserByClerkId(userId);
  } catch (error) {
    if (options.required) throw error;
    return null;
  }
}

export async function generateQuiz() {
  const user = await getCurrentUser({ required: false });
  const skills = Array.isArray(user?.skills) ? user.skills.filter(Boolean) : [];
  const requestedTags = buildRequestedTags(skills);
  const cacheKey = getCacheKey(requestedTags);
  const startedAt = Date.now();

  try {
    if (!QUIZ_API_KEY) {
      throw makeAppError(
        "INTERVIEW_API_KEY_MISSING",
        "Interview API key is missing. Set INTERVIEW_QUIZ_API_KEY in your environment."
      );
    }

    const jobs = buildGenerationJobs(requestedTags);
    const settled = await Promise.allSettled(
      jobs.map((job) =>
        fetchQuizApiBatch({
          tag: job.tag,
          difficulty: job.difficulty,
          limit: job.limit,
        })
      )
    );

    const fulfilled = settled.filter((result) => result.status === "fulfilled");
    const failures = summarizeFailures(settled);
    const collected = fulfilled.flatMap((result) => result.value);

    let finalQuestions = selectQuestionsWithDifficultyPlan(collected);

    if (finalQuestions.length < QUIZ_SIZE) {
      const fallbackSettled = await Promise.allSettled(
        DIFFICULTY_PLAN.map((plan) =>
          fetchQuizApiBatch({
            tag: "",
            difficulty: plan.difficulty,
            limit: 10,
          })
        )
      );
      const fallbackCollected = fallbackSettled
        .filter((result) => result.status === "fulfilled")
        .flatMap((result) => result.value);
      finalQuestions = selectQuestionsWithDifficultyPlan([...finalQuestions, ...fallbackCollected]);
    }

    if (finalQuestions.length < QUIZ_SIZE) {
      const cached = readQuizCache(cacheKey);
      if (cached?.questions?.length >= QUIZ_SIZE) {
        const elapsedMs = Date.now() - startedAt;
        logInterviewEvent("quiz_generation_cache_fallback", {
          userId: user?.id || null,
          requestedTags,
          failures,
          elapsedMs,
        });
        return {
          questions: cached.questions,
          meta: {
            ...cached.meta,
            degraded: true,
            fallback: "cache",
            failures,
            elapsedMs,
          },
        };
      }

      throw makeAppError(
        "INTERVIEW_INSUFFICIENT_QUESTIONS",
        "Interview API returned too few valid questions."
      );
    }

    const elapsedMs = Date.now() - startedAt;
    const meta = {
      provider: QUIZ_PROVIDER,
      version: QUIZ_VERSION,
      requestedTags,
      degraded: false,
      fallback: null,
      failures,
      elapsedMs,
    };

    writeQuizCache(cacheKey, finalQuestions, meta);

    logInterviewEvent("quiz_generation_success", {
      userId: user?.id || null,
      requestedTags,
      totalQuestions: finalQuestions.length,
      failuresCount: failures.length,
      elapsedMs,
    });

    return {
      questions: finalQuestions,
      meta,
    };
  } catch (error) {
    logInterviewEvent("quiz_generation_failed", {
      userId: user?.id || null,
      requestedTags,
      errorCode: error?.code || null,
      errorMessage: error?.message || "Unknown error",
    });

    const fallbackQuestions = buildEmergencyQuiz(requestedTags);
    return {
      questions: fallbackQuestions,
      meta: {
        provider: "fallback",
        version: QUIZ_VERSION,
        requestedTags,
        degraded: true,
        fallback: "offline_bank",
        failures: [String(error?.code || error?.message || "unknown_error")],
        elapsedMs: Date.now() - startedAt,
      },
    };
  }
}

function normalizeSavePayload(payloadOrQuestions, maybeAnswers, maybeScore, maybeMeta) {
  if (
    payloadOrQuestions &&
    typeof payloadOrQuestions === "object" &&
    !Array.isArray(payloadOrQuestions)
  ) {
    return {
      questions: Array.isArray(payloadOrQuestions.questions) ? payloadOrQuestions.questions : [],
      answers: Array.isArray(payloadOrQuestions.answers) ? payloadOrQuestions.answers : [],
      score: Number(payloadOrQuestions.score) || 0,
      quizMeta:
        payloadOrQuestions.quizMeta && typeof payloadOrQuestions.quizMeta === "object"
          ? payloadOrQuestions.quizMeta
          : {},
      clientContext:
        payloadOrQuestions.clientContext && typeof payloadOrQuestions.clientContext === "object"
          ? payloadOrQuestions.clientContext
          : {},
    };
  }

  return {
    questions: Array.isArray(payloadOrQuestions) ? payloadOrQuestions : [],
    answers: Array.isArray(maybeAnswers) ? maybeAnswers : [],
    score: Number(maybeScore) || 0,
    quizMeta: maybeMeta && typeof maybeMeta === "object" ? maybeMeta : {},
    clientContext: {},
  };
}

async function getNextAttemptNo(userId) {
  const rows = await db.$queryRaw`
    SELECT COALESCE(MAX(attempt_no), 0) + 1 AS "nextAttemptNo"
    FROM interview_assessments
    WHERE user_id = ${userId};
  `;

  if (!Array.isArray(rows) || rows.length === 0) return 1;
  return toInteger(rows[0]?.nextAttemptNo, 1);
}

export async function saveQuizResult(payloadOrQuestions, maybeAnswers, maybeScore, maybeMeta) {
  const user = await getCurrentUser({ required: false });
  const normalized = normalizeSavePayload(
    payloadOrQuestions,
    maybeAnswers,
    maybeScore,
    maybeMeta
  );

  const safeQuestions = normalized.questions;
  const safeAnswers = normalized.answers;
  const quizMeta = normalized.quizMeta;
  const clientContext = normalized.clientContext;
  const durationSec = toInteger(clientContext.durationSec, null);

  const questionResults = safeQuestions.map((q, index) => ({
    questionId: q.questionId ?? null,
    question: q.question,
    answer: q.correctAnswer,
    userAnswer: safeAnswers[index] ?? null,
    isCorrect: q.correctAnswer === safeAnswers[index],
    explanation: q.explanation,
    topic: q.topic || "General",
    difficulty: normalizeDifficulty(q.difficulty),
    tags: Array.isArray(q.tags) ? q.tags : [],
    source: q.source || QUIZ_PROVIDER,
  }));

  const wrongAnswers = questionResults.filter((q) => !q.isCorrect);
  const improvementTip = buildImprovementTip(wrongAnswers);

  const fallbackAssessment = {
    id: crypto.randomUUID(),
    userId: user?.id ?? "local-user",
    attemptNo: 1,
    quizScore: Number(normalized.score) || 0,
    questions: questionResults,
    category: "API Technical Quiz",
    improvementTip,
    durationSec,
    sourceProvider: quizMeta.provider || QUIZ_PROVIDER,
    generationMeta: quizMeta,
    quizVersion: quizMeta.version || QUIZ_VERSION,
    clientContext,
    createdAt: new Date().toISOString(),
    isSaved: false,
  };

  if (!user) {
    return fallbackAssessment;
  }

  try {
    await ensureAssessmentTable();
    const attemptNo = await getNextAttemptNo(user.id);

    const createdRows = await db.$queryRaw`
      INSERT INTO interview_assessments (
        id,
        user_id,
        attempt_no,
        quiz_score,
        questions,
        category,
        improvement_tip,
        duration_sec,
        source_provider,
        generation_meta,
        quiz_version,
        client_context
      )
      VALUES (
        ${fallbackAssessment.id},
        ${user.id},
        ${attemptNo},
        ${fallbackAssessment.quizScore},
        ${JSON.stringify(questionResults)}::jsonb,
        ${fallbackAssessment.category},
        ${improvementTip},
        ${durationSec},
        ${fallbackAssessment.sourceProvider},
        ${JSON.stringify(quizMeta)}::jsonb,
        ${fallbackAssessment.quizVersion},
        ${JSON.stringify(clientContext)}::jsonb
      )
      RETURNING
        id,
        user_id AS "userId",
        attempt_no AS "attemptNo",
        quiz_score AS "quizScore",
        questions,
        category,
        improvement_tip AS "improvementTip",
        duration_sec AS "durationSec",
        source_provider AS "sourceProvider",
        generation_meta AS "generationMeta",
        quiz_version AS "quizVersion",
        client_context AS "clientContext",
        created_at AS "createdAt";
    `;

    if (Array.isArray(createdRows) && createdRows.length > 0) {
      return {
        ...createdRows[0],
        isSaved: true,
      };
    }

    return fallbackAssessment;
  } catch (error) {
    console.error("Error saving quiz result:", error);
    return fallbackAssessment;
  }
}

export async function getAssessments() {
  const user = await getCurrentUser({ required: false });
  if (!user) return [];

  try {
    await ensureAssessmentTable();

    const rows = await db.$queryRaw`
      SELECT
        id,
        user_id AS "userId",
        attempt_no AS "attemptNo",
        quiz_score AS "quizScore",
        questions,
        category,
        improvement_tip AS "improvementTip",
        duration_sec AS "durationSec",
        source_provider AS "sourceProvider",
        generation_meta AS "generationMeta",
        quiz_version AS "quizVersion",
        client_context AS "clientContext",
        created_at AS "createdAt"
      FROM interview_assessments
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC;
    `;

    return Array.isArray(rows)
      ? rows.map((row) => ({
          ...row,
          isSaved: true,
        }))
      : [];
  } catch (error) {
    console.error("Error fetching assessments:", error);
    return [];
  }
}
