"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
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
  const [msError, setMsError] = useState<string | null>(null);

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
    <main>
      <ScrollController
        view="intro"
        stageRef={stageContainerRef}
        horizontalSectionRef={horizontalRef}
        horizontalTrackRef={horizontalTrackRef}
      />

      {msError && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md bg-[#161B24] border border-[#F87171] px-4 py-2.5 text-xs text-[#F1F5F9]">
          {msError}
        </div>
      )}

      {/* VIEW 01: Core Workstation / Server Node (8 Chapters) */}
      <section id="intro" ref={stageContainerRef} className={`relative ${VIEW_META.intro.scrollHeightClass}`}>
        <div className="sticky top-0 h-screen w-full">
          <ExhibitionStageHud
            view="intro"
            secondaryCtaSelector="#showcase"
            secondaryCtaLabel="Live Showcase"
          />
        </div>
      </section>

      {/* Post-Stage Architectural Summary & Horizontal Workflow Strip */}
      <div className="relative bg-[#0C111A]/92 backdrop-blur-xs border-t border-[#1E293B]">
        {/* 09. Vision & Mission */}
        <section id="vision" className="px-6 sm:px-12 lg:px-20 py-28 sm:py-32">
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-14 lg:grid-cols-12 items-start">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 space-y-4"
            >
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                09 — Purpose
              </span>
              <h2 className="font-display text-[clamp(2.3rem,5vw,4.2rem)] font-bold tracking-[-0.035em] leading-[1.03] text-[#F1F5F9]">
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
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-6 space-y-8 lg:pt-12"
            >
              <div className="border-l-2 border-[#3B82F6] pl-5 space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#3B82F6]">
                  Vision
                </p>
                <p className="font-sans text-base sm:text-lg leading-relaxed text-[#F1F5F9]">
                  A transparent STI classroom where every student understands every missed item and teachers spend more time mentoring than encoding scores.
                </p>
              </div>
              <div className="border-l-2 border-[#1E293B] pl-5 space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8]">
                  Mission
                </p>
                <p className="font-sans text-base sm:text-lg leading-relaxed text-[#CBD5E1]">
                  Unify automated OMR scanning, proctored online exam lobbies, and 3D handout reviewers under one Microsoft 365 institutional sign-in.
                </p>
              </div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#64748B]">
                Developed by an STI Teacher · For STI Faculty &amp; Students (@fairview.sti.edu.ph)
              </p>
            </motion.div>
          </div>
        </section>

        {/* 10. Core Modules */}
        <section id="capabilities" className="px-6 sm:px-12 lg:px-20 py-24 border-t border-[#1E293B]">
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
            <div className="lg:col-span-6 bg-[#161B24] border border-[#1E293B] p-7 sm:p-10 space-y-8">
              <div className="space-y-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                  10 — Core Modules
                </span>
                <p className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] leading-tight text-[#F1F5F9]">
                  Built for every STI classroom — paper sheets or live online lobbies.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {CAPABILITY_TILES.map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="border border-[#1E293B] bg-[#0C111A]/75 hover:border-[#3B82F6] p-4 flex flex-col justify-between aspect-square transition-colors"
                  >
                    <Icon className="h-5 w-5 text-[#3B82F6]" />
                    <span className="font-display text-xs font-semibold uppercase tracking-[0.06em] text-[#F1F5F9] leading-tight">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 lg:pl-8 lg:pt-8 space-y-6">
              <h2 className="font-display text-[clamp(1.9rem,3.8vw,3rem)] font-bold tracking-[-0.03em] leading-[1.08] text-[#F1F5F9]">
                Optimising Assessment.{" "}
                <span className="text-[#94A3B8]">Minimising Friction.</span>
              </h2>
              <div className="divide-y divide-[#1E293B] border-t border-b border-[#1E293B] text-sm">
                {[
                  ["Paper & Digital", "Scan printed OMR sheets or run synchronized online quizzes."],
                  ["Anti-Tamper Scores", "Read-only verified grades computed strictly server-side."],
                  ["Instant Review", "Missed and unanswered items stay visible with official keys."],
                  ["Sorted Exports", "Alphabetical Excel (.xlsx) class gradebooks in one click."],
                ].map(([title, desc]) => (
                  <div key={title} className="grid grid-cols-1 sm:grid-cols-12 gap-2 py-4">
                    <span className="sm:col-span-4 font-display font-semibold text-[#F1F5F9]">
                      {title}
                    </span>
                    <span className="sm:col-span-8 font-sans text-[#94A3B8]">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 11. Horizontal Workflow Showcase (Single ScrollController owner) */}
        <section id="showcase" ref={horizontalRef} className="relative lg:h-[240vh] border-t border-[#1E293B]">
          <div className="lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center overflow-hidden px-6 sm:px-12 lg:px-20 py-20 lg:py-0">
            <div className="mx-auto w-full max-w-6xl mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                  11 — Interactive Showcase
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F1F5F9] mt-1">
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
              {/* Mini Quiz */}
              <div className="w-full lg:w-[430px] shrink-0 bg-[#161B24] border border-[#1E293B] p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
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
                        className="inline-flex items-center gap-2 border border-[#1E293B] hover:border-[#3B82F6] px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-[#F1F5F9] cursor-pointer"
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
                          let cls = "border-[#1E293B] bg-[#0C111A]/60 hover:border-[#3B82F6] text-[#F1F5F9]";
                          if (picked !== null) {
                            if (isRight) cls = "border-[#4ADE80] bg-[#4ADE80]/12 text-[#86EFAC]";
                            else if (isPicked) cls = "border-[#F87171] bg-[#F87171]/15 text-[#FCA5A5]";
                            else cls = "border-[#1E293B] text-[#64748B]";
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
              <div className="w-full lg:w-[430px] shrink-0 bg-[#161B24] border border-[#1E293B] p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                    <span className="text-[#3B82F6]">02 / Live OMR Override</span>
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
                                onClick={() =>
                                  setOmrShaded((prev) => prev.map((v, i) => (i === rIdx ? cIdx : v)))
                                }
                                className={`h-8 w-8 rounded-full border font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                                  pick === cIdx && ok
                                    ? "border-[#4ADE80] bg-[#16A34A] text-white"
                                    : pick === cIdx && !ok
                                    ? "border-[#F87171] bg-[#DC2626] text-white"
                                    : keyIdx === cIdx
                                    ? "border-[#4ADE80]/60 text-[#86EFAC]"
                                    : "border-[#334155] text-[#94A3B8] hover:border-[#F1F5F9]"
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

              {/* Proctored Lobby */}
              <div className="w-full lg:w-[430px] shrink-0 bg-[#161B24] border border-[#1E293B] p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                    <span className="text-[#3B82F6]">03 / Proctored Lobby</span>
                    <span className="text-[#94A3B8]">{lobbyLocked ? "LOCKED" : "OPEN"}</span>
                  </div>
                  <p className="font-display text-xl font-bold text-[#F1F5F9]">Sample Section CS-201</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setLobbyLocked((l) => !l)}
                      className="inline-flex items-center gap-1.5 border border-[#334155] hover:border-[#3B82F6] bg-[#0C111A]/60 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F1F5F9] cursor-pointer"
                    >
                      {lobbyLocked ? (
                        <Unlock className="h-3.5 w-3.5 text-[#4ADE80]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-[#3B82F6]" />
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
                    <div className="border border-[#1E293B] bg-[#0C111A]/50 p-3">
                      <p className="text-xl text-[#F1F5F9]">26</p>
                      <p className="text-[10px] uppercase text-[#64748B]">Submitted</p>
                    </div>
                    <div className="border border-[#1E293B] bg-[#0C111A]/50 p-3">
                      <p className="text-xl text-[#4ADE80]">3</p>
                      <p className="text-[10px] uppercase text-[#64748B]">Active</p>
                    </div>
                    <div className="border border-[#1E293B] bg-[#0C111A]/50 p-3">
                      <p className="text-xl text-[#F87171]">{tabFlags}</p>
                      <p className="text-[10px] uppercase text-[#64748B]">Flags</p>
                    </div>
                  </div>
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B]">
                  {lobbyLocked ? "Latecomers blocked from entering" : "Lobby accepting enrolled students"}
                </p>
              </div>

              {/* 3D Flashcard */}
              <div className="w-full lg:w-[430px] shrink-0 bg-[#161B24] border border-[#1E293B] p-6 sm:p-7 flex flex-col justify-between min-h-[330px]">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                  <span className="text-[#3B82F6]">04 / 3D Flashcard</span>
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
                    <div className="backface-hidden absolute inset-0 border border-[#334155] bg-[#0C111A] p-5 flex flex-col justify-center items-center text-center">
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#3B82F6] mb-2">
                        Question
                      </span>
                      <p className="font-display text-2xl font-bold text-[#F1F5F9]">ACID Properties</p>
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
                  <Users className="h-3.5 w-3.5 text-[#3B82F6]" />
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
