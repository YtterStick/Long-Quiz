"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  AlertTriangle,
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
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import { VensaCornerHud } from "@/components/home/VensaCornerHud";
import { WorkstationCanvas } from "@/components/home/workstation/WorkstationCanvas";
import { ScrollOverlay } from "@/components/home/workstation/ScrollOverlay";

gsap.registerPlugin(ScrollTrigger);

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
  const { user, loading } = useAuth();
  const [msError, setMsError] = useState<string | null>(null);

  // Single normalized progress [0..1] shared between GSAP ScrollTrigger, WebGL canvas, and edge overlays
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<number>(0);
  const lenisRef = useRef<Lenis | null>(null);
  const [uiProgress, setUiProgress] = useState<number>(0);

  // Horizontal scroll-scrubbed interactive showcase
  const horizontalRef = useRef<HTMLDivElement>(null);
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

  // Sync Lenis smooth scroll with GSAP ScrollTrigger (scrub: 1.2) over the 560vh pinned 3D stage
  useEffect(() => {
    const stageEl = stageContainerRef.current;
    if (!stageEl) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let lenis: Lenis | null = null;
    let tick: ((time: number) => void) | null = null;

    if (!prefersReduced) {
      lenis = new Lenis({
        lerp: 0.08,
        smoothWheel: true,
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);

      tick = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const proxy = { p: 0 };
    let lastUi = -1;

    const tween = gsap.to(proxy, {
      p: 1,
      ease: "none",
      scrollTrigger: {
        trigger: stageEl,
        start: "top top",
        end: "bottom bottom",
        scrub: prefersReduced ? true : 1.2,
      },
      onUpdate: () => {
        const val = proxy.p;
        progressRef.current = val;
        if (Math.abs(val - lastUi) > 0.004 || val === 0 || val === 1) {
          lastUi = val;
          setUiProgress(val);
        }
      },
    });

    ScrollTrigger.refresh();

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      if (tick) gsap.ticker.remove(tick);
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
    };
  }, []);

  const handleJumpToStage = useCallback((stageProgress: number) => {
    const stageEl = stageContainerRef.current;
    if (!stageEl) return;
    const scrollable = Math.max(1, stageEl.offsetHeight - window.innerHeight);
    const targetY = stageEl.offsetTop + scrollable * stageProgress;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.05 });
    } else {
      window.scrollTo({ top: targetY, behavior: "auto" });
    }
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
    <div className="relative min-h-screen bg-[#0B0B0D] text-[#F2F2F2] overflow-x-clip selection:bg-[#E52521] selection:text-white">
      {/* Single Pinned 100vh WebGL Workstation Canvas */}
      <WorkstationCanvas progressRef={progressRef} />

      {/* Minimal Corner HUD + Sound Toggle + Full-Screen NAV */}
      <VensaCornerHud />

      <main className="relative z-10">
        {msError && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md bg-[#1A0B0B] border border-[#E52521] px-4 py-2.5 text-xs text-[#F2F2F2]">
            {msError}
          </div>
        )}

        {/* ── PHASES 01–05: 560vh Scroll-Scrubbed 3D Workstation Stage ── */}
        <section
          id="intro"
          ref={stageContainerRef}
          className="relative h-[560vh]"
        >
          <div className="sticky top-0 h-screen w-full">
            <ScrollOverlay
              progress={uiProgress}
              onJumpToStage={handleJumpToStage}
              isLoggedIn={!loading && Boolean(user)}
              dashboardHref={dashboardHref}
            />
          </div>
        </section>

        {/* ── POST-STAGE ARCHITECTURAL CHAPTERS ─────────────────────── */}
        <div className="relative bg-[#0B0B0D]/84 backdrop-blur-xs border-t border-white/10">
          {/* 06. VISION, MISSION & STI TEACHER ATTRIBUTION */}
          <section
            id="vision"
            className="px-6 sm:px-12 lg:px-20 py-28 sm:py-36"
          >
            <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-14 lg:grid-cols-12 items-start">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6 }}
                className="lg:col-span-6 space-y-4"
              >
                <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                  06 — Purpose
                </span>
                <h2 className="font-sans text-[clamp(2.4rem,5.2vw,4.5rem)] font-medium tracking-[-0.03em] leading-[1.02] text-[#F2F2F2]">
                  Design That
                  <br />
                  Stimulates,
                  <br />
                  Inspires And
                  <br />
                  Elevates
                </h2>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: 0.08 }}
                className="lg:col-span-6 space-y-8 lg:pt-16"
              >
                <div className="border-l-2 border-[#E52521] pl-5 space-y-2">
                  <p className="font-condensed text-xs font-bold uppercase tracking-[0.24em] text-[#E52521]">
                    Vision
                  </p>
                  <p className="font-condensed text-lg sm:text-xl leading-snug text-[#F2F2F2]">
                    A transparent STI classroom where every student understands every missed item and teachers spend more time mentoring than encoding scores.
                  </p>
                </div>

                <div className="border-l-2 border-white/30 pl-5 space-y-2">
                  <p className="font-condensed text-xs font-bold uppercase tracking-[0.24em] text-white/75">
                    Mission
                  </p>
                  <p className="font-condensed text-lg sm:text-xl leading-snug text-[#D4D4D4]">
                    Unify automated OMR scanning, proctored online exam lobbies, and 3D handout reviewers under one Microsoft 365 institutional sign-in.
                  </p>
                </div>

                <p className="font-condensed text-xs uppercase tracking-[0.2em] text-[#9A9A9A] pt-2">
                  _ Developed by an STI Teacher · For STI Faculty &amp; Students (@fairview.sti.edu.ph)
                </p>
              </motion.div>
            </div>
          </section>

          {/* 07. CORE MODULES — MATTE CRIMSON SLAB & ICON GRID */}
          <section
            id="capabilities"
            className="px-6 sm:px-12 lg:px-20 py-24 border-t border-white/10"
          >
            <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55 }}
                className="lg:col-span-6 bg-[#1B0E0D]/95 border border-white/15 p-7 sm:p-10 space-y-8"
              >
                <div className="space-y-2.5">
                  <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                    07 — Core Modules
                  </span>
                  <p className="font-condensed text-2xl sm:text-3xl font-semibold leading-tight text-[#F2F2F2]">
                    Built for every STI classroom — paper sheets or live online lobbies.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CAPABILITY_TILES.map(({ icon: Icon, label }) => (
                    <div
                      key={label}
                      className="group border border-white/18 bg-[#0B0B0D]/60 hover:border-[#E52521] p-4 flex flex-col justify-between aspect-square transition-colors"
                    >
                      <Icon className="h-5 w-5 text-[#E52521]" />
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
                transition={{ duration: 0.55, delay: 0.08 }}
                className="lg:col-span-6 lg:pl-8 lg:pt-10 space-y-6"
              >
                <h2 className="font-sans text-[clamp(2rem,4vw,3.3rem)] font-medium tracking-[-0.03em] leading-[1.06] text-[#F2F2F2]">
                  Optimising Assessment.{" "}
                  <span className="text-[#9A9A9A]">Minimising Friction.</span>
                </h2>
                <div className="divide-y divide-white/12 border-t border-b border-white/12 font-condensed text-sm">
                  {[
                    ["Paper & Digital", "Scan printed OMR sheets or run synchronized online quizzes."],
                    ["Anti-Tamper Scores", "Read-only verified grades computed strictly server-side."],
                    ["Instant Review", "Missed and unanswered items stay visible with official keys."],
                    ["Sorted Exports", "Alphabetical Excel (.xlsx) class gradebooks in one click."],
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

          {/* 08. HORIZONTAL SCROLL-SCRUBBED INTERACTIVE SHOWCASE */}
          <section
            id="showcase"
            ref={horizontalRef}
            className="relative lg:h-[240vh] border-t border-white/10"
          >
            <div className="lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center overflow-hidden px-6 sm:px-12 lg:px-20 py-20 lg:py-0">
              <div className="mx-auto w-full max-w-6xl mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                    08 — Interactive Showcase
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
                <div className="w-full lg:w-[430px] shrink-0 bg-[#1A0B0B]/95 border border-white/15 p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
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
                <div className="w-full lg:w-[430px] shrink-0 bg-[#111014]/95 border border-white/15 p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between font-condensed text-[11px] uppercase tracking-[0.2em]">
                      <span className="text-[#E52521]">02 / Live OMR Override</span>
                      <span className="font-mono text-[#F2F2F2]">
                        {omrScore} / {OMR_KEY.length}
                      </span>
                    </div>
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
                            <span className="w-10 text-right">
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
                    Anonymized Sample · Click Any Bubble
                  </p>
                </div>

                {/* PANEL 3: PROCTORED LOBBY */}
                <div className="w-full lg:w-[430px] shrink-0 bg-[#1A0B0B]/95 border border-white/15 p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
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
                        {lobbyLocked ? (
                          <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-[#E52521]" />
                        )}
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
                <div className="w-full lg:w-[430px] shrink-0 bg-[#111014]/95 border border-white/15 p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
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

          {/* 09. CLOSING TRANSITION BLOCK */}
          <section id="enter" className="px-6 sm:px-12 lg:px-20 py-28 sm:py-36 border-t border-white/10">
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
                <button
                  type="button"
                  onClick={() => handleJumpToStage(0)}
                  className="inline-flex items-center gap-1.5 text-[#9A9A9A] hover:text-[#F2F2F2] px-4 py-3.5 font-condensed text-xs uppercase tracking-[0.2em] transition-colors cursor-pointer"
                >
                  Back to Top
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
