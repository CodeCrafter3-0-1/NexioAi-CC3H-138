"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAssessmentQuestions } from "./analysis-helpers";

export default function QuizQuestionChart({ assessment }) {
  const questions = getAssessmentQuestions(assessment);

  if (!questions.length) {
    return (
      <Card className="analytics-enter border-zinc-800 bg-zinc-950/70 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
        <CardHeader>
          <CardTitle className="text-lg">Question Accuracy</CardTitle>
          <CardDescription>Per-question score map for this attempt.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex h-[240px] items-center justify-center rounded-md border border-dashed border-zinc-700 text-sm text-muted-foreground">
            No question-level data available for this quiz.
          </div>
        </CardContent>
      </Card>
    );
  }

  const data = questions.map((question, index) => ({
    index: index + 1,
    label: `Q${index + 1}`,
    value: question.isCorrect ? 1 : 0,
    status: question.isCorrect ? "Correct" : "Incorrect",
    question: question.question,
  }));

  const correct = data.filter((item) => item.value === 1).length;

  return (
    <Card className="analytics-enter border-zinc-800 bg-zinc-950/70 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-all duration-200">
      <CardHeader>
        <CardTitle className="text-lg">Question Accuracy</CardTitle>
        <CardDescription>
          {correct}/{data.length} questions correct in this attempt.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
              <YAxis
                domain={[0, 1]}
                ticks={[0, 1]}
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.02)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload;

                  return (
                    <div className="max-w-[220px] rounded-lg border border-zinc-700 bg-zinc-950/95 p-2 text-xs shadow-xl">
                      <p className="font-semibold">{point.label}</p>
                      <p className={point.value ? "text-emerald-400" : "text-rose-400"}>{point.status}</p>
                      <p className="mt-1 text-muted-foreground">{point.question}</p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={18}>
                {data.map((item) => (
                  <Cell
                    key={item.label}
                    fill={item.value ? "hsl(var(--chart-success))" : "hsl(var(--chart-danger))"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
