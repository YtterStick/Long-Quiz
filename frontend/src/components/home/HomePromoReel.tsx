"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Layers,
  Lock,
  MonitorCheck,
  Pause,
  Play,
  ScanLine,
  Users,
  XCircle,
} from "lucide-react";

const SCENES = [
  {
    id: "omr",
    label: "01 · OMR Scanner",
    title: "Scan Paper Bubble Sheets in 2 Seconds",
    subtitle: "Point a webcam or upload a photo — Evalo detects every mark and calculates the verified score automatically.",
    durationMs: 4200,
    icon: ScanLine,
    accent: "text-steel",
  },
  {
    id: "lobby",
    label: "02 · Live Lobby",
    title: "Run Fair, Proctored Online Exam Lobbies",
    subtitle: "Lock latecomers out, track active submissions per section, and flag focus-loss events in real time.",
    durationMs: 4200,
    icon: MonitorCheck,
    accent: "text-sage",
  },
  {
    id: "review",
    label: "03 · Answer Keys",
    title: "Review Missed & Unanswered Questions",
    subtitle: "After release, students see every item they missed or left blank right next to the official answer key.",
    durationMs: 4200,
    icon: CheckCircle2,
    accent: "text-tan",
  },
  {
    id: "study",
    label: "04 · Study Circle",
    title: "Turn Handouts into Flashcards & Share",
    subtitle: "Convert PDF lecture notes into 3D flashcards and send custom reviewer decks to multiple classmates at once.",
    durationMs: 4200,
    icon: Layers,
    accent: "text-steel",
  },
] as const;

const REEL_BUBBLES = [
  { q: "Q1", pick: 1, key: 1 },
  { q: "Q2", pick: 2, key: 2 },
  { q: "Q3", pick: 0, key: 0 },
  { q: "Q4", pick: 1, key: 3 },
];

export function HomePromoReel() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const step = 100;
    const timer = setInterval(() => {
      setTick((prev) => {
        const next = prev + step;
        if (next >= SCENES[sceneIdx].durationMs) {
          setSceneIdx((idx) => (idx + 1) % SCENES.length);
          return 0;
        }
        return next;
      });
    }, step);
    return () => clearInterval(timer);
  }, [playing, sceneIdx]);

  const current = SCENES[sceneIdx];
  const progress = Math.min(100, (tick / current.durationMs) * 100);

  const jumpToScene = (idx: number) => {
    setSceneIdx(idx);
    setTick(0);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border-emphasis bg-surface-raised shadow-md">
      {/* Player Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-surface-subtle/80 px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-border-emphasis" />
            <span className="h-2.5 w-2.5 rounded-full bg-border-emphasis" />
            <span className="h-2.5 w-2.5 rounded-full bg-border-emphasis" />
          </div>
          <span className="font-mono text-[11px] font-semibold text-text-muted truncate">
            evalo-showcase-reel · {current.label}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-surface-raised px-2.5 py-1 text-[11px] font-semibold text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
          aria-label={playing ? "Pause showcase reel" : "Play showcase reel"}
        >
          {playing ? <Pause className="h-3 w-3 text-steel" /> : <Play className="h-3 w-3 text-steel" />}
          <span>{playing ? "Pause" : "Play"}</span>
        </button>
      </div>

      {/* 16:9 Animated Stage */}
      <div className="relative bg-study-dots px-5 py-8 sm:px-10 sm:py-12 min-h-[300px] sm:min-h-[340px] flex items-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.985 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="w-full grid grid-cols-1 items-center gap-8 md:grid-cols-12"
          >
            {/* Left Caption */}
            <div className="md:col-span-6 space-y-3">
              <span className={`inline-flex items-center gap-1.5 rounded-md border border-border-default bg-surface-raised px-2.5 py-1 font-mono text-[11px] font-semibold ${current.accent}`}>
                <current.icon className="h-3.5 w-3.5" />
                {current.label}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary leading-tight">
                {current.title}
              </h3>
              <p className="text-sm leading-relaxed text-text-secondary">
                {current.subtitle}
              </p>
            </div>

            {/* Right Animated Visual */}
            <div className="md:col-span-6">
              {current.id === "omr" && (
                <div className="relative overflow-hidden rounded-xl border border-border-emphasis bg-surface-raised p-4 shadow-sm space-y-2.5">
                  <div
                    aria-hidden="true"
                    className="animate-scan-sweep pointer-events-none absolute left-0 right-0 z-10 h-1 bg-steel shadow-[0_0_12px_var(--color-steel)]"
                  />
                  {REEL_BUBBLES.map((row, idx) => {
                    const right = row.pick === row.key;
                    return (
                      <motion.div
                        key={row.q}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="font-mono font-semibold text-text-muted w-7">{row.q}</span>
                        <div className="flex items-center gap-2">
                          {["A", "B", "C", "D"].map((l, ci) => (
                            <span
                              key={l}
                              className={`flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[10px] font-bold ${
                                ci === row.pick && right
                                  ? "border-sage bg-sage text-white"
                                  : ci === row.pick && !right
                                  ? "border-burgundy bg-burgundy text-white"
                                  : ci === row.key && !right
                                  ? "border-sage bg-sage-ghost text-sage"
                                  : "border-border-emphasis text-text-faint"
                              }`}
                            >
                              {l}
                            </span>
                          ))}
                        </div>
                        {right ? (
                          <CheckCircle2 className="h-4 w-4 text-sage" />
                        ) : (
                          <XCircle className="h-4 w-4 text-burgundy-light" />
                        )}
                      </motion.div>
                    );
                  })}
                  <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
                    <span className="text-text-muted font-medium">Verified Scan Total</span>
                    <span className="font-mono font-bold text-sage">48 / 50 · 96%</span>
                  </div>
                </div>
              )}

              {current.id === "lobby" && (
                <div className="rounded-xl border border-border-emphasis bg-surface-raised p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary">
                      <span className="h-2 w-2 rounded-full bg-sage animate-pulse" />
                      Sample Section Lobby
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-tan-border bg-tan-ghost px-2 py-0.5 text-[10px] font-semibold text-tan">
                      <Lock className="h-3 w-3" />
                      Lobby Locked
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-surface-subtle p-2.5">
                      <p className="font-mono text-lg font-bold text-text-primary">31</p>
                      <p className="text-[10px] text-text-muted">Submitted</p>
                    </div>
                    <div className="rounded-lg bg-surface-subtle p-2.5">
                      <p className="font-mono text-lg font-bold text-sage">97%</p>
                      <p className="text-[10px] text-text-muted">Attendance</p>
                    </div>
                    <div className="rounded-lg bg-surface-subtle p-2.5">
                      <p className="font-mono text-lg font-bold text-steel">0</p>
                      <p className="text-[10px] text-text-muted">Active Flags</p>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <motion.div
                      initial={{ width: "25%" }}
                      animate={{ width: "94%" }}
                      transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-sage"
                    />
                  </div>
                </div>
              )}

              {current.id === "review" && (
                <div className="rounded-xl border border-border-emphasis bg-surface-raised p-4 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-text-primary">Q14 · Database Normalization</span>
                    <span className="rounded-md border border-burgundy-border bg-burgundy-ghost px-1.5 py-0.5 font-semibold text-burgundy-light">
                      Unanswered
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary">
                    Which key uniquely links a row in one table to a primary key in another?
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-semibold">
                    <div className="rounded-lg border border-border-default bg-surface-subtle px-2.5 py-2 text-text-muted">
                      A. Candidate Key
                    </div>
                    <div className="rounded-lg border border-sage-border bg-sage-ghost px-2.5 py-2 text-sage flex items-center justify-between">
                      <span>B. Foreign Key</span>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    </div>
                  </div>
                </div>
              )}

              {current.id === "study" && (
                <div className="rounded-xl border border-border-emphasis bg-surface-raised p-5 shadow-sm space-y-4">
                  <motion.div
                    initial={{ rotateY: 0 }}
                    animate={{ rotateY: [0, 8, 0] }}
                    transition={{ duration: 2.2, ease: "easeInOut" }}
                    className="rounded-xl border border-steel-border bg-steel-ghost p-4 text-center space-y-1"
                  >
                    <span className="font-mono text-[10px] font-semibold uppercase text-steel">
                      3D Flashcard Deck
                    </span>
                    <p className="text-sm font-bold text-text-primary">ACID Properties</p>
                    <p className="text-[11px] text-text-secondary">
                      Atomicity · Consistency · Isolation · Durability
                    </p>
                  </motion.div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-text-secondary font-medium">
                      <Users className="h-3.5 w-3.5 text-sage" />
                      Shared with 4 classmates
                    </span>
                    <span className="font-mono text-[11px] font-bold text-sage">24 Cards</span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Interactive Timeline Chapter Scrubber */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-border-default bg-surface-subtle/40">
        {SCENES.map((scene, idx) => {
          const active = idx === sceneIdx;
          const past = idx < sceneIdx;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => jumpToScene(idx)}
              className={`relative px-3 py-3 text-left transition-colors cursor-pointer ${
                active ? "bg-surface-raised" : "hover:bg-surface-subtle/80"
              }`}
            >
              <div className="h-1 w-full overflow-hidden rounded-full bg-border-default mb-2">
                <div
                  className="h-full rounded-full bg-steel transition-all duration-100 ease-linear"
                  style={{
                    width: past ? "100%" : active ? `${progress}%` : "0%",
                  }}
                />
              </div>
              <span
                className={`block text-[11px] font-semibold truncate ${
                  active ? "text-text-primary" : "text-text-muted"
                }`}
              >
                {scene.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
