const STOP_WORDS = new Set([
  "the",
  "is",
  "a",
  "an",
  "to",
  "of",
  "in",
  "on",
  "for",
  "and",
  "or",
  "with",
  "from",
  "as",
  "by",
  "that",
  "this",
  "what",
  "which",
  "does",
  "are",
  "be",
  "your",
  "you",
  "it",
  "at",
  "how",
  "when",
  "why",
  "main",
  "most",
  "best",
  "good",
]);

const TOPIC_ALIASES = [
  { topic: "Async Programming", words: ["async", "await", "promise", "callback"] },
  { topic: "System Design", words: ["scalability", "distributed", "architecture", "design"] },
  { topic: "API Design", words: ["api", "endpoint", "idempotent", "rest", "http"] },
  { topic: "Performance", words: ["latency", "optimiz", "profil", "performance", "p95", "p99"] },
  { topic: "Databases", words: ["database", "sql", "query", "index", "cache"] },
  { topic: "Security", words: ["security", "validation", "vulnerability", "auth", "token"] },
  { topic: "Testing", words: ["test", "regression", "unit", "integration"] },
  { topic: "DevOps", words: ["ci", "cd", "deployment", "docker", "kubernetes"] },
  { topic: "Frontend", words: ["react", "ui", "css", "render", "frontend"] },
  { topic: "Backend", words: ["backend", "microservice", "server", "node"] },
];

function toWords(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word));
}

function inferTopic(text) {
  const normalized = String(text || "").toLowerCase();

  for (const alias of TOPIC_ALIASES) {
    if (alias.words.some((word) => normalized.includes(word))) {
      return alias.topic;
    }
  }

  const words = toWords(text).slice(0, 2);
  if (!words.length) return "Core Concepts";
  return words.map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

function getQuestions(assessment) {
  if (!assessment?.questions) return [];
  if (Array.isArray(assessment.questions)) return assessment.questions;
  if (typeof assessment.questions === "string") {
    try {
      const parsed = JSON.parse(assessment.questions);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizeScore(value) {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, Math.min(100, parsed));
}

function parseCreatedAt(value) {
  const date = value ? new Date(value) : null;
  if (date && !Number.isNaN(date.getTime())) return date;
  return new Date();
}

function countTopics(questions) {
  const counts = {};
  questions.forEach((q) => {
    const topic = q.topic || inferTopic(`${q.question} ${q.explanation || ""}`);
    counts[topic] = (counts[topic] || 0) + 1;
  });
  return counts;
}

function topTopics(counts, limit = 3) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([topic]) => topic);
}

export function buildAssessmentInsights(assessment) {
  const normalized = normalizeAssessment(assessment);
  const questions = normalized.normalizedQuestions;
  const total = questions.length;
  const correctQuestions = questions.filter((q) => q.isCorrect);
  const wrongQuestions = questions.filter((q) => !q.isCorrect);
  const correct = correctQuestions.length;
  const wrong = wrongQuestions.length;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;

  const strengthTopics = topTopics(countTopics(correctQuestions), 3);
  const focusTopics = topTopics(countTopics(wrongQuestions), 3);

  const practicePlan = focusTopics.length
    ? focusTopics.map((topic) => `Practice 20 minutes/day on ${topic} and solve 5 focused questions.`)
    : ["Maintain momentum with timed mock interviews and weekly revision."];

  const questionReviews = questions.map((q, index) => {
    const yourAnswer = q.userAnswer || "Not answered";
    const correctAnswer = q.answer || "Not available";
    const isCorrect = Boolean(q.isCorrect);

    return {
      id: `${index}-${q.question}`,
      number: index + 1,
      topic: q.topic || inferTopic(`${q.question} ${q.explanation || ""}`),
      question: q.question,
      yourAnswer,
      correctAnswer,
      explanation: q.explanation || "Review this concept in more detail.",
      isCorrect,
    };
  });

  return {
    total,
    correct,
    wrong,
    accuracy,
    strengthTopics,
    focusTopics,
    practicePlan,
    questionReviews,
    wrongQuestions: wrongQuestions.map((q, index) => ({
      id: `${index}-${q.question}`,
      question: q.question,
      yourAnswer: q.userAnswer || "Not answered",
      correctAnswer: q.answer,
      explanation: q.explanation || "Review this concept in more detail.",
    })),
  };
}

export function getAssessmentQuestions(assessment) {
  return getQuestions(assessment);
}

export function normalizeAssessment(assessment, fallbackIndex = 0) {
  const normalizedQuestions = getQuestions(assessment);
  const parsedCreatedAt = parseCreatedAt(assessment?.createdAt);
  const quizScore = normalizeScore(assessment?.quizScore);

  return {
    id: assessment?.id || `assessment-${fallbackIndex}`,
    quizScore,
    normalizedQuestions,
    parsedCreatedAt,
    raw: assessment,
  };
}

export function buildTopicAccuracy(assessment) {
  const normalized = normalizeAssessment(assessment);
  const topicMap = new Map();

  normalized.normalizedQuestions.forEach((question) => {
    const topic = question.topic || inferTopic(`${question.question} ${question.explanation || ""}`);
    const existing = topicMap.get(topic) || { topic, correct: 0, total: 0 };
    existing.total += 1;
    if (question.isCorrect) existing.correct += 1;
    topicMap.set(topic, existing);
  });

  return Array.from(topicMap.values())
    .map((item) => ({
      ...item,
      accuracy: item.total ? Math.round((item.correct / item.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total || b.accuracy - a.accuracy);
}
