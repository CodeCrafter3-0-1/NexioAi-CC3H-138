"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

function slugify(text = "cover-letter") {
  return String(text || "cover-letter")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function downloadBlob(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export default function CoverLetterPreview({ content, title = "cover-letter" }) {
  const safeContent = String(content || "No cover letter content available.");
  const baseName = slugify(title);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(safeContent);
      toast.success("Cover letter copied to clipboard");
    } catch {
      toast.error("Could not copy content");
    }
  };

  const handleDownloadMarkdown = () => {
    downloadBlob(`${baseName}.md`, safeContent, "text/markdown;charset=utf-8");
  };

  const handleDownloadText = () => {
    downloadBlob(`${baseName}.txt`, safeContent, "text/plain;charset=utf-8");
  };

  const handlePrint = () => {
    const escaped = safeContent
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) {
      toast.error("Popup blocked. Allow popups to print.");
      return;
    }

    win.document.write(`
      <html>
        <head>
          <title>${baseName}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 32px; line-height: 1.55; color: #111; }
            pre { white-space: pre-wrap; font-family: Arial, sans-serif; }
          </style>
        </head>
        <body>
          <pre>${escaped}</pre>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="space-y-4 py-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={handleDownloadMarkdown}>
          Download .md
        </Button>
        <Button type="button" variant="outline" onClick={handleDownloadText}>
          Download .txt
        </Button>
        <Button type="button" variant="outline" onClick={handlePrint}>
          Print / Save PDF
        </Button>
        <Button type="button" variant="outline" onClick={handleCopy}>
          Copy
        </Button>
      </div>

      <pre className="whitespace-pre-wrap rounded-md border bg-muted/20 p-4 text-sm leading-6">
        {safeContent}
      </pre>
    </div>
  );
}
