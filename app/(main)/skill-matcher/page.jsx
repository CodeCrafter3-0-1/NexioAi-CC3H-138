'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

export default function SkillMatcherPage() {
  const [skills, setSkills] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [learningPath, setLearningPath] = useState([]);
  const [careerPath, setCareerPath] = useState(null);
  const [provider, setProvider] = useState('');
  const [industry, setIndustry] = useState('Software / IT');
  const [targetRole, setTargetRole] = useState('');
  const [targetYears, setTargetYears] = useState('3');
  const [goalText, setGoalText] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const applyResponseData = (data) => {
    setSkills(data.skills || []);
    setOpportunities(data.opportunities || []);
    setLearningPath(data.learningPath || []);
    setCareerPath(data.careerPath || null);
    setProvider(data.provider || '');
  };

  const handleGeneratePath = async () => {
    if (!skillsInput.trim() && !goalText.trim()) return;

    setErrorMessage('');
    setProvider('');
    setSkills([]);
    setOpportunities([]);
    setLearningPath([]);
    setCareerPath(null);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('skillsText', skillsInput);
      formData.append('goalText', goalText);
      formData.append('industry', industry);
      formData.append('targetRole', targetRole);
      formData.append('targetYears', targetYears);

      const response = await fetch('/api/skill-matcher', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setErrorMessage(errorData.error || 'Failed to generate career path. Please try again.');
        return;
      }

      const data = await response.json();
      applyResponseData(data);
    } catch (error) {
      console.error('Error generating career path:', error);
      setErrorMessage('Something went wrong while generating your path. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Skill-to-Opportunity Matcher</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Build Your Career Path</CardTitle>
          <CardDescription>
            Write your goal naturally and get skills, role work, and package insights
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label htmlFor="goal-text">Career Goal (Natural Language)</Label>
              <Textarea
                id="goal-text"
                value={goalText}
                onChange={(e) => setGoalText(e.target.value)}
                placeholder="e.g. I want to become a data analyst in 2 years"
              />
            </div>
            <div>
              <Label htmlFor="industry">Industry</Label>
              <Input
                id="industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., FinTech, Healthcare, E-commerce"
              />
            </div>
            <div>
              <Label htmlFor="target-role">Target Role (Optional)</Label>
              <Input
                id="target-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Data Analyst"
              />
            </div>
            <div>
              <Label htmlFor="target-years">In How Many Years?</Label>
              <Input
                id="target-years"
                type="number"
                min="1"
                max="15"
                value={targetYears}
                onChange={(e) => setTargetYears(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="skills-input">Your Current Skills (Optional)</Label>
              <Textarea
                id="skills-input"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="e.g. JavaScript, React, Node.js, SQL, Git"
              />
            </div>
            <Button onClick={handleGeneratePath} disabled={loading || (!skillsInput.trim() && !goalText.trim())}>
              Generate Full Career Path
            </Button>
            {loading && <Progress value={50} className="w-full" />}
            {provider && (
              <div className="rounded-lg border border-green-400/30 bg-green-400/10 p-2 text-xs text-green-200">
                Generated via: {provider === 'openai' ? 'OpenAI' : provider === 'gemini' ? 'Gemini fallback' : provider}
              </div>
            )}
            {errorMessage && (
              <div className="rounded-lg border border-red-400/40 bg-red-400/10 p-3 text-sm text-red-300">
                {errorMessage}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {skills.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Extracted Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill, index) => (
                <Badge key={index} variant="secondary">{skill}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {opportunities.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Recommended Opportunities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {opportunities.map((opp, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <h3 className="font-semibold">{opp.title}</h3>
                  <p className="text-sm text-gray-600">{opp.company}</p>
                  <div className="mt-2">
                    <span className="text-sm">Match: {opp.match}%</span>
                    <Progress value={opp.match} className="mt-1" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {learningPath.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Personalized Learning Path</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-2">
              {learningPath.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {careerPath && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Full Career Path</CardTitle>
            <CardDescription>
              Target: {careerPath.targetRole || targetRole} in {careerPath.targetYears || targetYears} years
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {Array.isArray(careerPath.roleOverview) && careerPath.roleOverview.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">What You Will Be Doing</h3>
                <ul className="list-disc list-inside space-y-1">
                  {careerPath.roleOverview.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(careerPath.computerScienceCourses) && careerPath.computerScienceCourses.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Computer Science Courses</h3>
                <div className="space-y-3">
                  {careerPath.computerScienceCourses.map((course, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <p className="font-medium">{course.name}</p>
                      <p className="text-sm text-gray-600">{course.why}</p>
                      {course.level && (
                        <Badge className="mt-2" variant="secondary">{course.level}</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(careerPath.requiredSkills) && careerPath.requiredSkills.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Skills You Need</h3>
                <div className="flex flex-wrap gap-2">
                  {careerPath.requiredSkills.map((skill, index) => (
                    <Badge key={index}>{skill}</Badge>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(careerPath.howToGainSkills) && careerPath.howToGainSkills.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">How You Can Build These Skills</h3>
                <ol className="list-decimal list-inside space-y-1">
                  {careerPath.howToGainSkills.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {Array.isArray(careerPath.timelineMilestones) && careerPath.timelineMilestones.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Timeline Milestones</h3>
                <div className="space-y-3">
                  {careerPath.timelineMilestones.map((milestone, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <p className="font-medium">{milestone.phase}</p>
                      <p className="text-sm">{milestone.focus}</p>
                      <p className="text-sm text-gray-600">Deliverable: {milestone.deliverable}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {careerPath.salaryInsights && (
              <div>
                <h3 className="font-semibold mb-2">Expected Package / Earnings</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="border rounded-lg p-3">
                    <p className="text-xs text-gray-400">Entry Level</p>
                    <p className="font-medium">{careerPath.salaryInsights.entryLevelRange}</p>
                  </div>
                  <div className="border rounded-lg p-3">
                    <p className="text-xs text-gray-400">Mid Level</p>
                    <p className="font-medium">{careerPath.salaryInsights.midLevelRange}</p>
                  </div>
                  <div className="border rounded-lg p-3">
                    <p className="text-xs text-gray-400">Senior Level</p>
                    <p className="font-medium">{careerPath.salaryInsights.seniorLevelRange}</p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-gray-400">
                  Currency: {careerPath.salaryInsights.currency || 'Local market'} | {careerPath.salaryInsights.note || 'Ranges are estimates and vary by city/company.'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
