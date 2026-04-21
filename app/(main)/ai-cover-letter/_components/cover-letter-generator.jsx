"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { generateCoverLetter } from "@/actions/cover-letter";
import useFetch from "@/hooks/use-fetch";
import { coverLetterSchema } from "@/app/lib/schema";

export default function CoverLetterGenerator() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(coverLetterSchema),
    defaultValues: {
      companyName: "",
      jobTitle: "",
      jobDescription: "",
      whyCompany: "",
      achievements: "",
      candidateName: "",
    },
  });

  const {
    loading: generating,
    fn: generateLetterFn,
    data: generatedLetter,
  } = useFetch(generateCoverLetter);

  useEffect(() => {
    if (!generatedLetter) return;
    toast.success("Cover letter generated successfully!");
    router.push(`/ai-cover-letter/${generatedLetter.id}`);
    reset();
  }, [generatedLetter, router, reset]);

  const onSubmit = async (data) => {
    try {
      await generateLetterFn(data);
    } catch (error) {
      toast.error(error.message || "Failed to generate cover letter");
    }
  };

  const values = watch();
  const checklist = [
    { id: "role", label: "Exact job title + company", done: Boolean(values.companyName?.trim() && values.jobTitle?.trim()) },
    { id: "why", label: "Specific reason for this company", done: Boolean(values.whyCompany?.trim()?.length >= 12) },
    { id: "skills", label: "Relevant role context in job description", done: Boolean(values.jobDescription?.trim()?.length >= 20) },
    { id: "metrics", label: "1-2 measurable achievements", done: Boolean(values.achievements?.trim()?.length >= 20) },
    { id: "name", label: "Professional sign-off name", done: Boolean(values.candidateName?.trim()?.length >= 2) },
  ];
  const completeCount = checklist.filter((item) => item.done).length;
  const isChecklistComplete = completeCount === checklist.length;

  return (
    <div className="space-y-6">
      <Card className="border-border/70 bg-card/80">
        <CardHeader>
          <CardTitle>What to Include</CardTitle>
          <CardDescription>
            Use this checklist for stronger, job-focused cover letters.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p className="text-xs">
            Completion: <span className="font-semibold">{completeCount}/{checklist.length}</span>
          </p>
          {checklist.map((item, index) => (
            <p key={item.id} className={item.done ? "text-emerald-400" : ""}>
              {index + 1}. {item.label} {item.done ? "[Done]" : "[Missing]"}
            </p>
          ))}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-card/80">
        <CardHeader>
          <CardTitle>Job Details</CardTitle>
          <CardDescription>
            Provide information about the position you are applying for
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name</Label>
                <Input
                  id="companyName"
                  placeholder="Enter company name"
                  {...register("companyName")}
                />
                {errors.companyName && (
                  <p className="text-sm text-red-500">{errors.companyName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="jobTitle">Job Title</Label>
                <Input
                  id="jobTitle"
                  placeholder="Enter job title"
                  {...register("jobTitle")}
                />
                {errors.jobTitle && (
                  <p className="text-sm text-red-500">{errors.jobTitle.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="candidateName">Your Name</Label>
              <Input
                id="candidateName"
                placeholder="Enter your full name"
                {...register("candidateName")}
              />
              {errors.candidateName && (
                <p className="text-sm text-red-500">{errors.candidateName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="jobDescription">Job Description</Label>
              <Textarea
                id="jobDescription"
                placeholder="Paste the job description here"
                className="h-32"
                {...register("jobDescription")}
              />
              {errors.jobDescription && (
                <p className="text-sm text-red-500">{errors.jobDescription.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="whyCompany">Why This Company</Label>
              <Textarea
                id="whyCompany"
                placeholder="Add specific reasons you want this company (mission, products, team, market impact)"
                className="h-24"
                {...register("whyCompany")}
              />
              {errors.whyCompany && (
                <p className="text-sm text-red-500">{errors.whyCompany.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="achievements">Measurable Achievements</Label>
              <Textarea
                id="achievements"
                placeholder="Example: Reduced API latency by 38%, delivered feature adopted by 12k users, cut bug leakage by 25%"
                className="h-24"
                {...register("achievements")}
              />
              {errors.achievements && (
                <p className="text-sm text-red-500">{errors.achievements.message}</p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-border/80 bg-background/70 hover:bg-accent/70"
                onClick={() => reset()}
                disabled={generating}
              >
                Reset
              </Button>
              <Button type="submit" className="rounded-xl" disabled={generating || !isChecklistComplete}>
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  "Generate Cover Letter"
                )}
              </Button>
            </div>
            {!isChecklistComplete && (
              <p className="text-xs text-amber-500">
                Complete all checklist items to generate the strongest application letter.
              </p>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
