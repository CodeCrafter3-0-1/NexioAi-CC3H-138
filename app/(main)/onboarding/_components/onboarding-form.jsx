"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import useFetch from "@/hooks/use-fetch";
import { onboardingSchema } from "@/app/lib/schema";
import { updateUser } from "@/actions/user";

const OnboardingForm = ({ industries }) => {
  const router = useRouter();
  const [selectedIndustry, setSelectedIndustry] = useState(null);

  const {
    loading: updateLoading,
    fn: updateUserFn,
    data: updateResult,
    error: updateError,
  } = useFetch(updateUser);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(onboardingSchema),
  });

  const watchIndustry = watch("industry");

  const onSubmit = async (values) => {
    const formattedIndustry = `${values.industry}-${values.subIndustry
      .toLowerCase()
      .replace(/ /g, "-")}`;

    try {
      await updateUserFn({
        ...values,
        industry: formattedIndustry,
      });
    } catch {
      // handled by updateError effect
    }
  };

  useEffect(() => {
    if (updateResult?.success && !updateLoading) {
      toast.success("Profile completed successfully!");
      router.push("/dashboard");
      router.refresh();
    }
  }, [updateResult, updateLoading, router]);

  useEffect(() => {
    if (updateError && !updateLoading) {
      toast.error(updateError);
    }
  }, [updateError, updateLoading]);

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-[#090c12] px-4 py-10 text-zinc-100 md:py-14">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-8 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute -right-20 bottom-8 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
      </div>

      <Card className="relative mx-auto w-full max-w-2xl border-zinc-800/80 bg-zinc-950/80 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm">
        <CardHeader className="gap-3">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200">
            <Sparkles className="h-3.5 w-3.5" />
            Profile Setup
          </div>
          <CardTitle className="text-3xl font-semibold tracking-tight text-zinc-50 md:text-4xl">
            Complete Your Profile
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Add your professional details so we can personalize your dashboard.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-zinc-200">Industry</Label>
              <Select
                onValueChange={(value) => {
                  setValue("industry", value);
                  const found = industries.find((i) => i.id === value);
                  setSelectedIndustry(found || null);
                  setValue("subIndustry", "");
                }}
              >
                <SelectTrigger className="h-11 w-full border-zinc-700 bg-zinc-900/70 text-zinc-100">
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent className="max-h-72 border-zinc-700 bg-zinc-950 text-zinc-100">
                  {industries.map((ind) => (
                    <SelectItem key={ind.id} value={ind.id}>
                      {ind.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.industry && (
                <p className="text-sm text-rose-400">{errors.industry.message}</p>
              )}
            </div>

            {watchIndustry && selectedIndustry && (
              <div className="space-y-2">
                <Label className="text-zinc-200">Specialization</Label>
                <Select onValueChange={(value) => setValue("subIndustry", value)}>
                  <SelectTrigger className="h-11 w-full border-zinc-700 bg-zinc-900/70 text-zinc-100">
                    <SelectValue placeholder="Select specialization" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72 border-zinc-700 bg-zinc-950 text-zinc-100">
                    {selectedIndustry.subIndustries.map((sub) => (
                      <SelectItem key={sub} value={sub}>
                        {sub}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.subIndustry && (
                  <p className="text-sm text-rose-400">{errors.subIndustry.message}</p>
                )}
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-zinc-200">Years of Experience</Label>
                <Input
                  type="number"
                  min="0"
                  max="50"
                  placeholder="Enter experience"
                  className="h-11 border-zinc-700 bg-zinc-900/70 text-zinc-100 placeholder:text-zinc-500"
                  {...register("experience")}
                />
                {errors.experience && (
                  <p className="text-sm text-rose-400">{errors.experience.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-200">Skills</Label>
                <Input
                  placeholder="e.g. Python, React, SQL"
                  className="h-11 border-zinc-700 bg-zinc-900/70 text-zinc-100 placeholder:text-zinc-500"
                  {...register("skills")}
                />
                {errors.skills && (
                  <p className="text-sm text-rose-400">{errors.skills.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-200">Professional Bio</Label>
              <Textarea
                placeholder="Tell us about yourself..."
                className="min-h-[130px] border-zinc-700 bg-zinc-900/70 text-zinc-100 placeholder:text-zinc-500"
                {...register("bio")}
              />
              {errors.bio && (
                <p className="text-sm text-rose-400">{errors.bio.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" />
                This helps us personalize your recommendations.
              </span>
            </div>

            <Button
              type="submit"
              className="h-11 w-full bg-cyan-500 font-semibold text-zinc-950 hover:bg-cyan-400"
              disabled={updateLoading}
            >
              {updateLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Complete Profile"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default OnboardingForm;
