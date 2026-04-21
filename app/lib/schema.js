import { z } from "zod";

export const onboardingSchema = z.object({
  industry: z.string({ required_error: "Please select an industry" }),
  subIndustry: z.string({ required_error: "Please select a specialization" }),
  experience: z
    .string()
    .transform((val) => Number.parseInt(val, 10))
    .pipe(z.number().min(0, "Experience must be at least 0").max(50, "Experience cannot exceed 50")),
  skills: z.string().min(1, "Please add at least one skill"),
  bio: z.string().min(10, "Bio must be at least 10 characters"),
});

export const coverLetterSchema = z.object({
  companyName: z.string().min(2, "Company name must be at least 2 characters"),
  jobTitle: z.string().min(2, "Job title must be at least 2 characters"),
  jobDescription: z.string().min(20, "Job description must be at least 20 characters"),
  whyCompany: z.string().min(12, "Add a specific reason why this company"),
  achievements: z.string().min(20, "Add 1-2 measurable achievements"),
  candidateName: z.string().min(2, "Candidate name is required"),
});

export const entrySchema = z
  .object({
    title: z.string().min(2, "Title must be at least 2 characters"),
    organization: z.string().min(2, "Organization must be at least 2 characters"),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().optional(),
    description: z.string().min(10, "Description must be at least 10 characters"),
    current: z.boolean().default(false),
  })
  .refine((data) => data.current || Boolean(data.endDate), {
    message: "End date is required unless this is your current role",
    path: ["endDate"],
  });

const contactInfoSchema = z.object({
  email: z.string().email("Please enter a valid email").optional().or(z.literal("")),
  mobile: z.string().optional(),
  linkedin: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  twitter: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
});

export const resumeSchema = z.object({
  contactInfo: contactInfoSchema.default({}),
  summary: z.string().min(20, "Summary must be at least 20 characters"),
  skills: z.string().min(2, "Skills are required"),
  experience: z.array(entrySchema).default([]),
  education: z.array(entrySchema).default([]),
  projects: z.array(entrySchema).default([]),
});
