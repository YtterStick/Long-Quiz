"use client";

import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";

const LEDGER_ROWS = [
  {
    index: "01",
    title: "OMR Bubble Scanner",
    description:
      "Point a webcam, phone camera, or upload a photo to detect shaded marks, override items, and calculate scores instantly.",
    tag: "< 2s / sheet",
    href: "#tour",
  },
  {
    index: "02",
    title: "Proctored Exam Lobbies",
    description:
      "Run timed online exams with lobby locking, fullscreen enforcement, focus-loss tracking, and live attendance counts.",
    tag: "Fullscreen + Focus",
    href: "#tour",
  },
  {
    index: "03",
    title: "Missed-Item Answer Keys",
    description:
      "Students see verified read-only scores alongside every missed and unanswered item paired with the official key.",
    tag: "Missed + Unanswered",
    href: "#tour",
  },
  {
    index: "04",
    title: "PDF to 3D Flashcards",
    description:
      "Transform course handouts and lecture notes into structured study pointers, flipping flashcards, and practice quizzes.",
    tag: "PDF -> 3D Cards",
    href: "/login",
  },
  {
    index: "05",
    title: "Multi-Select Study Circle",
    description:
      "Connect with classmates across sections and send complete reviewer decks to multiple friends in a single click.",
    tag: "Multi-Select Share",
    href: "#tour",
  },
];

export function SwissFeatureLedger() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <div className="border-t border-border-default">
      {LEDGER_ROWS.map((row, idx) => {
        const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
        const isActive = hoveredIdx === idx;

        return (
          <a
            key={row.index}
            href={row.href}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`group grid grid-cols-1 gap-3 border-b border-border-default py-6 sm:py-7 md:grid-cols-12 md:items-center transition-opacity duration-200 ${
              isDimmed ? "opacity-30" : "opacity-100"
            }`}
          >
            <div className="md:col-span-1 font-mono text-xs font-semibold text-text-muted">
              {row.index}
            </div>

            <div className="md:col-span-4">
              <h3
                className={`font-display text-xl sm:text-2xl font-bold tracking-tight text-text-primary transition-transform duration-200 ${
                  isActive ? "translate-x-2 text-steel" : ""
                }`}
              >
                {row.title}
              </h3>
            </div>

            <div className="md:col-span-5 text-sm leading-relaxed text-text-muted">
              {row.description}
            </div>

            <div className="md:col-span-2 flex items-center md:justify-end gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "border-steel-border bg-steel-ghost text-steel"
                    : "border-border-default bg-surface-subtle text-text-secondary"
                }`}
              >
                {row.tag}
              </span>
              <ArrowUpRight
                className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                  isActive ? "translate-x-0.5 -translate-y-0.5 text-steel" : "text-text-faint"
                }`}
              />
            </div>
          </a>
        );
      })}
    </div>
  );
}
