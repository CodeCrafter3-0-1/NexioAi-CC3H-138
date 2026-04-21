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
import { buildTopicAccuracy } from "./analysis-helpers";

function getBarColor(accuracy) {
  if (accuracy >= 75) return "hsl(var(--chart-success))";
  if (accuracy >= 50) return "hsl(var(--chart-warning))";
  return "hsl(var(--chart-danger))";
}

export default function TopicAccuracyChart({ assessment }) {
  const topicData = buildTopicAccuracy(assessment);

  if (!topicData.length) {
    return (
      <Card className="analytics-enter border-zinc-800 bg-zinc-950/70 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
        <CardHeader>
          <CardTitle className="text-lg">Topic Accuracy</CardTitle>
          <CardDescription>Accuracy grouped by detected topic.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex h-[240px] items-center justify-center rounded-md border border-dashed border-zinc-700 text-sm text-muted-foreground">
            Not enough data to build topic-level accuracy yet.
          </div>
        </CardContent>
      </Card>
    );
  }

  const data = topicData.slice(0, 6).map((item) => ({
    ...item,
    shortTopic: item.topic.length > 14 ? `${item.topic.slice(0, 14)}...` : item.topic,
  }));

  return (
    <Card className="analytics-enter border-zinc-800 bg-zinc-950/70 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-all duration-200">
      <CardHeader>
        <CardTitle className="text-lg">Topic Accuracy</CardTitle>
        <CardDescription>Strongest and weakest topics from this selected quiz.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" />
              <XAxis dataKey="shortTopic" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.02)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload;

                  return (
                    <div className="rounded-lg border border-zinc-700 bg-zinc-950/95 p-2 text-xs shadow-xl">
                      <p className="font-semibold">{point.topic}</p>
                      <p className="text-cyan-300">Accuracy: {point.accuracy}%</p>
                      <p className="text-muted-foreground">
                        Correct: {point.correct}/{point.total}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="accuracy" radius={[4, 4, 0, 0]} barSize={20}>
                {data.map((item) => (
                  <Cell key={item.topic} fill={getBarColor(item.accuracy)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
