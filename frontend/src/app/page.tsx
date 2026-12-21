"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Flame,
  MonitorCheck,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { PublicFooter, PublicNavbar, MicrosoftLogo } from "@/components/PublicShell";

const PREVIEW_ROWS = [
  { id: "02000100001", name: "Reyes, Alex", status: "Graded", score: "44 / 50", pct: "88%" },
  { id: "02000100002", name: "Santos, Maya", status: "Graded", score: "39 / 50", pct: "78%" },
  { id: "02000100003", name: "Cruz, Daniel", status: "Submitted", score: "41 / 50", pct: "82%" },
  { id: "02000100004", name: "Torres, Sam", status: "Graded", score: "36 / 50", pct: "72%" },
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
    question: "Bundling data and methods together while restricting direct access is called:",
    choices: ["Inheritance", "Polymorphism", "Encapsulation", "Overloading"],
    answerIndex: 2,
    explanation: "Encapsulation hides internal state behind controlled public methods.",
  },
];

const CHOICE_LETTERS = ["A", "B", "C", "D"];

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

  // Interactive Hero Widget state
  const [previewTab, setPreviewTab] = useState<"quiz" | "gradebook">("quiz");
  const [qIndex, setQIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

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

  const currentQ = DEMO_QUESTIONS[qIndex];
  const progressPct = finished
    ? 100
    : ((qIndex + (selectedChoice !== null ? 1 : 0)) / DEMO_QUESTIONS.length) * 100;

  const handleSelectChoice = (idx: number) => {
    if (selectedChoice !== null || finished) return;
    setSelectedChoice(idx);
    if (idx === currentQ.answerIndex) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  };

  const handleNext = () => {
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

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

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

        {/* Hero Section with Warm Study Dot Grid */}
        <section className="relative bg-study-dots border-b border-border-default">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6 space-y-6">
                <span className="animate-fade-up inline-flex items-center gap-1.5 rounded-full border border-steel-border bg-surface-raised px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-steel shadow-xs">
                  Interactive Assessment &amp; Study Portal
                </span>

                <h1 className="animate-fade-up stagger-1 text-3xl sm:text-5xl font-bold tracking-tight text-text-primary leading-[1.12]">
                  Make quizzes click and studying actually enjoyable.
                </h1>

                <p className="animate-fade-up stagger-2 max-w-xl text-base leading-relaxed text-text-secondary">
                  Evalo pairs fast OMR bubble-sheet grading and proctored online exams with tactile flashcards, instant answer-key reviews, and Microsoft 365 sign-in.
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
                  <Link
                    href="/#how-it-works"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-raised px-4 py-3 text-sm font-semibold text-text-primary hover:bg-surface-subtle transition-colors"
                  >
                    <span>How it works</span>
                    <ArrowRight className="h-4 w-4 text-text-muted" />
                  </Link>
                </div>

                <p className="animate-fade-up stagger-4 text-xs text-text-muted">
                  Automatic routing for{" "}
                  <span className="font-mono text-text-secondary">@fairview.sti.edu.ph</span>{" "}
                  faculty and student accounts.
                </p>
              </div>

              {/* Interactive Live Practice Quiz & Gradebook Widget */}
              <div className="lg:col-span-6 animate-fade-up stagger-2">
                <div className="overflow-hidden rounded-2xl border border-border-emphasis bg-surface-raised shadow-md">
                  {/* Switcher Header */}
                  <div className="flex items-center justify-between gap-2 border-b border-border-default bg-surface-subtle/70 px-4 py-2.5">
                    <div className="inline-flex rounded-lg border border-border-default bg-surface-raised p-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewTab("quiz")}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                          previewTab === "quiz"
                            ? "bg-steel-ghost text-steel"
                            : "text-text-muted hover:text-text-primary"
                        }`}
                      >
                        Try Practice Quiz
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab("gradebook")}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                          previewTab === "gradebook"
                            ? "bg-steel-ghost text-steel"
                            : "text-text-muted hover:text-text-primary"
                        }`}
                      >
                        Section Gradebook
                      </button>
                    </div>

                    {previewTab === "quiz" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-tan-border bg-tan-ghost px-2.5 py-0.5 text-[11px] font-semibold text-tan tabular-nums">
                        <Flame className="h-3 w-3" />
                        {streak} streak
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-raised px-2 py-0.5 text-[10px] font-medium text-text-secondary">
                        <FileSpreadsheet className="h-3 w-3 text-sage" />
                        Sample .xlsx
                      </span>
                    )}
                  </div>

                  {previewTab === "quiz" ? (
                    <div className="p-5 sm:p-6 space-y-4">
                      {/* Animated Progress Bar */}
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-steel transition-all duration-300 ease-out"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      {finished ? (
                        <div className="py-4 text-center space-y-4 animate-pop">
                          <ScoreRing percentage={(score / DEMO_QUESTIONS.length) * 100} />
                          <div>
                            <h3 className="text-lg font-bold text-text-primary">
                              {score === DEMO_QUESTIONS.length
                                ? "Perfect run!"
                                : score >= 2
                                ? "Great work!"
                                : "Nice warm-up!"}
                            </h3>
                            <p className="mt-1 text-xs text-text-muted">
                              You scored {score} out of {DEMO_QUESTIONS.length} on this preview quiz.
                            </p>
                          </div>
                          <div className="flex items-center justify-center gap-2.5 pt-1">
                            <button
                              type="button"
                              onClick={handleResetQuiz}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-base px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Try Again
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
                        <div key={qIndex} className="space-y-4 animate-fade-up">
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className="rounded-md border border-steel-border bg-steel-ghost px-2 py-0.5 text-steel">
                              {currentQ.topic}
                            </span>
                            <span className="font-mono text-text-muted tabular-nums">
                              Question {qIndex + 1} / {DEMO_QUESTIONS.length}
                            </span>
                          </div>

                          <p className="text-sm sm:text-[15px] font-semibold leading-snug text-text-primary">
                            {currentQ.question}
                          </p>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                                  cls = "border-border-subtle bg-surface-subtle/50 text-text-muted opacity-70";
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

                          {selectedChoice !== null && (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border-default bg-surface-subtle/70 p-3 animate-pop">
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
                                onClick={handleNext}
                                className="btn-tactile shrink-0 inline-flex items-center justify-center gap-1 rounded-lg gradient-bg-primary px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                              >
                                {qIndex + 1 < DEMO_QUESTIONS.length ? "Next" : "See Score"}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="grid grid-cols-3 divide-x divide-border-subtle border-b border-border-default">
                        <div className="px-4 py-3">
                          <p className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                            Section
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-text-primary leading-7">
                            Sample CS201
                          </p>
                        </div>
                        <div className="px-4 py-3">
                          <p className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                            Class Avg
                          </p>
                          <p className="mt-0.5 text-lg font-semibold tabular-nums text-text-primary">
                            80.0%
                          </p>
                        </div>
                        <div className="px-4 py-3">
                          <p className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                            Mode
                          </p>
                          <p className="mt-0.5 text-sm font-medium text-text-primary leading-7">
                            OMR + Online
                          </p>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-border-subtle text-[10px] uppercase tracking-wider text-text-muted">
                              <th className="px-4 py-2 font-medium">Sample Student</th>
                              <th className="px-4 py-2 font-medium">Status</th>
                              <th className="px-4 py-2 text-right font-medium">Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-subtle">
                            {PREVIEW_ROWS.map((row) => (
                              <tr key={row.id} className="hover:bg-surface-subtle/40 transition-colors">
                                <td className="px-4 py-2.5">
                                  <p className="font-medium text-text-primary">{row.name}</p>
                                  <p className="font-mono text-[10px] text-text-muted">{row.id}</p>
                                </td>
                                <td className="px-4 py-2.5">
                                  <span
                                    className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                                      row.status === "Graded"
                                        ? "border-sage-border bg-sage-ghost text-sage"
                                        : "border-steel-border bg-steel-ghost text-steel"
                                    }`}
                                  >
                                    {row.status}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-right tabular-nums">
                                  <span className="font-semibold text-text-primary">{row.score}</span>
                                  <span className="ml-1.5 text-text-muted">{row.pct}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Section */}
        <section id="features" className="bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl mb-10">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                Capabilities
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Built for real classroom workflows
              </h2>
              <p className="mt-2 text-sm text-text-muted">
                Every tool connects directly to your section rosters, helping students stay engaged and teachers grade in minutes.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div className="card-interactive rounded-2xl border border-border-default bg-surface-base p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-steel-border bg-steel-ghost text-steel">
                  <ScanLine className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-text-primary">
                  OMR Bubble Sheet Scanner
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Scan paper answer sheets using a webcam, phone camera, or uploaded photo with automatic bubble reading, answer overrides, and instant scoring.
                </p>
              </div>

              <div className="card-interactive rounded-2xl border border-border-default bg-surface-base p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sage-border bg-sage-ghost text-sage">
                  <MonitorCheck className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-text-primary">
                  Proctored Online Lobbies
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Run synchronized digital exams with fullscreen lockdown, focus-loss detection, lobby locking, live attendance tracking, and automatic grading.
                </p>
              </div>

              <div className="card-interactive rounded-2xl border border-border-default bg-surface-base p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-tan-border bg-tan-ghost text-tan">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-text-primary">
                  Answer Keys &amp; Study Studio
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Publish verified score breakdowns showing every missed and unanswered item, alongside PDF handout reviewers, flashcards, and classmate sharing.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="border-t border-border-default">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl mb-10">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                How It Works
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Three steps from roster to gradebook
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="border-t-2 border-steel pt-5 space-y-2">
                <span className="font-mono text-xs font-bold text-steel">01</span>
                <h3 className="text-base font-bold text-text-primary">
                  Sign in with Microsoft 365
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Faculty emails (<span className="font-mono text-xs">name@fairview.sti.edu.ph</span>) open the Teacher portal automatically. Student emails extract the 6-digit ID and open the Student portal.
                </p>
              </div>

              <div className="border-t-2 border-sage pt-5 space-y-2">
                <span className="font-mono text-xs font-bold text-sage">02</span>
                <h3 className="text-base font-bold text-text-primary">
                  Administer Paper or Online Exams
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Build questionnaires and answer keys, assign them to class sections, then grade printed bubble sheets or host a live proctored online exam session.
                </p>
              </div>

              <div className="border-t-2 border-tan pt-5 space-y-2">
                <span className="font-mono text-xs font-bold text-tan">03</span>
                <h3 className="text-base font-bold text-text-primary">
                  Export Grades &amp; Release Reviews
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Download alphabetically sorted Excel gradebooks with attendance and scores, and let students review verified answer keys to prepare for future exams.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Role Comparison */}
        <section className="border-t border-border-default bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="card-interactive rounded-2xl border border-border-default bg-surface-base p-6 sm:p-7 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-steel-border bg-steel-ghost text-steel">
                    <ShieldCheck className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="text-lg font-bold text-text-primary">For Faculty</h3>
                </div>
                <ul className="space-y-2.5 text-sm text-text-secondary">
                  {[
                    "Manage class sections, enrollments, and student rosters",
                    "Draft questionnaires and answer keys manually or from PDF handouts",
                    "Scan and override OMR bubble sheets with live gradebook totals",
                    "Monitor proctored online exam lobbies with violation logs",
                    "Export alphabetically sorted Excel (.xlsx) attendance and score sheets",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-steel mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card-interactive rounded-2xl border border-border-default bg-surface-base p-6 sm:p-7 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sage-border bg-sage-ghost text-sage">
                    <Users className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="text-lg font-bold text-text-primary">For Students</h3>
                </div>
                <ul className="space-y-2.5 text-sm text-text-secondary">
                  {[
                    "Take assigned online exams with automatic score recording",
                    "View verified, read-only grades synced directly from faculty records",
                    "Review missed and unanswered items alongside official answer keys",
                    "Convert PDF handouts into study pointers, flashcards, and practice quizzes",
                    "Share custom reviewer decks with classmates in your Study Circle",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-sage mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA Band */}
        <section className="border-t border-border-default bg-study-dots">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-2xl border border-border-emphasis bg-surface-raised p-6 sm:p-8 shadow-sm">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-text-primary">
                  Ready to access your portal?
                </h2>
                <p className="text-sm text-text-muted">
                  Sign in with your school Microsoft account to open your workspace.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href="/about"
                  className="rounded-xl border border-border-emphasis bg-surface-base px-4 py-2.5 text-sm font-semibold text-text-primary hover:bg-surface-subtle transition-colors"
                >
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
