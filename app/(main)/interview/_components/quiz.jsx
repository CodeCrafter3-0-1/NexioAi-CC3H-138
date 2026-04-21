"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, Sparkles } from "lucide-react";
import { generateQuiz, saveQuizResult } from "@/actions/interview";
import QuizResult from "./quiz-result";
import useFetch from "@/hooks/use-fetch";

function InlineLoader() {
  return (
    <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-muted">
      <div className="h-full w-1/3 animate-pulse rounded bg-primary" />
    </div>
  );
}

export default function Quiz({ onQuizCompleted, requireSignInToSave = true }) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [quizStartedAt, setQuizStartedAt] = useState(null);

  const {
    loading: generatingQuiz,
    fn: generateQuizFn,
    data: quizData,
  } = useFetch(generateQuiz);

  const {
    loading: savingResult,
    fn: saveQuizResultFn,
    data: resultData,
    setData: setResultData,
  } = useFetch(saveQuizResult);

  useEffect(() => {
    const questions = Array.isArray(quizData?.questions)
      ? quizData.questions
      : Array.isArray(quizData)
      ? quizData
      : null;

    if (questions) {
      setAnswers(new Array(questions.length).fill(null));
      setQuizStartedAt(Date.now());
    }
  }, [quizData]);

  useEffect(() => {
    if (quizData?.meta?.degraded) {
      toast.error("Live API had issues. Loaded best available question set.");
    }
  }, [quizData]);

  const handleAnswer = (answer) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = answer;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    const questions = Array.isArray(quizData?.questions)
      ? quizData.questions
      : Array.isArray(quizData)
      ? quizData
      : [];

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setShowExplanation(false);
    } else {
      finishQuiz();
    }
  };

  const calculateScore = () => {
    const questions = Array.isArray(quizData?.questions)
      ? quizData.questions
      : Array.isArray(quizData)
      ? quizData
      : [];

    let correct = 0;
    answers.forEach((answer, index) => {
      if (answer === questions[index]?.correctAnswer) {
        correct++;
      }
    });
    return questions.length ? (correct / questions.length) * 100 : 0;
  };

  const finishQuiz = async () => {
    const questions = Array.isArray(quizData?.questions)
      ? quizData.questions
      : Array.isArray(quizData)
      ? quizData
      : [];

    const durationSec = quizStartedAt
      ? Math.max(1, Math.round((Date.now() - quizStartedAt) / 1000))
      : null;

    const score = calculateScore();
    const questionResults = questions.map((q, index) => ({
      question: q.question,
      answer: q.correctAnswer,
      userAnswer: answers[index] ?? null,
      isCorrect: q.correctAnswer === answers[index],
      explanation: q.explanation,
    }));

    try {
      const saved = await saveQuizResultFn({
        questions,
        answers,
        score,
        quizMeta: quizData?.meta || {},
        clientContext: {
          durationSec,
          totalQuestions: questions.length,
          completedAt: new Date().toISOString(),
        },
      });
      const isLocalOnly =
        saved?.isSaved === false ||
        saved?.userId === "local-user" ||
        String(saved?.id || "").startsWith("local-");

      if (isLocalOnly && requireSignInToSave) {
        toast.error("Result generated locally. Sign in to save quiz history to your account.");
      } else {
        toast.success("Quiz completed and saved.");
      }

      onQuizCompleted?.(saved);
    } catch (error) {
      const localResult = {
        id: `local-${Date.now()}`,
        attemptNo: 1,
        quizScore: score,
        questions: questionResults,
        category: "Technical",
        durationSec,
        sourceProvider: quizData?.meta?.provider || "quizapi",
        generationMeta: quizData?.meta || {},
        improvementTip:
          "Review weak areas from this attempt and retry with focused practice.",
        createdAt: new Date().toISOString(),
      };

      setResultData(localResult);
      onQuizCompleted?.(localResult);

      if (requireSignInToSave) {
        toast.error("Result shown locally. Sign in again to save permanently.");
      } else {
        toast.error(error.message || "Could not save result. Showing local result.");
      }
    }
  };

  const startNewQuiz = () => {
    setCurrentQuestion(0);
    setAnswers([]);
    setShowExplanation(false);
    setQuizStartedAt(null);
    setResultData(null);
    handleGenerateQuiz();
  };

  const handleGenerateQuiz = async () => {
    try {
      await generateQuizFn();
    } catch (error) {
      const message = String(error?.message || "");
      if (message.includes("INTERVIEW_API_KEY_MISSING")) {
        toast.error("Interview API key is missing in environment configuration.");
      } else {
        toast.error(error?.message || "Failed to generate quiz");
      }
    }
  };

  if (generatingQuiz) {
    return <InlineLoader />;
  }

  // Show results if quiz is completed
  if (resultData) {
    return (
      <div className="mx-2">
        <QuizResult result={resultData} onStartNew={startNewQuiz} />
      </div>
    );
  }

  if (!quizData) {
    return (
      <Card className="mx-2 border-border/70 bg-card/80">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-blue-500" />
            Ready to test your knowledge?
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            This quiz contains 10 questions specific to your industry and
            skills. Take your time and choose the best answer for each question.
          </p>
        </CardContent>
        <CardFooter>
          <Button
            onClick={handleGenerateQuiz}
            className="w-full rounded-xl"
            disabled={generatingQuiz}
          >
            {generatingQuiz ? "Generating Quiz..." : "Start Quiz"}
            {!generatingQuiz && <ArrowRight className="ml-2 h-4 w-4" />}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  const questions = Array.isArray(quizData?.questions)
    ? quizData.questions
    : Array.isArray(quizData)
    ? quizData
    : [];
  const question = questions[currentQuestion];
  const progress = questions.length ? ((currentQuestion + 1) / questions.length) * 100 : 0;

  if (!question) {
    return (
      <Card className="mx-2 border-border/70 bg-card/80">
        <CardContent className="py-8 text-sm text-muted-foreground">
          No questions available. Start a new quiz.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-2 border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>
          Question {currentQuestion + 1} of {questions.length}
        </CardTitle>
        <Progress value={progress} className="mt-2" />
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-lg font-medium">{question.question}</p>
        <RadioGroup
          onValueChange={handleAnswer}
          value={answers[currentQuestion]}
          className="space-y-2"
        >
          {question.options.map((option, index) => (
            <div
              key={index}
              className={`flex items-center space-x-2 rounded-lg border px-3 py-2 transition-all ${
                answers[currentQuestion] === option
                  ? "border-blue-400/60 bg-blue-500/10"
                  : "border-border/80 hover:border-blue-300/40 hover:bg-accent/50"
              }`}
            >
              <RadioGroupItem value={option} id={`option-${index}`} />
              <Label htmlFor={`option-${index}`}>{option}</Label>
            </div>
          ))}
        </RadioGroup>

        {showExplanation && (
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <p className="font-medium">Explanation:</p>
            <p className="text-muted-foreground">{question.explanation}</p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        {!showExplanation && (
          <Button
            onClick={() => setShowExplanation(true)}
            variant="outline"
            disabled={!answers[currentQuestion]}
          >
            Show Explanation
          </Button>
        )}
        <Button
          onClick={handleNext}
          disabled={!answers[currentQuestion] || savingResult}
          className="ml-auto"
        >
          {savingResult
            ? "Saving..."
            : currentQuestion < questions.length - 1
            ? "Next Question"
            : "Finish Quiz"}
        </Button>
      </CardFooter>
    </Card>
  );
}
