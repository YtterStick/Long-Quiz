"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Lock,
  MonitorCheck,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Unlock,
  Users,
  XCircle,
} from "lucide-react";
import { ScrollController } from "@/components/exhibition/ScrollController";
import { ExhibitionStageHud } from "@/components/exhibition/ExhibitionStageHud";
import { KeepExploringDock } from "@/components/exhibition/KeepExploringDock";
import { VIEW_META } from "@/components/exhibition/exhibitionManifest";
import { AudioEngine } from "@/components/exhibition/AudioEngine";

const PURPOSE_LENSES = [
  {
    id: "vision",
    code: "01",
    label: "Vision",
    accent: "#3B82F6",
    headline: "A Transparent, Paperless-Ready STI Classroom.",
    body: "Every student understands every missed and unanswered question, while faculty spend more energy mentoring than manually encoding quiz scores.",
    metric: "100% VISIBILITY",
  },
  {
    id: "mission",
    code: "02",
    label: "Mission",
    accent: "#10B981",
    headline: "Unify OMR, Live Proctoring & 3D Review.",
    body: "Deliver automated bubble-sheet scanning, fair synchronized online exam lobbies, and engaging PDF-to-3D study decks under one Microsoft 365 login.",
    metric: "ONE SSO PORTAL",
  },
  {
    id: "telemetry",
    code: "03",
    label: "Classroom Impact",
    accent: "#F59E0B",
    headline: "Faster Checking. Cleaner Records.",
    body: "Designed from inside an STI classroom to eliminate repetitive checking errors, stop client-side grade tampering, and export A–Z Excel sheets in seconds.",
    metric: "BUILT BY FACULTY",
  },
] as const;

const IMPACT_KPIS = [
  {
    label: "Optical Sheet Read",
    value: "< 2.0s",
    sub: "Per printed bubble sheet",
    accent: "#F59E0B",
    fillPct: 92,
  },
  {
    label: "Server-Verified Grades",
    value: "100%",
    sub: "Read-only student score view",
    accent: "#10B981",
    fillPct: 100,
  },
  {
    label: "Excel Class Export",
    value: "A–Z",
    sub: "Auto-sorted .xlsx gradebooks",
    accent: "#3B82F6",
    fillPct: 88,
  },
];

const BENTO_MODULES = [
  {
    id: "omr",
    icon: ScanLine,
    title: "OMR Bubble Scanner",
    status: "OPTICS // < 2S",
    accent: "#F59E0B",
    metric: "Cam / Upload",
    desc: "Perspective deskewing reads shaded marks from live cameras or uploaded photos with one-click manual overrides.",
    span: "lg:col-span-7",
  },
  {
    id: "lobbies",
    icon: MonitorCheck,
    title: "Proctored Lobbies",
    status: "GUARD // ARMED",
    accent: "#EF4444",
    metric: "Alt-Tab Logs",
    desc: "Live attendance splits, lobby locking against latecomers, and automatic focus-exit strike telemetry.",
    span: "lg:col-span-5",
  },
  {
    id: "keys",
    icon: CheckCircle2,
    title: "Missed-Item Keys",
    status: "REVIEW // OPEN",
    accent: "#10B981",
    metric: "Blank + Answered",
    desc: "Published results show both answered and blank items side-by-side with the teacher's official answer key.",
    span: "lg:col-span-4",
  },
  {
    id: "cards",
    icon: Layers,
    title: "3D Flashcards",
    status: "STUDIO // ACTIVE",
    accent: "#F59E0B",
    metric: "Multi-Select Share",
    desc: "Convert lecture PDFs into pointers, 3D flip cards, and broadcast decks across your Study Circle at once.",
    span: "lg:col-span-4",
  },
  {
    id: "excel",
    icon: FileSpreadsheet,
    title: "Sorted Excel Export",
    status: "EXPORT // READY",
    accent: "#10B981",
    metric: "A–Z .xlsx",
    desc: "One-click alphabetical class workbooks with Student IDs, attendance status, scores, percentages, and remarks.",
    span: "lg:col-span-4",
  },
  {
    id: "sso",
    icon: ShieldCheck,
    title: "Microsoft 365 SSO",
    status: "SSO // VERIFIED",
    accent: "#3B82F6",
    metric: "@fairview.sti.edu.ph",
    desc: "Automatic faculty and student role detection via Entra ID OAuth 2.0 with single-session tab conflict protection.",
    span: "lg:col-span-12",
  },
];

const DEMO_QUESTIONS = [
  {
    question: "Which normal form removes transitive dependencies?",
    choices: ["1NF", "2NF", "3NF", "UNF"],
    answerIndex: 2,
  },
  {
    question: "Which protocol guarantees reliable, ordered delivery?",
    choices: ["UDP", "TCP", "ICMP", "ARP"],
    answerIndex: 1,
  },
  {
    question: "Restricting direct access to internal state is called:",
    choices: ["Inheritance", "Polymorphism", "Encapsulation", "Overloading"],
    answerIndex: 2,
  },
];

const OMR_KEY = [1, 2, 0, 3];
const LETTERS = ["A", "B", "C", "D"];

export default function HomePage() {
  const [msError, setMsError] = useState<string | null>(null);
  const [activeLens, setActiveLens] = useState<(typeof PURPOSE_LENSES)[number]["id"]>("vision");
  const [activeModuleId, setActiveModuleId] = useState<string>("omr");

  const stageContainerRef = useRef<HTMLElement>(null);
  const horizontalRef = useRef<HTMLElement>(null);
  const horizontalTrackRef = useRef<HTMLDivElement>(null);

  // Panel 1: Mini Quiz
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  // Panel 2: Interactive OMR
  const [omrShaded, setOmrShaded] = useState<number[]>([1, 0, 0, 3]);

  // Panel 3: Proctored Lobby
  const [lobbyLocked, setLobbyLocked] = useState(false);
  const [tabFlags, setTabFlags] = useState(0);

  // Panel 4: 3D Flashcard
  const [cardFlipped, setCardFlipped] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const errParam = params.get("ms_error");
      if (errParam) {
        setMsError(errParam);
        window.history.replaceState({}, "", "/");
      }
    }
  }, []);

  const currentLens = PURPOSE_LENSES.find((l) => l.id === activeLens) ?? PURPOSE_LENSES[0];
  const currentQ = DEMO_QUESTIONS[qIdx];
  const omrScore = omrShaded.filter((v, i) => v === OMR_KEY[i]).length;

  const handlePickChoice = (idx: number) => {
    if (picked !== null || quizDone) return;
    AudioEngine.playHoverDetent();
    setPicked(idx);
    if (idx === currentQ.answerIndex) setQuizScore((s) => s + 1);
  };

  const handleNextQ = () => {
    if (qIdx + 1 < DEMO_QUESTIONS.length) {
      setQIdx((i) => i + 1);
      setPicked(null);
    } else {
      setQuizDone(true);
    }
  };

  const handleResetQuiz = () => {
    setQIdx(0);
    setPicked(null);
    setQuizScore(0);
    setQuizDone(false);
  };

  return (
    <main>
      <ScrollController
        view="intro"
        stageRef={stageContainerRef}
        horizontalSectionRef={horizontalRef}
        horizontalTrackRef={horizontalTrackRef}
      />

      {msError && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md bg-[#161B24] border border-[#EF4444] px-4 py-2.5 text-xs text-[#F1F5F9]">
          {msError}
        </div>
      )}

      {/* VIEW 01: Core Workstation / Server Node (12 Unhurried Chapters, 1680vh) */}
      <section id="intro" ref={stageContainerRef} className={`relative ${VIEW_META.intro.scrollHeightClass}`}>
        <div className="sticky top-0 h-screen w-full">
          <ExhibitionStageHud
            view="intro"
            secondaryCtaSelector="#showcase"
            secondaryCtaLabel="Live Showcase"
          />
        </div>
      </section>

      {/* Translucent Backdrop keeping illuminated 3D hardware alive behind animated sections */}
      <div className="relative bg-[#0C111A]/62 backdrop-blur-md border-t border-white/[0.08]">
        {/* 09. Animated Purpose & Classroom Impact Deck */}
        <section id="vision" className="px-6 sm:px-12 lg:px-20 py-28 sm:py-32">
          <div className="mx-auto w-full max-w-6xl space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55 }}
                className="lg:col-span-5 space-y-4"
              >
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6] animate-pulse" />
                  13 — Purpose &amp; Impact
                </span>
                <h2 className="font-display text-[clamp(2.2rem,4.6vw,3.9rem)] font-bold tracking-[-0.035em] leading-[1.03] text-[#F1F5F9]">
                  Design That Clarifies, Measures &amp; Elevates.
                </h2>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#94A3B8]">
                  Developed by an STI Teacher · @fairview.sti.edu.ph
                </p>
              </motion.div>

              {/* Interactive 3-Lens Purpose Card */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="lg:col-span-7 border border-white/[0.12] bg-[#161B24]/78 backdrop-blur-md p-6 sm:p-8 space-y-6"
              >
                <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-4">
                  {PURPOSE_LENSES.map((lens) => {
                    const active = lens.id === activeLens;
                    return (
                      <button
                        key={lens.id}
                        type="button"
                        onMouseEnter={() => AudioEngine.playHoverDetent()}
                        onClick={() => {
                          AudioEngine.playChapterSnap(parseInt(lens.code, 10));
                          setActiveLens(lens.id);
                        }}
                        className="px-3.5 py-2 border font-mono text-[10.5px] uppercase tracking-[0.16em] transition-all cursor-pointer"
                        style={
                          active
                            ? {
                                borderColor: lens.accent,
                                backgroundColor: `${lens.accent}1f`,
                                color: "#F1F5F9",
                              }
                            : {
                                borderColor: "rgba(255,255,255,0.1)",
                                color: "#94A3B8",
                              }
                        }
                      >
                        <span style={{ color: lens.accent }} className="mr-1.5">
                          {lens.code}
                        </span>
                        {lens.label}
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentLens.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24 }}
                    className="space-y-4 min-h-[140px]"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.2em]">
                      <span style={{ color: currentLens.accent }}>{currentLens.metric}</span>
                      <span className="text-[#64748B]">EVALO // {currentLens.code}</span>
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#F1F5F9]">
                      {currentLens.headline}
                    </h3>
                    <p className="font-sans text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                      {currentLens.body}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </div>

            {/* 3 Animated Semantic KPI Impact Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {IMPACT_KPIS.map((kpi, i) => (
                <motion.div
                  key={kpi.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, delay: i * 0.08 }}
                  whileHover={{ y: -4 }}
                  className="border border-white/[0.1] bg-[#161B24]/78 backdrop-blur-md p-6 space-y-4"
                  style={{ borderTop: `2px solid ${kpi.accent}` }}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                    <span className="text-[#94A3B8]">{kpi.label}</span>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: kpi.accent }}
                    />
                  </div>
                  <p className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.04em] text-[#F1F5F9]">
                    {kpi.value}
                  </p>
                  <p className="font-sans text-xs text-[#94A3B8]">{kpi.sub}</p>
                  <div className="h-1 w-full bg-white/[0.08] overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: kpi.fillPct / 100 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.85, delay: 0.15 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full origin-left"
                      style={{ backgroundColor: kpi.accent }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. Animated 6-Card Interactive Hardware Bento Grid */}
        <section id="capabilities" className="px-6 sm:px-12 lg:px-20 py-24 border-t border-white/[0.08]">
          <div className="mx-auto w-full max-w-6xl space-y-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5 }}
              className="flex flex-wrap items-end justify-between gap-4"
            >
              <div className="space-y-2.5 max-w-2xl">
                <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#10B981]">
                  14 — Core Modules
                </span>
                <h2 className="font-display text-[clamp(2rem,4vw,3.4rem)] font-bold tracking-[-0.03em] leading-[1.06] text-[#F1F5F9]">
                  Every Classroom Subsystem, Color-Coded.
                </h2>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#94A3B8]">
                Hover or tap any module
              </span>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
              {BENTO_MODULES.map((mod, i) => {
                const Icon = mod.icon;
                const isSelected = activeModuleId === mod.id;
                return (
                  <motion.button
                    key={mod.id}
                    type="button"
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.45, delay: i * 0.06 }}
                    whileHover={{ y: -3 }}
                    onMouseEnter={() => {
                      AudioEngine.playHoverDetent();
                      setActiveModuleId(mod.id);
                    }}
                    onClick={() => setActiveModuleId(mod.id)}
                    className={`${mod.span} text-left border bg-[#161B24]/80 backdrop-blur-md p-6 sm:p-7 flex flex-col justify-between gap-5 transition-colors cursor-pointer`}
                    style={{
                      borderColor: isSelected ? `${mod.accent}aa` : "rgba(255,255,255,0.1)",
                      boxShadow: isSelected ? `0 0 28px -12px ${mod.accent}66` : "none",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className="inline-flex h-10 w-10 items-center justify-center border bg-[#0C111A]/80"
                        style={{ borderColor: `${mod.accent}55`, color: mod.accent }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.16em]"
                        style={{ borderColor: `${mod.accent}55`, color: mod.accent }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full animate-pulse"
                          style={{ backgroundColor: mod.accent }}
                        />
                        {mod.status}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#F1F5F9]">
                        {mod.title}
                      </h3>
                      <p className="font-sans text-sm leading-relaxed text-[#CBD5E1]">
                        {mod.desc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/[0.08] pt-3.5 font-mono text-[10px] uppercase tracking-[0.16em]">
                      <span style={{ color: mod.accent }}>{mod.metric}</span>
                      <span className="text-[#64748B]">
                        {isSelected ? "ACTIVE SPEC" : "VIEW"}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 11. Longer, Smoother Horizontal Workflow Showcase (320vh) */}
        <section id="showcase" ref={horizontalRef} className="relative lg:h-[320vh] border-t border-white/[0.08]">
          <div className="lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center overflow-hidden px-6 sm:px-12 lg:px-20 py-20 lg:py-0">
            <div className="mx-auto w-full max-w-6xl mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#F59E0B]">
                  15 — Interactive Showcase
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F1F5F9] mt-1">
                  Test Every Workflow Live
                </h2>
              </div>
              <span className="hidden lg:inline font-mono text-[11px] uppercase tracking-[0.18em] text-[#94A3B8]">
                Scroll slowly to pan horizontally →
              </span>
            </div>

            <div
              ref={horizontalTrackRef}
              className="flex flex-col lg:flex-row gap-6 lg:w-max lg:pr-[16vw] will-change-transform"
            >
              {/* Mini Quiz */}
              <div className="w-full lg:w-[440px] shrink-0 bg-[#161B24]/88 backdrop-blur-md border border-white/[0.12] border-t-2 border-t-[#3B82F6] p-6 sm:p-7 flex flex-col justify-between min-h-[340px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                    <span className="text-[#3B82F6]">01 / Interactive Quiz</span>
                    <span className="text-[#94A3B8]">
                      {quizDone ? "COMPLETE" : `Q${qIdx + 1} OF ${DEMO_QUESTIONS.length}`}
                    </span>
                  </div>
                  {quizDone ? (
                    <div className="py-10 text-center space-y-4">
                      <p className="font-display text-5xl font-bold text-[#F1F5F9]">
                        {quizScore} / {DEMO_QUESTIONS.length}
                      </p>
                      <button
                        type="button"
                        onClick={handleResetQuiz}
                        className="inline-flex items-center gap-2 border border-white/20 hover:border-[#3B82F6] px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-[#F1F5F9] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-[#3B82F6]" />
                        Retry
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="font-display text-lg font-semibold text-[#F1F5F9] leading-snug">
                        {currentQ.question}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        {currentQ.choices.map((c, idx) => {
                          const isPicked = picked === idx;
                          const isRight = idx === currentQ.answerIndex;
                          let cls = "border-white/[0.12] bg-[#0C111A]/65 hover:border-[#3B82F6] text-[#F1F5F9]";
                          if (picked !== null) {
                            if (isRight) cls = "border-[#10B981] bg-[#10B981]/18 text-[#6EE7B7]";
                            else if (isPicked) cls = "border-[#EF4444] bg-[#EF4444]/18 text-[#FCA5A5]";
                            else cls = "border-white/[0.06] text-[#64748B]";
                          }
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => handlePickChoice(idx)}
                              disabled={picked !== null}
                              className={`border px-3 py-2.5 text-left font-sans text-xs font-medium transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                            >
                              <span className="font-mono text-[#3B82F6] mr-1.5">{LETTERS[idx]}.</span>
                              {c}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
                {!quizDone && picked !== null && (
                  <button
                    type="button"
                    onClick={handleNextQ}
                    className="mt-4 w-full bg-[#3B82F6] hover:bg-[#2563EB] py-2.5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-white cursor-pointer"
                  >
                    {qIdx + 1 < DEMO_QUESTIONS.length ? "Next Item →" : "Finish →"}
                  </button>
                )}
              </div>

              {/* Live OMR */}
              <div className="w-full lg:w-[440px] shrink-0 bg-[#161B24]/88 backdrop-blur-md border border-white/[0.12] border-t-2 border-t-[#F59E0B] p-6 sm:p-7 flex flex-col justify-between min-h-[340px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                    <span className="text-[#F59E0B]">02 / Live OMR Override</span>
                    <span className="text-[#F1F5F9]">
                      {omrScore} / {OMR_KEY.length}
                    </span>
                  </div>
                  <div className="space-y-3 pt-1">
                    {OMR_KEY.map((keyIdx, rIdx) => {
                      const pick = omrShaded[rIdx];
                      const ok = pick === keyIdx;
                      return (
                        <div key={rIdx} className="flex items-center justify-between text-xs">
                          <span className="font-mono text-[#94A3B8] w-7">Q{rIdx + 1}</span>
                          <div className="flex items-center gap-2">
                            {LETTERS.map((letter, cIdx) => (
                              <button
                                key={letter}
                                type="button"
                                onClick={() => {
                                  AudioEngine.playHoverDetent();
                                  setOmrShaded((prev) => prev.map((v, i) => (i === rIdx ? cIdx : v)));
                                }}
                                className={`h-8 w-8 rounded-full border font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                                  pick === cIdx && ok
                                    ? "border-[#10B981] bg-[#10B981] text-white"
                                    : pick === cIdx && !ok
                                    ? "border-[#EF4444] bg-[#EF4444] text-white"
                                    : keyIdx === cIdx
                                    ? "border-[#10B981]/60 text-[#6EE7B7]"
                                    : "border-[#334155] text-[#94A3B8] hover:border-[#F1F5F9]"
                                }`}
                              >
                                {letter}
                              </button>
                            ))}
                          </div>
                          <span className="w-10 text-right">
                            {ok ? (
                              <CheckCircle2 className="h-4 w-4 text-[#10B981] ml-auto" />
                            ) : (
                              <XCircle className="h-4 w-4 text-[#EF4444] ml-auto" />
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B]">
                  Anonymized Sample · Click Any Bubble
                </p>
              </div>

              {/* Proctored Lobby */}
              <div className="w-full lg:w-[440px] shrink-0 bg-[#161B24]/88 backdrop-blur-md border border-white/[0.12] border-t-2 border-t-[#EF4444] p-6 sm:p-7 flex flex-col justify-between min-h-[340px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                    <span className="text-[#EF4444]">03 / Proctored Lobby</span>
                    <span className="text-[#94A3B8]">{lobbyLocked ? "LOCKED" : "OPEN"}</span>
                  </div>
                  <p className="font-display text-xl font-bold text-[#F1F5F9]">Sample Section CS-201</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setLobbyLocked((l) => !l)}
                      className="inline-flex items-center gap-1.5 border border-white/20 hover:border-[#3B82F6] bg-[#0C111A]/65 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F1F5F9] cursor-pointer"
                    >
                      {lobbyLocked ? (
                        <Unlock className="h-3.5 w-3.5 text-[#10B981]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-[#3B82F6]" />
                      )}
                      {lobbyLocked ? "Unlock Lobby" : "Lock Lobby"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTabFlags((v) => v + 1)}
                      className="inline-flex items-center gap-1.5 border border-[#EF4444]/60 bg-[#EF4444]/15 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#FCA5A5] cursor-pointer"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Simulate Alt-Tab
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 text-center font-mono">
                    <div className="border border-white/[0.1] bg-[#0C111A]/55 p-3">
                      <p className="text-xl text-[#F1F5F9]">26</p>
                      <p className="text-[10px] uppercase text-[#64748B]">Submitted</p>
                    </div>
                    <div className="border border-white/[0.1] bg-[#0C111A]/55 p-3">
                      <p className="text-xl text-[#10B981]">3</p>
                      <p className="text-[10px] uppercase text-[#64748B]">Active</p>
                    </div>
                    <div className="border border-white/[0.1] bg-[#0C111A]/55 p-3">
                      <p className="text-xl text-[#EF4444]">{tabFlags}</p>
                      <p className="text-[10px] uppercase text-[#64748B]">Flags</p>
                    </div>
                  </div>
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B]">
                  {lobbyLocked ? "Latecomers blocked from entering" : "Lobby accepting enrolled students"}
                </p>
              </div>

              {/* 3D Flashcard */}
              <div className="w-full lg:w-[440px] shrink-0 bg-[#161B24]/88 backdrop-blur-md border border-white/[0.12] border-t-2 border-t-[#10B981] p-6 sm:p-7 flex flex-col justify-between min-h-[340px]">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                  <span className="text-[#10B981]">04 / 3D Flashcard</span>
                  <span className="text-[#94A3B8]">TAP TO FLIP</span>
                </div>
                <div className="perspective-1000 my-auto py-4">
                  <button
                    type="button"
                    onClick={() => {
                      AudioEngine.playHoverDetent();
                      setCardFlipped((f) => !f);
                    }}
                    className={`relative block h-44 w-full text-left transform-style-3d transition-transform duration-500 cursor-pointer ${
                      cardFlipped ? "rotate-y-180" : ""
                    }`}
                  >
                    <div className="backface-hidden absolute inset-0 border border-[#3B82F6]/45 bg-[#0C111A] p-5 flex flex-col justify-center items-center text-center">
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#3B82F6] mb-2">
                        Question
                      </span>
                      <p className="font-display text-2xl font-bold text-[#F1F5F9]">ACID Properties</p>
                    </div>
                    <div className="backface-hidden rotate-y-180 absolute inset-0 border border-[#10B981]/55 bg-[#0B1F1A] p-5 flex flex-col justify-center items-center text-center">
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#10B981] mb-2">
                        Answer
                      </span>
                      <p className="font-sans text-sm text-[#E2E8F0] leading-relaxed">
                        Atomicity, Consistency, Isolation, and Durability — core reliability guarantees for database transactions.
                      </p>
                    </div>
                  </button>
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B] flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#10B981]" />
                  Shareable across your Study Circle
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Keep Exploring Handoff Dock -> 01 The System */}
        <KeepExploringDock view="intro" />
      </div>
    </main>
  );
}
