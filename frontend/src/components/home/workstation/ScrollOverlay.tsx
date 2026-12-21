"use client";

import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import {
  REDUCED_MOTION_KEYFRAMES,
  SCROLL_CHAPTERS,
  getActiveStageIndex,
} from "./scrollConfig";

interface ScrollOverlayProps {
  /** Normalized scroll progress [0..1] through the pinned 3D stage */
  progress: number;
  /** Jumps smoothly (or immediately under reduced-motion) to a chapter's progress */
  onJumpToStage: (stageProgress: number) => void;
  isLoggedIn: boolean;
  dashboardHref: string;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Computes clean cross-fade opacity + vertical offset for a chapter range
 * so Evalo copy glides in and out strictly in sync with each 3D camera angle.
 */
function getChapterMotion(
  progress: number,
  start: number,
  end: number,
  isFirst: boolean,
  isLast: boolean
) {
  const fadeInSpan = 0.028;
  const fadeOutSpan = 0.028;

  const enter = isFirst ? 1 : clamp((progress - (start - 0.008)) / fadeInSpan, 0, 1);
  const exit = isLast ? 1 : clamp((end + 0.008 - progress) / fadeOutSpan, 0, 1);
  const opacity = Math.min(enter, exit);

  let translateY = 0;
  if (!isFirst && progress < start + fadeInSpan) {
    translateY = (1 - enter) * 24;
  } else if (!isLast && progress > end - fadeOutSpan) {
    translateY = -(1 - exit) * 20;
  }

  return { opacity, translateY };
}

/**
 * Minimal high-contrast floating edge overlays explaining Evalo across 8 scrollable
 * 3D camera chapters, paired with a hairline progress rail & clickable stage counter.
 */
export function ScrollOverlay({
  progress,
  onJumpToStage,
  isLoggedIn,
  dashboardHref,
}: ScrollOverlayProps) {
  const totalChapters = SCROLL_CHAPTERS.length;
  const totalCode = String(totalChapters).padStart(2, "0");
  const activeIdx = getActiveStageIndex(progress);
  const activeChapter = SCROLL_CHAPTERS[activeIdx];
  const stage01 = SCROLL_CHAPTERS[0];
  const stage01Motion = getChapterMotion(progress, stage01.range[0], stage01.range[1], true, false);

  return (
    <div className="relative h-screen w-full overflow-hidden pointer-events-none">
      {/* Subtle crimson architectural radial aura behind Stage 01 hero */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: stage01Motion.opacity,
          background:
            "radial-gradient(circle at 50% 44%, rgba(229, 37, 33, 0.16) 0%, rgba(13, 12, 14, 0) 62%)",
        }}
      />

      {/* ── STAGE 01: Heroic Centered Establishing Overlay ── */}
      <div
        className="absolute inset-0 flex flex-col justify-between px-6 sm:px-12 lg:px-20 pt-24 pb-20"
        style={{
          opacity: stage01Motion.opacity,
          transform: `translate3d(0, ${stage01Motion.translateY.toFixed(1)}px, 0)`,
          pointerEvents: stage01Motion.opacity > 0.35 ? "auto" : "none",
          visibility: stage01Motion.opacity < 0.01 ? "hidden" : "visible",
        }}
      >
        <div className="h-2" />

        <div className="mx-auto w-full max-w-5xl text-center my-auto">
          <p className="font-condensed text-xs sm:text-sm uppercase tracking-[0.28em] text-[#A8A8A8] md:text-right md:pr-[16%] mb-2">
            {stage01.eyebrow}
          </p>
          <h1 className="font-sans text-[clamp(4.4rem,14vw,11.5rem)] font-medium tracking-[-0.045em] leading-[0.92] text-[#F2F2F2] mix-blend-difference select-none">
            {stage01.title}
          </h1>
          <p className="mt-5 font-condensed text-xs sm:text-sm uppercase tracking-[0.24em] text-[#E52521]">
            Developed by an STI Teacher · For STI Faculty &amp; Students
          </p>
        </div>

        <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-6 md:grid-cols-12 items-end">
          <div className="md:col-span-6 flex items-stretch gap-4">
            <span className="w-[2px] bg-[#E52521] shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onJumpToStage(REDUCED_MOTION_KEYFRAMES.stage02.progress)}
              className="group flex flex-col justify-center gap-0.5 text-left font-condensed text-xs uppercase tracking-[0.2em] cursor-pointer"
            >
              <span className="text-[#F2F2F2] font-bold flex items-center gap-1.5">
                Scroll Down
                <ArrowDown className="h-3.5 w-3.5 text-[#E52521] transition-transform group-hover:translate-y-0.5" />
              </span>
              <span className="text-[#9A9A9A]">To Explore Evalo</span>
            </button>
          </div>

          <div className="md:col-span-6 md:text-right space-y-4">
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
      </div>

      {/* ── STAGES 02–08: Minimal Floating Edge Overlays Explaining Evalo ── */}
      {SCROLL_CHAPTERS.slice(1).map((chapter, idx) => {
        const isLast = idx === SCROLL_CHAPTERS.length - 2;
        const { opacity, translateY } = getChapterMotion(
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
              <div className="md:col-span-5 border-l-2 border-[#E52521] bg-[#0B0B0D]/72 backdrop-blur-sm px-6 py-5 space-y-3.5">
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

      {/* ── Hairline Scroll Progress Rail & Stage Counter (Desktop) ── */}
      <div className="hidden lg:flex absolute left-5 top-1/2 -translate-y-1/2 z-30 flex-col items-start gap-2.5 pointer-events-auto">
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
                onClick={() => onJumpToStage(REDUCED_MOTION_KEYFRAMES[chapter.id].progress)}
                className="group relative flex items-center gap-2.5 text-left cursor-pointer"
                aria-label={`Jump to chapter ${chapter.code}: ${chapter.stageLabel}`}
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
      </div>

      {/* ── Compact Mobile/Tablet Stage Selector (Reduced-Motion & Touch Friendly) ── */}
      <div className="lg:hidden absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 border border-white/15 bg-[#0B0B0D]/80 backdrop-blur-md px-2 py-1.5 pointer-events-auto">
        {SCROLL_CHAPTERS.map((chapter, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onJumpToStage(REDUCED_MOTION_KEYFRAMES[chapter.id].progress)}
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
