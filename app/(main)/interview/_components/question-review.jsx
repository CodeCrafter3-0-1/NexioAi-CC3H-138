"use client";

import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function QuestionReview({
  questions = [],
  title = "Question-by-Question Review",
  description = "Open any question to see your answer, the correct answer, and explanation.",
}) {
  if (!questions.length) return null;

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>

      <Accordion type="single" collapsible className="space-y-3">
        {questions.map((item) => (
          <AccordionItem
            key={item.id}
            value={item.id}
            className="overflow-hidden rounded-lg border border-zinc-800 px-4"
          >
            <AccordionTrigger className="py-3 hover:no-underline">
              <div className="flex w-full items-start justify-between gap-3 pr-2">
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">
                    Question {item.number} {item.topic ? `| ${item.topic}` : ""}
                  </p>
                  <p className="text-sm font-medium">{item.question}</p>
                </div>
                <Badge variant={item.isCorrect ? "default" : "destructive"}>
                  {item.isCorrect ? "Correct" : "Incorrect"}
                </Badge>
              </div>
            </AccordionTrigger>

            <AccordionContent className="space-y-3 pb-3">
              <div className="rounded-md border border-zinc-800 bg-zinc-950/60 p-3">
                <p className="text-xs text-muted-foreground">Your answer</p>
                <p className={`text-sm ${item.isCorrect ? "text-green-400" : "text-red-400"}`}>
                  {item.yourAnswer}
                </p>
              </div>

              {!item.isCorrect && (
                <div className="rounded-md border border-zinc-800 bg-zinc-950/60 p-3">
                  <p className="text-xs text-muted-foreground">Correct answer</p>
                  <p className="text-sm text-green-400">{item.correctAnswer}</p>
                </div>
              )}

              <div className="rounded-md border border-zinc-800 bg-zinc-950/60 p-3">
                <p className="text-xs text-muted-foreground">Why this is correct</p>
                <p className="text-sm text-muted-foreground">{item.explanation}</p>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
