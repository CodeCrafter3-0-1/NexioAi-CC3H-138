"use client";

import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buildAssessmentInsights } from "./analysis-helpers";

export default function QuizList({ assessments = [], selectedId, onSelect }) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle className="gradient-title text-3xl md:text-4xl">
          Recent Quiz Results
        </CardTitle>
        <CardDescription>Your latest interview attempts</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {assessments.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No quiz history yet. Start your first quiz to see results here.
          </p>
        )}

        {assessments.map((assessment, index) => {
          const id = assessment.id || `${assessment.createdAt}-${assessment.quizScore}`;
          const insights = buildAssessmentInsights(assessment);
          const focusText = insights.focusTopics.length
            ? insights.focusTopics.join(", ")
            : "Consistency and speed";

          return (
            <div
              key={id}
              className={`rounded-lg border p-4 space-y-3 ${
                selectedId === id
                  ? "border-blue-400/60 bg-blue-500/10"
                  : "border-border/70 bg-background/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Quiz {assessments.length - index}</p>
                  <p className="text-xs text-muted-foreground">
                    {assessment.createdAt
                      ? format(new Date(assessment.createdAt), "dd MMM yyyy, hh:mm a")
                      : "Recent attempt"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={assessment.quizScore >= 70 ? "default" : "secondary"}
                    className="text-sm"
                  >
                    {Math.round(assessment.quizScore || 0)}%
                  </Badge>
                  {onSelect && (
                    <Button size="sm" variant="outline" onClick={() => onSelect(id)}>
                      View Analysis
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-md border border-border/70 bg-background/50 px-2 py-1">Correct: {insights.correct}</span>
                <span className="rounded-md border border-border/70 bg-background/50 px-2 py-1">Wrong: {insights.wrong}</span>
                <span className="rounded-md border border-border/70 bg-background/50 px-2 py-1">Focus: {focusText}</span>
              </div>

              {assessment.improvementTip && (
                <p className="text-xs text-muted-foreground">
                  Coach tip: {assessment.improvementTip}
                </p>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
