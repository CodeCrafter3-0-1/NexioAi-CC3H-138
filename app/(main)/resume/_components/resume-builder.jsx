"use client";

import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Download,
  Edit,
  LayoutTemplate,
  Loader2,
  Monitor,
  Palette,
  Save,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { generateResumeWithAI, saveResume } from "@/actions/resume";
import { EntryForm } from "./entry-form";
import ResumeTemplatePreview from "./resume-template-preview";
import useFetch from "@/hooks/use-fetch";
import { useUser } from "@clerk/nextjs";
import { entriesToMarkdown } from "@/app/lib/helper";
import { resumeSchema } from "@/app/lib/schema";

export default function ResumeBuilder({ initialContent }) {
  const [activeTab, setActiveTab] = useState("edit");
  const [previewContent, setPreviewContent] = useState(initialContent);
  const { user } = useUser();
  const [resumeMode, setResumeMode] = useState("preview");
  const [targetRole, setTargetRole] = useState("");
  const [resumeTemplate, setResumeTemplate] = useState("executive");
  const [fontScale, setFontScale] = useState("normal");
  const [density, setDensity] = useState("comfortable");
  const [accentColor, setAccentColor] = useState("#1d4ed8");
  const [aiPrompt, setAiPrompt] = useState("");
  const [previewSource, setPreviewSource] = useState("form");

  const TEMPLATE_OPTIONS = [
    {
      id: "executive",
      label: "Executive Navy",
      blurb: "Premium classic layout for leadership and business roles.",
    },
    {
      id: "modern-split",
      label: "Modern Split",
      blurb: "Stylish two-panel profile for product and tech candidates.",
    },
    {
      id: "ats",
      label: "ATS Plain",
      blurb: "Clean parser-safe structure optimized for ATS scanning.",
    },
  ];

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resumeSchema),
    defaultValues: {
      contactInfo: {},
      summary: "",
      skills: "",
      experience: [],
      education: [],
      projects: [],
    },
  });

  const {
    loading: isSaving,
    fn: saveResumeFn,
    data: saveResult,
    error: saveError,
  } = useFetch(saveResume);
  const {
    loading: isGeneratingAI,
    fn: generateResumeWithAIFn,
  } = useFetch(generateResumeWithAI);

  // Watch form fields for preview updates
  const formValues = watch();

  useEffect(() => {
    if (initialContent) setActiveTab("preview");
  }, [initialContent]);

  // Update preview content when form values change
  useEffect(() => {
    if (activeTab === "edit" || previewSource === "form") {
      const newContent = getCombinedContent();
      const nextContent = newContent || initialContent || "";
      setPreviewContent((prev) => (prev === nextContent ? prev : nextContent));
    }
  }, [formValues, activeTab, initialContent, previewSource]);

  // Handle save result
  useEffect(() => {
    if (saveResult && !isSaving) {
      toast.success("Resume saved successfully!");
    }
    if (saveError) {
      toast.error(saveError || "Failed to save resume");
    }
  }, [saveResult, saveError, isSaving]);

  const getContactMarkdown = () => {
    const { contactInfo } = formValues;
    const parts = [];
    if (contactInfo.email) parts.push(`Email: ${contactInfo.email}`);
    if (contactInfo.mobile) parts.push(`Phone: ${contactInfo.mobile}`);
    if (contactInfo.linkedin) parts.push(`[LinkedIn](${contactInfo.linkedin})`);
    if (contactInfo.twitter) parts.push(`[Twitter](${contactInfo.twitter})`);

    return parts.length > 0
      ? `## <div align="center">${user?.fullName || "Candidate"}</div>
        \n\n<div align="center">\n\n${parts.join(" | ")}\n\n</div>`
      : "";
  };

  const getCombinedContent = () => {
    const { summary, skills, experience, education, projects } = formValues;
    return [
      getContactMarkdown(),
      summary && `## Professional Summary\n\n${summary}`,
      skills && `## Skills\n\n${skills}`,
      entriesToMarkdown(experience, "Work Experience"),
      entriesToMarkdown(education, "Education"),
      entriesToMarkdown(projects, "Projects"),
    ]
      .filter(Boolean)
      .join("\n\n");
  };

  const [isGenerating, setIsGenerating] = useState(false);

  const escapeHtml = (value = "") =>
    String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const renderPrintableSections = () => {
    const contact = formValues?.contactInfo || {};
    const skills = String(formValues?.skills || "")
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
    const experience = Array.isArray(formValues?.experience) ? formValues.experience : [];
    const education = Array.isArray(formValues?.education) ? formValues.education : [];
    const projects = Array.isArray(formValues?.projects) ? formValues.projects : [];
    const compact = density === "compact";
    const fontSettings = {
      small: { base: "12px", heading: "24px", section: "15px", spacing: "14px" },
      normal: { base: "13px", heading: "30px", section: "18px", spacing: "18px" },
      large: { base: "15px", heading: "34px", section: "20px", spacing: "22px" },
    };
    const activeFont = fontSettings[fontScale] || fontSettings.normal;

    const sectionEntries = (entries = []) =>
      entries
        .map((entry) => {
          const title = escapeHtml(entry?.title || "");
          const org = escapeHtml(entry?.organization || "");
          const date =
            `${escapeHtml(entry?.startDate || "")}${entry?.startDate || entry?.endDate ? " - " : ""}${
              entry?.current ? "Present" : escapeHtml(entry?.endDate || "")
            }`.trim();
          const desc = escapeHtml(entry?.description || "");
          return `
            <div style="margin-bottom:14px;">
              <div style="font-weight:700;">${title}${org ? ` - ${org}` : ""}</div>
              ${date ? `<div style="font-size:${compact ? "11px" : "12px"};color:#555;">${date}</div>` : ""}
              ${desc ? `<div style="font-size:${activeFont.base};line-height:1.6;white-space:pre-wrap;margin-top:4px;">${desc}</div>` : ""}
            </div>
          `;
        })
        .join("");

    if (resumeTemplate === "ats") {
      return `
        <h1 style="font-size:${activeFont.heading};margin:0;">${escapeHtml(user?.fullName || "Candidate")}</h1>
        <div style="font-size:${activeFont.base};margin-top:6px;">${escapeHtml(targetRole || "")}</div>
        <div style="font-size:${compact ? "11px" : "12px"};margin-top:8px;">
          ${[contact.email, contact.mobile, contact.linkedin, contact.twitter].filter(Boolean).map(escapeHtml).join(" | ")}
        </div>

        ${formValues?.summary ? `<h2 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};border-bottom:1px solid #ccc;">Summary</h2><div style="white-space:pre-wrap;line-height:1.6;font-size:${activeFont.base};">${escapeHtml(formValues.summary)}</div>` : ""}
        ${skills.length ? `<h2 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};border-bottom:1px solid #ccc;">Skills</h2><div style="font-size:${activeFont.base};line-height:1.6;">${skills.map(escapeHtml).join(" | ")}</div>` : ""}
        ${experience.length ? `<h2 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};border-bottom:1px solid #ccc;">Work Experience</h2>${sectionEntries(experience)}` : ""}
        ${education.length ? `<h2 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};border-bottom:1px solid #ccc;">Education</h2>${sectionEntries(education)}` : ""}
        ${projects.length ? `<h2 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};border-bottom:1px solid #ccc;">Projects</h2>${sectionEntries(projects)}` : ""}
      `;
    }

    if (resumeTemplate === "modern-split") {
      return `
        <div style="border:1px solid #dcdcdc;background:#fff;">
          <div style="display:grid;grid-template-columns:40% 60%;">
            <div style="padding:24px;background:linear-gradient(180deg, ${accentColor} 0%, #0f172a 100%);color:#fff;">
              <div style="font-size:${activeFont.heading};font-weight:700;line-height:1.1;">${escapeHtml(user?.fullName || "Candidate")}</div>
              <div style="margin-top:6px;font-size:${activeFont.base};text-transform:uppercase;letter-spacing:1px;">${escapeHtml(targetRole || "Professional Title")}</div>
              <div style="margin-top:12px;font-size:${activeFont.base};line-height:1.6;">
                ${contact.mobile ? `<div>${escapeHtml(contact.mobile)}</div>` : ""}
                ${contact.email ? `<div>${escapeHtml(contact.email)}</div>` : ""}
                ${contact.linkedin ? `<div>${escapeHtml(contact.linkedin)}</div>` : ""}
                ${contact.twitter ? `<div>${escapeHtml(contact.twitter)}</div>` : ""}
              </div>
              ${skills.length ? `<h3 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};">Skills</h3><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">${skills.map((skill) => `<span style="font-size:12px;padding:4px 10px;border:1px solid rgba(255,255,255,.35);border-radius:999px;">${escapeHtml(skill)}</span>`).join("")}</div>` : ""}
              ${education.length ? `<h3 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};">Education</h3>${sectionEntries(education)}` : ""}
            </div>
            <div style="padding:24px;">
              ${formValues?.summary ? `<h3 style="font-size:${activeFont.section};margin:0;color:${accentColor};text-transform:uppercase;letter-spacing:1px;">Profile</h3><div style="margin-top:8px;white-space:pre-wrap;font-size:${activeFont.base};line-height:1.6;">${escapeHtml(formValues.summary)}</div>` : ""}
              ${experience.length ? `<h3 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};color:${accentColor};text-transform:uppercase;letter-spacing:1px;">Experience</h3>${sectionEntries(experience)}` : ""}
              ${projects.length ? `<h3 style="margin-top:${activeFont.spacing};font-size:${activeFont.section};color:${accentColor};text-transform:uppercase;letter-spacing:1px;">Projects</h3>${sectionEntries(projects)}` : ""}
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div style="border:1px solid #dcdcdc;background:#f8f8f8;">
        <div style="background:#26384a;color:#fff;padding:26px 30px;text-align:center;">
          <div style="font-size:${activeFont.heading};letter-spacing:10px;font-weight:600;">${escapeHtml(user?.fullName || "Candidate")}</div>
          <div style="margin-top:10px;font-size:${activeFont.base};letter-spacing:8px;text-transform:uppercase;">${escapeHtml(targetRole || "Professional Title")}</div>
        </div>
        <div style="display:grid;grid-template-columns:34% 66%;">
          <div style="border-right:1px solid #d7d7d7;padding:22px;background:#f0f0f0;">
            <h3 style="border-bottom:1px solid #d7d7d7;padding-bottom:6px;letter-spacing:4px;text-transform:uppercase;font-size:${activeFont.section};">Contact</h3>
            <div style="font-size:${activeFont.base};line-height:1.8;">
              ${contact.mobile ? `<div>${escapeHtml(contact.mobile)}</div>` : ""}
              ${contact.email ? `<div>${escapeHtml(contact.email)}</div>` : ""}
              ${contact.linkedin ? `<div>${escapeHtml(contact.linkedin)}</div>` : ""}
              ${contact.twitter ? `<div>${escapeHtml(contact.twitter)}</div>` : ""}
            </div>
            ${education.length ? `<h3 style="margin-top:${activeFont.spacing};border-bottom:1px solid #d7d7d7;padding-bottom:6px;letter-spacing:4px;text-transform:uppercase;font-size:${activeFont.section};">Education</h3>${sectionEntries(education)}` : ""}
            ${skills.length ? `<h3 style="margin-top:${activeFont.spacing};border-bottom:1px solid #d7d7d7;padding-bottom:6px;letter-spacing:4px;text-transform:uppercase;font-size:${activeFont.section};">Skills</h3><ul style="font-size:${activeFont.base};line-height:1.7;padding-left:18px;margin:8px 0 0;">${skills.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>` : ""}
          </div>
          <div style="padding:22px;">
            ${formValues?.summary ? `<h3 style="border-bottom:1px solid #d7d7d7;padding-bottom:6px;letter-spacing:4px;text-transform:uppercase;font-size:${activeFont.section};">Summary</h3><div style="font-size:${activeFont.base};line-height:1.7;white-space:pre-wrap;">${escapeHtml(formValues.summary)}</div>` : ""}
            ${experience.length ? `<h3 style="margin-top:${activeFont.spacing};border-bottom:1px solid #d7d7d7;padding-bottom:6px;letter-spacing:4px;text-transform:uppercase;font-size:${activeFont.section};">Work Experience</h3>${sectionEntries(experience)}` : ""}
            ${projects.length ? `<h3 style="margin-top:${activeFont.spacing};border-bottom:1px solid #d7d7d7;padding-bottom:6px;letter-spacing:4px;text-transform:uppercase;font-size:${activeFont.section};">Projects</h3>${sectionEntries(projects)}` : ""}
          </div>
        </div>
      </div>
    `;
  };

  const generatePDF = async () => {
    setIsGenerating(true);
    try {
      const content = previewContent || getCombinedContent();
      if (!content) {
        toast.error("Please add content before downloading PDF");
        return;
      }

      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        toast.error("Popup blocked. Please allow popups and try again.");
        return;
      }

      printWindow.document.write(`
        <html>
          <head>
            <title>Resume</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 24px; }
            </style>
          </head>
          <body>
            ${renderPrintableSections()}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    } catch (error) {
      console.error("PDF generation error:", error);
      toast.error("Failed to open PDF print dialog");
    } finally {
      setIsGenerating(false);
    }
  };

  const onSubmit = async (data) => {
    try {
      const formattedContent = previewContent
        .replace(/\n/g, "\n") // Normalize newlines
        .replace(/\n\s*\n/g, "\n\n") // Normalize multiple newlines to double newlines
        .trim();

      await saveResumeFn(formattedContent);
    } catch (error) {
      console.error("Save error:", error);
    }
  };

  const handleReset = () => {
    reset({
      contactInfo: {},
      summary: "",
      skills: "",
      experience: [],
      education: [],
      projects: [],
    });
    setPreviewContent("");
    setTargetRole("");
    setActiveTab("edit");
    setResumeMode("preview");
    setResumeTemplate("executive");
    setFontScale("normal");
    setDensity("comfortable");
    setAccentColor("#1d4ed8");
    setAiPrompt("");
    setPreviewSource("form");
    toast.success("Form reset");
  };

  const handleGenerateResumeWithAI = async () => {
    try {
      const combinedContent = getCombinedContent();
      const payload = {
        fullName: user?.fullName || "",
        targetRole,
        customPrompt: aiPrompt,
        previousContent: previewContent || combinedContent || initialContent || "",
        ...formValues,
      };

      const generated = await generateResumeWithAIFn(payload);
      if (generated) {
        setPreviewContent(generated);
        setPreviewSource("ai");
        setActiveTab("preview");
        setResumeMode("edit");
        toast.success("AI resume generated");
      }
    } catch (error) {
      toast.error(error?.message || "Failed to generate resume with AI");
    }
  };

  const handleShowResume = () => {
    setActiveTab("preview");
    setResumeMode("preview");
  };

  return (
    <div data-color-mode="light" className="space-y-5">
      <div className="rounded-3xl border border-border/70 bg-card/70 p-5 md:p-7">
        <h1 className="font-bold gradient-title text-4xl md:text-6xl">
          Resume Builder
        </h1>
      </div>

      <div className="sticky top-20 z-30 rounded-2xl border border-border/70 bg-background/95 p-3 backdrop-blur">
        <div className="mb-3 rounded-xl border border-border/70 bg-background/70 p-2">
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            AI Prompt (optional)
          </label>
          <Textarea
            value={aiPrompt}
            onChange={(event) => setAiPrompt(event.target.value)}
            placeholder="Example: Rewrite for a Senior Frontend role, highlight measurable impact, keep 1-page ATS format."
            className="min-h-[72px]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={targetRole}
            onChange={(event) => setTargetRole(event.target.value)}
            placeholder="Applying for role (optional)"
            className="w-64"
          />
          <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-2 py-1.5">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
            <Button
              type="button"
              size="sm"
              variant={fontScale === "small" ? "default" : "outline"}
              onClick={() => setFontScale("small")}
            >
              Small
            </Button>
            <Button
              type="button"
              size="sm"
              variant={fontScale === "normal" ? "default" : "outline"}
              onClick={() => setFontScale("normal")}
            >
              Normal
            </Button>
            <Button
              type="button"
              size="sm"
              variant={fontScale === "large" ? "default" : "outline"}
              onClick={() => setFontScale("large")}
            >
              Large
            </Button>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-2 py-1.5">
            <Button
              type="button"
              size="sm"
              variant={density === "compact" ? "default" : "outline"}
              onClick={() => setDensity("compact")}
            >
              Compact
            </Button>
            <Button
              type="button"
              size="sm"
              variant={density === "comfortable" ? "default" : "outline"}
              onClick={() => setDensity("comfortable")}
            >
              Comfortable
            </Button>
          </div>
          {resumeTemplate !== "ats" && (
            <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-2 py-1.5">
              <Palette className="h-4 w-4 text-muted-foreground" />
              <input
                type="color"
                aria-label="Accent color"
                value={accentColor}
                onChange={(event) => setAccentColor(event.target.value)}
                className="h-8 w-10 cursor-pointer rounded border border-border bg-transparent p-1"
              />
            </div>
          )}
          <Button
            type="button"
            variant="secondary"
            onClick={handleGenerateResumeWithAI}
            disabled={isGeneratingAI}
          >
            {isGeneratingAI ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate with AI
              </>
            )}
          </Button>
          <Button
            type="button"
            variant={previewSource === "form" ? "default" : "outline"}
            onClick={() => setPreviewSource("form")}
          >
            Use Form Preview
          </Button>
          <Button
            type="button"
            variant={previewSource === "ai" ? "default" : "outline"}
            onClick={() => setPreviewSource("ai")}
            disabled={!previewContent}
          >
            Use AI Markdown
          </Button>
          <Button type="button" variant="outline" onClick={handleShowResume}>
            Show Resume
          </Button>
          <Button
            variant="destructive"
            onClick={handleSubmit(onSubmit)}
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Submit Resume
              </>
            )}
          </Button>
          <Button onClick={generatePDF} disabled={isGenerating}>
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating PDF...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download PDF
              </>
            )}
          </Button>
          <Button type="button" variant="outline" onClick={handleReset}>
            Reset
          </Button>
        </div>
        <div className="mt-3">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <LayoutTemplate className="h-4 w-4" />
            Choose Resume Template
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            {TEMPLATE_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setResumeTemplate(item.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  resumeTemplate === item.id
                    ? "border-primary bg-primary/10"
                    : "border-border/70 bg-background/70 hover:border-primary/60"
                }`}
              >
                <p className="font-semibold">{item.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.blurb}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="border border-border/70 bg-background/70 p-1">
          <TabsTrigger value="edit">Form</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>

        <TabsContent value="edit">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Contact Information */}
            <div className="space-y-4 rounded-2xl border border-border/70 bg-card/80 p-5">
              <h3 className="text-lg font-medium">Contact Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border border-border/70 rounded-lg bg-background/60">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <Input
                    {...register("contactInfo.email")}
                    type="email"
                    placeholder="your@email.com"
                    error={errors.contactInfo?.email}
                  />
                  {errors.contactInfo?.email && (
                    <p className="text-sm text-red-500">
                      {errors.contactInfo.email.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Mobile Number</label>
                  <Input
                    {...register("contactInfo.mobile")}
                    type="tel"
                    placeholder="+1 234 567 8900"
                  />
                  {errors.contactInfo?.mobile && (
                    <p className="text-sm text-red-500">
                      {errors.contactInfo.mobile.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">LinkedIn URL</label>
                  <Input
                    {...register("contactInfo.linkedin")}
                    type="url"
                    placeholder="https://linkedin.com/in/your-profile"
                  />
                  {errors.contactInfo?.linkedin && (
                    <p className="text-sm text-red-500">
                      {errors.contactInfo.linkedin.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Twitter/X Profile
                  </label>
                  <Input
                    {...register("contactInfo.twitter")}
                    type="url"
                    placeholder="https://twitter.com/your-handle"
                  />
                  {errors.contactInfo?.twitter && (
                    <p className="text-sm text-red-500">
                      {errors.contactInfo.twitter.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="space-y-4 rounded-2xl border border-border/70 bg-card/80 p-5">
              <h3 className="text-lg font-medium">Professional Summary</h3>
              <Controller
                name="summary"
                control={control}
                render={({ field }) => (
                  <Textarea
                    {...field}
                    className="h-32"
                    placeholder="Write a compelling professional summary..."
                    error={errors.summary}
                  />
                )}
              />
              {errors.summary && (
                <p className="text-sm text-red-500">{errors.summary.message}</p>
              )}
            </div>

            {/* Skills */}
            <div className="space-y-4 rounded-2xl border border-border/70 bg-card/80 p-5">
              <h3 className="text-lg font-medium">Skills</h3>
              <Controller
                name="skills"
                control={control}
                render={({ field }) => (
                  <Textarea
                    {...field}
                    className="h-32"
                    placeholder="List your key skills..."
                    error={errors.skills}
                  />
                )}
              />
              {errors.skills && (
                <p className="text-sm text-red-500">{errors.skills.message}</p>
              )}
            </div>

            {/* Experience */}
            <div className="space-y-4 rounded-2xl border border-border/70 bg-card/80 p-5">
              <h3 className="text-lg font-medium">Work Experience</h3>
              <Controller
                name="experience"
                control={control}
                render={({ field }) => (
                  <EntryForm
                    type="Experience"
                    entries={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.experience && (
                <p className="text-sm text-red-500">
                  {errors.experience.message}
                </p>
              )}
            </div>

            {/* Education */}
            <div className="space-y-4 rounded-2xl border border-border/70 bg-card/80 p-5">
              <h3 className="text-lg font-medium">Education</h3>
              <Controller
                name="education"
                control={control}
                render={({ field }) => (
                  <EntryForm
                    type="Education"
                    entries={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.education && (
                <p className="text-sm text-red-500">
                  {errors.education.message}
                </p>
              )}
            </div>

            {/* Projects */}
            <div className="space-y-4 rounded-2xl border border-border/70 bg-card/80 p-5">
              <h3 className="text-lg font-medium">Projects</h3>
              <Controller
                name="projects"
                control={control}
                render={({ field }) => (
                  <EntryForm
                    type="Project"
                    entries={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.projects && (
                <p className="text-sm text-red-500">
                  {errors.projects.message}
                </p>
              )}
            </div>
          </form>
        </TabsContent>

        <TabsContent value="preview">
          <div className="mb-3 rounded-lg border border-border/70 bg-background/60 p-3 text-sm">
            <span className="font-medium">Resume View:</span>{" "}
            {previewSource === "ai" ? "AI Markdown" : "Form Template"} |{" "}
            <span className="font-medium">Template:</span>{" "}
            {resumeTemplate === "modern-split"
              ? "Modern Split"
              : resumeTemplate === "ats"
              ? "ATS Plain"
              : "Executive Navy"}
          </div>
          {activeTab === "preview" && (
            <Button
              variant="link"
              type="button"
              className="mb-2"
              onClick={() =>
                setResumeMode(resumeMode === "preview" ? "edit" : "preview")
              }
            >
              {resumeMode === "preview" ? (
                <>
                  <Edit className="h-4 w-4" />
                  Edit Resume
                </>
              ) : (
                <>
                  <Monitor className="h-4 w-4" />
                  Show Preview
                </>
              )}
            </Button>
          )}

          {activeTab === "preview" && resumeMode !== "preview" && (
            <div className="mb-2 flex items-center gap-2 rounded-lg border-2 border-yellow-500/60 bg-yellow-500/10 p-3 text-yellow-600 dark:text-yellow-300">
              <AlertTriangle className="h-5 w-5" />
              <span className="text-sm">
                You will lose edited markdown if you update the form data.
              </span>
            </div>
          )}
          <div className="border border-border/70 rounded-lg bg-card/85">
              {resumeMode === "preview" ? (
                <ResumeTemplatePreview
                  data={formValues}
                  fullName={user?.fullName || "Candidate"}
                  targetRole={targetRole}
                  template={resumeTemplate}
                  preferFallbackContent={previewSource === "ai"}
                  fontScale={fontScale}
                  density={density}
                  accentColor={accentColor}
                  fallbackContent={previewContent}
                />
              ) : (
                <Textarea
                  value={previewContent}
                  onChange={(event) => {
                    setPreviewSource("ai");
                    setPreviewContent(event.target.value);
                  }}
                  className="min-h-[800px] rounded-none border-0 font-mono text-sm leading-6"
                />
              )}
            </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
