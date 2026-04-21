"use client";

function toSkillList(skillsText = "") {
  return String(skillsText || "")
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function renderEntry(entry = {}) {
  const title = String(entry?.title || "").trim();
  const organization = String(entry?.organization || "").trim();
  const startDate = String(entry?.startDate || "").trim();
  const endDate = String(entry?.endDate || "").trim();
  const current = Boolean(entry?.current);
  const description = String(entry?.description || "").trim();

  return (
    <div className="mb-4">
      <p className="font-semibold">
        {title}
        {organization ? ` - ${organization}` : ""}
      </p>
      {(startDate || endDate || current) && (
        <p className="text-xs text-muted-foreground">
          {startDate}
          {startDate || endDate ? " - " : ""}
          {current ? "Present" : endDate}
        </p>
      )}
      {description && <p className="mt-1 whitespace-pre-wrap text-sm">{description}</p>}
    </div>
  );
}

function getScaleClasses(fontScale = "normal") {
  if (fontScale === "small") {
    return {
      name: "text-3xl",
      section: "text-lg",
      body: "text-xs",
      gap: "space-y-1.5",
      lineHeight: "leading-6",
      letter: "tracking-[0.28em]",
    };
  }
  if (fontScale === "large") {
    return {
      name: "text-5xl",
      section: "text-2xl",
      body: "text-base",
      gap: "space-y-3",
      lineHeight: "leading-8",
      letter: "tracking-[0.38em]",
    };
  }
  return {
    name: "text-4xl",
    section: "text-xl",
    body: "text-sm",
    gap: "space-y-2",
    lineHeight: "leading-7",
    letter: "tracking-[0.35em]",
  };
}

function hasStructuredData(data = {}, fullName = "") {
  return Boolean(
    String(fullName || "").trim() ||
      String(data?.summary || "").trim() ||
      String(data?.skills || "").trim() ||
      (Array.isArray(data?.experience) && data.experience.length > 0) ||
      (Array.isArray(data?.education) && data.education.length > 0) ||
      (Array.isArray(data?.projects) && data.projects.length > 0)
  );
}

export function ResumeTemplatePreview({
  data = {},
  fullName = "Candidate",
  targetRole = "",
  template = "executive",
  fallbackContent = "",
  preferFallbackContent = false,
  fontScale = "normal",
  density = "comfortable",
  accentColor = "#1d4ed8",
}) {
  const contact = data?.contactInfo || {};
  const skills = toSkillList(data?.skills || "");
  const experience = Array.isArray(data?.experience) ? data.experience : [];
  const education = Array.isArray(data?.education) ? data.education : [];
  const projects = Array.isArray(data?.projects) ? data.projects : [];
  const structured = hasStructuredData(data, fullName);
  const scale = getScaleClasses(fontScale);
  const compact = density === "compact";
  const sectionSpacing = compact ? "mt-4" : "mt-6";
  const entrySpacing = compact ? "mb-3" : "mb-5";

  if ((preferFallbackContent || !structured) && fallbackContent) {
    return (
      <pre className="min-h-[800px] whitespace-pre-wrap p-4 text-sm leading-6">
        {fallbackContent}
      </pre>
    );
  }

  if (template === "ats") {
    return (
      <div className={`min-h-[800px] bg-white p-8 text-black ${scale.lineHeight}`}>
        <h1 className={`${scale.name} font-bold tracking-tight`}>{fullName}</h1>
        {targetRole && <p className={`mt-1 ${scale.body} uppercase tracking-wide`}>{targetRole}</p>}
        <p className={`mt-2 ${scale.body}`}>
          {[contact.email, contact.mobile, contact.linkedin, contact.twitter].filter(Boolean).join(" | ")}
        </p>

        {data?.summary && (
          <section className={sectionSpacing}>
            <h2 className={`border-b pb-1 ${scale.section} font-semibold`}>Summary</h2>
            <p className={`mt-2 whitespace-pre-wrap ${scale.body}`}>{data.summary}</p>
          </section>
        )}

        {skills.length > 0 && (
          <section className={sectionSpacing}>
            <h2 className={`border-b pb-1 ${scale.section} font-semibold`}>Skills</h2>
            <p className={`mt-2 ${scale.body}`}>{skills.join(" | ")}</p>
          </section>
        )}

        {experience.length > 0 && (
          <section className={sectionSpacing}>
            <h2 className={`border-b pb-1 ${scale.section} font-semibold`}>Work Experience</h2>
            <div className={`mt-2 ${scale.gap}`}>
              {experience.map((entry, idx) => (
                <div key={`exp-${idx}`} className={entrySpacing}>
                  {renderEntry(entry)}
                </div>
              ))}
            </div>
          </section>
        )}

        {education.length > 0 && (
          <section className={sectionSpacing}>
            <h2 className={`border-b pb-1 ${scale.section} font-semibold`}>Education</h2>
            <div className={`mt-2 ${scale.gap}`}>
              {education.map((entry, idx) => (
                <div key={`edu-${idx}`} className={entrySpacing}>
                  {renderEntry(entry)}
                </div>
              ))}
            </div>
          </section>
        )}

        {projects.length > 0 && (
          <section className={sectionSpacing}>
            <h2 className={`border-b pb-1 ${scale.section} font-semibold`}>Projects</h2>
            <div className={`mt-2 ${scale.gap}`}>
              {projects.map((entry, idx) => (
                <div key={`proj-${idx}`} className={entrySpacing}>
                  {renderEntry(entry)}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (template === "modern-split") {
    return (
      <div className="min-h-[800px] overflow-hidden rounded-md border bg-white text-slate-900">
        <div className="grid grid-cols-1 md:grid-cols-[40%_60%]">
          <aside
            className={`p-6 text-white ${scale.lineHeight}`}
            style={{ background: `linear-gradient(180deg, ${accentColor} 0%, #0f172a 100%)` }}
          >
            <h1 className={`${scale.name} font-semibold tracking-tight`}>{fullName}</h1>
            <p className={`mt-1 ${scale.body} uppercase tracking-wide text-white/90`}>
              {targetRole || "Professional Title"}
            </p>
            <div className={`mt-4 ${scale.body} ${scale.gap}`}>
              {contact.mobile && <p>{contact.mobile}</p>}
              {contact.email && <p>{contact.email}</p>}
              {contact.linkedin && <p>{contact.linkedin}</p>}
              {contact.twitter && <p>{contact.twitter}</p>}
            </div>

            {skills.length > 0 && (
              <section className={compact ? "mt-6" : "mt-8"}>
                <h3 className={`${scale.section} font-semibold`}>Skills</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {education.length > 0 && (
              <section className={compact ? "mt-6" : "mt-8"}>
                <h3 className={`${scale.section} font-semibold`}>Education</h3>
                <div className={compact ? "mt-2 space-y-3" : "mt-3 space-y-4"}>
                  {education.map((entry, idx) => (
                    <div key={`modern-edu-${idx}`}>{renderEntry(entry)}</div>
                  ))}
                </div>
              </section>
            )}
          </aside>

          <main className={`p-6 ${scale.lineHeight}`}>
            {data?.summary && (
              <section>
                <h3
                  className={`${scale.section} font-semibold uppercase tracking-[0.12em]`}
                  style={{ color: accentColor }}
                >
                  Profile
                </h3>
                <p className={`mt-2 whitespace-pre-wrap ${scale.body}`}>{data.summary}</p>
              </section>
            )}

            {experience.length > 0 && (
              <section className={compact ? "mt-5" : "mt-8"}>
                <h3
                  className={`${scale.section} font-semibold uppercase tracking-[0.12em]`}
                  style={{ color: accentColor }}
                >
                  Experience
                </h3>
                <div className={compact ? "mt-2 space-y-2" : "mt-3 space-y-4"}>
                  {experience.map((entry, idx) => (
                    <div
                      key={`modern-exp-${idx}`}
                      className="rounded-md border border-slate-200 bg-slate-50/50 px-4 py-3"
                    >
                      {renderEntry(entry)}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {projects.length > 0 && (
              <section className={compact ? "mt-5" : "mt-8"}>
                <h3
                  className={`${scale.section} font-semibold uppercase tracking-[0.12em]`}
                  style={{ color: accentColor }}
                >
                  Projects
                </h3>
                <div className={compact ? "mt-2 space-y-2" : "mt-3 space-y-4"}>
                  {projects.map((entry, idx) => (
                    <div key={`modern-proj-${idx}`} className="rounded-md border border-slate-200 px-4 py-3">
                      {renderEntry(entry)}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-[800px] overflow-hidden rounded-md border bg-[#f7f7f7] text-black ${scale.lineHeight}`}>
      <div className="bg-[#26384a] px-8 py-8 text-center text-white">
        <h1 className={`${scale.name} font-semibold ${scale.letter}`}>{fullName}</h1>
        <p className={`mt-3 ${scale.body} font-semibold uppercase tracking-[0.45em]`}>
          {targetRole || "Professional Title"}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[34%_66%]">
        <aside className="border-r bg-[#f0f0f0] p-6">
          <h3 className={`mb-3 border-b pb-1 ${scale.section} font-semibold tracking-[0.22em] uppercase`}>Contact</h3>
          <div className={`${scale.gap} ${scale.body}`}>
            {contact.mobile && <p>{contact.mobile}</p>}
            {contact.email && <p>{contact.email}</p>}
            {contact.linkedin && <p>{contact.linkedin}</p>}
            {contact.twitter && <p>{contact.twitter}</p>}
          </div>

          {education.length > 0 && (
            <div className="mt-8">
              <h3 className={`mb-3 border-b pb-1 ${scale.section} font-semibold tracking-[0.22em] uppercase`}>Education</h3>
              {education.map((entry, idx) => <div key={`edu-side-${idx}`}>{renderEntry(entry)}</div>)}
            </div>
          )}

          {skills.length > 0 && (
            <div className="mt-8">
              <h3 className={`mb-3 border-b pb-1 ${scale.section} font-semibold tracking-[0.22em] uppercase`}>Skills</h3>
              <ul className={`list-disc pl-5 ${scale.body} ${compact ? "space-y-0.5" : "space-y-1"}`}>
                {skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        <main className="p-6">
          {data?.summary && (
            <section className={compact ? "mb-5" : "mb-8"}>
              <h3 className={`mb-3 border-b pb-1 ${scale.section} font-semibold tracking-[0.22em] uppercase`}>Summary</h3>
              <p className={`whitespace-pre-wrap ${scale.body}`}>{data.summary}</p>
            </section>
          )}

          {experience.length > 0 && (
            <section className={compact ? "mb-5" : "mb-8"}>
              <h3 className={`mb-3 border-b pb-1 ${scale.section} font-semibold tracking-[0.22em] uppercase`}>
                Work Experience
              </h3>
              {experience.map((entry, idx) => <div key={`exp-main-${idx}`}>{renderEntry(entry)}</div>)}
            </section>
          )}

          {projects.length > 0 && (
            <section>
              <h3 className={`mb-3 border-b pb-1 ${scale.section} font-semibold tracking-[0.22em] uppercase`}>Projects</h3>
              {projects.map((entry, idx) => <div key={`proj-main-${idx}`}>{renderEntry(entry)}</div>)}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default ResumeTemplatePreview;
