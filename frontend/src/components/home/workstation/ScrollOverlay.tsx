"use client";

import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import { SCROLL_CHAPTERS, getActiveStageIndex } from "./scrollConfig";

interface ScrollOverlayProps {
  /** Normalized scroll progress [0..1] through the pinned 3D stage */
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
 * is visible at any scroll progress value (zero overlapping text or CTA collision).
 */
function getExclusiveChapterMotion(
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

  const fadeIn = isFirst ? 1 : clamp(local / 0.18, 0, 1);
  const fadeOut = isLast ? 1 : clamp((1 - local) / 0.18, 0, 1);
  const opacity = Math.min(fadeIn, fadeOut);

  let translateY = 0;
  if (!isFirst && local < 0.18) {
    translateY = (1 - fadeIn) * 20;
  } else if (!isLast && local > 0.82) {
    translateY = -(1 - fadeOut) * 16;
  }

  return { opacity, translateY };
}

/**
 * Minimal high-contrast floating edge overlays explaining Evalo across 8 discrete chapters,
 * with a loading progress gate, left hairline index rail (01 / 08), and strict single-callout sync.
 */
export function ScrollOverlay({
  progress,
  onJumpToStep,
  onScrollToSection,
  loadProgress,
  isLoggedIn,
  dashboardHref,
}: ScrollOverlayProps) {
  const totalChapters = SCROLL_CHAPTERS.length;
  const totalCode = String(totalChapters).padStart(2, "0");
  const activeIdx = getActiveStageIndex(progress);
  const activeChapter = SCROLL_CHAPTERS[activeIdx];
  const stage01 = SCROLL_CHAPTERS[0];
  const stage01Motion = getExclusiveChapterMotion(
    progress,
    stage01.range[0],
    stage01.range[1],
    true,
    false
  );
  const ready = loadProgress >= 100;

  return (
    <div className="relative h-screen w-full overflow-hidden pointer-events-none">
      {/* Minimalist Hardware Loading Progress Gate */}
      <div
        aria-hidden={ready}
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0B0D] transition-opacity duration-500 ${
          ready ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"
        }`}
      >
        <div className="w-56 space-y-3">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.24em]">
            <span className="text-[#F2F2F2]">EVALO</span>
            <span className="text-[#E52521]">{Math.min(100, Math.round(loadProgress))}%</span>
          </div>
          <div className="h-[2px] w-full bg-white/12 overflow-hidden">
            <div
              className="h-full bg-[#E52521] transition-[width] duration-200"
              style={{ width: `${Math.min(100, loadProgress)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Subtle crimson architectural radial aura behind Stage 01 hero */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: stage01Motion.opacity,
          background:
            "radial-gradient(circle at 50% 42%, rgba(229, 37, 33, 0.15) 0%, rgba(11, 11, 13, 0) 60%)",
        }}
      />

      {/* ── STAGE 01: Heroic Establishing Overlay (CTAs pinned cleanly to lower edges) ── */}
      <div
        className="absolute inset-0 flex flex-col justify-between px-6 sm:px-12 lg:px-20 pt-20 pb-16"
        style={{
          opacity: stage01Motion.opacity,
          transform: `translate3d(0, ${stage01Motion.translateY.toFixed(1)}px, 0)`,
          pointerEvents: stage01Motion.opacity > 0.35 ? "auto" : "none",
          visibility: stage01Motion.opacity < 0.01 ? "hidden" : "visible",
        }}
      >
        <div className="mx-auto w-full max-w-5xl text-center pt-4 sm:pt-8">
          <p className="font-condensed text-xs sm:text-sm uppercase tracking-[0.28em] text-[#A8A8A8] md:text-right md:pr-[16%] mb-1.5">
            {stage01.eyebrow}
          </p>
          <h1 className="font-sans text-[clamp(4rem,13vw,10.5rem)] font-medium tracking-[-0.045em] leading-[0.9] text-[#F2F2F2] mix-blend-difference select-none">
            {stage01.title}
          </h1>
          <p className="mt-4 font-condensed text-xs sm:text-sm uppercase tracking-[0.24em] text-[#E52521]">
            Developed by an STI Teacher · For STI Faculty &amp; Students
          </p>
        </div>

        {/* Center viewport intentionally left open so the 3D focal point never collides with UI */}
        <div className="flex-1" aria-hidden="true" />

        <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-5 md:grid-cols-12 items-end">
          <div className="md:col-span-5 flex items-stretch gap-4">
            <span className="w-[2px] bg-[#E52521] shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onJumpToStep(1)}
              className="group flex flex-col justify-center gap-0.5 text-left font-condensed text-xs uppercase tracking-[0.2em] cursor-pointer"
            >
              <span className="text-[#F2F2F2] font-bold flex items-center gap-1.5">
                Scroll Down
                <ArrowDown className="h-3.5 w-3.5 text-[#E52521] transition-transform group-hover:translate-y-0.5" />
              </span>
              <span className="text-[#9A9A9A]">To Explore Evalo</span>
            </button>
          </div>

          <div className="md:col-span-7 md:text-right space-y-3.5">
            <p className="font-condensed text-sm sm:text-base leading-snug text-[#D4D4D4] max-w-md md:ml-auto">
              {stage01.body}
            </p>
            <div className="flex flex-wrap items-center md:justify-end gap-3">
              <Link
                href={isLoggedIn ? dashboardHref : "/login"}
                className="inline-flex items-center gap-2.5 bg-[#E52521] hover:bg-[#c91e1a] text-white px-5 py-2.5 font-condensed text-xs font-bold uppercase tracking-[0.18em] transition-colors"
              >
                <MicrosoftLogo className="h-3.5 w-3.5" />
                <span>{isLoggedIn ? "Open Dashboard" : "Continue with Microsoft"}</span>
              </Link>
              <button
                type="button"
                onClick={() => onScrollToSection("#showcase")}
                className="inline-flex items-center gap-1.5 border border-white/25 hover:border-[#F2F2F2] bg-[#0B0B0D]/60 text-[#F2F2F2] px-5 py-2.5 font-condensed text-xs font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer"
              >
                <span>Live Showcase</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── STAGES 02–08: Strictly One Active Floating Edge Callout Per Band ── */}
      {SCROLL_CHAPTERS.slice(1).map((chapter, idx) => {
        const isLast = idx === SCROLL_CHAPTERS.length - 2;
        const { opacity, translateY } = getExclusiveChapterMotion(
          progress,
          chapter.range[0],
          chapter.range[1],
          false,
          isLast
        );
        const isRight = chapter.align === "right";

        return (
          <div
            key={chapter.id}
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
              <div className="md:col-span-5 border-l-2 border-[#E52521] bg-[#0B0B0D]/74 backdrop-blur-sm px-6 py-5 space-y-3.5">
                <p className="font-condensed text-[11px] font-bold uppercase tracking-[0.26em] text-[#E52521]">
                  {chapter.eyebrow}
                </p>
                <h2 className="font-sans text-[clamp(1.65rem,3.1vw,2.65rem)] font-medium tracking-[-0.03em] leading-[1.06] text-[#F2F2F2]">
                  {chapter.title}
                </h2>
                <p className="font-condensed text-sm sm:text-base leading-relaxed text-[#C8C8C8]">
                  {chapter.body}
                </p>

                {chapter.highlights.length > 0 && (
                  <ul className="space-y-1.5 pt-0.5 font-condensed text-xs sm:text-sm text-[#A8A8A8]">
                    {chapter.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-[#E52521] shrink-0">_</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="grid grid-cols-2 gap-4 border-t border-white/15 pt-3.5 font-mono text-[11px]">
                  {chapter.specs.map(([label, val]) => (
                    <div key={label}>
                      <p className="text-white/45 tracking-[0.14em]">{label}</p>
                      <p className="text-[#F2F2F2] mt-0.5">{val}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* ── Left Hairline Index Rail (01 / 08) & Discrete Step Jump Buttons (Desktop) ── */}
      <nav
        aria-label="Showcase chapters"
        className="hidden lg:flex absolute left-5 top-1/2 -translate-y-1/2 z-30 flex-col items-start gap-2.5 pointer-events-auto"
      >
        <div className="font-mono text-[10px] tracking-[0.22em] text-white/75">
          <span className="text-[#E52521] font-semibold">{activeChapter.code}</span>
          <span className="text-white/35"> / {totalCode}</span>
        </div>

        <div className="relative flex flex-col gap-2.5 py-1 pl-2">
          <div
            aria-hidden="true"
            className="absolute left-[11px] top-1 bottom-1 w-px bg-white/15"
          />
          <div
            aria-hidden="true"
            className="absolute left-[11px] top-1 w-px bg-[#E52521] transition-[height] duration-150"
            style={{ height: `${clamp(progress, 0, 1) * 100}%` }}
          />

          {SCROLL_CHAPTERS.map((chapter, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onJumpToStep(chapter.index)}
                className="group relative flex items-center gap-2.5 text-left cursor-pointer"
                aria-current={isActive ? "step" : undefined}
                aria-label={`Jump to step ${chapter.code}: ${chapter.stageLabel}`}
              >
                <span
                  className={`relative z-10 h-2 w-2 border transition-colors ${
                    isActive
                      ? "border-[#E52521] bg-[#E52521]"
                      : "border-white/35 bg-[#0B0B0D] group-hover:border-white"
                  }`}
                />
                <span
                  className={`font-mono text-[9px] tracking-[0.2em] transition-colors ${
                    isActive ? "text-[#F2F2F2]" : "text-white/35 group-hover:text-white/75"
                  }`}
                >
                  {chapter.stageLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ── Compact Mobile/Tablet Step Selector (Reduced-Motion & Touch Friendly) ── */}
      <div className="lg:hidden absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 border border-white/15 bg-[#0B0B0D]/80 backdrop-blur-md px-2 py-1.5 pointer-events-auto">
        {SCROLL_CHAPTERS.map((chapter, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onJumpToStep(chapter.index)}
              aria-current={isActive ? "step" : undefined}
              className={`px-1.5 py-0.5 font-mono text-[10px] tracking-[0.12em] transition-colors cursor-pointer ${
                isActive ? "bg-[#E52521] text-white" : "text-white/55 hover:text-white"
              }`}
            >
              {chapter.code}
            </button>
          );
        })}
      </div>
    </div>
  );
}
