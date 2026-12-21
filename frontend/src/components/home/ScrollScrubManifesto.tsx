"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";

const MANIFESTO_WORDS = [
  { text: "Developed", accent: false },
  { text: "by", accent: false },
  { text: "an", accent: false },
  { text: "STI", accent: true },
  { text: "teacher", accent: true },
  { text: "for", accent: false },
  { text: "STI", accent: false },
  { text: "faculty", accent: false },
  { text: "and", accent: false },
  { text: "students", accent: false },
  { text: "—", accent: false },
  { text: "Evalo", accent: false },
  { text: "unites", accent: false },
  { text: "automated", accent: false },
  { text: "OMR", accent: false },
  { text: "bubble-sheet", accent: false },
  { text: "scanning,", accent: false },
  { text: "proctored", accent: false },
  { text: "online", accent: false },
  { text: "exam", accent: false },
  { text: "lobbies,", accent: false },
  { text: "and", accent: false },
  { text: "interactive", accent: false },
  { text: "3D", accent: false },
  { text: "study", accent: false },
  { text: "reviewers", accent: false },
  { text: "into", accent: false },
  { text: "one", accent: false },
  { text: "fast,", accent: true },
  { text: "verified", accent: true },
  { text: "classroom", accent: true },
  { text: "platform.", accent: true },
];

function ManifestoWord({
  word,
  accent,
  progress,
  start,
  end,
}: {
  word: string;
  accent: boolean;
  progress: MotionValue<number>;
  start: number;
  end: number;
}) {
  const opacity = useTransform(progress, [start, end], [0.16, 1]);

  return (
    <motion.span
      style={{ opacity }}
      className={`inline-block mr-[0.26em] transition-colors ${
        accent ? "font-editorial text-[1.12em] font-normal text-steel tracking-normal" : "text-text-primary"
      }`}
    >
      {word}
    </motion.span>
  );
}

export function ScrollScrubManifesto() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.85", "end 0.45"],
  });

  return (
    <div ref={containerRef} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="lg:col-span-3 space-y-2">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-text-muted">
          (01) Mission
        </p>
        <p className="text-xs text-text-faint leading-relaxed max-w-[200px]">
          Scroll down to illuminate every word.
        </p>
      </div>

      <div className="lg:col-span-9">
        <p className="font-display text-3xl sm:text-4xl lg:text-[46px] font-semibold tracking-tight leading-[1.2]">
          {MANIFESTO_WORDS.map((item, idx) => {
            const total = MANIFESTO_WORDS.length;
            const start = idx / total;
            const end = Math.min(1, start + 1 / (total * 0.55));
            return (
              <ManifestoWord
                key={`${item.text}-${idx}`}
                word={item.text}
                accent={item.accent}
                progress={scrollYProgress}
                start={start}
                end={end}
              />
            );
          })}
        </p>
      </div>
    </div>
  );
}
