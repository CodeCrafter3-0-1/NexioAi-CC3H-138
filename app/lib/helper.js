export function entriesToMarkdown(entries = [], sectionTitle = "Section") {
  if (!Array.isArray(entries) || entries.length === 0) return "";

  const lines = entries
    .map((entry) => {
      const title = String(entry?.title || "").trim();
      const organization = String(entry?.organization || "").trim();
      const startDate = String(entry?.startDate || "").trim();
      const endDate = String(entry?.endDate || "").trim();
      const description = String(entry?.description || "").trim();
      const current = Boolean(entry?.current);

      const headingParts = [title, organization && `@ ${organization}`].filter(Boolean);
      const heading = headingParts.length ? `### ${headingParts.join(" ")}` : "";

      const dateRange = startDate || endDate || current ? `${startDate}${startDate || endDate ? " - " : ""}${current ? "Present" : endDate}`.trim() : "";

      return [heading, dateRange, description].filter(Boolean).join("\n\n");
    })
    .filter(Boolean);

  if (!lines.length) return "";
  return `## ${sectionTitle}\n\n${lines.join("\n\n")}`;
}
