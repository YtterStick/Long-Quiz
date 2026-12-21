"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
import {
  PcAssemblyRig,
  type DebugTelemetry,
} from "@/components/home/workstation/PcAssemblyRig";
import {
  ScrollEngine,
  type ScrollEngineHandle,
} from "@/components/home/workstation/ScrollEngine";
import { StageHud } from "@/components/home/workstation/StageHud";
import { DebugOverlay } from "@/components/home/workstation/DebugOverlay";
import { BUILD_STAGES } from "@/components/home/workstation/buildStages";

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

  const stageContainerRef = useRef<HTMLElement>(null);
  const horizontalRef = useRef<HTMLElement>(null);
  const horizontalTrackRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ScrollEngineHandle | null>(null);
  const progressRef = useRef<number>(0);
  const lastUiRef = useRef<number>(-1);

  const telemetryRef = useRef<DebugTelemetry>({
    progress: 0,
    activeReveal: 0,
    fps: 60,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    quality: "high",
    reducedMotion: false,
    tabHidden: false,
    cameraPos: [...BUILD_STAGES[0].cameraPos],
    lookAt: [...BUILD_STAGES[0].lookAt],
  });

  const [uiProgress, setUiProgress] = useState<number>(0);
  const [loadProgress, setLoadProgress] = useState<number>(10);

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

  const handleProgress = useCallback((val: number) => {
    progressRef.current = val;
    if (Math.abs(val - lastUiRef.current) > 0.003 || val === 0 || val === 1) {
      lastUiRef.current = val;
      setUiProgress(val);
    }
  }, []);

  const handleJumpToStep = useCallback((stepIndex: number) => {
    engineRef.current?.gotoStep(stepIndex);
  }, []);

  const handleScrollToSection = useCallback((selector: string) => {
    engineRef.current?.scrollToElement(selector);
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
    <div className="relative min-h-screen bg-[#0E1117] text-[#F3F4F6] overflow-x-clip selection:bg-[#2563EB] selection:text-white">
      {/* Single Scroll Owner: Lenis + GSAP ScrollTrigger (Vertical 3D + Horizontal Showcase) */}
      <ScrollEngine
        stageRef={stageContainerRef}
        horizontalSectionRef={horizontalRef}
        horizontalTrackRef={horizontalTrackRef}
        engineRef={engineRef}
        onProgress={handleProgress}
      />

      {/* Single Pinned 100vh Macro PC Assembly Canvas (White-to-Color Reveal + LOD) */}
      <PcAssemblyRig
        progressRef={progressRef}
        telemetryRef={telemetryRef}
        onLoadProgress={setLoadProgress}
      />

      {/* Evalo Corner HUD + Sound Engine Toggle + NAV Overlay */}
      <VensaCornerHud />

      {/* Dev-Only Telemetry Overlay (?debug=1 or Shift+D) */}
      <DebugOverlay
        telemetryRef={telemetryRef}
        onJumpToStep={handleJumpToStep}
      />

      <main className="relative z-10">
        {msError && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md bg-[#161B24] border border-[#F87171] px-4 py-2.5 text-xs text-[#F3F4F6]">
            {msError}
          </div>
        )}

        {/* ── STAGES 01–08: 920vh Scroll-Scrubbed Macro Assembly Showcase ── */}
        <section
          id="intro"
          ref={stageContainerRef}
          className="relative h-[920vh]"
        >
          <div className="sticky top-0 h-screen w-full">
            <StageHud
              progress={uiProgress}
              onJumpToStep={handleJumpToStep}
              onScrollToSection={handleScrollToSection}
              loadProgress={loadProgress}
              isLoggedIn={!loading && Boolean(user)}
              dashboardHref={dashboardHref}
            />
          </div>
        </section>

        {/* ── POST-ASSEMBLY ARCHITECTURAL SECTIONS (Evalo Midnight Slate) ── */}
        <div className="relative bg-[#0E1117]/88 backdrop-blur-xs border-t border-[#263040]">
          {/* 09. VISION, MISSION & STI TEACHER ATTRIBUTION */}
          <section
            id="vision"
            className="px-6 sm:px-12 lg:px-20 py-28 sm:py-36"
          >
            <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-14 lg:grid-cols-12 items-start">
              <motion.div
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55 }}
                className="lg:col-span-6 space-y-4"
              >
                <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#60A5FA]">
                  09 — Purpose
                </span>
                <h2 className="font-display text-[clamp(2.3rem,5vw,4.35rem)] font-bold tracking-[-0.035em] leading-[1.03] text-[#F3F4F6]">
                  Design That
                  <br />
                  Clarifies,
                  <br />
                  Measures And
                  <br />
                  Elevates
                </h2>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="lg:col-span-6 space-y-8 lg:pt-14"
              >
                <div className="border-l-2 border-[#3B82F6] pl-5 space-y-2">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#60A5FA]">
                    Vision
                  </p>
                  <p className="font-sans text-base sm:text-lg leading-relaxed text-[#F3F4F6]">
                    A transparent STI classroom where every student understands every missed item and teachers spend more time mentoring than encoding scores.
                  </p>
                </div>

                <div className="border-l-2 border-[#37455C] pl-5 space-y-2">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8]">
                    Mission
                  </p>
                  <p className="font-sans text-base sm:text-lg leading-relaxed text-[#CBD5E1]">
                    Unify automated OMR scanning, proctored online exam lobbies, and 3D handout reviewers under one Microsoft 365 institutional sign-in.
                  </p>
                </div>

                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#64748B] pt-2">
                  / Developed by an STI Teacher · For STI Faculty &amp; Students (@fairview.sti.edu.ph)
                </p>
              </motion.div>
            </div>
          </section>

          {/* 10. CORE MODULES — EVALO SLATE SURFACE & ICON GRID */}
          <section
            id="capabilities"
            className="px-6 sm:px-12 lg:px-20 py-24 border-t border-[#263040]"
          >
            <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
              <motion.div
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55 }}
                className="lg:col-span-6 bg-[#161B24] border border-[#263040] p-7 sm:p-10 space-y-8"
              >
                <div className="space-y-2.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#60A5FA]">
                    10 — Core Modules
                  </span>
                  <p className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] leading-tight text-[#F3F4F6]">
                    Built for every STI classroom — paper sheets or live online lobbies.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CAPABILITY_TILES.map(({ icon: Icon, label }) => (
                    <div
                      key={label}
                      className="group border border-[#263040] bg-[#0E1117]/70 hover:border-[#3B82F6] p-4 flex flex-col justify-between aspect-square transition-colors"
                    >
                      <Icon className="h-5 w-5 text-[#60A5FA]" />
                      <span className="font-display text-xs font-semibold uppercase tracking-[0.06em] text-[#F3F4F6] leading-tight">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="lg:col-span-6 lg:pl-8 lg:pt-10 space-y-6"
              >
                <h2 className="font-display text-[clamp(1.9rem,3.8vw,3.1rem)] font-bold tracking-[-0.03em] leading-[1.08] text-[#F3F4F6]">
                  Optimising Assessment.{" "}
                  <span className="text-[#94A3B8]">Minimising Friction.</span>
                </h2>
                <div className="divide-y divide-[#263040] border-t border-b border-[#263040] text-sm">
                  {[
                    ["Paper & Digital", "Scan printed OMR sheets or run synchronized online quizzes."],
                    ["Anti-Tamper Scores", "Read-only verified grades computed strictly server-side."],
                    ["Instant Review", "Missed and unanswered items stay visible with official keys."],
                    ["Sorted Exports", "Alphabetical Excel (.xlsx) class gradebooks in one click."],
                  ].map(([title, desc]) => (
                    <div key={title} className="grid grid-cols-1 sm:grid-cols-12 gap-2 py-4">
                      <span className="sm:col-span-4 font-display font-semibold text-[#F3F4F6]">
                        {title}
                      </span>
                      <span className="sm:col-span-8 font-sans text-[#94A3B8]">{desc}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </section>

          {/* 11. HORIZONTAL WORKFLOW STRIP (Owned by single ScrollEngine — zero double scroll-jacking) */}
          <section
            id="showcase"
            ref={horizontalRef}
            className="relative lg:h-[240vh] border-t border-[#263040]"
          >
            <div className="lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center overflow-hidden px-6 sm:px-12 lg:px-20 py-20 lg:py-0">
              <div className="mx-auto w-full max-w-6xl mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#60A5FA]">
                    11 — Interactive Showcase
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F3F4F6] mt-1">
                    Test Every Workflow
                  </h2>
                </div>
                <span className="hidden lg:inline font-mono text-[11px] uppercase tracking-[0.18em] text-[#94A3B8]">
                  Scroll to pan horizontally →
                </span>
              </div>

              <div
                ref={horizontalTrackRef}
                className="flex flex-col lg:flex-row gap-6 lg:w-max lg:pr-[16vw] will-change-transform"
              >
                {/* PANEL 1: MINI QUIZ */}
                <div className="w-full lg:w-[430px] shrink-0 bg-[#161B24] border border-[#263040] p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                      <span className="text-[#60A5FA]">01 / Interactive Quiz</span>
                      <span className="text-[#94A3B8]">
                        {quizDone ? "COMPLETE" : `Q${qIdx + 1} OF ${DEMO_QUESTIONS.length}`}
                      </span>
                    </div>

                    {quizDone ? (
                      <div className="py-10 text-center space-y-4">
                        <p className="font-display text-5xl font-bold text-[#F3F4F6]">
                          {quizScore} / {DEMO_QUESTIONS.length}
                        </p>
                        <button
                          type="button"
                          onClick={handleResetQuiz}
                          className="inline-flex items-center gap-2 border border-[#37455C] hover:border-[#3B82F6] px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-[#F3F4F6] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-[#60A5FA]" />
                          Retry
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="font-display text-lg font-semibold text-[#F3F4F6] leading-snug">
                          {currentQ.question}
                        </p>
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          {currentQ.choices.map((c, idx) => {
                            const isPicked = picked === idx;
                            const isRight = idx === currentQ.answerIndex;
                            let cls =
                              "border-[#263040] bg-[#0E1117]/60 hover:border-[#3B82F6] text-[#F3F4F6]";
                            if (picked !== null) {
                              if (isRight)
                                cls = "border-[#4ADE80] bg-[#4ADE80]/12 text-[#86EFAC]";
                              else if (isPicked)
                                cls = "border-[#F87171] bg-[#F87171]/15 text-[#FCA5A5]";
                              else cls = "border-[#1C2432] text-[#64748B]";
                            }
                            return (
                              <button
                                key={c}
                                type="button"
                                onClick={() => handlePickChoice(idx)}
                                disabled={picked !== null}
                                className={`border px-3 py-2.5 text-left font-sans text-xs font-medium transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                              >
                                <span className="font-mono text-[#60A5FA] mr-1.5">
                                  {LETTERS[idx]}.
                                </span>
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
                      className="mt-4 w-full bg-[#2563EB] hover:bg-[#1D4ED8] py-2.5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-white cursor-pointer"
                    >
                      {qIdx + 1 < DEMO_QUESTIONS.length ? "Next Item →" : "Finish →"}
                    </button>
                  )}
                </div>

                {/* PANEL 2: INTERACTIVE OMR SHEET */}
                <div className="w-full lg:w-[430px] shrink-0 bg-[#161B24] border border-[#263040] p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                      <span className="text-[#60A5FA]">02 / Live OMR Override</span>
                      <span className="text-[#F3F4F6]">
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
                                  onClick={() =>
                                    setOmrShaded((prev) =>
                                      prev.map((v, i) => (i === rIdx ? cIdx : v))
                                    )
                                  }
                                  className={`h-8 w-8 rounded-full border font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                                    pick === cIdx && ok
                                      ? "border-[#4ADE80] bg-[#16A34A] text-white"
                                      : pick === cIdx && !ok
                                      ? "border-[#F87171] bg-[#DC2626] text-white"
                                      : keyIdx === cIdx
                                      ? "border-[#4ADE80]/60 text-[#86EFAC]"
                                      : "border-[#37455C] text-[#94A3B8] hover:border-[#F3F4F6]"
                                  }`}
                                >
                                  {letter}
                                </button>
                              ))}
                            </div>
                            <span className="w-10 text-right">
                              {ok ? (
                                <CheckCircle2 className="h-4 w-4 text-[#4ADE80] ml-auto" />
                              ) : (
                                <XCircle className="h-4 w-4 text-[#F87171] ml-auto" />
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

                {/* PANEL 3: PROCTORED LOBBY */}
                <div className="w-full lg:w-[430px] shrink-0 bg-[#161B24] border border-[#263040] p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                      <span className="text-[#60A5FA]">03 / Proctored Lobby</span>
                      <span className="text-[#94A3B8]">{lobbyLocked ? "LOCKED" : "OPEN"}</span>
                    </div>
                    <p className="font-display text-xl font-bold text-[#F3F4F6]">
                      Sample Section CS-201
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setLobbyLocked((l) => !l)}
                        className="inline-flex items-center gap-1.5 border border-[#37455C] hover:border-[#3B82F6] bg-[#0E1117]/60 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F3F4F6] cursor-pointer"
                      >
                        {lobbyLocked ? (
                          <Unlock className="h-3.5 w-3.5 text-[#4ADE80]" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-[#60A5FA]" />
                        )}
                        {lobbyLocked ? "Unlock Lobby" : "Lock Lobby"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTabFlags((v) => v + 1)}
                        className="inline-flex items-center gap-1.5 border border-[#F87171]/50 bg-[#F87171]/10 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#FCA5A5] cursor-pointer"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Simulate Alt-Tab
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 text-center font-mono">
                      <div className="border border-[#263040] bg-[#0E1117]/50 p-3">
                        <p className="text-xl text-[#F3F4F6]">26</p>
                        <p className="text-[10px] uppercase text-[#64748B]">Submitted</p>
                      </div>
                      <div className="border border-[#263040] bg-[#0E1117]/50 p-3">
                        <p className="text-xl text-[#4ADE80]">3</p>
                        <p className="text-[10px] uppercase text-[#64748B]">Active</p>
                      </div>
                      <div className="border border-[#263040] bg-[#0E1117]/50 p-3">
                        <p className="text-xl text-[#F87171]">{tabFlags}</p>
                        <p className="text-[10px] uppercase text-[#64748B]">Flags</p>
                      </div>
                    </div>
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B]">
                    {lobbyLocked
                      ? "Latecomers blocked from entering"
                      : "Lobby accepting enrolled students"}
                  </p>
                </div>

                {/* PANEL 4: 3D FLIP FLASHCARD */}
                <div className="w-full lg:w-[430px] shrink-0 bg-[#161B24] border border-[#263040] p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                    <span className="text-[#60A5FA]">04 / 3D Flashcard</span>
                    <span className="text-[#94A3B8]">TAP TO FLIP</span>
                  </div>
                  <div className="perspective-1000 my-auto py-4">
                    <button
                      type="button"
                      onClick={() => setCardFlipped((f) => !f)}
                      className={`relative block h-44 w-full text-left transform-style-3d transition-transform duration-500 cursor-pointer ${
                        cardFlipped ? "rotate-y-180" : ""
                      }`}
                    >
                      <div className="backface-hidden absolute inset-0 border border-[#37455C] bg-[#0E1117] p-5 flex flex-col justify-center items-center text-center">
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#60A5FA] mb-2">
                          Question
                        </span>
                        <p className="font-display text-2xl font-bold text-[#F3F4F6]">
                          ACID Properties
                        </p>
                      </div>
                      <div className="backface-hidden rotate-y-180 absolute inset-0 border border-[#4ADE80]/50 bg-[#102018] p-5 flex flex-col justify-center items-center text-center">
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#4ADE80] mb-2">
                          Answer
                        </span>
                        <p className="font-sans text-sm text-[#E2E8F0] leading-relaxed">
                          Atomicity, Consistency, Isolation, and Durability — core reliability guarantees for database transactions.
                        </p>
                      </div>
                    </button>
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B] flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#60A5FA]" />
                    Shareable across your Study Circle
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 12. CLOSING TRANSITION BLOCK */}
          <section
            id="enter"
            className="px-6 sm:px-12 lg:px-20 py-28 sm:py-36 border-t border-[#263040]"
          >
            <div className="mx-auto w-full max-w-6xl space-y-10">
              <div className="flex items-end gap-6">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#94A3B8]">
                    Get Started
                  </p>
                  <p className="font-display text-6xl sm:text-8xl font-bold tracking-[-0.04em] text-[#3B82F6] leading-none mt-1">
                    01
                  </p>
                </div>
                <h2 className="font-display text-[clamp(2rem,5vw,4.35rem)] font-bold tracking-[-0.035em] leading-[1.04] text-[#F3F4F6]">
                  Let&apos;s elevate every assessment.
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href={!loading && user ? dashboardHref : "/login"}
                  className="inline-flex items-center gap-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-6 py-3.5 font-display text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
                >
                  <MicrosoftLogo className="h-4 w-4" />
                  <span>{!loading && user ? "Open Dashboard" : "Sign In with Microsoft"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/about"
                  className="border border-[#37455C] hover:border-[#F3F4F6] text-[#F3F4F6] px-6 py-3.5 font-display text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
                >
                  About Evalo
                </Link>
                <button
                  type="button"
                  onClick={() => handleJumpToStep(0)}
                  className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#F3F4F6] px-4 py-3.5 font-mono text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer"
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
