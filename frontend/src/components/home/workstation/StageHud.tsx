"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowRight, Plus, X } from "lucide-react";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import {
  BUILD_STAGES,
  type BuildStage,
  computeStageLocalReveal,
  getActiveStageIndex,
} from "./buildStages";
import { soundEngine } from "./soundEngine";

interface StageHudProps {
  /** Normalized scroll progress [0..1] through the pinned 3D build sequence */
  progress: number;
  /** Jumps smoothly to discrete chapter index (0..7) without fighting inertia */
  onJumpToStep: (stepIndex: number) => void;
  /** Smoothly scrolls to a post-stage section using the single scroll owner */
  onScrollToSection: (selector: string) => void;
  /** WebGL initialization progress (0..100) for the minimalist loading gate */
  loadProgress: number;
  isLoggedIn: boolean;
  dashboardHref: string;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function getExclusiveStageEnvelope(
  progress: number,
  start: number,
  end: number,
  isFirst: boolean,
  isLast: boolean
) {
  const inRange = isLast
    ? progress >= start && progress <= end + 0.001
    : progress >= start && progress < end;

  if (!inRange) {
    return { opacity: 0, translateY: progress < start ? 22 : -18 };
  }

  const span = Math.max(0.001, end - start);
  const local = clamp((progress - start) / span, 0, 1);

  const fadeIn = isFirst ? 1 : clamp(local / 0.16, 0, 1);
  const fadeOut = isLast ? 1 : clamp((1 - local) / 0.16, 0, 1);
  const opacity = Math.min(fadeIn, fadeOut);

  let translateY = 0;
  if (!isFirst && local < 0.16) {
    translateY = (1 - fadeIn) * 18;
  } else if (!isLast && local > 0.84) {
    translateY = -(1 - fadeOut) * 14;
  }

  return { opacity, translateY };
}

/**
 * Architectural StageHud driven by BUILD_STAGES using Evalo's own typography
 * (Plus Jakarta Sans, Inter, JetBrains Mono) and Midnight Obsidian + Cobalt tokens.
 * Features:
 * - Stage 01 hero framed cleanly in front of the 4 staggered white 3D bezel frames
 * - Stages 02–08 unboxed floating architectural typography synced to 3D reveal
 * - Smooth RAF-driven cursor-following 108px circular CLICK & INSPECT reticle
 * - Full-screen architectural Inspect Drawer with 3-column feature/spec cards
 */
export function StageHud({
  progress,
  onJumpToStep,
  onScrollToSection,
  loadProgress,
  isLoggedIn,
  dashboardHref,
}: StageHudProps) {
  const totalStages = BUILD_STAGES.length;
  const totalCode = String(totalStages).padStart(2, "0");
  const activeIdx = getActiveStageIndex(progress);
  const activeStage = BUILD_STAGES[activeIdx];
  const stage01 = BUILD_STAGES[0];
  const stage01Env = getExclusiveStageEnvelope(
    progress,
    stage01.scrollRange[0],
    stage01.scrollRange[1],
    true,
    false
  );
  const ready = loadProgress >= 100;

  const [inspectedStage, setInspectedStage] = useState<BuildStage | null>(null);

  // Smooth RAF-driven cursor-following circular reticle (zero React state updates on mousemove)
  const reticleRef = useRef<HTMLDivElement>(null);
  const reticleVisibleRef = useRef(false);
  const targetCursorRef = useRef({ x: 0, y: 0 });
  const currentCursorRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (coarse || reduced) return;

    const onMove = (e: MouseEvent) => {
      targetCursorRef.current.x = e.clientX;
      targetCursorRef.current.y = e.clientY;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let rafId = 0;
    const tick = () => {
      const el = reticleRef.current;
      if (el) {
        currentCursorRef.current.x += (targetCursorRef.current.x - currentCursorRef.current.x) * 0.16;
        currentCursorRef.current.y += (targetCursorRef.current.y - currentCursorRef.current.y) * 0.16;
        const x = currentCursorRef.current.x - 48;
        const y = currentCursorRef.current.y - 48;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        el.style.opacity = reticleVisibleRef.current ? "1" : "0";
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  // Close inspect drawer on Escape
  useEffect(() => {
    if (!inspectedStage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectedStage(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectedStage]);

  const openInspect = (stage: BuildStage) => {
    soundEngine.playStepCue(stage.index);
    reticleVisibleRef.current = false;
    setInspectedStage(stage);
  };

  return (
    <div className="relative h-screen w-full overflow-hidden pointer-events-none">
      {/* Minimalist Hardware Loading Progress Gate */}
      <div
        aria-hidden={ready}
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0C111A] transition-opacity duration-500 ${
          ready ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"
        }`}
      >
        <div className="w-56 space-y-3">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em]">
            <span className="text-[#F1F5F9] font-medium">EVALO</span>
            <span className="text-[#3B82F6]">{Math.min(100, Math.round(loadProgress))}%</span>
          </div>
          <div className="h-[2px] w-full bg-[#1E293B] overflow-hidden">
            <div
              className="h-full bg-[#3B82F6] transition-[width] duration-200"
              style={{ width: `${Math.min(100, loadProgress)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Subtle Edge Vignette framing the 3D hardware without crushing shadows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5]"
        style={{
          background:
            "radial-gradient(ellipse 78% 72% at 50% 48%, rgba(12,17,26,0) 42%, rgba(8,11,17,0.58) 100%)",
        }}
      />

      {/* Interactive Central 3D Click-to-Inspect Zone (strictly behind HUD buttons at z-10) */}
      {activeIdx > 0 && !inspectedStage && (
        <button
          type="button"
          aria-label={`Inspect ${activeStage.title}`}
          onClick={() => openInspect(activeStage)}
          onMouseEnter={() => {
            reticleVisibleRef.current = true;
          }}
          onMouseLeave={() => {
            reticleVisibleRef.current = false;
          }}
          className="hidden lg:block absolute inset-x-[14%] inset-y-[14%] z-10 pointer-events-auto cursor-none bg-transparent border-0"
        />
      )}

      {/* Smooth Cursor-Following Circular Architectural Reticle */}
      <div
        ref={reticleRef}
        aria-hidden="true"
        className="hidden lg:flex fixed top-0 left-0 z-20 h-24 w-24 flex-col items-center justify-center gap-1 rounded-full border border-white/25 bg-[#0C111A]/60 backdrop-blur-xs pointer-events-none transition-opacity duration-200"
        style={{ opacity: 0, willChange: "transform, opacity" }}
      >
        <svg width="10" height="24" viewBox="0 0 10 24" fill="none" aria-hidden="true">
          <path d="M5 1V23" stroke="#F1F5F9" strokeWidth="1" />
          <path d="M2 4L5 1L8 4" stroke="#3B82F6" strokeWidth="1" />
          <path d="M2 20L5 23L8 20" stroke="#3B82F6" strokeWidth="1" />
        </svg>
        <span className="font-mono text-[7px] tracking-[0.18em] text-[#F1F5F9] uppercase">
          Click &amp; Inspect
        </span>
      </div>

      {/* Subtle Cobalt studio aura behind Stage 01 hero */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: stage01Env.opacity,
          background:
            "radial-gradient(circle at 50% 42%, rgba(59, 130, 246, 0.12) 0%, rgba(12, 17, 26, 0) 60%)",
        }}
      />

      {/* ── STAGE 01: Heroic Establishing Layout (Clear of bottom baseline bar) ── */}
      <div
        className="absolute inset-0 z-20 flex flex-col justify-between px-6 sm:px-12 lg:px-20 pt-24 pb-24"
        style={{
          opacity: stage01Env.opacity,
          transform: `translate3d(0, ${stage01Env.translateY.toFixed(1)}px, 0)`,
          pointerEvents: stage01Env.opacity > 0.35 ? "auto" : "none",
          visibility: stage01Env.opacity < 0.01 ? "hidden" : "visible",
        }}
      >
        <div className="mx-auto w-full max-w-4xl text-center pt-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#94A3B8] mb-3">
            {stage01.eyebrow}
          </p>
          <h1 className="font-display text-[clamp(3.8rem,11vw,8.6rem)] font-bold tracking-[-0.045em] leading-[0.92] text-[#F1F5F9] select-none drop-shadow-[0_4px_24px_rgba(12,17,26,0.85)]">
            {stage01.title}
          </h1>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
            Developed by an STI Teacher · For STI Faculty &amp; Students
          </p>
        </div>

        <div className="flex-1" aria-hidden="true" />

        <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-5 md:grid-cols-12 items-end">
          <div className="md:col-span-5 flex items-stretch gap-3.5">
            <span className="w-[2px] bg-[#3B82F6] shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onJumpToStep(1)}
              className="group flex flex-col justify-center gap-1 text-left cursor-pointer"
            >
              <span className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#F1F5F9] flex items-center gap-1.5">
                Scroll Down
                <ArrowDown className="h-3.5 w-3.5 text-[#3B82F6] transition-transform group-hover:translate-y-0.5" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#94A3B8]">
                To Explore Evalo
              </span>
            </button>
          </div>

          <div className="md:col-span-7 md:text-right space-y-3.5">
            <p className="font-sans text-sm leading-relaxed text-[#CBD5E1] max-w-md md:ml-auto">
              {stage01.tagline}
            </p>
            <div className="flex flex-wrap items-center md:justify-end gap-3">
              <Link
                href={isLoggedIn ? dashboardHref : "/login"}
                className="inline-flex items-center gap-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
              >
                <MicrosoftLogo className="h-3.5 w-3.5" />
                <span>{isLoggedIn ? "Open Dashboard" : "Continue with Microsoft"}</span>
              </Link>
              <button
                type="button"
                onClick={() => onScrollToSection("#showcase")}
                className="inline-flex items-center gap-1.5 border border-white/20 hover:border-[#3B82F6] bg-[#0C111A]/75 text-[#F1F5F9] px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
              >
                <span>Live Showcase</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── STAGES 02–08: Unboxed Floating Architectural Typography (Viewport Left Wide Open) ── */}
      {BUILD_STAGES.slice(1).map((stage, idx) => {
        const isLast = idx === BUILD_STAGES.length - 2;
        const { opacity, translateY } = getExclusiveStageEnvelope(
          progress,
          stage.scrollRange[0],
          stage.scrollRange[1],
          false,
          isLast
        );
        const reveal = computeStageLocalReveal(progress, stage);
        const isRight = stage.align === "right";
        const contentOpacity = opacity * (0.25 + reveal * 0.75);
        const contentShift = (1 - reveal) * 10;

        return (
          <div
            key={stage.anchor}
            className="absolute inset-0 z-20 flex items-end px-6 sm:px-12 lg:px-24 pb-24 lg:pb-24 pointer-events-none"
            style={{
              opacity: contentOpacity,
              transform: `translate3d(0, ${(translateY + contentShift).toFixed(1)}px, 0)`,
              visibility: opacity < 0.01 ? "hidden" : "visible",
            }}
          >
            {/* Soft borderless edge scrim guaranteeing crisp legibility regardless of 3D tilt */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isRight
                  ? "radial-gradient(ellipse 58% 54% at 88% 88%, rgba(12,17,26,0.88) 0%, rgba(12,17,26,0) 72%)"
                  : "radial-gradient(ellipse 58% 54% at 12% 88%, rgba(12,17,26,0.88) 0%, rgba(12,17,26,0) 72%)",
              }}
            />
            <div className="relative z-10 mx-auto w-full max-w-6xl flex flex-col">
              <div
                className={`max-w-md space-y-3 ${
                  isRight ? "ml-auto text-right items-end" : "mr-auto text-left items-start"
                } flex flex-col`}
              >
                <p className="font-mono text-[10.5px] uppercase tracking-[0.26em] text-[#3B82F6]">
                  {stage.eyebrow}
                </p>

                <h2 className="font-display text-[clamp(2.2rem,4.6vw,4rem)] font-bold tracking-[-0.036em] leading-[1.02] text-[#F1F5F9]">
                  {stage.title}
                </h2>

                <p className="font-sans text-sm leading-relaxed text-[#CBD5E1] max-w-sm">
                  {stage.tagline}
                </p>

                <div className="h-px w-full bg-white/[0.12] my-0.5" aria-hidden="true" />

                <div
                  className={`flex flex-wrap items-center gap-3.5 ${
                    isRight ? "justify-end" : "justify-start"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openInspect(stage)}
                    className={`inline-flex items-center gap-2 border border-white/25 hover:border-[#3B82F6] bg-[#0C111A]/75 backdrop-blur-sm px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F1F5F9] hover:text-[#3B82F6] transition-colors cursor-pointer ${
                      opacity > 0.35 ? "pointer-events-auto" : "pointer-events-none"
                    }`}
                  >
                    <span>Inspect Module</span>
                    <Plus className="h-3 w-3 text-[#3B82F6]" />
                  </button>
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#64748B]">
                    {stage.specLine}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* ── Left Hairline Index Rail (01 / 08) & Discrete Step Jump Buttons (Desktop) ── */}
      <nav
        aria-label="Showcase stages"
        className="hidden lg:flex absolute left-5 top-1/2 -translate-y-1/2 z-30 flex-col items-start gap-2.5 pointer-events-auto"
      >
        <div className="font-mono text-[10px] tracking-[0.22em] text-[#94A3B8]">
          <span className="text-[#3B82F6] font-semibold">{activeStage.code}</span>
          <span className="text-[#475569]"> / {totalCode}</span>
        </div>

        <div className="relative flex flex-col gap-2.5 py-1 pl-2">
          <div
            aria-hidden="true"
            className="absolute left-[11px] top-1 bottom-1 w-px bg-[#1E293B]"
          />
          <div
            aria-hidden="true"
            className="absolute left-[11px] top-1 w-px bg-[#3B82F6] transition-[height] duration-150"
            style={{ height: `${clamp(progress, 0, 1) * 100}%` }}
          />

          {BUILD_STAGES.map((stage, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={stage.anchor}
                type="button"
                onClick={() => onJumpToStep(stage.index)}
                className="group relative flex items-center gap-2.5 text-left cursor-pointer"
                aria-current={isActive ? "step" : undefined}
                aria-label={`Jump to step ${stage.code}: ${stage.railLabel}`}
              >
                <span
                  className={`relative z-10 h-2 w-2 border transition-colors ${
                    isActive
                      ? "border-[#3B82F6] bg-[#3B82F6]"
                      : "border-[#1E293B] bg-[#0C111A] group-hover:border-[#94A3B8]"
                  }`}
                />
                <span
                  className={`font-mono text-[9px] tracking-[0.18em] transition-colors ${
                    isActive
                      ? "text-[#F1F5F9] font-medium"
                      : "text-[#475569]/75 group-hover:text-[#CBD5E1]"
                  }`}
                >
                  {stage.railLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ── Compact Mobile/Tablet Step Selector ── */}
      <div className="lg:hidden absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 border border-[#1E293B] bg-[#0C111A]/85 backdrop-blur-md px-2 py-1.5 pointer-events-auto">
        {BUILD_STAGES.map((stage, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={stage.anchor}
              type="button"
              onClick={() => onJumpToStep(stage.index)}
              aria-current={isActive ? "step" : undefined}
              className={`px-1.5 py-0.5 font-mono text-[10px] tracking-[0.12em] transition-colors cursor-pointer ${
                isActive ? "bg-[#3B82F6] text-white" : "text-[#64748B] hover:text-[#F1F5F9]"
              }`}
            >
              {stage.code}
            </button>
          );
        })}
      </div>

      {/* ── Full-Screen Architectural Click-to-Inspect Drawer ── */}
      <AnimatePresence>
        {inspectedStage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={() => setInspectedStage(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${inspectedStage.title} details`}
            className="fixed inset-0 z-[65] bg-[#0B0F17]/96 backdrop-blur-xl text-[#F3F4F6] flex flex-col justify-between p-6 sm:p-12 lg:p-16 overflow-y-auto pointer-events-auto"
          >
            {/* Subtle blueprint grid overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 opacity-25"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)",
                backgroundSize: "64px 64px",
              }}
            />

            <div
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 mx-auto w-full max-w-6xl flex flex-col gap-10 my-auto"
            >
              {/* Header row */}
              <div className="flex items-start justify-between gap-6">
                <div className="space-y-2.5 max-w-3xl">
                  <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#60A5FA]">
                    {inspectedStage.eyebrow}
                  </p>
                  <h3 className="font-display text-[clamp(2.2rem,5vw,4.25rem)] font-bold tracking-[-0.035em] leading-[1.02] text-[#F3F4F6]">
                    {inspectedStage.inspectHeading}
                  </h3>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div
                    aria-hidden="true"
                    className="hidden sm:flex h-16 w-16 rounded-full border border-white/20 items-center justify-center"
                  >
                    <svg width="10" height="24" viewBox="0 0 10 24" fill="none">
                      <path d="M5 1V23" stroke="#94A3B8" strokeWidth="1" />
                      <path d="M2 4L5 1L8 4" stroke="#60A5FA" strokeWidth="1" />
                      <path d="M2 20L5 23L8 20" stroke="#60A5FA" strokeWidth="1" />
                    </svg>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedStage(null)}
                    aria-label="Close inspect drawer"
                    className="flex h-11 w-11 items-center justify-center border border-[#334155] text-[#F3F4F6] hover:border-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <p className="font-sans text-base sm:text-lg leading-relaxed text-[#CBD5E1] max-w-3xl border-t border-[#1E293B] pt-6">
                {inspectedStage.inspectBody}
              </p>

              {/* 3-Column Architectural Feature / Spec Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {inspectedStage.inspectCards.map((card, i) => (
                  <motion.div
                    key={card.code}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06 * i, duration: 0.35 }}
                    className="border border-[#263040] bg-[#161B24]/92 p-6 space-y-4 hover:border-[#3B82F6] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-[#64748B] tracking-[0.2em]">{card.code}</span>
                      <span className="border border-[#3B82F6]/35 bg-[#3B82F6]/12 px-2 py-0.5 text-[#60A5FA] tracking-[0.08em]">
                        {card.metric}
                      </span>
                    </div>
                    <h4 className="font-display text-xl font-bold tracking-[-0.02em] text-[#F3F4F6]">
                      {card.title}
                    </h4>
                    <p className="font-sans text-sm leading-relaxed text-[#94A3B8]">
                      {card.detail}
                    </p>
                  </motion.div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E293B] pt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#64748B]">
                <span>{inspectedStage.specLine}</span>
                <span>Press Esc or click outside to return</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
