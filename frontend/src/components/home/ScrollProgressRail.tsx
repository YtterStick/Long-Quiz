"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";

const CHAPTERS = [
  { id: "top", label: "Top" },
  { id: "mission", label: "Mission" },
  { id: "showcase", label: "Showcase" },
  { id: "tour", label: "Interactive" },
  { id: "workspaces", label: "Workspaces" },
  { id: "start", label: "Start" },
];

export function ScrollProgressRail() {
  const { scrollYProgress } = useScroll();
  const [pct, setPct] = useState(0);
  const [activeId, setActiveId] = useState("top");

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    setPct(Math.round(Math.max(0, Math.min(1, latest)) * 100));
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-40% 0px -45% 0px", threshold: 0.05 }
    );

    CHAPTERS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <aside
      aria-label="Page chapters"
      className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-3 select-none"
    >
      <span className="font-mono text-[10px] font-semibold tracking-wider text-text-muted tabular-nums">
        {String(pct).padStart(3, "0")}%
      </span>

      <div className="relative h-44 w-px bg-border-emphasis flex flex-col items-center justify-between py-0.5">
        <motion.div
          aria-hidden="true"
          className="absolute top-0 left-0 w-px origin-top bg-steel h-full"
          style={{ scaleY: scrollYProgress }}
        />

        {CHAPTERS.map((ch) => {
          const isCurrent = activeId === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => scrollTo(ch.id)}
              title={ch.label}
              aria-label={`Jump to ${ch.label}`}
              className="group relative z-10 flex items-center justify-center p-1 cursor-pointer"
            >
              <span
                className={`block rounded-full transition-all duration-200 ${
                  isCurrent
                    ? "h-2.5 w-2.5 bg-steel ring-4 ring-steel/20"
                    : "h-1.5 w-1.5 bg-border-emphasis group-hover:bg-text-primary group-hover:scale-125"
                }`}
              />
              <span className="pointer-events-none absolute right-5 whitespace-nowrap rounded-md border border-border-default bg-surface-overlay px-2 py-0.5 font-mono text-[10px] font-medium text-text-primary opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                {ch.label}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
