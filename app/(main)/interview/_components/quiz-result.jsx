"use client";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buildAssessmentInsights } from "./analysis-helpers";
import QuestionReview from "./question-review";

export default function QuizResult({ result, onStartNew }) {
  const score = Math.round(result?.quizScore || 0);
  const insights = buildAssessmentInsights(result);

  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle className="gradient-title text-3xl md:text-4xl">
          Quiz Analysis
        </CardTitle>
        <CardDescription>
          You answered {insights.correct} out of {insights.total} questions correctly.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Score</span>
            <span className="text-lg font-semibold">{score}%</span>
          </div>
          <Progress value={score} />
          <p className="mt-2 text-xs text-muted-foreground">
            {score >= 80
              ? "Strong performance. Focus on consistency under time pressure."
              : score >= 60
              ? "Solid base. Tighten weak areas to cross the next band."
              : "Foundational gaps detected. Prioritize targeted revision and retake soon."}
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <p className="text-xs text-muted-foreground">Correct</p>
            <p className="text-xl font-semibold">{insights.correct}</p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <p className="text-xs text-muted-foreground">Needs Work</p>
            <p className="text-xl font-semibold">{insights.wrong}</p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <p className="text-xs text-muted-foreground">Accuracy</p>
            <p className="text-xl font-semibold">{insights.accuracy}%</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Strength Areas</p>
          <div className="flex flex-wrap gap-2">
            {(insights.strengthTopics.length ? insights.strengthTopics : ["Building fundamentals"]).map((topic) => (
              <Badge key={`s-${topic}`} variant="secondary">
                {topic}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Focus Areas</p>
          <div className="flex flex-wrap gap-2">
            {(insights.focusTopics.length ? insights.focusTopics : ["Keep practicing consistency"]).map((topic) => (
              <Badge key={`f-${topic}`} variant="outline">
                {topic}
              </Badge>
            ))}
          </div>
        </div>

        {result?.improvementTip && (
          <div className="rounded-lg border bg-muted/30 p-3 text-sm">
            <p className="font-medium mb-1">Personalized Practice Tip</p>
            <p className="text-muted-foreground">{result.improvementTip}</p>
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <p className="text-xs text-muted-foreground">Attempt</p>
            <p className="text-lg font-semibold">{result?.attemptNo || 1}</p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <p className="text-xs text-muted-foreground">Duration</p>
            <p className="text-lg font-semibold">
              {result?.durationSec ? `${result.durationSec}s` : "N/A"}
            </p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <p className="text-xs text-muted-foreground">Source</p>
            <p className="text-lg font-semibold">{result?.sourceProvider || "quizapi"}</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Practice Plan</p>
          <div className="space-y-2">
            {insights.practicePlan.map((step) => (
              <div key={step} className="rounded-md border p-3 text-sm text-muted-foreground">
                {step}
              </div>
            ))}
          </div>
        </div>

        <QuestionReview questions={insights.questionReviews} />

        <Button onClick={onStartNew} className="w-full">
          Start Quiz Again
        </Button>
      </CardContent>
    </Card>
  );
}
