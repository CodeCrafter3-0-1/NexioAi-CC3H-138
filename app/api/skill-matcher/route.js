import { NextResponse } from 'next/server';
import { getRecommendations } from '@/lib/ai-utils';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const skillsText = String(formData.get('skillsText') || '');
    const goalText = String(formData.get('goalText') || '');
    const industry = String(formData.get('industry') || 'Software / IT');
    const targetRole = formData.get('targetRole') || '';
    const targetYears = formData.get('targetYears') || '';

    if (!skillsText.trim() && !goalText.trim()) {
      return NextResponse.json({ error: 'Provide skills text or goal text' }, { status: 400 });
    }

    const skills = skillsText
      .split(/[,\n]/)
      .map((skill) => skill.trim())
      .filter(Boolean);

    const recs = await getRecommendations(skills, {
      industry,
      targetRole,
      targetYears,
      goalText,
    });

    return NextResponse.json({
      skills,
      opportunities: Array.isArray(recs?.opportunities) ? recs.opportunities : [],
      learningPath: Array.isArray(recs?.learningPath) ? recs.learningPath : [],
      careerPath: recs?.careerPath || null,
      provider: recs?._provider || 'unknown',
    });
  } catch (error) {
    console.error('Error in skill-matcher API:', error);
    return NextResponse.json(
      { error: error?.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
