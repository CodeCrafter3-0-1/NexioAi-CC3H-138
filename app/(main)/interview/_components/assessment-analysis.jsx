"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buildAssessmentInsights } from "./analysis-helpers";
import QuestionReview from "./question-review";
import QuizQuestionChart from "./quiz-question-chart";
import TopicAccuracyChart from "./topic-accuracy-chart";

export default function AssessmentAnalysis({ assessment }) {
  if (!assessment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Detailed Analysis</CardTitle>
          <CardDescription>Select a quiz to view detailed insights.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const insights = buildAssessmentInsights(assessment);

  return (
    <Card className="border-zinc-800 bg-zinc-950/70 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-all duration-200">
      <CardHeader>
        <CardTitle className="gradient-title text-2xl md:text-3xl">Detailed Analysis</CardTitle>
        <CardDescription>
          Personalized breakdown of what went well and what to practice next.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <p className="text-xs text-muted-foreground">Score</p>
            <p className="text-xl font-semibold">{Math.round(assessment.quizScore || 0)}%</p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <p className="text-xs text-muted-foreground">Correct</p>
            <p className="text-xl font-semibold">{insights.correct}</p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <p className="text-xs text-muted-foreground">Wrong</p>
            <p className="text-xl font-semibold">{insights.wrong}</p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <p className="text-xs text-muted-foreground">Accuracy</p>
            <p className="text-xl font-semibold">{insights.accuracy}%</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Visual Breakdown</p>
          <p className="text-xs text-muted-foreground">
            Review your selected quiz by question performance and topic-wise accuracy.
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <QuizQuestionChart assessment={assessment} />
            <TopicAccuracyChart assessment={assessment} />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Strength Areas</p>
          <div className="flex flex-wrap gap-2">
            {(insights.strengthTopics.length ? insights.strengthTopics : ["Core fundamentals"]).map((topic) => (
              <Badge key={`strength-${topic}`} variant="secondary">
                {topic}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Focus Areas</p>
          <div className="flex flex-wrap gap-2">
            {(insights.focusTopics.length ? insights.focusTopics : ["Consistency"]).map((topic) => (
              <Badge key={`focus-${topic}`} variant="outline">
                {topic}
              </Badge>
            ))}
          </div>
        </div>

        {assessment.improvementTip && (
          <div className="rounded-lg border bg-muted/30 p-3 text-sm">
            <p className="font-medium mb-1">AI Coaching Summary</p>
            <p className="text-muted-foreground">{assessment.improvementTip}</p>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-sm font-medium">Personal Practice Plan</p>
          <div className="space-y-2">
            {insights.practicePlan.map((step) => (
              <div key={step} className="rounded-md border p-3 text-sm text-muted-foreground">
                {step}
              </div>
            ))}
          </div>
        </div>

        <QuestionReview
          questions={insights.questionReviews}
          title="Question-by-Question Review"
          description="Click any question to inspect your answer and the model explanation."
        />
      </CardContent>
    </Card>
  );
}
