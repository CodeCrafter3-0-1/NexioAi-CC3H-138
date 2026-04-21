"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function ResumeFetcherPage() {
  const [resumeFile, setResumeFile] = useState(null);
  const [upgradeProfile, setUpgradeProfile] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [skills, setSkills] = useState([]);
  const [resumeText, setResumeText] = useState("");
  const [resumeData, setResumeData] = useState(null);

  const handleFetch = async () => {
    if (!resumeFile) return;

    setLoading(true);
    setErrorMessage("");
    setProfileMessage("");
    setSkills([]);
    setResumeText("");
    setResumeData(null);

    try {
      const formData = new FormData();
      formData.append("file", resumeFile);
      formData.append("upgradeProfile", upgradeProfile ? "1" : "0");

      const response = await fetch("/api/resume-fetcher", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.error || "Failed to fetch resume data.");
        return;
      }

      setSkills(data.skills || []);
      setResumeText(data.extractedResumeText || "");
      setResumeData(data.resumeData || null);
      setProfileMessage(data.profileMessage || "");
    } catch (error) {
      console.error("Resume fetcher failed:", error);
      setErrorMessage("Something went wrong while fetching resume data.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="mb-6 text-3xl font-bold">Resume Fetcher</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Upload Resume</CardTitle>
          <CardDescription>
            Upload your resume to fetch complete data and current skills
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="resume-file">Resume File (PDF)</Label>
            <Input
              id="resume-file"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="upgrade-profile"
              type="checkbox"
              checked={upgradeProfile}
              onChange={(e) => setUpgradeProfile(e.target.checked)}
            />
            <Label htmlFor="upgrade-profile" className="cursor-pointer">
              Upgrade profile using fetched resume skills
            </Label>
          </div>

          <Button onClick={handleFetch} disabled={!resumeFile || loading}>
            Fetch Resume Data
          </Button>
          {loading && <Progress value={50} className="w-full" />}

          {errorMessage && (
            <div className="rounded-lg border border-red-400/40 bg-red-400/10 p-3 text-sm text-red-300">
              {errorMessage}
            </div>
          )}
          {profileMessage && (
            <div className="rounded-lg border border-blue-400/40 bg-blue-400/10 p-3 text-sm text-blue-200">
              {profileMessage}
            </div>
          )}
        </CardContent>
      </Card>

      {skills.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Extracted Skills</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {skills.map((skill, index) => (
              <Badge key={index} variant="secondary">
                {skill}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      {resumeData && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Fetched Resume Data</CardTitle>
            <CardDescription>Structured details extracted from your resume</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="font-semibold">Name:</span> {resumeData.name || "Not detected"}</p>
            <p><span className="font-semibold">Email:</span> {resumeData.email || "Not detected"}</p>
            <p><span className="font-semibold">Phone:</span> {resumeData.phone || "Not detected"}</p>
            <p><span className="font-semibold">LinkedIn:</span> {resumeData.linkedin || "Not detected"}</p>
            <p><span className="font-semibold">GitHub:</span> {resumeData.github || "Not detected"}</p>
          </CardContent>
        </Card>
      )}

      {resumeText && (
        <Card>
          <CardHeader>
            <CardTitle>Extracted Resume (Full Text)</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea value={resumeText} readOnly className="min-h-64" />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
