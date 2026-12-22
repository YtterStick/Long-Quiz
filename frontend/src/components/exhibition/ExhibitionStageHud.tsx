"use client";

import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, Plus } from "lucide-react";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import { useAuth } from "@/lib/auth-context";
import {
  VIEW_CHAPTERS,
  computeChapterLocalReveal,
  getActiveChapterIndex,
  type ArtifactViewId,
} from "./exhibitionManifest";
import { AudioEngine } from "./AudioEngine";
import { useExhibition } from "./CanvasLayout";

interface ExhibitionStageHudProps {
  view: ArtifactViewId;
  /** Optional anchor scrolled to by View 01's secondary hero CTA */
  secondaryCtaSelector?: string;
  secondaryCtaLabel?: string;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function getExclusiveEnvelope(
  progress: number,
  start: number,
  end: number,
  isFirst: boolean,
  isLast: boolean
) {
  const inRange = isLast
    ? progress >= start && progress <= end + 0.001
    : progress >= start && progress < end;

  if (!inRange) return { opacity: 0, translateY: progress < start ? 20 : -16 };

  const span = Math.max(0.001, end - start);
  const local = clamp((progress - start) / span, 0, 1);
  const fadeIn = isFirst ? 1 : clamp(local / 0.16, 0, 1);
  const fadeOut = isLast ? 1 : clamp((1 - local) / 0.16, 0, 1);
  const opacity = Math.min(fadeIn, fadeOut);

  let translateY = 0;
  if (!isFirst && local < 0.16) translateY = (1 - fadeIn) * 18;
  else if (!isLast && local > 0.84) translateY = -(1 - fadeOut) * 14;

  return { opacity, translateY };
}

/**
 * Unified floating chapter HUD for all 4 exhibition views.
 * - Enforces one dominant Evalo Cobalt accent (#3B82F6) & zero baseline-cutting rules.
 * - Provides left hairline index rail (`01 / 08` or `01 / 04`), mobile step bar,
 *   central z-10 click-to-inspect hotspot zone, and clean unboxed typography.
 */
export function ExhibitionStageHud({
  view,
  secondaryCtaSelector = "#showcase",
  secondaryCtaLabel = "Live Showcase",
}: ExhibitionStageHudProps) {
  const { uiProgress, jumpToStep, scrollToSection, setReticleActive, openInspectModal } = useExhibition();
  const { user, loading } = useAuth();

  const chapters = VIEW_CHAPTERS[view];
  const totalCode = String(chapters.length).padStart(2, "0");
  const activeIdx = getActiveChapterIndex(view, uiProgress);
  const activeChapter = chapters[activeIdx];
  const isHeroView = view === "intro";

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  return (
    <div className="relative h-screen w-full overflow-hidden pointer-events-none">
      {/* Subtle Edge Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5]"
        style={{
          background:
            "radial-gradient(ellipse 78% 72% at 50% 48%, rgba(12,17,26,0) 42%, rgba(8,11,17,0.58) 100%)",
        }}
      />

      {/* Central 3D Click-to-Inspect Hotspot Zone (strictly behind HUD controls at z-10) */}
      {(!isHeroView || activeIdx > 0) && (
        <button
          type="button"
          aria-label={`Inspect ${activeChapter.title}`}
          onClick={() => openInspectModal(activeChapter)}
          onMouseEnter={() => {
            AudioEngine.playHoverDetent();
            setReticleActive(true);
          }}
          onMouseLeave={() => setReticleActive(false)}
          className="hidden lg:block absolute inset-x-[15%] inset-y-[16%] z-10 pointer-events-auto cursor-none bg-transparent border-0"
        />
      )}

      {/* Chapters Overlay */}
      {chapters.map((chapter, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === chapters.length - 1;
        const env = getExclusiveEnvelope(
          uiProgress,
          chapter.scrollRange[0],
          chapter.scrollRange[1],
          isFirst,
          isLast
        );

        // Centered Hero Chapter (View 01, Stage 01 only)
        if (isHeroView && isFirst) {
          return (
            <div
              key={chapter.anchor}
              className="absolute inset-0 z-20 flex flex-col justify-between px-6 sm:px-12 lg:px-20 pt-24 pb-24"
              style={{
                opacity: env.opacity,
                transform: `translate3d(0, ${env.translateY.toFixed(1)}px, 0)`,
                pointerEvents: env.opacity > 0.35 ? "auto" : "none",
                visibility: env.opacity < 0.01 ? "hidden" : "visible",
              }}
            >
              {/* Subtle dark gradient vignettes behind hero title/subtitle and bottom description for crisp contrast */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(ellipse 52% 28% at 50% 18%, rgba(8,11,17,0.72) 0%, rgba(8,11,17,0) 76%), linear-gradient(to top, rgba(8,11,17,0.88) 0%, rgba(8,11,17,0.48) 22%, rgba(8,11,17,0) 46%)",
                }}
              />
              <div className="relative z-10 mx-auto w-full max-w-4xl text-center pt-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#94A3B8] mb-3">
                  {chapter.eyebrow}
                </p>
                <h1 className="font-display text-[clamp(3.8rem,11vw,8.6rem)] font-bold tracking-[-0.045em] leading-[0.92] text-[#F1F5F9] select-none drop-shadow-[0_4px_24px_rgba(8,11,17,0.92)]">
                  {chapter.title}
                </h1>
                <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.22em] text-[#60A5FA] drop-shadow-[0_2px_10px_rgba(8,11,17,0.95)]">
                  Developed by an STI Teacher · For STI Faculty &amp; Students
                </p>
              </div>

              <div className="flex-1" aria-hidden="true" />

              <div className="relative z-10 mx-auto w-full max-w-6xl grid grid-cols-1 gap-5 md:grid-cols-12 items-end">
                <div className="md:col-span-5 flex items-stretch gap-3.5">
                  <span className="w-[2px] bg-[#3B82F6] shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onMouseEnter={() => AudioEngine.playHoverDetent()}
                    onClick={() => jumpToStep(1)}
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
                    {chapter.tagline}
                  </p>
                  <div className="flex flex-wrap items-center md:justify-end gap-3">
                    <Link
                      href={!loading && user ? dashboardHref : "/login"}
                      onMouseEnter={() => AudioEngine.playHoverDetent()}
                      className="inline-flex items-center gap-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
                    >
                      <MicrosoftLogo className="h-3.5 w-3.5" />
                      <span>{!loading && user ? "Open Dashboard" : "Continue with Microsoft"}</span>
                    </Link>
                    <button
                      type="button"
                      onMouseEnter={() => AudioEngine.playHoverDetent()}
                      onClick={() => scrollToSection(secondaryCtaSelector)}
                      className="inline-flex items-center gap-1.5 border border-white/20 hover:border-[#3B82F6] bg-[#0C111A]/75 text-[#F1F5F9] px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
                    >
                      <span>{secondaryCtaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        // Floating Unboxed Architectural Chapter Typography synced to active 3D accent color
        const reveal = computeChapterLocalReveal(uiProgress, chapter);
        const isRight = chapter.align === "right";
        const contentOpacity = env.opacity;
        const contentShift = (1 - reveal) * 8;
        const accent = chapter.accentHex;

        return (
          <div
            key={chapter.anchor}
            className="absolute inset-0 z-20 flex items-end px-6 sm:px-12 lg:px-24 pb-24 lg:pb-24 pointer-events-none"
            style={{
              opacity: contentOpacity,
              transform: `translate3d(0, ${(env.translateY + contentShift).toFixed(1)}px, 0)`,
              visibility: env.opacity < 0.01 ? "hidden" : "visible",
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isRight
                  ? "radial-gradient(ellipse 62% 56% at 88% 88%, rgba(8,11,17,0.92) 0%, rgba(8,11,17,0) 74%)"
                  : "radial-gradient(ellipse 62% 56% at 12% 88%, rgba(8,11,17,0.92) 0%, rgba(8,11,17,0) 74%)",
              }}
            />
            <div className="relative z-10 mx-auto w-full max-w-6xl flex flex-col">
              <div
                className={`max-w-lg space-y-3 ${
                  isRight ? "ml-auto text-right items-end" : "mr-auto text-left items-start"
                } flex flex-col`}
              >
                {/* Live Color-Coded Status Pill + Eyebrow */}
                <div className={`flex flex-wrap items-center gap-2.5 ${isRight ? "justify-end" : "justify-start"}`}>
                  <span
                    className="inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.18em] bg-[#0C111A]/80"
                    style={{ borderColor: `${accent}66`, color: accent }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full animate-pulse"
                      style={{ backgroundColor: accent }}
                    />
                    {chapter.statusMetric}
                  </span>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-[#94A3B8]">
                    {chapter.eyebrow}
                  </p>
                </div>

                {isFirst ? (
                  <h1 className="font-display text-[clamp(2.1rem,4.4vw,3.7rem)] font-bold tracking-[-0.036em] leading-[1.04] text-[#f0f2f5] drop-shadow-[0_2px_18px_rgba(6,7,10,0.9)] hyphens-none text-balance">
                    {chapter.title}
                  </h1>
                ) : (
                  <h2 className="font-display text-[clamp(2rem,4.2vw,3.55rem)] font-bold tracking-[-0.036em] leading-[1.04] text-[#f0f2f5] drop-shadow-[0_2px_18px_rgba(6,7,10,0.9)] hyphens-none text-balance">
                    {chapter.title}
                  </h2>
                )}

                <p className="font-sans text-sm leading-relaxed text-[#CBD5E1] max-w-md">
                  {chapter.tagline}
                </p>

                {/* Staggered Feature Telemetry Chips */}
                <div className={`flex flex-wrap gap-2 ${isRight ? "justify-end" : "justify-start"}`}>
                  {chapter.chips.map((chip, chipIdx) => (
                    <span
                      key={chip}
                      className="border border-white/[0.14] bg-[#161B24]/78 backdrop-blur-xs px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-[#E2E8F0] transition-transform duration-300"
                      style={{
                        transform: `translateY(${((1 - reveal) * (6 + chipIdx * 5)).toFixed(1)}px)`,
                      }}
                    >
                      {chip}
                    </span>
                  ))}
                </div>

                {/* Reveal-Synced Semantic Accent Progress Rule */}
                <div className="h-px w-full bg-white/[0.12] overflow-hidden my-0.5" aria-hidden="true">
                  <div
                    className="h-full transition-[width] duration-150"
                    style={{
                      width: `${Math.round(reveal * 100)}%`,
                      backgroundColor: accent,
                    }}
                  />
                </div>

                <div
                  className={`flex flex-wrap items-center gap-3.5 ${
                    isRight ? "justify-end" : "justify-start"
                  }`}
                >
                  <button
                    type="button"
                    onMouseEnter={() => AudioEngine.playHoverDetent()}
                    onClick={() => openInspectModal(chapter)}
                    className={`inline-flex items-center gap-2 border bg-[#0C111A]/80 backdrop-blur-sm px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F1F5F9] transition-colors cursor-pointer ${
                      env.opacity > 0.35 ? "pointer-events-auto" : "pointer-events-none"
                    }`}
                    style={{ borderColor: `${accent}88` }}
                  >
                    <span>Inspect Module</span>
                    <Plus className="h-3 w-3" style={{ color: accent }} />
                  </button>
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#64748B]">
                    {chapter.specLine}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Left Hairline Index Rail (Desktop) */}
      <nav
        aria-label="Exhibition chapters"
        className="hidden lg:flex absolute left-5 top-1/2 -translate-y-1/2 z-30 flex-col items-start gap-2 pointer-events-auto"
      >
        <div className="font-mono text-[10px] tracking-[0.22em] text-[#94A3B8]">
          <span className="font-semibold" style={{ color: activeChapter.accentHex }}>
            {activeChapter.code}
          </span>
          <span className="text-[#475569]"> / {totalCode}</span>
        </div>

        <div className="relative flex flex-col gap-2 py-1 pl-2">
          <div aria-hidden="true" className="absolute left-[11px] top-1 bottom-1 w-px bg-[#1E293B]" />
          <div
            aria-hidden="true"
            className="absolute left-[11px] top-1 w-px transition-[height,background-color] duration-200"
            style={{
              height: `${clamp(uiProgress, 0, 1) * 100}%`,
              backgroundColor: activeChapter.accentHex,
            }}
          />
          {chapters.map((chapter, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={chapter.anchor}
                type="button"
                onMouseEnter={() => AudioEngine.playHoverDetent()}
                onClick={() => jumpToStep(chapter.index)}
                className="group relative flex items-center gap-2.5 text-left cursor-pointer"
                aria-current={isActive ? "step" : undefined}
                aria-label={`Jump to step ${chapter.code}: ${chapter.railLabel}`}
              >
                <span
                  className="relative z-10 h-2 w-2 border transition-colors"
                  style={
                    isActive
                      ? { borderColor: chapter.accentHex, backgroundColor: chapter.accentHex }
                      : { borderColor: "#334155", backgroundColor: "#0C111A" }
                  }
                />
                <span
                  className={`font-mono text-[8.5px] tracking-[0.18em] transition-colors ${
                    isActive
                      ? "text-[#F1F5F9] font-medium"
                      : "text-[#CBD5E1]/50 group-hover:text-[#F1F5F9]"
                  }`}
                >
                  {chapter.railLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Compact Step Selector */}
      <div className="lg:hidden absolute top-20 left-1/2 -translate-x-1/2 z-30 flex flex-wrap justify-center max-w-[92vw] items-center gap-1 border border-[#1E293B] bg-[#0C111A]/85 backdrop-blur-md px-2 py-1.5 pointer-events-auto">
        {chapters.map((chapter, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={chapter.anchor}
              type="button"
              onClick={() => jumpToStep(chapter.index)}
              aria-current={isActive ? "step" : undefined}
              className="px-1.5 py-0.5 font-mono text-[9.5px] tracking-[0.1em] transition-colors cursor-pointer"
              style={
                isActive
                  ? { backgroundColor: chapter.accentHex, color: "#FFFFFF" }
                  : { color: "#64748B" }
              }
            >
              {chapter.code}
            </button>
          );
        })}
      </div>
    </div>
  );
}
