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
  Cpu,
  FileSpreadsheet,
  HardDrive,
  Layers,
  Lock,
  MemoryStick,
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
import { VensaComputerScene } from "@/components/home/VensaComputerScene";
import { VensaCornerHud } from "@/components/home/VensaCornerHud";

const STAGE_LABELS = [
  "STAGE 01 · FULL WORKSTATION",
  "STAGE 02 · SIDE PANEL OPEN",
  "STAGE 03 · CPU DIE & AIO COOLER",
  "STAGE 04 · TRIPLE-FAN GPU VISION",
  "STAGE 05 · DDR5 MEMORY & NVME BUS",
  "STAGE 06 · VISION & MISSION",
  "STAGE 07 · REASSEMBLY",
];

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
  const [stageIdx, setStageIdx] = useState(0);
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

  // Listen to 3D scene scroll stage updates
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number") setStageIdx(detail);
    };
    window.addEventListener("evalo_3d_stage", handler);
    return () => window.removeEventListener("evalo_3d_stage", handler);
  }, []);

  // Initialize Lenis silky smooth scroll
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.072,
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
    <div className="relative min-h-screen bg-[#0D0C0E] text-[#F2F2F2] vensa-iso-grid overflow-x-clip selection:bg-[#E52521] selection:text-white">
      {/* Persistent Hyper-Detailed Three.js 3D Workstation & Exploding Internals */}
      <VensaComputerScene />

      {/* Persistent Vensa One Corner HUD + Sound Toggle */}
      <VensaCornerHud />

      {/* Live 3D Hardware Stage Telemetry Pill (bottom-center on lg+) */}
      <div className="hidden lg:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none items-center gap-2 border border-white/15 bg-[#0D0C0E]/75 backdrop-blur-md px-3.5 py-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-[#E52521] animate-pulse" />
        <span className="font-mono text-[10px] tracking-[0.2em] text-white/80 whitespace-nowrap">
          {STAGE_LABELS[stageIdx] || STAGE_LABELS[0]}
        </span>
      </div>

      <main className="relative z-10">
        {msError && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md bg-[#1A0B0B] border border-[#E52521] px-4 py-2.5 text-xs text-[#F2F2F2]">
            {msError}
          </div>
        )}

        {/* ── 01. HERO: Full Workstation + Crimson Spotlight ────── */}
        <section
          id="intro"
          className="relative min-h-screen flex flex-col justify-between px-6 sm:px-12 lg:px-20 pt-28 pb-20"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(circle at 50% 44%, rgba(229, 37, 33, 0.25) 0%, rgba(26, 11, 11, 0.42) 38%, rgba(13, 12, 14, 0) 70%)",
            }}
          />

          <div className="h-4" />

          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-5xl text-center my-auto py-8"
          >
            <p className="font-condensed text-xs sm:text-sm uppercase tracking-[0.28em] text-[#A8A8A8] md:text-right md:pr-[16%] mb-2">
              Assessment is
            </p>
            <h1 className="font-sans text-[clamp(4.4rem,14vw,11.5rem)] font-medium tracking-[-0.045em] leading-[0.92] text-[#F2F2F2] mix-blend-difference select-none">
              Evalo
            </h1>
            <p className="mt-5 font-condensed text-xs sm:text-sm uppercase tracking-[0.24em] text-[#E52521]">
              Developed by an STI Teacher · For STI Faculty &amp; Students
            </p>
          </motion.div>

          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-8 md:grid-cols-12 items-end">
            <div className="md:col-span-6 flex items-stretch gap-4">
              <span className="w-[2px] bg-[#E52521] shrink-0" aria-hidden="true" />
              <a
                href="#inside"
                className="group flex flex-col justify-center gap-0.5 font-condensed text-xs uppercase tracking-[0.2em]"
              >
                <span className="text-[#F2F2F2] font-bold flex items-center gap-1.5">
                  Scroll Down
                  <ArrowDown className="h-3.5 w-3.5 text-[#E52521] transition-transform group-hover:translate-y-0.5" />
                </span>
                <span className="text-[#9A9A9A]">To Fly Inside The Machine</span>
              </a>
            </div>

            <div className="md:col-span-6 md:text-right space-y-4">
              <p className="font-condensed text-base sm:text-lg leading-snug text-[#D4D4D4] max-w-md md:ml-auto">
                Scroll to strip the tempered glass panel, fly past the AIO cooler, CPU die, triple-fan GPU, DDR5 memory, and animated motherboard circuits.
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
                  href="#cpu"
                  className="inline-flex items-center gap-1.5 border border-white/25 hover:border-[#F2F2F2] text-[#F2F2F2] px-5 py-2.5 font-condensed text-xs font-bold uppercase tracking-[0.18em] transition-colors"
                >
                  <span>Explore Inside</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ── 02. INSIDE THE CHASSIS ────────────────────────────── */}
        <section
          id="inside"
          className="relative min-h-[100vh] flex items-center px-6 sm:px-12 lg:px-20 py-24"
        >
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 items-end">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 space-y-5 bg-[#0D0C0E]/70 backdrop-blur-xs border-l-2 border-[#E52521] pl-6 py-4"
            >
              <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                02 — Inside The Chassis
              </span>
              <h2 className="font-sans text-[clamp(2.2rem,4.6vw,4.1rem)] font-medium tracking-[-0.03em] leading-[1.04] text-[#F2F2F2]">
                Engineered Like A Custom Workstation.
              </h2>
              <p className="font-condensed text-base sm:text-lg leading-relaxed text-[#C2C2C2]">
                Just as a high-performance PC routes power, cooling, memory, and storage through one motherboard, Evalo connects every STI classroom tool — rosters, OMR scanning, live proctoring, answer-key review, and PDF flashcards — under one Microsoft 365 login.
              </p>
            </motion.div>
            <div className="hidden lg:block lg:col-span-6" />
          </div>
        </section>

        {/* ── 03. CPU CORE & AIO COOLER (Camera Zooms Inside!) ─── */}
        <section
          id="cpu"
          className="relative min-h-[98vh] flex items-center px-6 sm:px-12 lg:px-20 py-24"
        >
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">
            <div className="hidden lg:block lg:col-span-6" />
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 bg-[#1A0B0B]/88 backdrop-blur-sm border border-white/15 border-t-2 border-t-[#E52521] p-7 sm:p-10 space-y-5"
            >
              <div className="flex items-center gap-3 text-[#E52521]">
                <Cpu className="h-5 w-5" />
                <span className="font-condensed text-[11px] font-bold uppercase tracking-[0.26em]">
                  03 — CPU Core &amp; AIO Loop
                </span>
              </div>
              <h2 className="font-sans text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-[#F2F2F2] leading-tight">
                Automated Assessment Engine
              </h2>
              <p className="font-condensed text-base leading-relaxed text-[#C2C2C2]">
                Underneath the liquid-cooled pump block lies the exposed silicon die — representing Evalo&apos;s deterministic grading core. Every submitted sheet and online exam attempt is evaluated strictly server-side against the official key.
              </p>
              <div className="divide-y divide-white/12 border-t border-b border-white/12 font-mono text-xs">
                {[
                  ["SERVER-SIDE GRADING", "Anti-tamper read-only scores"],
                  ["QUESTION BUILDER", "Manual entry, quick paste, or PDF draft"],
                  ["ATTEMPT CONTROL", "Single attempt + teacher retake grant"],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-2 py-3">
                    <span className="text-[#E52521]">{k}</span>
                    <span className="text-[#D4D4D4]">{v}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── 04. TRIPLE-FAN GPU — OMR BUBBLE-SHEET VISION ──────── */}
        <section
          id="gpu"
          className="relative min-h-[98vh] flex items-center px-6 sm:px-12 lg:px-20 py-24"
        >
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 bg-[#111014]/88 backdrop-blur-sm border border-white/15 border-t-2 border-t-[#E52521] p-7 sm:p-10 space-y-5"
            >
              <div className="flex items-center gap-3 text-[#E52521]">
                <ScanLine className="h-5 w-5" />
                <span className="font-condensed text-[11px] font-bold uppercase tracking-[0.26em]">
                  04 — Triple-Fan GPU Vision
                </span>
              </div>
              <h2 className="font-sans text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-[#F2F2F2] leading-tight">
                OMR Bubble-Sheet Scanner
              </h2>
              <p className="font-condensed text-base leading-relaxed text-[#C2C2C2]">
                Powered by parallel computer vision, Evalo aligns printed answer sheets from a webcam, phone camera, or uploaded photo — reading shaded bubbles and matching Student IDs in seconds with one-click instructor overrides.
              </p>
              <div className="divide-y divide-white/12 border-t border-b border-white/12 font-mono text-xs">
                {[
                  ["INPUT SOURCES", "Webcam, mobile camera, image upload"],
                  ["ALIGNMENT", "Perspective deskew & fiducial anchors"],
                  ["VERIFICATION", "Instant manual bubble override"],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-2 py-3">
                    <span className="text-[#E52521]">{k}</span>
                    <span className="text-[#D4D4D4]">{v}</span>
                  </div>
                ))}
              </div>
            </motion.div>
            <div className="hidden lg:block lg:col-span-6" />
          </div>
        </section>

        {/* ── 05. DDR5 MEMORY & NVME — PROCTORING & STORAGE ─────── */}
        <section
          id="memory"
          className="relative min-h-[98vh] flex items-center px-6 sm:px-12 lg:px-20 py-24"
        >
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">
            <div className="hidden lg:block lg:col-span-6" />
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 space-y-5"
            >
              <div className="bg-[#1A0B0B]/88 backdrop-blur-sm border border-white/15 p-7 space-y-3">
                <div className="flex items-center gap-2.5 text-[#E52521]">
                  <MemoryStick className="h-5 w-5" />
                  <span className="font-condensed text-[11px] font-bold uppercase tracking-[0.26em]">
                    05A — 4× DDR5 Memory Bus
                  </span>
                </div>
                <h3 className="font-sans text-2xl font-medium text-[#F2F2F2]">
                  Live Proctored Exam Lobbies
                </h3>
                <p className="font-condensed text-sm sm:text-base leading-relaxed text-[#C2C2C2]">
                  Low-latency WebSocket state tracks enrolled attendance, lobby locks against latecomers, fullscreen enforcement, and alt-tab violation logs in real time across the entire section.
                </p>
              </div>

              <div className="bg-[#111014]/88 backdrop-blur-sm border border-white/15 p-7 space-y-3">
                <div className="flex items-center gap-2.5 text-[#E52521]">
                  <HardDrive className="h-5 w-5" />
                  <span className="font-condensed text-[11px] font-bold uppercase tracking-[0.26em]">
                    05B — Armored NVMe Storage
                  </span>
                </div>
                <h3 className="font-sans text-2xl font-medium text-[#F2F2F2]">
                  Sorted Gradebooks &amp; 3D Reviewers
                </h3>
                <p className="font-condensed text-sm sm:text-base leading-relaxed text-[#C2C2C2]">
                  Every verified score, unanswered item key, and PDF-generated 3D flashcard deck persists cleanly — ready for alphabetically sorted Excel (.xlsx) exports and multi-select Study Circle sharing.
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── 06. VISION, MISSION & ORIGIN (Screenshot Layout) ──── */}
        <section
          id="vision"
          className="relative px-6 sm:px-12 lg:px-20 py-28 sm:py-36 border-t border-white/10"
        >
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-14 lg:grid-cols-12 items-start">
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 space-y-4"
            >
              <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                06 — Purpose
              </span>
              <h2 className="font-sans text-[clamp(2.5rem,5.4vw,4.75rem)] font-medium tracking-[-0.03em] leading-[1.02] text-[#F2F2F2]">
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
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-6 space-y-8 lg:pt-20"
            >
              <div className="bg-[#0D0C0E]/80 backdrop-blur-sm border-l-2 border-[#E52521] pl-5 py-2 space-y-2">
                <p className="font-condensed text-xs font-bold uppercase tracking-[0.24em] text-[#E52521]">
                  Vision
                </p>
                <p className="font-condensed text-lg sm:text-xl leading-snug text-[#F2F2F2]">
                  A transparent, paperless-ready STI classroom where every student understands every missed question and every teacher spends more time mentoring than encoding scores.
                </p>
              </div>

              <div className="bg-[#0D0C0E]/80 backdrop-blur-sm border-l-2 border-white/35 pl-5 py-2 space-y-2">
                <p className="font-condensed text-xs font-bold uppercase tracking-[0.24em] text-white/75">
                  Mission
                </p>
                <p className="font-condensed text-lg sm:text-xl leading-snug text-[#D4D4D4]">
                  Equip STI faculty and students with automated OMR bubble-sheet scanning, fair proctored online exam lobbies, and engaging 3D study reviewers under one Microsoft 365 sign-in.
                </p>
              </div>

              <div className="pt-2 space-y-3">
                <p className="font-condensed text-xl sm:text-2xl font-semibold leading-snug text-[#F2F2F2]">
                  &ldquo;We Built Evalo From Inside The Classroom — Combining Educator Rigor With Instant Technical Clarity.&rdquo;
                </p>
                <p className="font-condensed text-xs uppercase tracking-[0.2em] text-[#9A9A9A]">
                  _ Developed by an STI Teacher
                  <br />
                  For STI Faculty &amp; Students · @fairview.sti.edu.ph
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── 07. MATTE CRIMSON SLAB + SQUARE BORDERED ICON GRID ── */}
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
                  07 — Core Modules
                </span>
                <p className="font-condensed text-2xl sm:text-3xl font-semibold leading-tight text-[#F2F2F2]">
                  Built for every STI classroom — from printed bubble sheets to live online lobbies.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {CAPABILITY_TILES.map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="group border border-white/18 bg-[#0D0C0E]/55 hover:border-[#E52521] p-4 flex flex-col justify-between aspect-square transition-colors"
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
              className="lg:col-span-6 lg:pl-8 lg:pt-12 space-y-6"
            >
              <h2 className="font-sans text-[clamp(2rem,4vw,3.4rem)] font-medium tracking-[-0.03em] leading-[1.06] text-[#F2F2F2]">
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

        {/* ── 08. HORIZONTAL SCROLL-SCRUBBED INTERACTIVE SHOWCASE ─ */}
        <section
          id="showcase"
          ref={horizontalRef}
          className="relative lg:h-[260vh] border-t border-white/10"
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

        {/* ── 09. DEDICATED PORTALS & TECHNICAL SPECS ───────────── */}
        <section className="px-6 sm:px-12 lg:px-20 py-24 border-t border-white/10">
          <div className="mx-auto w-full max-w-6xl space-y-16">
            <div className="space-y-8">
              <div>
                <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-[#E52521]">
                  09 — Dedicated Portals
                </span>
                <h2 className="font-sans text-[clamp(2rem,4vw,3.4rem)] font-medium tracking-[-0.03em] leading-[1.06] text-[#F2F2F2] mt-2">
                  Two Workspaces. One Sign-In.
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="bg-[#111014]/92 border border-white/15 border-t-2 border-t-[#E52521] p-7 sm:p-9 space-y-5">
                  <p className="font-condensed text-xs font-bold uppercase tracking-[0.24em] text-[#E52521]">
                    Student Portal
                  </p>
                  <p className="font-sans text-2xl font-medium text-[#F2F2F2]">
                    Take exams, review every mistake, and study smarter.
                  </p>
                  <ul className="space-y-3 font-condensed text-sm sm:text-base text-[#C2C2C2]">
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> Live online quizzes with instant submission receipts</li>
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> Verified read-only grades synced from faculty records</li>
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> Missed and unanswered items visible alongside official keys</li>
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> PDF-to-3D flashcards, pointers, and practice quizzes</li>
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> Multi-select Study Circle sharing with classmates</li>
                  </ul>
                </div>

                <div className="bg-[#1B0E0D]/92 border border-white/15 border-t-2 border-t-white/40 p-7 sm:p-9 space-y-5">
                  <p className="font-condensed text-xs font-bold uppercase tracking-[0.24em] text-white/80">
                    Faculty Portal
                  </p>
                  <p className="font-sans text-2xl font-medium text-[#F2F2F2]">
                    Manage sections, scan sheets, and export gradebooks.
                  </p>
                  <ul className="space-y-3 font-condensed text-sm sm:text-base text-[#C2C2C2]">
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> Complete section rosters &amp; batch Excel/CSV enrollment</li>
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> OMR bubble-sheet scanning via webcam or photo upload</li>
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> Manual answer overrides directly inside the gradebook</li>
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> Live proctored lobbies with lock &amp; alt-tab strike logs</li>
                    <li className="flex items-start gap-2.5"><span className="text-[#E52521]">_</span> Alphabetically sorted Excel (.xlsx) class exports</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="font-sans text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-[#F2F2F2]">
                System Specifications
              </h3>
              <div className="divide-y divide-white/12 border-t border-b border-white/12 font-condensed text-sm sm:text-base">
                {[
                  ["Authentication", "Microsoft Entra ID OAuth 2.0 (@fairview.sti.edu.ph auto role routing)"],
                  ["Grading Pipeline", "Server-side key evaluation + OpenCV OMR bubble-sheet alignment"],
                  ["Proctoring Controls", "Lobby locking, fullscreen detection, focus-loss & exit strike logs"],
                  ["Gradebook Exports", "Alphabetically sorted .xlsx workbooks with attendance & remarks"],
                  ["Study Engine", "PDF handout extraction into pointers, 3D flashcards & practice quizzes"],
                  ["Data Privacy", "Strictly institutional — zero third-party ads or public student data"],
                ].map(([spec, value]) => (
                  <div key={spec} className="grid grid-cols-1 sm:grid-cols-12 gap-2 py-4.5">
                    <span className="sm:col-span-4 font-bold uppercase tracking-[0.14em] text-[#F2F2F2]">
                      {spec}
                    </span>
                    <span className="sm:col-span-8 text-[#B5B5B5] font-mono text-xs sm:text-sm">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 10. CLOSING REASSEMBLY BLOCK ──────────────────────── */}
        <section id="enter" className="relative px-6 sm:px-12 lg:px-20 py-28 sm:py-36 border-t border-white/10">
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
