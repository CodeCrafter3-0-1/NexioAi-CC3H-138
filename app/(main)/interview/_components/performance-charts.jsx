"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { ArrowDownRight, ArrowUpRight, BadgeCheck, ChartNoAxesCombined, TrendingDown, TrendingUp } from "lucide-react";
import { useMemo } from "react";
import { normalizeAssessment } from "./analysis-helpers";

const ENABLE_TREND_CHART = true;

function getTrendLabel(change) {
  if (change > 2) return "You are improving";
  if (change < -2) return "You are declining";
  return "You are stable";
}

function getTrendTone(change) {
  if (change > 2) return "text-emerald-400";
  if (change < -2) return "text-rose-400";
  return "text-amber-300";
}

export default function PerformanceChart({ assessments }) {
  const normalized = useMemo(() => {
    const safeAssessments = Array.isArray(assessments) ? assessments : [];

    return safeAssessments
      .map((assessment, index) => normalizeAssessment(assessment, index))
      .sort((a, b) => a.parsedCreatedAt - b.parsedCreatedAt)
      .map((assessment, index, list) => {
        const prev = index > 0 ? list[index - 1] : null;
        const deltaFromPrevious = prev ? Math.round((assessment.quizScore - prev.quizScore) * 10) / 10 : 0;

        return {
          ...assessment,
          attempt: index + 1,
          deltaFromPrevious,
          dateLabel: format(assessment.parsedCreatedAt, "MMM dd"),
          dateTimeLabel: format(assessment.parsedCreatedAt, "MMM dd, hh:mm a"),
        };
      });
  }, [assessments]);

  const attemptCount = normalized.length;
  const latest = attemptCount ? normalized[attemptCount - 1] : null;
  const previous = attemptCount > 1 ? normalized[attemptCount - 2] : null;
  const latestScore = latest ? Math.round(latest.quizScore) : 0;
  const bestScore = attemptCount ? Math.round(Math.max(...normalized.map((item) => item.quizScore))) : 0;
  const averageScore = attemptCount
    ? Math.round((normalized.reduce((sum, item) => sum + item.quizScore, 0) / attemptCount) * 10) / 10
    : 0;
  const deltaFromPrevious = latest && previous ? Math.round((latest.quizScore - previous.quizScore) * 10) / 10 : 0;

  const chartData = normalized.map((item) => ({
    score: Math.round(item.quizScore * 10) / 10,
    date: item.dateLabel,
    dateTime: item.dateTimeLabel,
    attempt: item.attempt,
    delta: item.deltaFromPrevious,
  }));

  return (
    <Card className="analytics-enter border-zinc-800 bg-zinc-950/70 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-all duration-200">
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle className="gradient-title text-3xl md:text-4xl">Performance Trend</CardTitle>
            <CardDescription>Your quiz scores over time</CardDescription>
          </div>
          <p className="text-xs text-muted-foreground">
            {attemptCount ? `${attemptCount} attempt${attemptCount > 1 ? "s" : ""} analyzed` : "No attempts yet"}
          </p>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <p className="text-xs text-muted-foreground">Best</p>
            <p className="text-xl font-semibold text-cyan-300">{bestScore}%</p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <p className="text-xs text-muted-foreground">Latest</p>
            <p className="text-xl font-semibold">{latestScore}%</p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <p className={`flex items-center gap-1 text-xl font-semibold ${getTrendTone(deltaFromPrevious)}`}>
              {deltaFromPrevious > 0 ? <ArrowUpRight className="h-4 w-4" /> : null}
              {deltaFromPrevious < 0 ? <ArrowDownRight className="h-4 w-4" /> : null}
              {deltaFromPrevious > 0 ? "+" : ""}
              {deltaFromPrevious}%
            </p>
            <p className="text-xs text-muted-foreground">Change vs previous</p>
          </div>
        </div>

        {attemptCount === 0 ? (
          <div className="flex h-[280px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-zinc-700 bg-zinc-900/20 text-center">
            <ChartNoAxesCombined className="h-8 w-8 text-cyan-300" />
            <p className="font-medium">No performance data yet</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Complete your first quiz to establish a baseline score and unlock trend analytics.
            </p>
          </div>
        ) : attemptCount === 1 ? (
          <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/20 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Baseline established</p>
              <p className="text-xs text-muted-foreground">Average: {averageScore}%</p>
            </div>

            {ENABLE_TREND_CHART ? (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="baselineFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--chart-primary))" stopOpacity={0.55} />
                        <stop offset="100%" stopColor="hsl(var(--chart-primary))" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(value) => `${value}%`}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="hsl(var(--chart-primary))"
                      fill="url(#baselineFill)"
                      strokeWidth={2}
                      dot={{ r: 5, fill: "hsl(var(--chart-primary))", stroke: "#0a0a0a", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : null}

            <p className="text-xs text-muted-foreground">Need 2 more attempts for stronger trend confidence.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {ENABLE_TREND_CHART ? (
              <div className="h-[300px] w-full rounded-lg border border-zinc-800 bg-zinc-900/20 p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 14, right: 16, left: 4, bottom: 4 }}>
                    <defs>
                      <linearGradient id="scoreGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="hsl(var(--chart-primary))" />
                        <stop offset="100%" stopColor="#44e4ff" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(value) => `${value}%`}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <Tooltip
                      cursor={{ stroke: "hsl(var(--chart-grid))", strokeDasharray: "3 3" }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const point = payload[0].payload;
                        const deltaText = point.delta > 0 ? `+${point.delta}%` : `${point.delta}%`;

                        return (
                          <div className="rounded-lg border border-zinc-700 bg-zinc-950/95 p-2 text-xs shadow-xl">
                            <p className="font-semibold">Attempt {point.attempt}</p>
                            <p className="text-cyan-300">Score: {point.score}%</p>
                            <p className="text-muted-foreground">{point.dateTime}</p>
                            <p className={point.delta >= 0 ? "text-emerald-400" : "text-rose-400"}>
                              Delta: {deltaText}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="url(#scoreGradient)"
                      strokeWidth={3}
                      dot={{ r: 5, fill: "hsl(var(--chart-primary))", stroke: "#0a0a0a", strokeWidth: 2 }}
                      activeDot={{ r: 7, fill: "#67e8f9", stroke: "#083344", strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-[220px] items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/20 text-sm text-muted-foreground">
                Trend chart is disabled for demo fallback mode.
              </div>
            )}

            <div className="flex flex-col gap-2 rounded-lg border border-zinc-800 bg-zinc-900/20 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className={`font-medium ${getTrendTone(deltaFromPrevious)}`}>{getTrendLabel(deltaFromPrevious)}</p>
              <div className="flex items-center gap-2">
                {deltaFromPrevious > 2 ? <TrendingUp className="h-4 w-4 text-emerald-400" /> : null}
                {deltaFromPrevious < -2 ? <TrendingDown className="h-4 w-4 text-rose-400" /> : null}
                {Math.abs(deltaFromPrevious) <= 2 ? <BadgeCheck className="h-4 w-4 text-amber-300" /> : null}
                <p className="text-xs text-muted-foreground">
                  {attemptCount < 3 ? "Need 1 more attempt for stronger confidence." : "Trend confidence is strong."}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
