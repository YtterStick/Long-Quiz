"use client";

import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import {
  BUILD_STAGES,
  computeStageLocalReveal,
  getActiveStageIndex,
} from "./buildStages";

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

/**
 * Computes strictly non-overlapping opacity + translateY so AT MOST ONE callout
 * is visible at any normalized scroll progress (zero overlapping copy or CTA collision).
 */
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
    return { opacity: 0, translateY: progress < start ? 20 : -16 };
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
 * Evalo-branded StageHud driven directly by BUILD_STAGES.
 * Uses Evalo's own Plus Jakarta Sans + Inter + JetBrains Mono typography and
 * Midnight Slate (#0E1117) + Cobalt (#3B82F6 / #60A5FA) color tokens, with a
 * subtle clip-path & transform wipe synced to each stage's 3D white-to-color reveal.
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

  return (
    <div className="relative h-screen w-full overflow-hidden pointer-events-none">
      {/* Minimalist Hardware Loading Progress Gate */}
      <div
        aria-hidden={ready}
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0E1117] transition-opacity duration-500 ${
          ready ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"
        }`}
      >
        <div className="w-56 space-y-3">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em]">
            <span className="text-[#F3F4F6] font-medium">EVALO</span>
            <span className="text-[#60A5FA]">{Math.min(100, Math.round(loadProgress))}%</span>
          </div>
          <div className="h-[2px] w-full bg-[#263040] overflow-hidden">
            <div
              className="h-full bg-[#3B82F6] transition-[width] duration-200"
              style={{ width: `${Math.min(100, loadProgress)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Subtle Cobalt studio glow behind Stage 01 hero (zero purple/cyan gradients) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: stage01Env.opacity,
          background:
            "radial-gradient(circle at 50% 42%, rgba(59, 130, 246, 0.14) 0%, rgba(14, 17, 23, 0) 60%)",
        }}
      />

      {/* ── STAGE 01: Heroic Establishing Overlay (Focal center kept open & unobstructed) ── */}
      <div
        className="absolute inset-0 flex flex-col justify-between px-6 sm:px-12 lg:px-20 pt-20 pb-16"
        style={{
          opacity: stage01Env.opacity,
          transform: `translate3d(0, ${stage01Env.translateY.toFixed(1)}px, 0)`,
          pointerEvents: stage01Env.opacity > 0.35 ? "auto" : "none",
          visibility: stage01Env.opacity < 0.01 ? "hidden" : "visible",
        }}
      >
        <div className="mx-auto w-full max-w-5xl text-center pt-4 sm:pt-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#94A3B8] mb-2">
            Assessment Built For STI
          </p>
          <h1 className="font-display text-[clamp(3.8rem,12vw,9.5rem)] font-bold tracking-[-0.045em] leading-[0.92] text-[#F3F4F6] select-none">
            {stage01.title}
          </h1>
          <p className="mt-4 font-mono text-[11px] sm:text-xs uppercase tracking-[0.2em] text-[#60A5FA]">
            Developed by an STI Teacher · For STI Faculty &amp; Students
          </p>
        </div>

        {/* Open central macro window so CTAs never collide with the 3D hardware */}
        <div className="flex-1" aria-hidden="true" />

        <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-5 md:grid-cols-12 items-end">
          <div className="md:col-span-5 flex items-stretch gap-3.5">
            <span className="w-[2px] bg-[#3B82F6] shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onJumpToStep(1)}
              className="group flex flex-col justify-center gap-0.5 text-left cursor-pointer"
            >
              <span className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#F3F4F6] flex items-center gap-1.5">
                Scroll Down
                <ArrowDown className="h-3.5 w-3.5 text-[#60A5FA] transition-transform group-hover:translate-y-0.5" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#94A3B8]">
                Explore Evalo Step By Step
              </span>
            </button>
          </div>

          <div className="md:col-span-7 md:text-right space-y-3.5">
            <p className="font-sans text-sm sm:text-[15px] leading-relaxed text-[#CBD5E1] max-w-md md:ml-auto">
              {stage01.body}
            </p>
            <div className="flex flex-wrap items-center md:justify-end gap-3">
              <Link
                href={isLoggedIn ? dashboardHref : "/login"}
                className="inline-flex items-center gap-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
              >
                <MicrosoftLogo className="h-3.5 w-3.5" />
                <span>{isLoggedIn ? "Open Dashboard" : "Continue with Microsoft"}</span>
              </Link>
              <button
                type="button"
                onClick={() => onScrollToSection("#showcase")}
                className="inline-flex items-center gap-1.5 border border-[#37455C] hover:border-[#F3F4F6] bg-[#161B24]/80 text-[#F3F4F6] px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
              >
                <span>Live Showcase</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── STAGES 02–08: Strictly One Active Callout With Synced Reveal Wipe ── */}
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
        // Subtle UI clip-wipe synced directly with the 3D white-to-color reveal threshold
        const clipBottomPct = Math.max(0, (1 - reveal) * 18);
        const isRight = stage.align === "right";

        return (
          <div
            key={stage.anchor}
            className="absolute inset-0 flex items-end md:items-center px-6 sm:px-12 lg:px-24 pb-24 md:pb-0"
            style={{
              opacity,
              transform: `translate3d(0, ${translateY.toFixed(1)}px, 0)`,
              visibility: opacity < 0.01 ? "hidden" : "visible",
              pointerEvents: opacity > 0.35 ? "auto" : "none",
            }}
          >
            <div className="mx-auto w-full max-w-6xl grid grid-cols-1 md:grid-cols-12">
              {isRight && <div className="hidden md:block md:col-span-7" />}
              <div
                className="relative md:col-span-5 border border-[#263040] bg-[#161B24]/82 backdrop-blur-md px-6 py-5 space-y-3.5"
                style={{
                  clipPath: `inset(0 0 ${clipBottomPct.toFixed(1)}% 0)`,
                }}
              >
                {/* Left Cobalt reveal progress accent bar synced to 3D reveal uniform */}
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-[2px] bg-[#263040]"
                />
                <span
                  aria-hidden="true"
                  className="absolute left-0 bottom-0 w-[2px] bg-[#3B82F6] transition-[height] duration-100"
                  style={{ height: `${Math.round(reveal * 100)}%` }}
                />

                <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.2em]">
                  <span className="text-[#60A5FA] font-medium">
                    {stage.code} — {stage.railLabel}
                  </span>
                  <span className="text-[#64748B]">
                    {reveal >= 0.95 ? "LOCKED" : `${Math.round(reveal * 100)}%`}
                  </span>
                </div>

                <h2 className="font-display text-[clamp(1.5rem,2.8vw,2.35rem)] font-bold tracking-[-0.03em] leading-[1.08] text-[#F3F4F6]">
                  {stage.title}
                </h2>

                <p className="font-sans text-sm leading-relaxed text-[#CBD5E1]">
                  {stage.body}
                </p>

                {stage.highlights.length > 0 && (
                  <ul className="space-y-1.5 pt-0.5 font-sans text-xs text-[#94A3B8]">
                    {stage.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="font-mono text-[#60A5FA] shrink-0">/</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="border-t border-[#263040] pt-3 font-mono text-[10px] tracking-[0.14em] text-[#94A3B8]">
                  {stage.specLine}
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
        <div className="font-mono text-[10px] tracking-[0.22em] text-[#CBD5E1]">
          <span className="text-[#60A5FA] font-semibold">{activeStage.code}</span>
          <span className="text-[#64748B]"> / {totalCode}</span>
        </div>

        <div className="relative flex flex-col gap-2.5 py-1 pl-2">
          <div
            aria-hidden="true"
            className="absolute left-[11px] top-1 bottom-1 w-px bg-[#263040]"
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
                      ? "border-[#60A5FA] bg-[#3B82F6]"
                      : "border-[#37455C] bg-[#0E1117] group-hover:border-[#F3F4F6]"
                  }`}
                />
                <span
                  className={`font-mono text-[9px] tracking-[0.18em] transition-colors ${
                    isActive ? "text-[#F3F4F6]" : "text-[#64748B] group-hover:text-[#CBD5E1]"
                  }`}
                >
                  {stage.railLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ── Compact Mobile/Tablet Step Selector (Reduced-Motion & Touch Friendly) ── */}
      <div className="lg:hidden absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 border border-[#263040] bg-[#161B24]/85 backdrop-blur-md px-2 py-1.5 pointer-events-auto">
        {BUILD_STAGES.map((stage, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={stage.anchor}
              type="button"
              onClick={() => onJumpToStep(stage.index)}
              aria-current={isActive ? "step" : undefined}
              className={`px-1.5 py-0.5 font-mono text-[10px] tracking-[0.12em] transition-colors cursor-pointer ${
                isActive ? "bg-[#2563EB] text-white" : "text-[#94A3B8] hover:text-[#F3F4F6]"
              }`}
            >
              {stage.code}
            </button>
          );
        })}
      </div>
    </div>
  );
}
