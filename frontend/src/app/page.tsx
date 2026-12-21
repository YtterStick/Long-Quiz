"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Flame,
  GraduationCap,
  Layers,
  Lock,
  MonitorCheck,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Upload,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { PublicFooter, PublicNavbar, MicrosoftLogo } from "@/components/PublicShell";
import { HomePromoReel } from "@/components/home/HomePromoReel";
import { ScrollStoryShowcase } from "@/components/home/ScrollStoryShowcase";

const ROTATING_PHRASES = ["Ace every quiz.", "Master every deck.", "Grade in seconds."];

const MARQUEE_ITEMS = [
  "OMR Bubble Scanning",
  "Proctored Online Lobbies",
  "Anti-Tamper Grades",
  "3D Flip Flashcards",
  "Excel (.xlsx) Export",
  "Missed-Item Answer Keys",
  "Microsoft 365 SSO",
  "Multi-Select Study Circle",
  "PDF-to-Quiz Drafting",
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

const COMPARISON_DATA = {
  evalo: [
    "Scan bubble sheets in seconds via webcam or upload",
    "Auto-graded online quizzes with lobby lock & focus logs",
    "Verified read-only scores with missed & unanswered keys",
    "Alphabetically sorted Excel (.xlsx) gradebooks in one click",
    "Single sign-on with your existing STI Microsoft 365 account",
  ],
  manual: [
    "Checking paper answer sheets row by row with a cardboard overlay",
    "Encoding scores into spreadsheets manually, risking typos",
    "No easy way for students to review unanswered or missed items",
    "Re-sorting rosters by surname before submitting class records",
    "Scattered handouts and reviewers lost inside group chats",
  ],
};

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
  const reelRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  // Scroll Progress Bar & Hero Parallax
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 30, restDelta: 0.001 });
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(heroScroll, [0, 1], [0, 70]);

  // Rotating Headline
  const [phraseIdx, setPhraseIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setPhraseIdx((i) => (i + 1) % ROTATING_PHRASES.length);
    }, 2800);
    return () => clearInterval(id);
  }, []);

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

  // Comparison & Role Switchers
  const [compareMode, setCompareMode] = useState<"evalo" | "manual">("evalo");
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

  const scrollToReel = () => {
    reelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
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
    <div className="min-h-dvh flex flex-col bg-surface-base text-text-primary overflow-x-clip">
      {/* Scroll Progress Bar */}
      <motion.div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-50 h-0.5 origin-left bg-steel"
        style={{ scaleX }}
      />

      <PublicNavbar />

      <main className="flex-1">
        {msError && (
          <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
            <div className="rounded-xl border border-burgundy-border bg-burgundy-ghost px-4 py-2.5 text-xs text-burgundy-light">
              {msError}
            </div>
          </div>
        )}

        {/* ── Scroll 1: Parallax Animated Hero + 3-Mode Playground ── */}
        <section
          ref={heroRef}
          className="relative border-b border-border-default overflow-x-clip"
        >
          {/* Soft Animated Editorial Backdrop */}
          <motion.div
            aria-hidden="true"
            style={{ y: bgY }}
            className="pointer-events-none absolute inset-0 -z-10 bg-study-dots"
          >
            <div className="animate-drift-a absolute -top-24 -left-20 h-96 w-96 rounded-full bg-steel/10 blur-3xl" />
            <div className="animate-drift-b absolute top-10 right-0 h-80 w-80 rounded-full bg-sage/10 blur-3xl" />
            <div className="animate-drift-a absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-tan/10 blur-3xl" />
          </motion.div>

          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Column */}
              <div className="lg:col-span-5 space-y-6">
                <motion.span
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="inline-flex items-center gap-2 rounded-full border border-steel-border bg-surface-raised/90 px-3.5 py-1.5 text-[11px] font-semibold text-steel shadow-xs"
                >
                  <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                  <span>Developed by an STI Teacher · For STI Faculty &amp; Students</span>
                </motion.span>

                <motion.h1
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.06 }}
                  className="text-4xl sm:text-5xl font-extrabold tracking-tight text-text-primary leading-[1.08]"
                >
                  Study smarter.
                  <span className="block relative h-[1.22em] overflow-hidden text-steel my-0.5">
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={ROTATING_PHRASES[phraseIdx]}
                        initial={{ y: 28, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -28, opacity: 0 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-x-0 top-0"
                      >
                        {ROTATING_PHRASES[phraseIdx]}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  All in one place.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.12 }}
                  className="text-base leading-relaxed text-text-secondary"
                >
                  Built exclusively for STI campuses — uniting OMR bubble-sheet scanning, proctored online quizzes, 3D flashcards, and verified answer-key reviews with Microsoft 365.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.18 }}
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
                  <button
                    type="button"
                    onClick={scrollToReel}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-raised px-4 py-3 text-sm font-semibold text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
                  >
                    <span>Watch Preview</span>
                    <ArrowRight className="h-4 w-4 text-text-muted" />
                  </button>
                </motion.div>
              </div>

              {/* Right Column — 3-Mode Interactive Playground */}
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="relative lg:col-span-7"
              >
                <div className="hidden xl:flex animate-float-slow pointer-events-none absolute -top-4 -right-4 z-10 items-center gap-1.5 rounded-full border border-sage-border bg-surface-raised px-3 py-1.5 text-[11px] font-semibold text-sage shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Auto-Graded
                </div>
                <div className="hidden xl:flex animate-float-delayed pointer-events-none absolute -bottom-4 -left-4 z-10 items-center gap-1.5 rounded-full border border-border-emphasis bg-surface-raised px-3 py-1.5 text-[11px] font-semibold text-text-secondary shadow-sm">
                  <MicrosoftLogo className="h-3.5 w-3.5" />
                  Microsoft 365 SSO
                </div>

                <div className="overflow-hidden rounded-2xl border border-border-emphasis bg-surface-raised shadow-md">
                  {/* Gliding layoutId Tab Bar */}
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
                              playgroundTab === tab.id ? "text-steel" : "text-text-muted hover:text-text-primary"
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
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── Scroll 2: Infinite Kinetic Marquee ───────────────── */}
        <div className="overflow-hidden border-b border-border-default bg-surface-raised py-3.5">
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap px-4">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-text-muted"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-steel/60" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* ── Scroll 3: Auto-Playing Product Promo Reel ────────── */}
        <section ref={reelRef} id="preview" className="bg-surface-base">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 space-y-8"
          >
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                Showcase Reel
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                See Evalo in action
              </h2>
              <p className="mt-2 text-sm text-text-muted">
                An animated walkthrough of how STI teachers and students run quizzes, scan bubble sheets, and review missed items.
              </p>
            </div>

            <HomePromoReel />
          </motion.div>
        </section>

        {/* ── Scroll 4: Sticky 4-Chapter Interactive Story Showcase ── */}
        <section id="features" className="border-t border-border-default bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 space-y-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="max-w-2xl"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                Interactive Tour
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Scroll &amp; test every workflow yourself
              </h2>
              <p className="mt-2 text-sm text-text-muted">
                Every chapter below updates the live panel on the right — click bubbles, lock lobbies, filter missed items, and share sample decks.
              </p>
            </motion.div>

            <ScrollStoryShowcase />
          </div>
        </section>

        {/* ── Scroll 5: Old Way vs. With Evalo + Highlights ─────── */}
        <section className="border-t border-border-default bg-study-dots">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                  Why STI switched
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                  Compare the workflow
                </h2>
              </div>

              <div className="inline-flex rounded-xl border border-border-emphasis bg-surface-raised p-1 self-start sm:self-auto shadow-xs">
                {(
                  [
                    { id: "evalo", label: "With Evalo" },
                    { id: "manual", label: "Traditional Way" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setCompareMode(mode.id)}
                    className="relative rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    {compareMode === mode.id && (
                      <motion.span
                        layoutId="compare-mode-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-steel-ghost border border-steel-border/50"
                      />
                    )}
                    <span className={`relative z-10 ${compareMode === mode.id ? "text-steel" : "text-text-muted"}`}>
                      {mode.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 rounded-2xl border border-border-emphasis bg-surface-raised p-6 shadow-sm">
                <AnimatePresence mode="wait">
                  <motion.ul
                    key={compareMode}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3.5 text-sm"
                  >
                    {COMPARISON_DATA[compareMode].map((line) => (
                      <li key={line} className="flex items-start gap-3">
                        {compareMode === "evalo" ? (
                          <Check className="h-4 w-4 shrink-0 text-sage mt-0.5" />
                        ) : (
                          <X className="h-4 w-4 shrink-0 text-burgundy-light mt-0.5" />
                        )}
                        <span className={compareMode === "evalo" ? "text-text-primary font-medium" : "text-text-muted"}>
                          {line}
                        </span>
                      </li>
                    ))}
                  </motion.ul>
                </AnimatePresence>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
                {[
                  { icon: Clock, stat: "< 2s", label: "Average paper bubble-sheet scan", tone: "text-steel" },
                  { icon: FileSpreadsheet, stat: "1-Click", label: "Sorted Excel (.xlsx) class gradebook", tone: "text-sage" },
                  { icon: BookOpen, stat: "100%", label: "Missed & unanswered items visible with keys", tone: "text-tan" },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="card-interactive flex items-center gap-4 rounded-2xl border border-border-default bg-surface-raised p-4"
                  >
                    <m.icon className={`h-5 w-5 shrink-0 ${m.tone}`} />
                    <div>
                      <p className="font-mono text-xl font-bold text-text-primary">{m.stat}</p>
                      <p className="text-xs text-text-muted">{m.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Scroll 6: Interactive Role Switcher ───────────────── */}
        <section id="how-it-works" className="border-t border-border-default bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                  Two dedicated workspaces
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                  Tailored for STI learners &amp; educators
                </h2>
              </div>

              <div className="inline-flex rounded-xl border border-border-emphasis bg-surface-base p-1 self-start sm:self-auto shadow-xs">
                {(
                  [
                    { id: "students", label: "For Students" },
                    { id: "faculty", label: "For Faculty" },
                  ] as const
                ).map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setRoleView(role.id)}
                    className="relative rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    {roleView === role.id && (
                      <motion.span
                        layoutId="role-switcher-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-steel-ghost border border-steel-border/50"
                      />
                    )}
                    <span className={`relative z-10 ${roleView === role.id ? "text-steel" : "text-text-muted"}`}>
                      {role.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={roleView}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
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
                      className="card-interactive rounded-2xl border border-border-default bg-surface-base p-5 space-y-3"
                    >
                      <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${badgeCls}`}>
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <h3 className="text-sm font-bold text-text-primary">{item.title}</h3>
                      <p className="text-xs leading-relaxed text-text-muted">{item.desc}</p>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* ── Scroll 7: Closing CTA Band ────────────────────────── */}
        <section className="border-t border-border-default bg-study-dots">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-2xl border border-border-emphasis bg-surface-raised p-6 sm:p-8 shadow-sm"
            >
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-text-primary">
                  Ready to jump into your STI portal?
                </h2>
                <p className="text-sm text-text-muted">
                  Developed by an STI teacher for STI faculty and students — sign in with your{" "}
                  <span className="font-mono text-xs text-text-secondary">@fairview.sti.edu.ph</span>{" "}
                  Microsoft account.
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
            </motion.div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
