"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  MonitorCheck,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Unlock,
  Users,
  XCircle,
} from "lucide-react";
import { auth as authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";

const REVEAL_TRANSITION = {
  duration: 0.3,
  ease: [0.22, 1, 0.36, 1] as const,
};

const METRICS_STRIP = [
  {
    value: "< 2.0s",
    label: "Optical bubble-sheet read time per printed sheet",
  },
  {
    value: "100%",
    label: "Server-verified, read-only student score view",
  },
  {
    value: "A–Z .xlsx",
    label: "One-click alphabetically sorted Excel gradebooks",
  },
  {
    value: "Entra ID",
    label: "Native Microsoft 365 SSO & automatic role detection",
  },
];

const CORE_MODULES = [
  {
    id: "omr",
    icon: ScanLine,
    tag: "OPTICS · < 2S",
    title: "OMR Bubble Scanner",
    desc: "Perspective deskewing reads shaded marks from live cameras or uploaded photos with one-click manual overrides.",
  },
  {
    id: "lobbies",
    icon: MonitorCheck,
    tag: "GUARD · ARMED",
    title: "Proctored Lobbies",
    desc: "Live attendance splits, lobby locking against latecomers, and automatic focus-exit (alt-tab) strike telemetry.",
  },
  {
    id: "keys",
    icon: KeyRound,
    tag: "REVIEW · OPEN",
    title: "Missed-Item Keys",
    desc: "Published results show both answered and blank items side-by-side with the teacher's official answer key.",
  },
  {
    id: "studio",
    icon: Layers,
    tag: "STUDIO · ACTIVE",
    title: "Study Studio & 3D Flashcards",
    desc: "Convert lecture PDFs into study pointers, interactive flip cards, and broadcast decks across your Study Circle.",
  },
  {
    id: "excel",
    icon: FileSpreadsheet,
    tag: "EXPORT · READY",
    title: "Sorted Excel Export",
    desc: "One-click alphabetical class workbooks with Student IDs, attendance status, scores, percentages, and remarks.",
  },
  {
    id: "sso",
    icon: ShieldCheck,
    tag: "SSO · VERIFIED",
    title: "Microsoft 365 SSO",
    desc: "Automatic faculty and student role detection via Entra ID OAuth 2.0 with single-session tab conflict protection.",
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

type DemoTabId = "quiz" | "omr" | "lobby" | "flashcard";

const DEMO_TABS: Array<{ id: DemoTabId; label: string }> = [
  { id: "quiz", label: "Interactive Quiz" },
  { id: "omr", label: "Live OMR Override" },
  { id: "lobby", label: "Proctored Lobby" },
  { id: "flashcard", label: "3D Flashcard" },
];

const ROLE_BREAKDOWN = [
  {
    icon: Building2,
    role: "For Administrators",
    tag: "INSTITUTIONAL GOVERNANCE",
    desc: "Standardized exam integrity, Entra ID OAuth 2.0 security, and zero manual encoding bottlenecks.",
    points: [
      "Enforced @fairview.sti.edu.ph Microsoft SSO",
      "Immutable, server-verified student grade records",
      "Single-session conflict guard across browser tabs",
    ],
  },
  {
    icon: Users,
    role: "For Faculty",
    tag: "CLASSROOM PRODUCTIVITY",
    desc: "Grade printed bubble sheets in under 2 seconds, monitor live exam lobbies, and export sorted .xlsx gradebooks in one click.",
    points: [
      "Camera or batch photo OMR with 1-click overrides",
      "Live attendance split & latecomer lobby lock",
      "A–Z surname-sorted Excel class exports",
    ],
  },
  {
    icon: GraduationCap,
    role: "For Students",
    tag: "TRANSPARENT LEARNING",
    desc: "Transparent, read-only score breakdowns with official answer keys and built-in PDF-to-flashcard study decks.",
    points: [
      "Answered & unanswered items shown with keys",
      "Flip-ready 3D flashcards generated from handouts",
      "Multi-select Study Circle reviewer sharing",
    ],
  },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [msError, setMsError] = useState<string | null>(null);
  const [msSubmitting, setMsSubmitting] = useState(false);

  // Interactive Playground Tabs
  const [activeTab, setActiveTab] = useState<DemoTabId>("quiz");

  // Tab 1: Interactive Quiz
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  // Tab 2: Live OMR Override
  const [omrShaded, setOmrShaded] = useState<number[]>([1, 0, 0, 3]);

  // Tab 3: Proctored Lobby
  const [lobbyLocked, setLobbyLocked] = useState(false);
  const [tabFlags, setTabFlags] = useState(0);

  // Tab 4: 3D Flashcard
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

  const handleMicrosoftSignIn = async () => {
    if (!loading && user && !user.must_change_password) {
      if (user.role === "ADMIN") router.push("/admin/dashboard");
      else if (user.role === "TEACHER") router.push("/teacher/dashboard");
      else router.push("/student/dashboard");
      return;
    }

    setMsError(null);
    setMsSubmitting(true);
    try {
      const redirectUri =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/microsoft/callback`
          : undefined;
      const cfg = await authApi.getMicrosoftConfig(redirectUri);

      if (!cfg.configured || !cfg.auth_url) {
        setMsError(
          "Microsoft Sign-In is not configured yet. Add MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET to the backend environment."
        );
        setMsSubmitting(false);
        return;
      }

      window.location.href = cfg.auth_url;
    } catch (err: unknown) {
      if (err instanceof Error) {
        setMsError(
          err.message.toLowerCase().includes("failed to fetch")
            ? "Unable to reach the authentication server. Please try again."
            : err.message
        );
      } else {
        setMsError("Failed to start Microsoft sign-in.");
      }
      setMsSubmitting(false);
    }
  };

  const scrollToDemo = () => {
    const el = document.getElementById("demo");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const currentQ = DEMO_QUESTIONS[qIdx];
  const omrScore = omrShaded.filter((v, i) => v === OMR_KEY[i]).length;

  const handlePickChoice = (idx: number) => {
    if (picked !== null || quizDone) return;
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
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] selection:bg-[#111111]/10 selection:text-[#111111]">
      {/* A. Sticky Minimal Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-[#E5E5E5]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#111111] text-white font-mono text-xs font-bold">
                E
              </span>
              <span className="font-display text-base font-bold tracking-[-0.02em] text-[#111111]">
                Evalo
              </span>
            </Link>
            <span className="hidden sm:inline-block h-4 w-px bg-[#E5E5E5]" aria-hidden="true" />
            <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373] truncate">
              STI Assessment Portal
            </span>
          </div>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525252]">
            <a href="#modules" className="hover:text-[#111111] transition-colors">
              Modules
            </a>
            <a href="#demo" className="hover:text-[#111111] transition-colors">
              Interactive Demo
            </a>
            <a href="#impact" className="hover:text-[#111111] transition-colors">
              Impact
            </a>
            <a href="#security" className="hover:text-[#111111] transition-colors">
              Security
            </a>
          </nav>

          <button
            type="button"
            onClick={handleMicrosoftSignIn}
            disabled={msSubmitting}
            className="inline-flex items-center gap-2 rounded-md bg-[#111111] hover:bg-[#262626] text-white px-4 py-2 text-xs sm:text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer shrink-0"
          >
            {msSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <MicrosoftLogo className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{!loading && user ? "Open Dashboard" : "Continue with Microsoft"}</span>
          </button>
        </div>
      </header>

      {msError && (
        <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-4">
          <div className="flex items-start gap-2.5 rounded-md border border-[#E5E5E5] bg-[#F7F7F5] px-4 py-3 text-xs text-[#111111]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#DC2626]" />
            <span>{msError}</span>
          </div>
        </div>
      )}

      {/* B. Hero Section (Crisp Paper #FFFFFF, 2-Column Split) */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={REVEAL_TRANSITION}
            className="lg:col-span-6 space-y-5"
          >
            <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#737373]">
              Built by an STI Teacher · For Modern Classrooms
            </p>

            <h1 className="font-display text-[clamp(2.35rem,4.6vw,3.65rem)] font-bold tracking-[-0.03em] leading-[1.05] text-[#111111]">
              Automated Assessments, Built for Academic Integrity.
            </h1>

            <p className="text-base sm:text-[17px] leading-relaxed text-[#525252] max-w-xl">
              Optical bubble-sheet scanning, proctored online exam lobbies, verified answer-key reviews, and A–Z Excel gradebooks—unified under Microsoft 365 SSO.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleMicrosoftSignIn}
                disabled={msSubmitting}
                className="inline-flex items-center gap-2.5 rounded-md bg-[#111111] hover:bg-[#262626] text-white px-5 py-3 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
              >
                {msSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MicrosoftLogo className="h-4 w-4 shrink-0" />
                )}
                <span>{!loading && user ? "Open Dashboard" : "Continue with Microsoft"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={scrollToDemo}
                className="inline-flex items-center gap-2 rounded-md border border-[#D4D4D4] bg-transparent hover:bg-neutral-100 text-[#111111] px-5 py-3 text-sm font-medium transition-colors cursor-pointer"
              >
                <span>Try Live Demo</span>
              </button>
            </div>
          </motion.div>

          {/* Right Column: Precision UI Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...REVEAL_TRANSITION, delay: 0.05 }}
            className="lg:col-span-6"
          >
            <div className="rounded-md border border-[#E5E5E5] bg-white overflow-hidden">
              {/* Preview Header */}
              <div className="flex items-center justify-between border-b border-[#E5E5E5] bg-[#F7F7F5] px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#111111]">
                    CS-201 · LONG QUIZ 02
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#E5E5E5] bg-white px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#525252]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" aria-hidden="true" />
                    LIVE SYNC
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                  PROCTOR + OMR
                </span>
              </div>

              <div className="p-4 space-y-4">
                {/* Proctored Lobby Snapshot */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MonitorCheck className="h-4 w-4 text-[#111111]" />
                      <span className="text-xs font-semibold text-[#111111]">
                        Proctored Lobby (CS-201)
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded border border-[#E5E5E5] bg-[#F7F7F5] px-2 py-0.5 font-mono text-[10px] text-[#525252]">
                      <Lock className="h-3 w-3 text-[#111111]" />
                      LOBBY LOCKED
                    </span>
                  </div>

                  <div className="grid grid-cols-3 border border-[#E5E5E5] divide-x divide-[#E5E5E5] bg-[#F7F7F5] font-mono">
                    <div className="p-2.5">
                      <p className="text-[10px] uppercase text-[#737373]">Submitted</p>
                      <p className="mt-0.5 text-lg font-bold tabular-nums text-[#111111]">26</p>
                    </div>
                    <div className="p-2.5">
                      <p className="text-[10px] uppercase text-[#737373]">Active</p>
                      <p className="mt-0.5 text-lg font-bold tabular-nums text-[#111111]">03</p>
                    </div>
                    <div className="p-2.5">
                      <p className="text-[10px] uppercase text-[#737373]">Flags</p>
                      <p className="mt-0.5 text-lg font-bold tabular-nums text-[#DC2626]">01</p>
                    </div>
                  </div>
                </div>

                {/* OMR Optical Scan Snapshot */}
                <div className="rounded-md border border-[#E5E5E5] bg-[#F7F7F5] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ScanLine className="h-4 w-4 text-[#111111]" />
                      <span className="text-xs font-semibold text-[#111111]">
                        OMR Optical Scan
                      </span>
                    </div>
                    <span className="rounded border border-[#E5E5E5] bg-white px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#525252]">
                      &lt; 2.0s / sheet
                    </span>
                  </div>

                  <div className="border border-[#E5E5E5] divide-y divide-[#E5E5E5] bg-white font-mono text-xs">
                    {[
                      { id: "0200-1001", score: "47 / 50", status: "VERIFIED", dot: "bg-[#059669]" },
                      { id: "0200-1002", score: "44 / 50", status: "VERIFIED", dot: "bg-[#059669]" },
                      { id: "0200-1003", score: "39 / 50", status: "ALT-TAB LOG", dot: "bg-[#DC2626]" },
                    ].map((row) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between px-3 py-2"
                      >
                        <span className="tabular-nums text-[#111111]">{row.id}</span>
                        <div className="flex items-center gap-3">
                          <span className="tabular-nums text-[#525252]">{row.score}</span>
                          <span className="inline-flex items-center gap-1.5 rounded border border-[#E5E5E5] bg-[#F7F7F5] px-2 py-0.5 text-[10px] font-medium text-[#111111]">
                            <span className={`h-1.5 w-1.5 rounded-full ${row.dot}`} aria-hidden="true" />
                            {row.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* C. Metrics & Proof Strip (Visible 1px Architectural Dividers) */}
      <section className="border-y border-[#E5E5E5] bg-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E5E5E5]">
          {METRICS_STRIP.map((m) => (
            <div key={m.value} className="py-7 md:px-6 first:md:pl-0 last:md:pr-0 space-y-1.5">
              <p className="font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#111111]">
                {m.value}
              </p>
              <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">{m.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* D. Core Modules (Warm Stone #F7F7F5 + 2x3 Architectural Grid) */}
      <section id="modules" className="scroll-mt-20 border-b border-[#E5E5E5] bg-[#F7F7F5] py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 space-y-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={REVEAL_TRANSITION}
            className="max-w-2xl space-y-3"
          >
            <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#737373]">
              Core Modules
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#111111]">
              Every Classroom Subsystem, Unified.
            </h2>
            <p className="text-base text-[#525252]">
              Built around real faculty and student workflows so paper exams, online quizzes, and study materials stay in sync.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={REVEAL_TRANSITION}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px border border-[#E5E5E5] bg-[#E5E5E5]"
          >
            {CORE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.id}
                  className="bg-white p-6 sm:p-7 flex flex-col justify-between gap-4 hover:bg-[#FAFAFA] transition-colors"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E5E5] bg-[#F7F7F5] text-[#111111]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="rounded border border-[#E5E5E5] bg-[#F7F7F5] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#525252]">
                        {mod.tag}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold tracking-[-0.01em] text-[#111111]">
                      {mod.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#525252]">{mod.desc}</p>
                  </div>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* E. Interactive Playground (Crisp Paper #FFFFFF + Underline Tab Bar) */}
      <section id="demo" className="scroll-mt-20 border-b border-[#E5E5E5] bg-[#FFFFFF] py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={REVEAL_TRANSITION}
            className="space-y-3"
          >
            <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#737373]">
              Interactive Demo
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl tracking-[-0.02em] text-[#111111]">
              Test Every Workflow Live.
            </h2>
            <p className="text-sm sm:text-base text-[#525252]">
              Try each core classroom workflow directly in your browser using anonymized sample data.
            </p>
          </motion.div>

          {/* Clean Underline Tab Bar */}
          <div className="border-b border-[#E5E5E5] overflow-x-auto">
            <div className="flex items-center gap-6 min-w-max">
              {DEMO_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`pb-3 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer -mb-px ${
                      active
                        ? "border-[#111111] text-[#111111]"
                        : "border-transparent text-[#737373] hover:text-[#111111]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Demo Container */}
          <div className="rounded-md border border-[#E5E5E5] bg-[#F7F7F5] p-6 sm:p-8 min-h-[330px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              {activeTab === "quiz" && (
                <motion.div
                  key="quiz"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-6 flex-1 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.12em]">
                    <span className="text-[#111111] font-semibold">01 / Interactive Quiz</span>
                    <span className="tabular-nums text-[#737373]">
                      Item {qIdx + 1} of {DEMO_QUESTIONS.length}
                    </span>
                  </div>

                  {quizDone ? (
                    <div className="my-auto py-8 text-center space-y-4">
                      <p className="font-mono text-4xl font-bold tabular-nums text-[#111111]">
                        {quizScore} / {DEMO_QUESTIONS.length}
                      </p>
                      <p className="text-sm text-[#525252]">
                        Instant server-verified scoring with automatic key review.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetQuiz}
                        className="inline-flex items-center gap-2 rounded-md border border-[#D4D4D4] bg-white hover:bg-neutral-100 px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#111111] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry Demo
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-4">
                        <p className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-[#111111]">
                          {currentQ.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {currentQ.choices.map((c, idx) => {
                            const isPicked = picked === idx;
                            const isRight = idx === currentQ.answerIndex;
                            let cls =
                              "border-[#E5E5E5] bg-white hover:border-[#111111] text-[#111111]";
                            if (picked !== null) {
                              if (isRight)
                                cls = "border-[#059669] bg-white text-[#059669]";
                              else if (isPicked)
                                cls = "border-[#DC2626] bg-white text-[#DC2626]";
                              else cls = "border-[#E5E5E5] bg-white/60 text-[#737373]";
                            }
                            return (
                              <button
                                key={c}
                                type="button"
                                onClick={() => handlePickChoice(idx)}
                                disabled={picked !== null}
                                className={`rounded-md border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                              >
                                <span className="font-mono font-semibold text-[#525252] mr-2">
                                  {LETTERS[idx]}.
                                </span>
                                {c}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <span className="font-mono text-xs tabular-nums text-[#525252]">
                          Score: {quizScore} / {DEMO_QUESTIONS.length}
                        </span>
                        {picked !== null && (
                          <button
                            type="button"
                            onClick={handleNextQ}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] hover:bg-[#262626] text-white px-5 py-2.5 text-xs font-medium uppercase tracking-wider cursor-pointer"
                          >
                            {qIdx + 1 < DEMO_QUESTIONS.length ? "Next Item" : "Finish"}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {activeTab === "omr" && (
                <motion.div
                  key="omr"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-5 flex-1 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.12em]">
                    <span className="text-[#111111] font-semibold">02 / Live OMR Override</span>
                    <span className="font-bold tabular-nums text-[#111111]">
                      Score: {omrScore} / {OMR_KEY.length}
                    </span>
                  </div>

                  <div className="border border-[#E5E5E5] divide-y divide-[#E5E5E5] bg-white rounded-md">
                    {OMR_KEY.map((keyIdx, rIdx) => {
                      const pick = omrShaded[rIdx];
                      const ok = pick === keyIdx;
                      return (
                        <div
                          key={rIdx}
                          className="flex items-center justify-between px-4 py-2.5 text-sm"
                        >
                          <span className="font-mono font-semibold tabular-nums text-[#525252] w-10">
                            Q{rIdx + 1}
                          </span>
                          <div className="flex items-center gap-2.5">
                            {LETTERS.map((letter, cIdx) => (
                              <button
                                key={letter}
                                type="button"
                                onClick={() =>
                                  setOmrShaded((prev) =>
                                    prev.map((v, i) => (i === rIdx ? cIdx : v))
                                  )
                                }
                                className={`h-8 w-8 rounded-full border font-mono text-xs font-bold transition-colors cursor-pointer ${
                                  pick === cIdx && ok
                                    ? "border-[#111111] bg-[#111111] text-white"
                                    : pick === cIdx && !ok
                                    ? "border-[#DC2626] bg-[#DC2626] text-white"
                                    : keyIdx === cIdx
                                    ? "border-[#111111]/40 bg-[#F7F7F5] text-[#111111]"
                                    : "border-[#E5E5E5] text-[#737373] hover:border-[#111111]"
                                }`}
                              >
                                {letter}
                              </button>
                            ))}
                          </div>
                          <span className="w-8 text-right">
                            {ok ? (
                              <CheckCircle2 className="h-4 w-4 text-[#059669] ml-auto" />
                            ) : (
                              <XCircle className="h-4 w-4 text-[#DC2626] ml-auto" />
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373]">
                    Anonymized Sample · Click any A/B/C/D bubble to override
                  </p>
                </motion.div>
              )}

              {activeTab === "lobby" && (
                <motion.div
                  key="lobby"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-6 flex-1 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.12em]">
                    <span className="text-[#111111] font-semibold">03 / Proctored Lobby</span>
                    <span className="inline-flex items-center gap-1.5 rounded border border-[#E5E5E5] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#111111]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          lobbyLocked ? "bg-[#DC2626]" : "bg-[#059669]"
                        }`}
                        aria-hidden="true"
                      />
                      {lobbyLocked ? "LOCKED" : "OPEN"}
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-display text-xl font-bold text-[#111111]">
                        Sample Section CS-201
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setLobbyLocked((l) => !l)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#D4D4D4] bg-white hover:bg-neutral-100 px-3.5 py-2 font-mono text-xs uppercase tracking-[0.1em] text-[#111111] cursor-pointer"
                        >
                          {lobbyLocked ? (
                            <Unlock className="h-3.5 w-3.5 text-[#059669]" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-[#111111]" />
                          )}
                          {lobbyLocked ? "Unlock Lobby" : "Lock Lobby"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTabFlags((v) => v + 1)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#D4D4D4] bg-white hover:bg-neutral-100 px-3.5 py-2 font-mono text-xs uppercase tracking-[0.1em] text-[#DC2626] cursor-pointer"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Simulate Alt-Tab
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 border border-[#E5E5E5] divide-x divide-[#E5E5E5] bg-white text-center font-mono rounded-md">
                      <div className="p-4">
                        <p className="text-2xl font-bold tabular-nums text-[#111111]">26</p>
                        <p className="text-[11px] uppercase text-[#737373] mt-1">Submitted</p>
                      </div>
                      <div className="p-4">
                        <p className="text-2xl font-bold tabular-nums text-[#111111]">3</p>
                        <p className="text-[11px] uppercase text-[#737373] mt-1">Active</p>
                      </div>
                      <div className="p-4">
                        <p className="text-2xl font-bold tabular-nums text-[#DC2626]">{tabFlags}</p>
                        <p className="text-[11px] uppercase text-[#737373] mt-1">Flags</p>
                      </div>
                    </div>
                  </div>

                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373]">
                    {lobbyLocked
                      ? "Latecomers blocked from entering"
                      : "Lobby accepting enrolled students"}
                  </p>
                </motion.div>
              )}

              {activeTab === "flashcard" && (
                <motion.div
                  key="flashcard"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-6 flex-1 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.12em]">
                    <span className="text-[#111111] font-semibold">04 / 3D Flashcard</span>
                    <span className="text-[#737373]">TAP CARD TO FLIP</span>
                  </div>

                  <div className="perspective-1000 my-auto py-2">
                    <button
                      type="button"
                      onClick={() => setCardFlipped((f) => !f)}
                      className={`relative block h-48 w-full text-left transform-style-3d transition-transform duration-500 cursor-pointer ${
                        cardFlipped ? "rotate-y-180" : ""
                      }`}
                    >
                      <div className="backface-hidden absolute inset-0 rounded-md border border-[#E5E5E5] bg-white p-6 flex flex-col justify-center items-center text-center">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#737373] mb-2">
                          Question
                        </span>
                        <p className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#111111]">
                          ACID Properties
                        </p>
                      </div>
                      <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-md border border-[#111111] bg-[#111111] p-6 flex flex-col justify-center items-center text-center">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400 mb-2">
                          Answer
                        </span>
                        <p className="text-sm sm:text-base text-neutral-100 leading-relaxed max-w-md">
                          Atomicity, Consistency, Isolation, and Durability — core reliability guarantees for database transactions.
                        </p>
                      </div>
                    </button>
                  </div>

                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373] flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#111111]" />
                    Shareable across your Study Circle
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* F. Institutional Trust & Role Breakdown (Deep Navy #0B1220 + Hairline Grid Dividers) */}
      <section
        id="impact"
        className="scroll-mt-20 relative bg-[#0B1220] text-white py-20 sm:py-24 overflow-hidden"
      >
        <div
          id="security"
          className="scroll-mt-20 relative z-10 mx-auto max-w-6xl px-5 sm:px-8 space-y-12"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={REVEAL_TRANSITION}
            className="max-w-2xl space-y-3"
          >
            <p className="font-mono text-xs tracking-[0.14em] uppercase text-neutral-400">
              Institutional Trust &amp; Security
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
              Designed for Every Role on Campus.
            </h2>
            <p className="text-base text-neutral-300">
              Built on Microsoft Entra ID OAuth 2.0 and server-side grading keys so every campus stakeholder works inside a verified boundary.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={REVEAL_TRANSITION}
            className="grid grid-cols-1 md:grid-cols-3 border border-white/10 divide-y md:divide-y-0 md:divide-x divide-white/10"
          >
            {ROLE_BREAKDOWN.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.role}
                  className="p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 bg-white/5 text-white">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">{item.role}</h3>
                    <p className="text-sm leading-relaxed text-neutral-300">{item.desc}</p>
                  </div>

                  <ul className="space-y-2 border-t border-white/10 pt-4 text-xs text-neutral-300">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-neutral-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* G. Bottom CTA & Clean Footer (Warm Stone #F7F7F5) */}
      <section className="border-b border-[#E5E5E5] bg-[#F7F7F5] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="rounded-md border border-[#E5E5E5] bg-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#111111]">
                Ready to streamline your classroom assessments?
              </h2>
              <p className="text-sm sm:text-base text-[#525252]">
                Sign in with your institutional Microsoft 365 account to open your faculty or student workspace.
              </p>
            </div>
            <button
              type="button"
              onClick={handleMicrosoftSignIn}
              disabled={msSubmitting}
              className="inline-flex items-center justify-center gap-2.5 rounded-md bg-[#111111] hover:bg-[#262626] text-white px-6 py-3 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer shrink-0"
            >
              {msSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MicrosoftLogo className="h-4 w-4 shrink-0" />
              )}
              <span>{!loading && user ? "Open Dashboard" : "Continue with Microsoft"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#525252]">
          <p className="font-mono uppercase tracking-[0.12em]">
            © 2026 Evalo · Developed by an STI Teacher
          </p>
          <div className="flex flex-wrap items-center gap-6 font-medium">
            <a href="#modules" className="hover:text-[#111111] transition-colors">
              Modules
            </a>
            <a href="#demo" className="hover:text-[#111111] transition-colors">
              Interactive Demo
            </a>
            <a href="#impact" className="hover:text-[#111111] transition-colors">
              Impact
            </a>
            <a href="#security" className="hover:text-[#111111] transition-colors">
              Security
            </a>
            <Link
              href="/login"
              className="font-semibold text-[#111111] hover:underline underline-offset-4 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
