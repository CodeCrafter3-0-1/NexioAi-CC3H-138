"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  BriefcaseIcon,
  LineChart,
  TrendingUp,
  TrendingDown,
  Brain,
  ShieldAlert,
  Gauge,
  Milestone,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DashboardView = ({ insights }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [industryInput, setIndustryInput] = useState(String(insights?.industry || "General"));
  const [regionInput, setRegionInput] = useState(String(insights?.region || "US"));
  const hasVerifiedMarketData = insights?.hasVerifiedMarketData === true;
  const dataQuality = String(insights?.dataQuality || (hasVerifiedMarketData ? "verified" : "estimated"));
  const hasGrowthMetric = Number.isFinite(Number(insights?.growthRate));
  const hasDemandMetric = ["high", "medium", "low"].includes(String(insights?.demandLevel || "").toLowerCase());
  const hasOutlook = ["positive", "neutral", "negative"].includes(String(insights?.marketOutlook || "").toLowerCase());
  const skillAnalytics = (() => {
    const top = (Array.isArray(insights?.topSkills) ? insights.topSkills : []).slice(0, 6).map((skill, index) => ({
      skill,
      score: Math.max(50, 92 - index * 7),
      type: "Strength",
    }));
    const rec = (Array.isArray(insights?.recommendedSkills) ? insights.recommendedSkills : [])
      .slice(0, 6)
      .map((skill, index) => ({
        skill,
        score: Math.max(40, 76 - index * 6),
        type: "Growth Area",
      }));
    const merged = [...top, ...rec];
    const seen = new Set();
    return merged.filter((item) => {
      const key = String(item.skill || "").toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 10);
  })();

  const getDemandLevelColor = (level) => {
    switch (String(level || "").toLowerCase()) {
      case "high":
        return "bg-green-500";
      case "medium":
        return "bg-yellow-500";
      case "low":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getMarketOutlookInfo = (outlook) => {
    switch (String(outlook || "").toLowerCase()) {
      case "positive":
        return { icon: TrendingUp, color: "text-green-500" };
      case "neutral":
        return { icon: LineChart, color: "text-yellow-500" };
      case "negative":
        return { icon: TrendingDown, color: "text-red-500" };
      default:
        return { icon: LineChart, color: "text-gray-500" };
    }
  };

  const OutlookIcon = getMarketOutlookInfo(insights.marketOutlook).icon;
  const outlookColor = getMarketOutlookInfo(insights.marketOutlook).color;

  const safeLastUpdatedDate = useMemo(() => {
    const raw = insights?.lastUpdated;
    const parsed = new Date(raw || Date.now());
    return Number.isFinite(parsed.getTime()) ? parsed : new Date();
  }, [insights?.lastUpdated]);

  const safeNextUpdateDate = useMemo(() => {
    const raw = insights?.nextUpdate;
    const parsed = new Date(raw || Date.now());
    return Number.isFinite(parsed.getTime()) ? parsed : new Date(Date.now() + 24 * 60 * 60 * 1000);
  }, [insights?.nextUpdate]);

  const lastUpdatedDate = format(safeLastUpdatedDate, "dd/MM/yyyy");
  const nextUpdateDistance = formatDistanceToNow(safeNextUpdateDate, { addSuffix: true });

  const applyInsightsFilters = ({ forceRefresh = false } = {}) => {
    const params = new URLSearchParams(searchParams?.toString() || "");
    params.set("industry", String(industryInput || "General").trim() || "General");
    params.set("region", String(regionInput || "US").trim().toUpperCase() || "US");
    if (forceRefresh) {
      params.set("forceRefresh", "1");
      params.set("ts", String(Date.now()));
    } else {
      params.delete("forceRefresh");
      params.delete("ts");
    }
    router.push(`/dashboard?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-card/85">
        <CardHeader>
          <CardTitle>Insights Controls</CardTitle>
          <CardDescription>Tune industry/region and refresh to pull latest available signals</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 md:flex-row md:items-center">
          <Input
            value={industryInput}
            onChange={(event) => setIndustryInput(event.target.value)}
            placeholder="Industry (e.g. Frontend, Data, DevOps)"
            className="md:max-w-sm"
          />
          <Input
            value={regionInput}
            onChange={(event) => setRegionInput(event.target.value.toUpperCase())}
            placeholder="Region code (US, IN, GB...)"
            className="md:w-32"
          />
          <Button type="button" onClick={() => applyInsightsFilters()}>
            Apply
          </Button>
          <Button type="button" variant="outline" onClick={() => applyInsightsFilters({ forceRefresh: true })}>
            Refresh Now
          </Button>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="outline" className="border-border/80 bg-background/70">
          Last updated: {lastUpdatedDate}
        </Badge>
        <Badge variant="outline" className="border-border/80 bg-background/70">
          Scope: {String(insights?.industry || "General")} | {String(insights?.region || "US")}
        </Badge>
        {hasVerifiedMarketData ? (
          <Badge variant="outline" className="border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-200">
            Verified Market Data
          </Badge>
        ) : (
          <Badge variant="outline" className="border-amber-400/40 bg-amber-400/10 text-amber-700 dark:text-amber-200">
            {dataQuality === "mixed" ? "Mixed (Verified + Estimated)" : "Estimated Insights"}
          </Badge>
        )}
      </div>

      <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-900 dark:text-amber-100">
        {insights.sourceSummary || "Industry insights are profile-based estimates and AI-assisted summaries, not verified live market data."}
      </div>

      {insights?.marketPulse && (
        <Card className="bg-card/85">
          <CardHeader>
            <CardTitle>Live Market Pulse</CardTitle>
            <CardDescription>Recent posting activity for your current query context</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border/70 bg-background/60 p-3">
                <p className="text-xs text-muted-foreground">Last 24h</p>
                <p className="text-xl font-semibold">
                  {Number(insights.marketPulse.last24hCount || 0).toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-border/70 bg-background/60 p-3">
                <p className="text-xs text-muted-foreground">Last 7 days</p>
                <p className="text-xl font-semibold">
                  {Number(insights.marketPulse.last7dCount || 0).toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-border/70 bg-background/60 p-3">
                <p className="text-xs text-muted-foreground">Last 30 days</p>
                <p className="text-xl font-semibold">
                  {Number(insights.marketPulse.last30dCount || 0).toLocaleString()}
                </p>
              </div>
            </div>

            {Array.isArray(insights?.roleMomentum) && insights.roleMomentum.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Role Momentum Signals</p>
                {insights.roleMomentum.slice(0, 4).map((row) => (
                  <div key={row.role} className="rounded-lg border border-border/70 bg-background/60 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{row.role}</p>
                      <Badge variant={row.velocity >= 0 ? "secondary" : "outline"}>
                        {row.velocity >= 0 ? "+" : ""}
                        {row.velocity}% velocity
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      7d: {row.weeklyCount} | 30d: {row.monthlyCount}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Market Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card/85">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
              Market Outlook
            </CardTitle>
            <OutlookIcon className={`h-4 w-4 ${outlookColor}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hasOutlook ? insights.marketOutlook : "Not Available"}
            </div>
            <p className="text-xs text-muted-foreground">
              Next update {nextUpdateDistance}
            </p>
            {!hasVerifiedMarketData && (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-300">Estimated from profile signals</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/85">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Job Posting Momentum
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hasGrowthMetric
                ? `${Number(insights.growthRate).toFixed(1)}%`
                : "Not Available"}
            </div>
            {hasGrowthMetric ? (
              <Progress value={Number(insights.growthRate)} className="mt-2" />
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">Available after verified market source connects.</p>
            )}
            {!hasVerifiedMarketData && hasGrowthMetric && (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-300">Estimated momentum</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/85">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Demand Level</CardTitle>
            <BriefcaseIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hasDemandMetric ? insights.demandLevel : "Not Available"}
            </div>
            {hasDemandMetric ? (
              <div
                className={`h-2 w-full rounded-full mt-2 ${getDemandLevelColor(
                  insights.demandLevel
                )}`}
              />
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">No verified demand signal yet.</p>
            )}
            {!hasVerifiedMarketData && hasDemandMetric && (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-300">Estimated demand score</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/85">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Confidence Score</CardTitle>
            <Gauge className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number.isFinite(Number(insights?.confidenceScore))
                ? `${Number(insights.confidenceScore)} / 100`
                : "N/A"}
            </div>
            <Progress
              value={Number.isFinite(Number(insights?.confidenceScore)) ? Number(insights.confidenceScore) : 0}
              className="mt-2"
            />
          </CardContent>
        </Card>

        <Card className="bg-card/85">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Top Skills</CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1">
              {(Array.isArray(insights?.topSkills) ? insights.topSkills : []).map((skill) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="col-span-4 bg-card/85">
        <CardHeader>
          <CardTitle>Skill Demand & Gap Map</CardTitle>
          <CardDescription>
            Graphical analysis of your strengths vs growth areas based on current profile
          </CardDescription>
        </CardHeader>
        <CardContent>
          {skillAnalytics.length > 0 ? (
            <div className="h-[360px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillAnalytics} layout="vertical" margin={{ left: 24, right: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                  <YAxis dataKey="skill" type="category" width={180} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const row = payload[0]?.payload;
                        return (
                          <div className="rounded-lg border bg-background p-2 shadow-md">
                            <p className="font-medium">{row?.skill}</p>
                            <p className="text-sm">{row?.type}: {row?.score}/100</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="score" radius={[6, 6, 6, 6]}>
                    {skillAnalytics.map((entry) => (
                      <Cell
                        key={`${entry.skill}-${entry.type}`}
                        fill={entry.type === "Strength" ? "#22c55e" : "#f59e0b"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="rounded-lg border border-border/70 bg-background/70 p-4 text-sm text-muted-foreground">
              Skill analytics unavailable. Add skills in onboarding and refresh insights.
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Badge variant="outline" className="border-green-500/40 bg-green-500/10">Strength</Badge>
            <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10">Growth Area</Badge>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-card/85">
          <CardHeader>
            <CardTitle>Role Fit Matrix</CardTitle>
            <CardDescription>Top role matches based on your current skill footprint</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(Array.isArray(insights?.roleFitScores) ? insights.roleFitScores : []).length > 0 ? (
              (Array.isArray(insights?.roleFitScores) ? insights.roleFitScores : []).map((row) => (
              <div key={row.role} className="rounded-lg border border-border/70 bg-background/60 p-3">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{row.role}</p>
                  <Badge variant="secondary">{row.fitScore}% fit</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Median comp: {Number.isFinite(Number(row.median)) ? `$${Math.round(Number(row.median)).toLocaleString()}` : "N/A"}
                </p>
                {Array.isArray(row.matchSignals) && row.matchSignals.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {row.matchSignals.map((signal) => (
                      <Badge key={`${row.role}-${signal}`} variant="outline">{signal}</Badge>
                    ))}
                  </div>
                )}
              </div>
              ))
            ) : (
              <div className="rounded-lg border border-border/70 bg-background/60 p-3 text-sm text-muted-foreground">
                Add/update skills in onboarding to unlock role-fit scoring.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/85">
          <CardHeader>
            <CardTitle>Opportunity Windows</CardTitle>
            <CardDescription>Time-based execution plan for current market conditions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(Array.isArray(insights?.opportunityWindows) ? insights.opportunityWindows : []).length > 0 ? (
              (Array.isArray(insights?.opportunityWindows) ? insights.opportunityWindows : []).map((window) => (
              <div key={window.label} className="rounded-lg border border-border/70 bg-background/60 p-3">
                <p className="font-medium">{window.label}</p>
                <p className="text-sm text-muted-foreground">{window.action}</p>
              </div>
              ))
            ) : (
              <div className="rounded-lg border border-border/70 bg-background/60 p-3 text-sm text-muted-foreground">
                Opportunity windows will appear after enough market signals are available.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Industry Trends */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-card/85">
          <CardHeader>
            <CardTitle>Key Industry Trends</CardTitle>
            <CardDescription>
              Profile-aligned trends for your skill focus
            </CardDescription>
          </CardHeader>
          <CardContent>
            {(Array.isArray(insights?.keyTrends) ? insights.keyTrends : []).length > 0 ? (
              <ul className="space-y-4">
                {(Array.isArray(insights?.keyTrends) ? insights.keyTrends : []).map((trend, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <div className="h-2 w-2 mt-2 rounded-full bg-primary" />
                  <span>{trend}</span>
                </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-lg border border-border/70 bg-background/60 p-3 text-sm text-muted-foreground">
                Trend signals are loading. Try Refresh Now for latest context.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/85">
          <CardHeader>
            <CardTitle>Recommended Skills</CardTitle>
            <CardDescription>Skills to consider developing</CardDescription>
          </CardHeader>
          <CardContent>
            {(Array.isArray(insights?.recommendedSkills) ? insights.recommendedSkills : []).length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {(Array.isArray(insights?.recommendedSkills) ? insights.recommendedSkills : []).map((skill) => (
                <Badge key={skill} variant="outline">
                  {skill}
                </Badge>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-border/70 bg-background/60 p-3 text-sm text-muted-foreground">
                Skill recommendations will appear once profile signals are available.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-card/85">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Milestone className="h-4 w-4" />
              90-Day Action Roadmap
            </CardTitle>
            <CardDescription>Execution sequence to convert insights into outcomes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(Array.isArray(insights?.actionRoadmap) ? insights.actionRoadmap : []).length > 0 ? (
              (Array.isArray(insights?.actionRoadmap) ? insights.actionRoadmap : []).map((step) => (
              <div key={step.phase} className="rounded-lg border border-border/70 bg-background/60 p-3">
                <p className="font-medium">{step.phase}</p>
                <p className="text-sm text-muted-foreground">{step.goal}</p>
              </div>
              ))
            ) : (
              <div className="rounded-lg border border-border/70 bg-background/60 p-3 text-sm text-muted-foreground">
                Action roadmap unavailable right now. Refresh after profile updates.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/85">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" />
              Strategic Risk Alerts
            </CardTitle>
            <CardDescription>Blind spots that can reduce interview and offer velocity</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(Array.isArray(insights?.riskAlerts) ? insights.riskAlerts : []).length > 0 ? (
              (Array.isArray(insights?.riskAlerts) ? insights.riskAlerts : []).map((alert) => (
              <div key={alert} className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                {alert}
              </div>
              ))
            ) : (
              <div className="rounded-lg border border-border/70 bg-background/60 p-3 text-sm text-muted-foreground">
                No critical risk alerts detected for current profile snapshot.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardView;
