"use client";

import { useState } from "react";
import Quiz from "./quiz";
import StatsCards from "./stats-cards";
import PerformanceChart from "./performance-charts";
import QuizList from "./quiz-list";
import AssessmentAnalysis from "./assessment-analysis";
import { Button } from "@/components/ui/button";
import { BarChart3, BrainCircuit, Sparkles } from "lucide-react";

export default function InterviewWorkspace({
  initialAssessments = [],
  isSignedIn = false,
}) {
  const [activeTab, setActiveTab] = useState("quiz");
  const [assessments, setAssessments] = useState(initialAssessments);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    initialAssessments[0]?.id || null
  );

  const hasAnalysis = assessments.length > 0;

  const handleQuizCompleted = (result) => {
    if (!result) return;

    setAssessments((prev) => {
      const merged = [result, ...prev];
      const byId = new Map();
      for (const item of merged) {
        const key = item?.id || `${item?.createdAt}-${item?.quizScore}`;
        if (!byId.has(key)) byId.set(key, item);
      }
      return Array.from(byId.values()).sort(
        (a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0)
      );
    });

    setSelectedAssessmentId(result.id || `${result.createdAt}-${result.quizScore}`);
    setActiveTab("analysis");

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const selectedAssessment = assessments.find(
    (item) =>
      (item.id || `${item.createdAt}-${item.quizScore}`) === selectedAssessmentId
  ) || assessments[0];

  const selectedAssessmentKey = selectedAssessment
    ? selectedAssessment.id || `${selectedAssessment.createdAt}-${selectedAssessment.quizScore}`
    : null;

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-border/70 bg-card/70 p-5 md:p-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-500 dark:text-blue-100">
              <Sparkles className="h-3.5 w-3.5" />
              Interview Lab
            </p>
            <h1 className="text-4xl font-bold gradient-title md:text-6xl">
              Interview Preparation
            </h1>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/70 bg-background/60 p-2">
            <Button
              variant={activeTab === "quiz" ? "default" : "ghost"}
              onClick={() => setActiveTab("quiz")}
              className="h-10 rounded-lg"
            >
              <BrainCircuit className="mr-2 h-4 w-4" />
              Quiz
            </Button>
            <Button
              variant={activeTab === "analysis" ? "default" : "ghost"}
              onClick={() => setActiveTab("analysis")}
              disabled={!hasAnalysis}
              className="h-10 rounded-lg"
            >
              <BarChart3 className="mr-2 h-4 w-4" />
              Analysis
            </Button>
          </div>
        </div>
      </div>

      {activeTab === "quiz" ? (
        <div className="space-y-4">
          {!isSignedIn && (
            <p className="text-sm text-muted-foreground">
              You can attempt quiz now. Sign in is required only to save results permanently.
            </p>
          )}
          <Quiz
            onQuizCompleted={handleQuizCompleted}
            requireSignInToSave={!isSignedIn}
          />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-end">
            <Button onClick={() => setActiveTab("quiz")}>Start Quiz Again</Button>
          </div>

          <StatsCards assessments={assessments} />
          <PerformanceChart assessments={assessments} />
          <AssessmentAnalysis assessment={selectedAssessment} />
          <QuizList
            assessments={assessments}
            selectedId={selectedAssessmentKey}
            onSelect={setSelectedAssessmentId}
          />
        </div>
      )}
    </div>
  );
}
