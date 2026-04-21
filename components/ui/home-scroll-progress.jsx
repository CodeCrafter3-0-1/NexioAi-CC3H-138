"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";

export default function HomeScrollProgress({ sections = [] }) {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 20,
    mass: 0.2,
  });

  const validSections = useMemo(
    () => sections.filter((section) => section?.id && section?.label),
    [sections]
  );
  const [activeId, setActiveId] = useState(validSections[0]?.id ?? null);

  useEffect(() => {
    if (!validSections.length) return;

    const updateActive = () => {
      const viewportAnchor = window.innerHeight * 0.32;
      let closest = { id: validSections[0].id, distance: Number.POSITIVE_INFINITY };

      for (const section of validSections) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const distance = Math.abs(el.getBoundingClientRect().top - viewportAnchor);
        if (distance < closest.distance) closest = { id: section.id, distance };
      }

      setActiveId(closest.id);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, [validSections]);

  if (!validSections.length) return null;

  return (
    <aside className="pointer-events-none fixed left-6 top-1/2 z-40 hidden -translate-y-1/2 xl:block">
      <div className="relative rounded-2xl border border-border/70 bg-background/80 px-3 py-4 shadow-xl backdrop-blur">
        <div className="absolute bottom-4 left-1/2 top-4 w-px -translate-x-1/2 bg-border/80" />
        <motion.div
          className="absolute bottom-4 left-1/2 top-4 w-px -translate-x-1/2 origin-top bg-gradient-to-b from-blue-300 via-indigo-300 to-blue-500"
          style={{ scaleY: progress }}
        />

        <div className="relative z-10 flex flex-col items-center gap-3">
          {validSections.map((section) => {
            const isActive = section.id === activeId;
            return (
              <button
                key={section.id}
                type="button"
                aria-label={section.label}
                onClick={() =>
                  document
                    .getElementById(section.id)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className="pointer-events-auto group relative"
              >
                <span
                  className={`block h-2.5 w-2.5 rounded-full border transition-all ${
                    isActive
                      ? "scale-125 border-blue-400 bg-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.6)]"
                      : "border-slate-500/60 bg-slate-300 dark:bg-slate-700"
                  }`}
                />
                <span className="pointer-events-none absolute left-5 top-1/2 hidden -translate-y-1/2 rounded-md border border-border/80 bg-popover/95 px-2 py-1 text-xs text-popover-foreground group-hover:block">
                  {section.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
