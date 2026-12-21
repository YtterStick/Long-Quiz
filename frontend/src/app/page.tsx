"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Flame,
  Layers,
  Lock,
  MonitorCheck,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { PublicFooter, PublicNavbar, MicrosoftLogo } from "@/components/PublicShell";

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

const STUDENT_EXPERIENCE = [
  {
    icon: MonitorCheck,
    title: "Smooth Online Quizzes",
    desc: "Take timed exams in a clean focus view with instant submission confirmation and automatic scoring.",
    tone: "steel",
  },
  {
    icon: CheckCircle2,
    title: "See Every Missed Item",
    desc: "Review right, wrong, and unanswered questions side-by-side with the official answer key after release.",
    tone: "sage",
  },
  {
    icon: Layers,
    title: "3D Flip Flashcards",
    desc: "Upload PDF handouts or lecture notes and turn them into interactive decks, pointers, and practice quizzes.",
    tone: "tan",
  },
  {
    icon: Users,
    title: "Study Circle Sharing",
    desc: "Connect with classmates and send your custom reviewer decks in one click to prepare together.",
    tone: "steel",
  },
] as const;

const FACULTY_EXPERIENCE = [
  {
    icon: ScanLine,
    title: "Scan Bubble Sheets Fast",
    desc: "Grade paper exams via webcam, phone camera, or upload with automatic bubble detection and quick overrides.",
    tone: "steel",
  },
  {
    icon: Lock,
    title: "Proctored Exam Lobbies",
    desc: "Launch synchronized online quizzes with lobby locking, fullscreen checks, and real-time attendance status.",
    tone: "sage",
  },
  {
    icon: Upload,
    title: "Draft from Handouts",
    desc: "Turn PDF modules or notes into multiple-choice questionnaires and answer keys in minutes.",
    tone: "tan",
  },
  {
    icon: FileSpreadsheet,
    title: "Ready-to-Submit Gradebooks",
    desc: "Export alphabetically sorted Excel (.xlsx) sheets complete with attendance, scores, and percentages.",
    tone: "sage",
  },
] as const;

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
  const playgroundRef = useRef<HTMLDivElement>(null);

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

  // Role Switcher State
  const [roleView, setRoleView] = useState<"students" | "faculty">("students");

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

  // OMR scan row-by-row reveal timer
  useEffect(() => {
    if (omrState !== "scanning") return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    OMR_ROWS.forEach((_, idx) => {
      timers.push(
        setTimeout(() => {
          setRevealedRows(idx + 1);
        }, 220 * (idx + 1))
      );
    });
    timers.push(
      setTimeout(() => {
        setOmrState("done");
      }, 1350)
    );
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
    setTimeout(() => {
      setCardIndex((i) => (i + 1) % DEMO_FLASHCARDS.length);
    }, 180);
  };

  const handleStartScan = () => {
    setRevealedRows(0);
    setScanRunId((n) => n + 1);
    setOmrState("scanning");
  };

  const scrollToPlayground = () => {
    playgroundRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const roleCards = roleView === "students" ? STUDENT_EXPERIENCE : FACULTY_EXPERIENCE;
  const omrCorrectCount = OMR_ROWS.filter((r) => r.shaded === r.key).length;

  return (
    <div className="min-h-dvh flex flex-col bg-surface-base text-text-primary">
      <PublicNavbar />

      <main className="flex-1">
        {msError && (
          <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
            <div className="rounded-xl border border-burgundy-border bg-burgundy-ghost px-4 py-2.5 text-xs text-burgundy-light">
              {msError}
            </div>
          </div>
        )}

        {/* ── Hero Section + Interactive 3-Mode Live Playground ── */}
        <section className="relative bg-study-dots border-b border-border-default overflow-x-clip">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-18 lg:py-22">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Column */}
              <div className="lg:col-span-5 space-y-6">
                <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-steel-border bg-surface-raised px-3.5 py-1 text-[11px] font-semibold text-steel shadow-xs">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-sage opacity-75 animate-ping" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-sage" />
                  </span>
                  Interactive Assessment &amp; Study Portal
                </span>

                <h1 className="animate-fade-up stagger-1 text-4xl sm:text-5xl font-extrabold tracking-tight text-text-primary leading-[1.08]">
                  Study smarter.{" "}
                  <span className="relative inline-block text-steel">
                    Ace every quiz.
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-1 h-1.5 rounded-full bg-steel/25"
                    />
                  </span>{" "}
                  Grade in seconds.
                </h1>

                <p className="animate-fade-up stagger-2 text-base leading-relaxed text-text-secondary">
                  Try the live playground on the right — flip a 3D flashcard, test our mini quiz, or watch the bubble-sheet scanner grade in real time.
                </p>

                <div className="animate-fade-up stagger-3 flex flex-wrap items-center gap-3 pt-1">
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
                  <button
                    type="button"
                    onClick={scrollToPlayground}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-raised px-4 py-3 text-sm font-semibold text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
                  >
                    <span>Try the Live Demo</span>
                    <ArrowRight className="h-4 w-4 text-text-muted" />
                  </button>
                </div>

                {/* Feature Pill Strip */}
                <div className="animate-fade-up stagger-4 flex flex-wrap items-center gap-2 pt-2">
                  {[
                    { icon: ScanLine, label: "OMR Bubble Scanning" },
                    { icon: Layers, label: "3D Study Flashcards" },
                    { icon: MonitorCheck, label: "Proctored Quizzes" },
                  ].map(({ icon: Icon, label }) => (
                    <span
                      key={label}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-surface-raised px-2.5 py-1 text-[11px] font-medium text-text-secondary"
                    >
                      <Icon className="h-3.5 w-3.5 text-steel" />
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Right Column — 3-Mode Interactive Playground */}
              <div ref={playgroundRef} className="relative lg:col-span-7 animate-fade-up stagger-2">
                {/* Subtle Floating Badges (xl+) */}
                <div className="hidden xl:flex animate-float-slow pointer-events-none absolute -top-4 -right-4 z-10 items-center gap-1.5 rounded-full border border-sage-border bg-surface-raised px-3 py-1.5 text-[11px] font-semibold text-sage shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Auto-Graded
                </div>
                <div className="hidden xl:flex animate-float-delayed pointer-events-none absolute -bottom-4 -left-4 z-10 items-center gap-1.5 rounded-full border border-border-emphasis bg-surface-raised px-3 py-1.5 text-[11px] font-semibold text-text-secondary shadow-sm">
                  <MicrosoftLogo className="h-3.5 w-3.5" />
                  Microsoft 365 SSO
                </div>

                <div className="overflow-hidden rounded-2xl border border-border-emphasis bg-surface-raised shadow-md">
                  {/* Playground Tab Bar */}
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
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                            playgroundTab === tab.id
                              ? "bg-steel-ghost text-steel shadow-xs"
                              : "text-text-muted hover:text-text-primary"
                          }`}
                        >
                          {tab.label}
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
                        Sample Sheet · 5 Items
                      </span>
                    )}
                  </div>

                  {/* TAB 1: MINI QUIZ */}
                  {playgroundTab === "quiz" && (
                    <div className="relative p-5 sm:p-6 space-y-4 min-h-[310px] flex flex-col justify-between">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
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
                              You scored {score} out of {DEMO_QUESTIONS.length} on this interactive preview.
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
                                Question {qIndex + 1} / {DEMO_QUESTIONS.length}
                              </span>
                            </div>

                            <p className="text-sm sm:text-base font-bold leading-snug text-text-primary">
                              {currentQ.question}
                            </p>

                            <div className="relative grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1">
                              {/* Subtle celebratory confetti burst on right answer */}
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
                                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-all cursor-pointer disabled:cursor-default ${cls}`}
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
                    <div className="p-5 sm:p-6 space-y-4 min-h-[310px] flex flex-col justify-between">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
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
                          {/* Front */}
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
                            <div className="h-3" />
                          </div>

                          {/* Back */}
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
                          className="rounded-xl border border-border-emphasis bg-surface-base py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-subtle hover:text-text-primary transition-colors cursor-pointer active:translate-y-0.5"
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

                  {/* TAB 3: ANIMATED OMR BUBBLE SHEET SCANNER */}
                  {playgroundTab === "omr" && (
                    <div className="p-5 sm:p-6 space-y-4 min-h-[310px] flex flex-col justify-between">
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
              </div>
            </div>
          </div>
        </section>

        {/* ── Animated Bento Showcase ──────────────────────────── */}
        <section id="features" className="bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl mb-10">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                See what&apos;s inside
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Everything students and teachers expect — animated and effortless.
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Bento 1: OMR Scanner */}
              <div className="group card-interactive rounded-2xl border border-border-default bg-surface-base p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-steel">
                    <ScanLine className="h-4 w-4" />
                    OMR Bubble Sheet Scanner
                  </span>
                  <h3 className="text-lg font-bold text-text-primary">
                    Grade stacks of paper sheets in seconds
                  </h3>
                  <p className="text-sm text-text-muted leading-relaxed">
                    Use any webcam or phone camera to detect shaded bubbles automatically, with instant overrides and score totals.
                  </p>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border-default bg-surface-raised px-4 py-3">
                  <div className="flex items-center gap-2">
                    {CHOICE_LETTERS.map((l, i) => (
                      <span
                        key={l}
                        className={`flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[11px] font-bold transition-all duration-300 ${
                          i === 2
                            ? "border-sage bg-sage-ghost text-sage group-hover:bg-sage group-hover:text-white group-hover:scale-110"
                            : "border-border-emphasis text-text-faint"
                        }`}
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                  <span className="rounded-md border border-sage-border bg-sage-ghost px-2 py-0.5 font-mono text-xs font-bold text-sage tabular-nums">
                    48 / 50
                  </span>
                </div>
              </div>

              {/* Bento 2: Live Proctored Lobby */}
              <div className="group card-interactive rounded-2xl border border-border-default bg-surface-base p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage">
                    <MonitorCheck className="h-4 w-4" />
                    Live Proctored Lobbies
                  </span>
                  <h3 className="text-lg font-bold text-text-primary">
                    Fair, synchronized online quizzes
                  </h3>
                  <p className="text-sm text-text-muted leading-relaxed">
                    Track live submissions per section with lobby locking, fullscreen checks, and instant automatic grading.
                  </p>
                </div>
                <div className="rounded-xl border border-border-default bg-surface-raised px-4 py-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-text-primary">
                      <span className="h-2 w-2 rounded-full bg-sage animate-pulse" />
                      Lobby Active
                    </span>
                    <span className="font-mono text-text-muted tabular-nums">28 / 30 submitted</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div className="h-full w-4/5 rounded-full bg-sage transition-all duration-500 group-hover:w-[93%]" />
                  </div>
                </div>
              </div>

              {/* Bento 3: Flashcards & Missed-Item Review */}
              <div className="group card-interactive rounded-2xl border border-border-default bg-surface-base p-6 flex flex-col justify-between gap-5 overflow-hidden">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tan">
                    <BookOpen className="h-4 w-4" />
                    Answer Keys &amp; 3D Reviewers
                  </span>
                  <h3 className="text-lg font-bold text-text-primary">
                    Learn from every missed question
                  </h3>
                  <p className="text-sm text-text-muted leading-relaxed">
                    Unanswered and missed items stay visible with their answer keys, paired with PDF-to-flashcard study decks.
                  </p>
                </div>
                <div className="relative h-16 flex items-center justify-center">
                  <div className="absolute h-12 w-48 rounded-xl border border-border-default bg-surface-raised shadow-xs transition-transform duration-300 group-hover:-rotate-6 group-hover:-translate-x-5" />
                  <div className="absolute h-12 w-48 rounded-xl border border-tan-border bg-tan-ghost shadow-xs transition-transform duration-300 group-hover:rotate-6 group-hover:translate-x-5" />
                  <div className="relative z-10 flex items-center gap-2 rounded-xl border border-border-emphasis bg-surface-raised px-4 py-2 text-xs font-semibold text-text-primary shadow-sm">
                    <Layers className="h-3.5 w-3.5 text-tan" />
                    Missed Q14 · Review Key
                  </div>
                </div>
              </div>

              {/* Bento 4: Study Circle */}
              <div className="group card-interactive rounded-2xl border border-border-default bg-surface-base p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-steel">
                    <Users className="h-4 w-4" />
                    Friends &amp; Study Circle
                  </span>
                  <h3 className="text-lg font-bold text-text-primary">
                    Share reviewer decks with classmates
                  </h3>
                  <p className="text-sm text-text-muted leading-relaxed">
                    Select multiple classmates and send your study pointers, flashcards, and practice quizzes all at once.
                  </p>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border-default bg-surface-raised px-4 py-3">
                  <div className="flex -space-x-2">
                    {[
                      { init: "AR", cls: "bg-steel-ghost text-steel border-steel-border" },
                      { init: "MS", cls: "bg-sage-ghost text-sage border-sage-border" },
                      { init: "DC", cls: "bg-tan-ghost text-tan border-tan-border" },
                      { init: "ST", cls: "bg-cream-ghost text-cream border-cream-border" },
                    ].map((av) => (
                      <span
                        key={av.init}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface-raised text-[10px] font-bold transition-transform duration-300 group-hover:mx-0.5 ${av.cls}`}
                      >
                        {av.init}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-text-secondary">
                    Shared Deck · 24 Cards
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Interactive Role Switcher ──────────────────────────── */}
        <section className="border-t border-border-default bg-study-dots">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                  Two dedicated workspaces
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                  Tailored for how you learn &amp; teach
                </h2>
              </div>

              <div className="inline-flex rounded-xl border border-border-emphasis bg-surface-raised p-1 self-start sm:self-auto shadow-xs">
                <button
                  type="button"
                  onClick={() => setRoleView("students")}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    roleView === "students"
                      ? "bg-steel-ghost text-steel"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  For Students
                </button>
                <button
                  type="button"
                  onClick={() => setRoleView("faculty")}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    roleView === "faculty"
                      ? "bg-steel-ghost text-steel"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  For Faculty
                </button>
              </div>
            </div>

            <div key={roleView} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up">
              {roleCards.map((item) => {
                const Icon = item.icon;
                const badgeCls =
                  item.tone === "sage"
                    ? "bg-sage-ghost text-sage border-sage-border"
                    : item.tone === "tan"
                    ? "bg-tan-ghost text-tan border-tan-border"
                    : "bg-steel-ghost text-steel border-steel-border";

                return (
                  <div
                    key={item.title}
                    className="card-interactive rounded-2xl border border-border-default bg-surface-raised p-5 space-y-3"
                  >
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${badgeCls}`}>
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <h3 className="text-sm font-bold text-text-primary">{item.title}</h3>
                    <p className="text-xs leading-relaxed text-text-muted">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── How It Works Timeline ─────────────────────────────── */}
        <section id="how-it-works" className="border-t border-border-default bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl mb-10">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                How It Works
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Three steps from sign-in to mastery
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="border-t-2 border-steel pt-5 space-y-2">
                <span className="font-mono text-xs font-bold text-steel">01</span>
                <h3 className="text-base font-bold text-text-primary">
                  Sign in with Microsoft 365
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Faculty and student emails under <span className="font-mono text-xs">@fairview.sti.edu.ph</span> automatically open the right portal — no extra passwords.
                </p>
              </div>

              <div className="border-t-2 border-sage pt-5 space-y-2">
                <span className="font-mono text-xs font-bold text-sage">02</span>
                <h3 className="text-base font-bold text-text-primary">
                  Quiz, Scan, or Study
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Launch proctored online exams, scan printed bubble sheets, or turn course handouts into interactive 3D flashcards.
                </p>
              </div>

              <div className="border-t-2 border-tan pt-5 space-y-2">
                <span className="font-mono text-xs font-bold text-tan">03</span>
                <h3 className="text-base font-bold text-text-primary">
                  Track Mastery &amp; Export
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Students review every missed item with official keys, and teachers download sorted Excel gradebooks in one click.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Closing CTA Band ──────────────────────────────────── */}
        <section className="border-t border-border-default">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-2xl border border-border-emphasis bg-surface-raised p-6 sm:p-8 shadow-sm">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-text-primary">
                  Ready to jump into your portal?
                </h2>
                <p className="text-sm text-text-muted">
                  Sign in with your school Microsoft account to get started right away.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-base px-4 py-2.5 text-sm font-semibold text-text-primary hover:bg-surface-subtle transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-steel" />
                  About Evalo
                </Link>
                <Link
                  href={!loading && user ? dashboardHref : "/login"}
                  className="btn-tactile inline-flex items-center gap-2 rounded-xl gradient-bg-primary px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <span>{!loading && user ? "Open Dashboard" : "Sign In"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
