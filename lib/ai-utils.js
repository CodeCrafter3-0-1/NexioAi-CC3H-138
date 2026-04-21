import OpenAI from 'openai';
import { generateTextWithGemini } from '../app/lib/gemini.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const COMMON_SKILLS = [
  'excel', 'sql', 'power bi', 'tableau', 'python', 'pandas', 'numpy', 'statistics',
  'javascript', 'typescript', 'react', 'next.js', 'node.js', 'java', 'spring',
  'c++', 'html', 'css', 'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'git',
  'rest api', 'graphql', 'mongodb', 'postgresql', 'mysql', 'machine learning',
  'tensorflow', 'pytorch', 'data analysis', 'data visualization', 'etl',
];

function parseJSONFromModel(content) {
  const trimmed = String(content || '').trim();
  const withoutFences = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '');

  try {
    return JSON.parse(withoutFences);
  } catch {
    const firstBrace = withoutFences.indexOf('{');
    const lastBrace = withoutFences.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(withoutFences.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Model returned invalid JSON');
  }
}

function buildCareerPrompt({ skillsText, industry, targetRole, targetYears, goalText }) {
  return `You are a practical career coach.

User goal (natural language): ${goalText || 'Not provided'}
Current skills: ${skillsText || 'Not provided'}
Industry: ${industry}
Preferred target role: ${targetRole || 'Not provided'}
Target timeline: ${targetYears} years

If preferred target role is missing or generic, infer the best-fit target role from the goal text.

Return ONLY valid JSON with this exact schema:
{
  "opportunities": [{"title": "string", "company": "string", "match": 0-100}],
  "learningPath": ["string", "string", "string"],
  "careerPath": {
    "targetRole": "string",
    "targetYears": number,
    "roleOverview": ["what this role does - point 1", "point 2", "point 3"],
    "computerScienceCourses": [
      {
        "name": "course name",
        "why": "why this course matters for this role",
        "level": "Beginner|Intermediate|Advanced"
      }
    ],
    "requiredSkills": ["skill 1", "skill 2", "skill 3"],
    "howToGainSkills": ["actionable step 1", "actionable step 2", "actionable step 3"],
    "timelineMilestones": [
      {
        "phase": "Year/Phase title",
        "focus": "what to focus on",
        "deliverable": "portfolio/cert/project outcome"
      }
    ],
    "salaryInsights": {
      "currency": "USD|INR|GBP etc",
      "entryLevelRange": "string",
      "midLevelRange": "string",
      "seniorLevelRange": "string",
      "note": "short realistic disclaimer"
    }
  }
}

Requirements:
- Recommend 6-10 relevant computer science courses.
- Make recommendations specific to the ${industry} industry.
- Keep content practical and specific to the target role.
- Include realistic salary/package ranges.
- Ensure timelineMilestones align with ${targetYears} years.
- Match percentages should be realistic integers.
- Output JSON only.`;
}

function inferRoleFromGoal(goalText = '', targetRole = '') {
  const explicit = String(targetRole || '').trim();
  if (explicit) return explicit;

  const goal = String(goalText || '').toLowerCase();
  if (goal.includes('data analyst') || goal.includes('data analysis')) return 'Data Analyst';
  if (goal.includes('data scientist')) return 'Data Scientist';
  if (goal.includes('frontend')) return 'Frontend Developer';
  if (goal.includes('backend')) return 'Backend Developer';
  if (goal.includes('full stack') || goal.includes('fullstack')) return 'Full Stack Developer';
  if (goal.includes('devops')) return 'DevOps Engineer';
  if (goal.includes('cloud')) return 'Cloud Engineer';
  if (goal.includes('qa') || goal.includes('test')) return 'QA Engineer';
  return 'Software Engineer';
}

function buildLocalFallback(skills = [], options = {}) {
  const targetYears = Number(options.targetYears) || 3;
  const role = inferRoleFromGoal(options.goalText, options.targetRole);
  const industry = String(options.industry || 'Software / IT');
  const skillSet = skills.length ? skills : ['Excel', 'SQL', 'Communication'];

  const roleMap = {
    'Data Analyst': {
      required: ['Excel', 'SQL', 'Power BI/Tableau', 'Statistics', 'Python (Pandas)', 'Data Cleaning'],
      courses: [
        ['SQL for Data Analysis', 'Core querying and reporting skills', 'Beginner'],
        ['Statistics for Data', 'Decision making with confidence', 'Beginner'],
        ['Power BI/Tableau', 'Dashboard and stakeholder reporting', 'Intermediate'],
        ['Python for Analytics', 'Automation and deeper analysis', 'Intermediate'],
        ['A/B Testing Basics', 'Product and business experimentation', 'Intermediate'],
        ['Business Communication', 'Storytelling with data', 'Beginner'],
      ],
      salary: { currency: 'INR', entry: '4-8 LPA', mid: '8-18 LPA', senior: '18-35+ LPA' },
    },
    'Software Engineer': {
      required: ['DSA', 'System Design', 'APIs', 'Databases', 'Git', 'Testing'],
      courses: [
        ['Data Structures & Algorithms', 'Interview and coding fundamentals', 'Beginner'],
        ['Backend API Design', 'Build scalable services', 'Intermediate'],
        ['Database Design', 'Reliable data modeling', 'Intermediate'],
        ['System Design', 'Architecture and scaling', 'Advanced'],
        ['Cloud Basics (AWS/Azure/GCP)', 'Deploy and operate systems', 'Intermediate'],
        ['Testing & CI/CD', 'Quality and delivery speed', 'Intermediate'],
      ],
      salary: { currency: 'INR', entry: '5-12 LPA', mid: '12-30 LPA', senior: '30-60+ LPA' },
    },
  };

  const selected = roleMap[role] || roleMap['Software Engineer'];
  const requiredSkills = Array.from(new Set([...selected.required, ...skillSet])).slice(0, 10);

  return {
    opportunities: [
      { title: `${role} Intern`, company: `${industry} Startup`, match: 70 },
      { title: `Junior ${role}`, company: `${industry} Product Company`, match: 78 },
      { title: `${role} Trainee`, company: `${industry} Services Firm`, match: 74 },
    ],
    learningPath: [
      `Strengthen ${requiredSkills.slice(0, 3).join(', ')}`,
      'Build 2 portfolio projects with measurable outcomes',
      'Apply weekly and track interview feedback',
    ],
    careerPath: {
      targetRole: role,
      targetYears,
      roleOverview: [
        `Work on real ${industry} business problems as a ${role}.`,
        'Collect requirements, build solutions, and communicate outcomes.',
        'Collaborate with product, engineering, and business stakeholders.',
      ],
      computerScienceCourses: selected.courses.map(([name, why, level]) => ({ name, why, level })),
      requiredSkills,
      howToGainSkills: [
        'Follow a weekly learning plan (8-10 hrs/week).',
        'Ship portfolio projects and publish on GitHub/LinkedIn.',
        'Practice interviews and improve from feedback loops.',
      ],
      timelineMilestones: [
        { phase: 'Phase 1 (0-6 months)', focus: 'Fundamentals + tools', deliverable: '1 beginner project' },
        { phase: 'Phase 2 (6-18 months)', focus: 'Intermediate projects + internships', deliverable: '2 strong portfolio projects' },
        { phase: `Phase 3 (18-${targetYears * 12} months)`, focus: 'Job-ready execution + interview prep', deliverable: `Land ${role} role` },
      ],
      salaryInsights: {
        currency: selected.salary.currency,
        entryLevelRange: selected.salary.entry,
        midLevelRange: selected.salary.mid,
        seniorLevelRange: selected.salary.senior,
        note: 'Estimated ranges vary by city, company, and skills depth.',
      },
    },
    _provider: 'local-fallback',
  };
}

export async function extractSkills(text) {
  const raw = String(text || '');
  const lower = raw.toLowerCase();

  const localSkills = COMMON_SKILLS
    .filter((skill) => lower.includes(skill))
    .map((skill) => skill.replace(/\b\w/g, (m) => m.toUpperCase()));

  const dedupeLocal = Array.from(new Set(localSkills)).slice(0, 20);

  try {
    const prompt = `Extract the key technical/professional skills from this resume text.
Do not include names, phone numbers, emails, addresses, or links.
Return only a comma-separated list of skills.\n\n${raw}`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 220,
    });

    const skillsText = String(response.choices?.[0]?.message?.content || '');
    const aiSkills = skillsText
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean)
      .filter((skill) => !/@|https?:\/\/|\+?\d[\d\s\-()]{6,}/.test(skill))
      .slice(0, 20);

    return Array.from(new Set([...aiSkills, ...dedupeLocal])).slice(0, 20);
  } catch {
    return dedupeLocal;
  }
}

export async function getRecommendations(skills, options = {}) {
  const skillsText = skills.join(', ');
  const industry = options.industry?.trim() || 'Software / IT';
  const targetRole = options.targetRole?.trim() || '';
  const targetYears = Number(options.targetYears) || 3;
  const goalText = options.goalText?.trim() || '';

  const prompt = buildCareerPrompt({
    skillsText,
    industry,
    targetRole,
    targetYears,
    goalText,
  });

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1200,
    });

    const result = response.choices[0].message.content || '{}';
    const parsed = parseJSONFromModel(result);
    return { ...parsed, _provider: 'openai' };
  } catch (openaiError) {
    const geminiResult = await generateTextWithGemini(prompt);
    if (geminiResult) {
      const parsed = parseJSONFromModel(geminiResult);
      return { ...parsed, _provider: 'gemini' };
    }

    console.error('OpenAI and Gemini both unavailable. Using local fallback.', openaiError);
    return buildLocalFallback(skills, options);
  }
}
