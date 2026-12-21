"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Lenis from "lenis";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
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
import { useAuth } from "@/lib/auth-context";
import { MicrosoftLogo } from "@/components/PublicShell";
import { VensaWireframeCanvas } from "@/components/home/VensaWireframeCanvas";
import { VensaCornerHud } from "@/components/home/VensaCornerHud";

const CAPABILITY_TILES = [
  { icon: ScanLine, label: "OMR Bubble Scanner" },
  { icon: MonitorCheck, label: "Proctored Lobbies" },
  { icon: CheckCircle2, label: "Missed-Item Keys" },
  { icon: Layers, label: "3D Flashcards" },
  { icon: FileSpreadsheet, label: "Sorted Excel Export" },
  { icon: ShieldCheck, label: "Microsoft 365 SSO" },
];

const DEMO_QUESTIONS = [
  {
    topic: "DATABASES",
    question: "Which normal form removes transitive dependencies?",
    choices: ["1NF", "2NF", "3NF", "UNF"],
    answerIndex: 2,
  },
  {
    topic: "NETWORKING",
    question: "Which protocol guarantees reliable, ordered delivery?",
    choices: ["UDP", "TCP", "ICMP", "ARP"],
    answerIndex: 1,
  },
  {
    topic: "OOP",
    question: "Restricting direct access to internal state is called:",
    choices: ["Inheritance", "Polymorphism", "Encapsulation", "Overloading"],
    answerIndex: 2,
  },
];

const OMR_KEY = [1, 2, 0, 3];
const LETTERS = ["A", "B", "C", "D"];

export default function HomePage() {
  const { user, loading } = useAuth();
  const [msError, setMsError] = useState<string | null>(null);
  const horizontalRef = useRef<HTMLDivElement>(null);

  // Horizontal scroll-scrubbed track (Vensa One vertical -> horizontal glide)
  const { scrollYProgress: hProgress } = useScroll({
    target: horizontalRef,
    offset: ["start start", "end end"],
  });
  const trackX = useTransform(hProgress, [0, 1], ["0%", "-64%"]);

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

  // Initialize Lenis silky smooth scroll (cleaned up on unmount)
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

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

  const currentQ = DEMO_QUESTIONS[qIdx];
  const omrScore = omrShaded.filter((v, i) => v === OMR_KEY[i]).length;

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const handlePickChoice = (idx: number) => {
    if (picked !== null || quizDone) return;
    setPicked(idx);
    if (idx === currentQ.answerIndex) {
      setQuizScore((s) => s + 1);
    }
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
    <div className="relative min-h-screen bg-[#0D0C0E] text-[#F2F2F2] vensa-iso-grid overflow-x-clip selection:bg-[#E52521] selection:text-white">
      {/* Persistent 3D Perspective Wireframe Canvas */}
      <VensaWireframeCanvas />

      {/* Persistent Vensa One Corner HUD */}
      <VensaCornerHud />

      <main className="relative z-10">
        {msError && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md bg-[#1A0B0B] border border-[#E52521] px-4 py-2.5 text-xs text-[#F2F2F2]">
            {msError}
          </div>
        )}

        {/* ── 01. HERO: Crimson Spotlight + Optical Display Title ── */}
        <section
          id="intro"
          className="relative min-h-screen flex flex-col justify-between px-6 sm:px-12 lg:px-20 pt-28 pb-16 sm:pb-20"
        >
          {/* Warm Crimson-Black Architectural Spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(circle at 50% 44%, rgba(229, 37, 33, 0.24) 0%, rgba(26, 11, 11, 0.45) 36%, rgba(13, 12, 14, 0) 68%)",
            }}
          />

          <div className="h-4" />

          {/* Monumental Centered Title with mix-blend-difference */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-5xl text-center my-auto py-10"
          >
            <p className="font-condensed text-xs sm:text-sm uppercase tracking-[0.28em] text-[#9A9A9A] md:text-right md:pr-[16%] mb-2">
              Assessment is
            </p>
            <h1 className="font-sans text-[clamp(4.2rem,14vw,11rem)] font-medium tracking-[-0.045em] leading-[0.94] text-[#F2F2F2] mix-blend-difference select-none">
              Evalo
            </h1>
            <p className="mt-4 font-condensed text-xs sm:text-sm uppercase tracking-[0.24em] text-[#E52521]">
              Developed by an STI Teacher · For STI Faculty &amp; Students
            </p>
          </motion.div>

          {/* Split Lower Row */}
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-8 md:grid-cols-12 items-end">
            <div className="md:col-span-6 flex items-stretch gap-4">
              <span className="w-[2px] bg-[#E52521] shrink-0" aria-hidden="true" />
              <a
                href="#architecture"
                className="group flex flex-col justify-center gap-0.5 font-condensed text-xs uppercase tracking-[0.2em]"
              >
                <span className="text-[#F2F2F2] font-bold flex items-center gap-1.5">
                  Scroll Down
                  <ArrowDown className="h-3.5 w-3.5 text-[#E52521] transition-transform group-hover:translate-y-0.5" />
                </span>
                <span className="text-[#9A9A9A]">To Explore Evalo</span>
              </a>
            </div>

            <div className="md:col-span-6 md:text-right space-y-4">
              <p className="font-condensed text-base sm:text-lg leading-snug text-[#D4D4D4] max-w-md md:ml-auto">
                Automated OMR bubble-sheet scanning, proctored online exam lobbies, and verified answer-key review — integrated with Microsoft 365.
              </p>
              <div className="flex flex-wrap items-center md:justify-end gap-3">
                <Link
                  href={!loading && user ? dashboardHref : "/login"}
                  className="inline-flex items-center gap-2.5 bg-[#E52521] hover:bg-[#c91e1a] text-white px-5 py-2.5 font-condensed text-xs font-bold uppercase tracking-[0.18em] transition-colors"
                >
                  <MicrosoftLogo className="h-3.5 w-3.5" />
                  <span>{!loading && user ? "Open Dashboard" : "Continue with Microsoft"}</span>
                </Link>
                <a
                  href="#showcase"
                  className="inline-flex items-center gap-1.5 border border-white/25 hover:border-[#F2F2F2] text-[#F2F2F2] px-5 py-2.5 font-condensed text-xs font-bold uppercase tracking-[0.18em] transition-colors"
                >
                  <span>Live Showcase</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ── 02. SPATIAL OVERVIEW: Asymmetric Negative Space ───── */}
        <section
          id="architecture"
          className="relative min-h-[82vh] flex items-center px-6 sm:px-12 lg:px-20 py-24 border-t border-white/10"
        >
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 items-end">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 space-y-5"
            >
              <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                02 — The Architecture
              </span>
              <h2 className="font-sans text-[clamp(2.25rem,5vw,4.5rem)] font-medium tracking-[-0.03em] leading-[1.04] text-[#F2F2F2]">
                Assessment, Just The Way It Should Be.
              </h2>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-5 space-y-4 font-condensed text-base leading-relaxed text-[#A8A8A8]"
            >
              <p>
                Built to eliminate manual paper-checking bottlenecks and scattered spreadsheets. Instructors scan bubble sheets or launch locked online lobbies directly from section rosters.
              </p>
              <p>
                Students receive verified, read-only scores alongside every missed and unanswered item — turning every exam into an actionable study reviewer.
              </p>
            </motion.div>
          </div>
        </section>

        {/* ── 03. EDITORIAL ORIGIN QUOTE ────────────────────────── */}
        <section className="px-6 sm:px-12 lg:px-20 py-24 border-t border-white/10">
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-4 font-mono text-[11px] uppercase tracking-[0.22em] text-white/45 space-y-2">
              <p className="text-[#E52521]">X / AUTOMATED OMR</p>
              <p>Y / PROCTORED LOBBIES</p>
              <p>Z / GUIDED REVIEW</p>
              <div className="pt-4 w-16 h-px bg-white/20" />
              <p className="text-white/60">@fairview.sti.edu.ph</p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-8 bg-[#1A0B0B]/90 border border-white/12 p-8 sm:p-12 space-y-6"
            >
              <p className="font-condensed text-2xl sm:text-4xl font-semibold leading-[1.18] text-[#F2F2F2]">
                &ldquo;Educator rigor in the classroom, instant clarity for every student.&rdquo;
              </p>
              <p className="font-condensed text-xs uppercase tracking-[0.22em] text-[#9A9A9A]">
                _ Developed by an STI Teacher / Built for STI Faculty &amp; Students
              </p>
            </motion.div>
          </div>
        </section>

        {/* ── 04. DARK SLAB + SQUARE BORDERED ICON GRID ─────────── */}
        <section
          id="capabilities"
          className="px-6 sm:px-12 lg:px-20 py-24 border-t border-white/10"
        >
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 bg-[#1B0E0D]/95 border border-white/15 p-7 sm:p-10 space-y-8"
            >
              <div className="space-y-3">
                <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                  03 — Core Modules
                </span>
                <p className="font-condensed text-2xl sm:text-3xl font-semibold leading-tight text-[#F2F2F2]">
                  Built for every STI classroom — from printed bubble sheets to live online lobbies.
                </p>
                <p className="font-condensed text-sm text-[#9A9A9A]">
                  Every workflow connects to your institutional Microsoft 365 account.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {CAPABILITY_TILES.map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="group border border-white/18 bg-[#0D0C0E]/50 hover:border-[#E52521] p-4 flex flex-col justify-between aspect-square transition-colors"
                  >
                    <Icon className="h-6 w-6 text-[#E52521] transition-transform group-hover:scale-110" />
                    <span className="font-condensed text-xs font-semibold uppercase tracking-[0.08em] text-[#E6E6E6] leading-tight">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6 lg:pl-8 lg:pt-16 space-y-6"
            >
              <h2 className="font-sans text-[clamp(2rem,4vw,3.5rem)] font-medium tracking-[-0.03em] leading-[1.06] text-[#F2F2F2]">
                Optimising Assessment.{" "}
                <span className="text-[#9A9A9A]">Minimising Friction.</span>
              </h2>
              <div className="divide-y divide-white/12 border-t border-b border-white/12 font-condensed text-sm">
                {[
                  ["Paper & Digital", "Grade printed OMR sheets or host synchronized online quizzes."],
                  ["Anti-Tamper Grades", "Student score views are strictly verified and read-only."],
                  ["Instant Review", "Missed and unanswered items stay visible with official keys."],
                  ["Clean Exports", "Alphabetically sorted Excel (.xlsx) class records in one click."],
                ].map(([title, desc]) => (
                  <div key={title} className="grid grid-cols-1 sm:grid-cols-12 gap-2 py-4">
                    <span className="sm:col-span-4 font-bold uppercase tracking-[0.12em] text-[#F2F2F2]">
                      {title}
                    </span>
                    <span className="sm:col-span-8 text-[#9A9A9A]">{desc}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── 05. HORIZONTAL SCROLL-SCRUBBED INTERACTIVE SHOWCASE ─ */}
        <section
          id="showcase"
          ref={horizontalRef}
          className="relative lg:h-[260vh] border-t border-white/10"
        >
          <div className="lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center overflow-hidden px-6 sm:px-12 lg:px-20 py-20 lg:py-0">
            <div className="mx-auto w-full max-w-6xl mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                  04 — Interactive Showcase
                </span>
                <h2 className="font-sans text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-[#F2F2F2] mt-1">
                  Test Every Workflow
                </h2>
              </div>
              <span className="hidden lg:inline font-condensed text-xs uppercase tracking-[0.2em] text-[#9A9A9A]">
                Scroll to pan horizontally →
              </span>
            </div>

            <motion.div
              style={{ x: trackX }}
              className="flex flex-col lg:flex-row gap-6 lg:w-max lg:pr-[20vw]"
            >
              {/* PANEL 1: MINI QUIZ */}
              <div className="w-full lg:w-[440px] shrink-0 bg-[#1A0B0B]/95 border border-white/15 p-6 sm:p-7 flex flex-col justify-between min-h-[340px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-condensed text-[11px] uppercase tracking-[0.2em]">
                    <span className="text-[#E52521]">01 / Interactive Quiz</span>
                    <span className="text-[#9A9A9A]">
                      {quizDone ? "COMPLETE" : `Q${qIdx + 1} OF ${DEMO_QUESTIONS.length}`}
                    </span>
                  </div>

                  {quizDone ? (
                    <div className="py-10 text-center space-y-4">
                      <p className="font-sans text-5xl font-medium text-[#F2F2F2]">
                        {quizScore} / {DEMO_QUESTIONS.length}
                      </p>
                      <p className="font-condensed text-sm text-[#9A9A9A]">
                        Sample quiz complete — instant grading enabled.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetQuiz}
                        className="inline-flex items-center gap-2 border border-white/25 hover:border-[#E52521] px-4 py-2 font-condensed text-xs uppercase tracking-[0.18em] text-[#F2F2F2] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-[#E52521]" />
                        Retry
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="font-sans text-lg font-medium text-[#F2F2F2] leading-snug">
                        {currentQ.question}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        {currentQ.choices.map((c, idx) => {
                          const isPicked = picked === idx;
                          const isRight = idx === currentQ.answerIndex;
                          let cls = "border-white/18 hover:border-[#E52521] text-[#E6E6E6]";
                          if (picked !== null) {
                            if (isRight) cls = "border-emerald-500 bg-emerald-500/15 text-emerald-300";
                            else if (isPicked) cls = "border-[#E52521] bg-[#E52521]/20 text-white";
                            else cls = "border-white/10 text-white/35";
                          }
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => handlePickChoice(idx)}
                              disabled={picked !== null}
                              className={`border px-3 py-2.5 text-left font-condensed text-xs font-semibold uppercase tracking-[0.1em] transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                            >
                              {LETTERS[idx]}. {c}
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
                    className="mt-4 w-full bg-[#E52521] hover:bg-[#c91e1a] py-2.5 font-condensed text-xs font-bold uppercase tracking-[0.2em] text-white cursor-pointer"
                  >
                    {qIdx + 1 < DEMO_QUESTIONS.length ? "Next Item →" : "Finish →"}
                  </button>
                )}
              </div>

              {/* PANEL 2: INTERACTIVE OMR SHEET */}
              <div className="w-full lg:w-[440px] shrink-0 bg-[#111014]/95 border border-white/15 p-6 sm:p-7 flex flex-col justify-between min-h-[340px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-condensed text-[11px] uppercase tracking-[0.2em]">
                    <span className="text-[#E52521]">02 / Live OMR Sheet</span>
                    <span className="font-mono text-[#F2F2F2]">
                      {omrScore} / {OMR_KEY.length}
                    </span>
                  </div>
                  <p className="font-condensed text-sm text-[#9A9A9A]">
                    Click any bubble below to override the sample student&apos;s shaded answer.
                  </p>

                  <div className="space-y-3 pt-1">
                    {OMR_KEY.map((keyIdx, rIdx) => {
                      const pick = omrShaded[rIdx];
                      const ok = pick === keyIdx;
                      return (
                        <div key={rIdx} className="flex items-center justify-between text-xs">
                          <span className="font-mono text-white/50 w-7">Q{rIdx + 1}</span>
                          <div className="flex items-center gap-2">
                            {LETTERS.map((letter, cIdx) => (
                              <button
                                key={letter}
                                type="button"
                                onClick={() =>
                                  setOmrShaded((prev) =>
                                    prev.map((v, i) => (i === rIdx ? cIdx : v))
                                  )
                                }
                                className={`h-8 w-8 rounded-full border font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                                  pick === cIdx && ok
                                    ? "border-emerald-400 bg-emerald-500 text-white"
                                    : pick === cIdx && !ok
                                    ? "border-[#E52521] bg-[#E52521] text-white"
                                    : keyIdx === cIdx
                                    ? "border-emerald-400/60 text-emerald-300"
                                    : "border-white/20 text-white/50 hover:border-white"
                                }`}
                              >
                                {letter}
                              </button>
                            ))}
                          </div>
                          <span className="w-14 text-right">
                            {ok ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400 ml-auto" />
                            ) : (
                              <XCircle className="h-4 w-4 text-[#E52521] ml-auto" />
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <p className="font-condensed text-[11px] uppercase tracking-[0.18em] text-white/45">
                  Anonymized Sample · Zero Real Student Data
                </p>
              </div>

              {/* PANEL 3: PROCTORED LOBBY */}
              <div className="w-full lg:w-[440px] shrink-0 bg-[#1A0B0B]/95 border border-white/15 p-6 sm:p-7 flex flex-col justify-between min-h-[340px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-condensed text-[11px] uppercase tracking-[0.2em]">
                    <span className="text-[#E52521]">03 / Proctored Lobby</span>
                    <span className="text-[#9A9A9A]">{lobbyLocked ? "LOCKED" : "OPEN"}</span>
                  </div>
                  <p className="font-sans text-xl font-medium text-[#F2F2F2]">
                    Sample Section CS-201
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setLobbyLocked((l) => !l)}
                      className="inline-flex items-center gap-1.5 border border-white/25 hover:border-[#F2F2F2] px-3 py-2 font-condensed text-xs uppercase tracking-[0.15em] text-[#F2F2F2] cursor-pointer"
                    >
                      {lobbyLocked ? <Unlock className="h-3.5 w-3.5 text-emerald-400" /> : <Lock className="h-3.5 w-3.5 text-[#E52521]" />}
                      {lobbyLocked ? "Unlock Lobby" : "Lock Lobby"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTabFlags((v) => v + 1)}
                      className="inline-flex items-center gap-1.5 border border-[#E52521]/60 bg-[#E52521]/10 px-3 py-2 font-condensed text-xs uppercase tracking-[0.15em] text-[#ff7370] cursor-pointer"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Simulate Alt-Tab
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 text-center font-mono">
                    <div className="border border-white/12 p-3">
                      <p className="text-xl text-[#F2F2F2]">26</p>
                      <p className="font-condensed text-[10px] uppercase text-white/50">Submitted</p>
                    </div>
                    <div className="border border-white/12 p-3">
                      <p className="text-xl text-emerald-400">3</p>
                      <p className="font-condensed text-[10px] uppercase text-white/50">Active</p>
                    </div>
                    <div className="border border-white/12 p-3">
                      <p className="text-xl text-[#E52521]">{tabFlags}</p>
                      <p className="font-condensed text-[10px] uppercase text-white/50">Flags</p>
                    </div>
                  </div>
                </div>
                <p className="font-condensed text-[11px] uppercase tracking-[0.18em] text-white/45">
                  {lobbyLocked ? "Latecomers blocked from entering" : "Lobby accepting enrolled students"}
                </p>
              </div>

              {/* PANEL 4: 3D FLIP FLASHCARD */}
              <div className="w-full lg:w-[440px] shrink-0 bg-[#111014]/95 border border-white/15 p-6 sm:p-7 flex flex-col justify-between min-h-[340px]">
                <div className="flex items-center justify-between font-condensed text-[11px] uppercase tracking-[0.2em]">
                  <span className="text-[#E52521]">04 / 3D Flashcard</span>
                  <span className="text-[#9A9A9A]">TAP TO FLIP</span>
                </div>
                <div className="perspective-1000 my-auto py-4">
                  <button
                    type="button"
                    onClick={() => setCardFlipped((f) => !f)}
                    className={`relative block h-44 w-full text-left transform-style-3d transition-transform duration-500 cursor-pointer ${
                      cardFlipped ? "rotate-y-180" : ""
                    }`}
                  >
                    <div className="backface-hidden absolute inset-0 border border-white/20 bg-[#1A0B0B] p-5 flex flex-col justify-center items-center text-center">
                      <span className="font-condensed text-[10px] uppercase tracking-[0.2em] text-[#E52521] mb-2">
                        Question
                      </span>
                      <p className="font-sans text-2xl font-medium text-[#F2F2F2]">
                        ACID Properties
                      </p>
                    </div>
                    <div className="backface-hidden rotate-y-180 absolute inset-0 border border-emerald-500/50 bg-[#0f1f18] p-5 flex flex-col justify-center items-center text-center">
                      <span className="font-condensed text-[10px] uppercase tracking-[0.2em] text-emerald-400 mb-2">
                        Answer
                      </span>
                      <p className="font-condensed text-sm text-[#E6E6E6] leading-relaxed">
                        Atomicity, Consistency, Isolation, and Durability — core reliability guarantees for database transactions.
                      </p>
                    </div>
                  </button>
                </div>
                <p className="font-condensed text-[11px] uppercase tracking-[0.18em] text-white/45 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#E52521]" />
                  Shareable across your Study Circle
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── 06. CLOSING TRANSITION BLOCK ──────────────────────── */}
        <section className="relative px-6 sm:px-12 lg:px-20 py-28 sm:py-36 border-t border-white/10">
          <div className="mx-auto w-full max-w-6xl space-y-10">
            <div className="flex items-end gap-6">
              <div>
                <p className="font-condensed text-xs uppercase tracking-[0.24em] text-[#9A9A9A]">
                  Keep Exploring
                </p>
                <p className="font-sans text-6xl sm:text-8xl font-medium tracking-[-0.04em] text-[#E52521] leading-none mt-1">
                  02
                </p>
              </div>
              <h2 className="font-sans text-[clamp(2rem,5vw,4.5rem)] font-medium tracking-[-0.03em] leading-[1.04] text-[#F2F2F2]">
                Let&apos;s elevate every assessment.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={!loading && user ? dashboardHref : "/login"}
                className="inline-flex items-center gap-2.5 bg-[#E52521] hover:bg-[#c91e1a] text-white px-6 py-3.5 font-condensed text-xs font-bold uppercase tracking-[0.2em] transition-colors"
              >
                <MicrosoftLogo className="h-4 w-4" />
                <span>{!loading && user ? "Open Dashboard" : "Sign In with Microsoft"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="border border-white/25 hover:border-[#F2F2F2] text-[#F2F2F2] px-6 py-3.5 font-condensed text-xs font-bold uppercase tracking-[0.2em] transition-colors"
              >
                About Evalo
              </Link>
              <a
                href="#intro"
                className="inline-flex items-center gap-1.5 text-[#9A9A9A] hover:text-[#F2F2F2] px-4 py-3.5 font-condensed text-xs uppercase tracking-[0.2em] transition-colors"
              >
                Back to Top
                <ArrowUp className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
