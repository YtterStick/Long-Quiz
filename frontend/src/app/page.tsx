"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Flame,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { PublicFooter, PublicNavbar, MicrosoftLogo } from "@/components/PublicShell";
import { HomePromoReel } from "@/components/home/HomePromoReel";
import { ScrollStoryShowcase } from "@/components/home/ScrollStoryShowcase";
import { ScrollProgressRail } from "@/components/home/ScrollProgressRail";
import { ScrollScrubManifesto } from "@/components/home/ScrollScrubManifesto";
import { SwissFeatureLedger } from "@/components/home/SwissFeatureLedger";

const MARQUEE_ITEMS = [
  "OMR BUBBLE SCANNING",
  "PROCTORED ONLINE LOBBIES",
  "3D FLIP FLASHCARDS",
  "ANTI-TAMPER GRADES",
  "EXCEL (.XLSX) EXPORT",
  "MISSED-ITEM ANSWER KEYS",
  "MICROSOFT 365 SSO",
  "MULTI-SELECT STUDY CIRCLE",
];

const DEMO_QUESTIONS = [
  {
    topic: "Databases",
    question: "Which normal form removes transitive dependencies between non-key attributes?",
    choices: ["1NF", "2NF", "3NF", "UNF"],
    answerIndex: 2,
    explanation: "Third Normal Form (3NF) ensures non-key columns depend only on the primary key.",
  },
  {
    topic: "Networking",
    question: "Which protocol provides reliable, ordered, error-checked delivery of data?",
    choices: ["UDP", "TCP", "ICMP", "ARP"],
    answerIndex: 1,
    explanation: "TCP is connection-oriented and guarantees in-order packet delivery.",
  },
  {
    topic: "OOP",
    question: "Bundling data and methods while restricting direct internal access is called:",
    choices: ["Inheritance", "Polymorphism", "Encapsulation", "Overloading"],
    answerIndex: 2,
    explanation: "Encapsulation hides internal state behind controlled public methods.",
  },
];

const DEMO_FLASHCARDS = [
  {
    topic: "SQL",
    front: "INNER JOIN vs. LEFT JOIN",
    hint: "Tap card to flip",
    back: "INNER JOIN returns only matching rows from both tables. LEFT JOIN keeps every row from the left table and fills unmatched right columns with NULL.",
  },
  {
    topic: "Networking",
    front: "TCP vs. UDP",
    hint: "Tap card to flip",
    back: "TCP guarantees ordered, reliable delivery (web, email). UDP skips handshakes for speed and low latency (voice, gaming, streaming).",
  },
  {
    topic: "OOP",
    front: "Polymorphism",
    hint: "Tap card to flip",
    back: "Different classes responding to the same method call in their own way — achieved through method overriding or overloading.",
  },
];

const OMR_ROWS = [
  { q: 1, shaded: 1, key: 1 },
  { q: 2, shaded: 2, key: 2 },
  { q: 3, shaded: 0, key: 3 },
  { q: 4, shaded: 3, key: 3 },
  { q: 5, shaded: 1, key: 1 },
];

const CHOICE_LETTERS = ["A", "B", "C", "D"];

const CONFETTI_DOTS = [
  { tx: "-44px", ty: "-30px", color: "bg-sage" },
  { tx: "46px", ty: "-28px", color: "bg-steel" },
  { tx: "-24px", ty: "-48px", color: "bg-tan" },
  { tx: "28px", ty: "-44px", color: "bg-burgundy-light" },
  { tx: "-52px", ty: "6px", color: "bg-steel" },
  { tx: "54px", ty: "8px", color: "bg-sage" },
];

const INVERTED_WORKSPACES = [
  {
    num: "01",
    title: "For Students",
    italic: "Learn faster.",
    description:
      "Take proctored online quizzes in a calm focus view, inspect every missed and unanswered question beside its official answer key, turn PDF handouts into 3D flashcards, and share decks with your Study Circle.",
    tags: ["ONLINE QUIZZES", "3D FLASHCARDS", "STUDY CIRCLE"],
  },
  {
    num: "02",
    title: "For Faculty",
    italic: "Grade in seconds.",
    description:
      "Scan stacks of paper bubble sheets via webcam or upload, launch locked online exam lobbies with focus-loss alerts, draft questionnaires from handouts, and export alphabetically sorted Excel gradebooks in one click.",
    tags: ["OMR SCANNER", "LIVE PROCTORING", "XLSX EXPORT"],
  },
  {
    num: "03",
    title: "Built for STI",
    italic: "One sign-in.",
    description:
      "Developed by an STI teacher specifically for STI faculty and students. Institutional @fairview.sti.edu.ph Microsoft accounts automatically detect your role and sync your account name and Student ID.",
    tags: ["STI TEACHER BUILT", "MICROSOFT 365 SSO", "AUTO ROLE ROUTING"],
  },
];

function ScoreRing({ percentage }: { percentage: number }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, percentage)) / 100) * circumference;

  return (
    <div className="relative flex h-24 w-24 items-center justify-center mx-auto">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="var(--color-border-default)"
          strokeWidth="8"
        />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="var(--color-sage)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <span className="absolute text-xl font-bold tabular-nums text-text-primary">
        {Math.round(percentage)}%
      </span>
    </div>
  );
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const [msError, setMsError] = useState<string | null>(null);
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(heroScroll, [0, 1], [0, 90]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.25]);
  const heroScale = useTransform(heroScroll, [0, 0.85], [1, 0.97]);

  // Playground Mode
  const [playgroundTab, setPlaygroundTab] = useState<"quiz" | "flashcards" | "omr">("quiz");

  // Mini Quiz State
  const [qIndex, setQIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  // 3D Flashcards State
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [mastered, setMastered] = useState<number[]>([]);

  // OMR Scanner Demo State
  const [omrState, setOmrState] = useState<"idle" | "scanning" | "done">("idle");
  const [scanRunId, setScanRunId] = useState(0);
  const [revealedRows, setRevealedRows] = useState(0);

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

  useEffect(() => {
    if (omrState !== "scanning") return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    OMR_ROWS.forEach((_, idx) => {
      timers.push(setTimeout(() => setRevealedRows(idx + 1), 220 * (idx + 1)));
    });
    timers.push(setTimeout(() => setOmrState("done"), 1350));
    return () => timers.forEach(clearTimeout);
  }, [omrState, scanRunId]);

  const currentQ = DEMO_QUESTIONS[qIndex];
  const quizProgressPct = finished
    ? 100
    : ((qIndex + (selectedChoice !== null ? 1 : 0)) / DEMO_QUESTIONS.length) * 100;

  const handleSelectChoice = (idx: number) => {
    if (selectedChoice !== null || finished) return;
    setSelectedChoice(idx);
    if (idx === currentQ.answerIndex) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
      setBurstKey((k) => k + 1);
    } else {
      setStreak(0);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 < DEMO_QUESTIONS.length) {
      setQIndex((i) => i + 1);
      setSelectedChoice(null);
    } else {
      setFinished(true);
    }
  };

  const handleResetQuiz = () => {
    setQIndex(0);
    setSelectedChoice(null);
    setScore(0);
    setStreak(0);
    setFinished(false);
  };

  const currentCard = DEMO_FLASHCARDS[cardIndex];
  const masteryPct = (mastered.length / DEMO_FLASHCARDS.length) * 100;

  const handleCardResponse = (gotIt: boolean) => {
    if (gotIt && !mastered.includes(cardIndex)) {
      setMastered((prev) => [...prev, cardIndex]);
    } else if (!gotIt && mastered.includes(cardIndex)) {
      setMastered((prev) => prev.filter((i) => i !== cardIndex));
    }
    setIsFlipped(false);
    setTimeout(() => setCardIndex((i) => (i + 1) % DEMO_FLASHCARDS.length), 180);
  };

  const handleStartScan = () => {
    setRevealedRows(0);
    setScanRunId((n) => n + 1);
    setOmrState("scanning");
  };

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const omrCorrectCount = OMR_ROWS.filter((r) => r.shaded === r.key).length;

  return (
    <div className="min-h-dvh flex flex-col bg-surface-base text-text-primary overflow-x-clip">
      <ScrollProgressRail />
      <PublicNavbar />

      <main className="flex-1">
        {msError && (
          <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
            <div className="rounded-xl border border-burgundy-border bg-burgundy-ghost px-4 py-2.5 text-xs text-burgundy-light">
              {msError}
            </div>
          </div>
        )}

        {/* ── (00) HERO: Editorial Metadata HUD + Scroll-Transform Stage ── */}
        <section
          id="top"
          ref={heroRef}
          className="relative border-b border-border-default overflow-x-clip"
        >
          <motion.div
            aria-hidden="true"
            style={{ y: bgY }}
            className="pointer-events-none absolute inset-0 -z-10 bg-study-dots"
          >
            <div className="animate-drift-a absolute -top-24 -left-20 h-96 w-96 rounded-full bg-steel/8 blur-3xl" />
            <div className="animate-drift-b absolute top-16 right-0 h-80 w-80 rounded-full bg-sage/8 blur-3xl" />
          </motion.div>

          <motion.div
            style={{ opacity: heroOpacity, scale: heroScale }}
            className="mx-auto max-w-6xl px-4 pt-6 pb-14 sm:px-6 sm:pt-8 sm:pb-20"
          >
            {/* Top 3-Column Swiss Mono HUD */}
            <div className="mb-10 sm:mb-14 grid grid-cols-1 gap-1.5 sm:grid-cols-3 border-b border-border-default pb-3 font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-widest text-text-muted">
              <span>Developed by an STI Teacher</span>
              <span className="sm:text-center">For STI Faculty &amp; Students</span>
              <span className="sm:text-right text-steel">Microsoft 365 SSO</span>
            </div>

            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Mixed-Type Display Headline */}
              <div className="lg:col-span-5 space-y-6">
                <motion.h1
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-text-primary leading-[1.06]"
                >
                  Study smarter,{" "}
                  <span className="font-editorial text-[1.14em] text-steel block sm:inline">
                    ace every quiz
                  </span>{" "}
                  — grade in seconds.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.08 }}
                  className="text-sm sm:text-base leading-relaxed text-text-secondary max-w-md"
                >
                  Evalo brings automated OMR bubble-sheet grading, proctored online exam lobbies, and 3D study flashcards into one editorial workspace built for STI classrooms.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.14 }}
                  className="flex flex-wrap items-center gap-3 pt-1"
                >
                  {!loading && user ? (
                    <Link
                      href={dashboardHref}
                      className="btn-tactile inline-flex items-center gap-2 rounded-xl gradient-bg-primary px-5 py-3 text-sm font-semibold text-white"
                    >
                      <span>Open Dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <Link
                      href="/login"
                      className="btn-tactile inline-flex items-center gap-2.5 rounded-xl gradient-bg-primary px-5 py-3 text-sm font-semibold text-white"
                    >
                      <MicrosoftLogo className="h-4 w-4" />
                      <span>Continue with Microsoft</span>
                    </Link>
                  )}
                  <a
                    href="#mission"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-raised px-4 py-3 text-sm font-semibold text-text-primary hover:bg-surface-subtle transition-colors"
                  >
                    <span>Explore Demo</span>
                    <ArrowDown className="h-4 w-4 text-text-muted" />
                  </a>
                </motion.div>
              </div>

              {/* Right Column — 3-Mode Interactive Playground */}
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="relative lg:col-span-7"
              >
                <div className="hidden 2xl:flex animate-float-slow pointer-events-none absolute -top-4 -right-4 z-10 items-center gap-1.5 rounded-full border border-sage-border bg-surface-raised px-3 py-1.5 text-[11px] font-semibold text-sage shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Auto-Graded
                </div>

                <div className="overflow-hidden rounded-2xl border border-border-emphasis bg-surface-raised shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-surface-subtle/75 px-4 py-2.5">
                    <div className="inline-flex rounded-xl border border-border-default bg-surface-raised p-0.5">
                      {(
                        [
                          { id: "quiz", label: "Mini Quiz" },
                          { id: "flashcards", label: "3D Flashcards" },
                          { id: "omr", label: "OMR Scanner" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPlaygroundTab(tab.id)}
                          className="relative rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          {playgroundTab === tab.id && (
                            <motion.span
                              layoutId="hero-playground-pill"
                              transition={{ type: "spring", stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-lg bg-steel-ghost border border-steel-border/50"
                            />
                          )}
                          <span
                            className={`relative z-10 ${
                              playgroundTab === tab.id
                                ? "text-steel"
                                : "text-text-muted hover:text-text-primary"
                            }`}
                          >
                            {tab.label}
                          </span>
                        </button>
                      ))}
                    </div>

                    {playgroundTab === "quiz" && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-tan-border bg-tan-ghost px-2.5 py-0.5 text-[11px] font-semibold text-tan tabular-nums">
                        <Flame className="h-3 w-3" />
                        {streak} streak
                      </span>
                    )}
                    {playgroundTab === "flashcards" && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sage-border bg-sage-ghost px-2.5 py-0.5 text-[11px] font-semibold text-sage tabular-nums">
                        {mastered.length} / {DEMO_FLASHCARDS.length} mastered
                      </span>
                    )}
                    {playgroundTab === "omr" && (
                      <span className="font-mono text-[11px] font-medium text-text-muted">
                        Sample · 5 Items
                      </span>
                    )}
                  </div>

                  {/* TAB 1: MINI QUIZ */}
                  {playgroundTab === "quiz" && (
                    <div className="relative p-5 sm:p-6 space-y-4 min-h-[305px] flex flex-col justify-between">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-steel transition-all duration-300 ease-out"
                          style={{ width: `${quizProgressPct}%` }}
                        />
                      </div>

                      {finished ? (
                        <div className="my-auto py-4 text-center space-y-4 animate-pop">
                          <ScoreRing percentage={(score / DEMO_QUESTIONS.length) * 100} />
                          <div>
                            <h3 className="text-lg font-bold text-text-primary">
                              {score === DEMO_QUESTIONS.length
                                ? "Perfect run!"
                                : score >= 2
                                ? "Awesome job!"
                                : "Solid warm-up!"}
                            </h3>
                            <p className="mt-1 text-xs text-text-muted">
                              You scored {score} out of {DEMO_QUESTIONS.length} on this preview quiz.
                            </p>
                          </div>
                          <div className="flex items-center justify-center gap-2.5">
                            <button
                              type="button"
                              onClick={handleResetQuiz}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-base px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Play Again
                            </button>
                            <Link
                              href="/login"
                              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl gradient-bg-primary px-4 py-2 text-xs font-semibold text-white"
                            >
                              Start Studying
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <div key={qIndex} className="space-y-4 animate-fade-up flex-1 flex flex-col justify-between">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-[11px] font-semibold">
                              <span className="rounded-md border border-steel-border bg-steel-ghost px-2 py-0.5 text-steel">
                                {currentQ.topic}
                              </span>
                              <span className="font-mono text-text-muted tabular-nums">
                                Q{qIndex + 1} / {DEMO_QUESTIONS.length}
                              </span>
                            </div>

                            <p className="text-sm sm:text-base font-bold leading-snug text-text-primary">
                              {currentQ.question}
                            </p>

                            <div className="relative grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1">
                              {burstKey > 0 && selectedChoice === currentQ.answerIndex && (
                                <div
                                  key={burstKey}
                                  aria-hidden="true"
                                  className="pointer-events-none absolute left-1/2 top-1/2 z-20"
                                >
                                  {CONFETTI_DOTS.map((dot, i) => (
                                    <span
                                      key={i}
                                      className={`animate-confetti absolute h-2 w-2 rounded-full ${dot.color}`}
                                      style={
                                        {
                                          "--tx": dot.tx,
                                          "--ty": dot.ty,
                                        } as React.CSSProperties
                                      }
                                    />
                                  ))}
                                </div>
                              )}

                              {currentQ.choices.map((choice, idx) => {
                                const isPicked = selectedChoice === idx;
                                const isCorrect = idx === currentQ.answerIndex;
                                let cls =
                                  "border-border-default bg-surface-base hover:border-steel hover:bg-steel-ghost/60 text-text-primary active:translate-y-0.5";

                                if (selectedChoice !== null) {
                                  if (isCorrect) {
                                    cls = "border-sage-border bg-sage-ghost text-sage animate-pop";
                                  } else if (isPicked && !isCorrect) {
                                    cls = "border-burgundy-border bg-burgundy-ghost text-burgundy-light";
                                  } else {
                                    cls = "border-border-subtle bg-surface-subtle/50 text-text-muted opacity-65";
                                  }
                                }

                                return (
                                  <button
                                    key={choice}
                                    type="button"
                                    onClick={() => handleSelectChoice(idx)}
                                    disabled={selectedChoice !== null}
                                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer disabled:cursor-default ${cls}`}
                                  >
                                    <span className="flex items-center gap-2.5 min-w-0">
                                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-current/25 font-mono text-[10px]">
                                        {CHOICE_LETTERS[idx]}
                                      </span>
                                      <span className="truncate">{choice}</span>
                                    </span>
                                    {selectedChoice !== null && isCorrect && (
                                      <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" />
                                    )}
                                    {selectedChoice !== null && isPicked && !isCorrect && (
                                      <XCircle className="h-4 w-4 shrink-0 text-burgundy-light" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="min-h-[54px] flex items-end">
                            {selectedChoice !== null ? (
                              <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border-default bg-surface-subtle/70 p-3 animate-pop">
                                <p className="text-xs leading-relaxed text-text-secondary">
                                  <span
                                    className={`font-semibold mr-1 ${
                                      selectedChoice === currentQ.answerIndex
                                        ? "text-sage"
                                        : "text-burgundy-light"
                                    }`}
                                  >
                                    {selectedChoice === currentQ.answerIndex ? "Correct!" : "Not quite."}
                                  </span>
                                  {currentQ.explanation}
                                </p>
                                <button
                                  type="button"
                                  onClick={handleNextQuestion}
                                  className="btn-tactile shrink-0 inline-flex items-center justify-center gap-1 rounded-lg gradient-bg-primary px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                                >
                                  {qIndex + 1 < DEMO_QUESTIONS.length ? "Next" : "See Score"}
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <p className="text-[11px] text-text-muted">
                                Pick an answer to see instant feedback and build your streak.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: 3D FLIP FLASHCARDS */}
                  {playgroundTab === "flashcards" && (
                    <div className="p-5 sm:p-6 space-y-4 min-h-[305px] flex flex-col justify-between">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-sage transition-all duration-300 ease-out"
                          style={{ width: `${masteryPct}%` }}
                        />
                      </div>

                      <div className="perspective-1000 w-full">
                        <button
                          type="button"
                          onClick={() => setIsFlipped((f) => !f)}
                          className={`relative block h-44 w-full text-left transform-style-3d transition-transform duration-500 cursor-pointer ${
                            isFlipped ? "rotate-y-180" : ""
                          }`}
                          aria-label="Flip flashcard"
                        >
                          <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border border-border-emphasis bg-surface-base p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                              <span className="rounded-md border border-steel-border bg-steel-ghost px-2 py-0.5 text-[10px] font-semibold text-steel">
                                {currentCard.topic}
                              </span>
                              <span className="font-mono text-[10px] text-text-muted">
                                Card {cardIndex + 1} / {DEMO_FLASHCARDS.length}
                              </span>
                            </div>
                            <div className="text-center space-y-1.5">
                              <p className="text-lg sm:text-xl font-bold text-text-primary">
                                {currentCard.front}
                              </p>
                              <p className="text-[11px] font-medium text-text-muted">
                                {currentCard.hint}
                              </p>
                            </div>
                            <div className="h-2" />
                          </div>

                          <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-2xl border border-sage-border bg-sage-ghost p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-sage">
                                Answer
                              </span>
                              <span className="text-[10px] font-medium text-text-muted">
                                Tap to flip back
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm font-medium leading-relaxed text-text-primary">
                              {currentCard.back}
                            </p>
                            <div className="h-2" />
                          </div>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleCardResponse(false)}
                          className="rounded-xl border border-border-emphasis bg-surface-base py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-subtle hover:text-text-primary transition-colors cursor-pointer"
                        >
                          Still Learning
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCardResponse(true)}
                          className="btn-tactile rounded-xl gradient-bg-primary py-2.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          Got It!
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: ANIMATED OMR SCANNER */}
                  {playgroundTab === "omr" && (
                    <div className="p-5 sm:p-6 space-y-4 min-h-[305px] flex flex-col justify-between">
                      <div className="relative overflow-hidden rounded-xl border border-border-default bg-surface-base p-4">
                        {omrState === "scanning" && (
                          <div
                            key={scanRunId}
                            aria-hidden="true"
                            className="animate-scan-sweep pointer-events-none absolute left-0 right-0 z-10 h-1 bg-steel shadow-[0_0_12px_var(--color-steel)]"
                          />
                        )}
                        <div className="space-y-2.5">
                          {OMR_ROWS.map((row, rIdx) => {
                            const isChecked = omrState === "done" || rIdx < revealedRows;
                            const isRight = row.shaded === row.key;
                            return (
                              <div
                                key={row.q}
                                className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 text-xs"
                              >
                                <span className="font-mono font-semibold text-text-muted w-7">
                                  Q{row.q}
                                </span>
                                <div className="flex items-center gap-2.5">
                                  {CHOICE_LETTERS.map((letter, cIdx) => {
                                    const shaded = row.shaded === cIdx;
                                    const correctSpot = row.key === cIdx;
                                    let bubbleCls = "border-border-emphasis text-text-faint";
                                    if (shaded && !isChecked) {
                                      bubbleCls = "border-text-primary bg-text-primary text-surface-raised";
                                    } else if (isChecked && shaded && isRight) {
                                      bubbleCls = "border-sage bg-sage text-white";
                                    } else if (isChecked && shaded && !isRight) {
                                      bubbleCls = "border-burgundy bg-burgundy text-white";
                                    } else if (isChecked && !isRight && correctSpot) {
                                      bubbleCls = "border-sage bg-sage-ghost text-sage";
                                    }
                                    return (
                                      <span
                                        key={letter}
                                        className={`flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[10px] font-bold transition-colors ${bubbleCls}`}
                                      >
                                        {letter}
                                      </span>
                                    );
                                  })}
                                </div>
                                <span className="w-16 text-right text-[11px] font-semibold">
                                  {!isChecked ? (
                                    <span className="text-text-faint">—</span>
                                  ) : isRight ? (
                                    <span className="text-sage">Correct</span>
                                  ) : (
                                    <span className="text-burgundy-light">Key: {CHOICE_LETTERS[row.key]}</span>
                                  )}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="text-xs">
                          {omrState === "done" ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-sage-border bg-sage-ghost px-2.5 py-1 font-bold text-sage animate-pop">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Score: {omrCorrectCount} / {OMR_ROWS.length} ({Math.round((omrCorrectCount / OMR_ROWS.length) * 100)}%)
                            </span>
                          ) : omrState === "scanning" ? (
                            <span className="font-medium text-steel">Scanning bubbles...</span>
                          ) : (
                            <span className="text-text-muted">Click Scan Sheet to watch live grading.</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={handleStartScan}
                          disabled={omrState === "scanning"}
                          className="btn-tactile inline-flex items-center gap-1.5 rounded-xl gradient-bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                        >
                          <ScanLine className="h-3.5 w-3.5" />
                          {omrState === "done" ? "Scan Again" : "Scan Sheet"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* Infinite Kinetic Marquee */}
        <div className="overflow-hidden border-b border-border-default bg-surface-raised py-3.5">
          <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap px-4">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-3 font-mono text-[11px] font-medium tracking-widest text-text-muted"
              >
                <span className="h-1 w-1 rounded-full bg-steel" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* ── (01) MISSION: Scroll-Scrubbed Word Illumination ──── */}
        <section id="mission" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <ScrollScrubManifesto />
        </section>

        {/* ── (02) SHOWCASE: Promo Reel + Swiss Feature Ledger ─── */}
        <section id="showcase" className="border-t border-border-default bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-default pb-4 font-mono text-[11px] uppercase tracking-widest text-text-muted">
              <span>(02) Showcase</span>
              <span>Auto-Playing Reel &amp; System Index</span>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <HomePromoReel />
            </motion.div>

            <div className="pt-4">
              <p className="font-mono text-[11px] uppercase tracking-widest text-text-faint mb-4">
                Hover a row to spotlight
              </p>
              <SwissFeatureLedger />
            </div>
          </div>
        </section>

        {/* ── (03) INTERACTIVE TOUR: Sticky 4-Chapter Showcase ─── */}
        <section id="tour" className="border-t border-border-default bg-surface-base">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-default pb-4 font-mono text-[11px] uppercase tracking-widest text-text-muted">
              <span>(03) Interactive Tour</span>
              <span>Click &amp; Test Every Workflow</span>
            </div>

            <ScrollStoryShowcase />
          </div>
        </section>

        {/* ── (04) TWO WORKSPACES: Full-Section Polarity Inversion ─ */}
        <section
          id="workspaces"
          className="bg-[#0c0f14] text-[#f3f4f6] dark:bg-[#f3f1ec] dark:text-[#141414] transition-colors duration-300"
        >
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 dark:border-black/15 pb-4 font-mono text-[11px] uppercase tracking-widest text-white/60 dark:text-black/60">
              <span>(04) Workspaces</span>
              <span>Built for Real Classrooms</span>
            </div>

            <div className="divide-y divide-white/15 dark:divide-black/15 border-b border-white/15 dark:border-black/15">
              {INVERTED_WORKSPACES.map((item, idx) => (
                <motion.div
                  key={item.num}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className="grid grid-cols-1 gap-6 py-10 sm:py-12 md:grid-cols-12 md:items-start"
                >
                  <div className="md:col-span-1 font-mono text-xs font-semibold text-white/50 dark:text-black/50 pt-2">
                    {item.num}
                  </div>
                  <div className="md:col-span-5">
                    <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                      {item.title}{" "}
                      <span className="font-editorial text-[1.12em] block text-[#60a5fa] dark:text-[#2563eb]">
                        {item.italic}
                      </span>
                    </h2>
                  </div>
                  <div className="md:col-span-6 space-y-4">
                    <p className="text-sm sm:text-base leading-relaxed text-white/75 dark:text-black/75">
                      {item.description}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-white/15 dark:border-black/15 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white/70 dark:text-black/70"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── (05) GET STARTED: Return to Base Polarity ─────────── */}
        <section id="start" className="bg-surface-base bg-study-dots">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-default pb-4 mb-12 font-mono text-[11px] uppercase tracking-widest text-text-muted">
              <span>(05) Get Started</span>
              <span>@fairview.sti.edu.ph</span>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
              className="space-y-8"
            >
              <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-text-primary leading-[1.06] max-w-3xl">
                Ready for your next quiz?{" "}
                <span className="font-editorial text-[1.12em] text-steel block sm:inline">
                  Let&apos;s get started.
                </span>
              </h2>

              <p className="max-w-xl text-sm sm:text-base text-text-secondary leading-relaxed">
                Developed by an STI teacher for STI faculty and students. Sign in once with your Microsoft 365 account to open your workspace automatically.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={!loading && user ? dashboardHref : "/login"}
                  className="btn-tactile inline-flex items-center gap-2.5 rounded-xl gradient-bg-primary px-6 py-3.5 text-sm font-semibold text-white"
                >
                  <MicrosoftLogo className="h-4 w-4" />
                  <span>{!loading && user ? "Open Dashboard" : "Continue with Microsoft"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-raised px-5 py-3.5 text-sm font-semibold text-text-primary hover:bg-surface-subtle transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-steel" />
                  About Evalo
                </Link>
                <a
                  href="#top"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-default bg-surface-subtle/60 px-4 py-3.5 font-mono text-xs font-semibold uppercase tracking-wider text-text-muted hover:text-text-primary transition-colors"
                >
                  Back to top
                  <ArrowUp className="h-3.5 w-3.5" />
                </a>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
