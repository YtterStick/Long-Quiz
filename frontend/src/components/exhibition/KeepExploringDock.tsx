"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import { useAuth } from "@/lib/auth-context";
import { AudioEngine } from "./AudioEngine";
import { KEEP_EXPLORING_LINKS, type ArtifactViewId } from "./exhibitionManifest";
import { useExhibition } from "./CanvasLayout";

interface KeepExploringDockProps {
  view: ArtifactViewId;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Scroll-driven zoom-in portal transitioning to the next exhibition module automatically.
 * As the user scrolls through the sticky runway:
 *   - Progress charges 00% -> 100%
 *   - Persistent WebGL camera smoothly zooms inward via handoffZoomRef
 *   - Portal card & corner brackets tighten forward
 *   - Reaching >= 96% auto-triggers navigateWithCurtain into the next module (no click required)
 */
export function KeepExploringDock({ view }: KeepExploringDockProps) {
  const { navigateWithCurtain, jumpToStep, setHandoffZoom } = useExhibition();
  const { user, loading } = useAuth();
  const next = KEEP_EXPLORING_LINKS[view];

  const runwayRef = useRef<HTMLElement>(null);
  const triggeredRef = useRef(false);
  const armedRef = useRef(false);
  const mountTimeRef = useRef(0);

  const [charge, setCharge] = useState(0);

  useEffect(() => {
    mountTimeRef.current = performance.now();
    triggeredRef.current = false;
    armedRef.current = false;
    setHandoffZoom(0);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = runwayRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = clamp(-rect.top / scrollable, 0, 1);

      setCharge(raw);
      setHandoffZoom(reducedMotion ? 0 : raw);

      if (raw < 0.55) {
        armedRef.current = true;
      }

      if (
        !reducedMotion &&
        armedRef.current &&
        !triggeredRef.current &&
        performance.now() - mountTimeRef.current > 900 &&
        raw >= 0.96
      ) {
        triggeredRef.current = true;
        AudioEngine.playChapterSnap(0);
        navigateWithCurtain(next.href, `${next.indexCode} ${next.label}`, next.targetView);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      setHandoffZoom(0);
    };
  }, [view, next.href, next.indexCode, next.label, next.targetView, navigateWithCurtain, setHandoffZoom]);

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const pct = Math.round(charge * 100);
  const bracketInset = Math.round(charge * 14);
  const cardScale = 1 + charge * 0.085;

  return (
    <section
      ref={runwayRef}
      aria-label="Scroll to Next Module"
      className="relative h-[155vh] md:h-[160vh] border-t border-white/[0.08]"
    >
      <div className="sticky top-0 h-screen w-full flex flex-col justify-center px-6 sm:px-12 lg:px-20">
        {/* Subtle progressive focus backdrop tightening as camera zooms in */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-150"
          style={{
            background:
              "radial-gradient(ellipse 68% 62% at 50% 50%, rgba(12,17,26,0.18) 0%, rgba(6,7,10,0.82) 100%)",
            opacity: 0.35 + charge * 0.65,
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl space-y-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.26em] text-[#3B82F6]">
                Keep Exploring
              </p>
              <p className="font-sans text-sm text-[#94A3B8]">
                Keep scrolling to zoom into the next module automatically — or click to jump now.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 border border-[#3B82F6]/45 bg-[#0C111A]/85 px-3 py-1.5 font-mono text-[10.5px] tracking-[0.2em] text-[#CBD5E1]">
              <ArrowDown className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>
                {charge >= 0.96
                  ? "ENTERING MODULE..."
                  : `SCROLL TO ENTER // ${String(pct).padStart(2, "0")}%`}
              </span>
            </div>
          </div>

          {/* Zoom-In Portal Trigger Card */}
          <button
            type="button"
            onMouseEnter={() => AudioEngine.playHoverDetent()}
            onClick={() => {
              if (triggeredRef.current) return;
              triggeredRef.current = true;
              navigateWithCurtain(next.href, `${next.indexCode} ${next.label}`, next.targetView);
            }}
            style={{
              transform: `scale(${cardScale.toFixed(4)})`,
              transformOrigin: "center center",
              borderColor: charge > 0.08 ? `rgba(59,130,246,${(0.32 + charge * 0.6).toFixed(2)})` : undefined,
            }}
            className="group relative w-full text-left border border-[#1E293B] hover:border-[#3B82F6] bg-[#161B24]/82 backdrop-blur-md p-7 sm:p-10 transition-colors cursor-pointer will-change-transform"
          >
            {/* Tightening Portal Corner Brackets */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute border-t-2 border-l-2 border-[#3B82F6]/70 h-4 w-4 transition-all duration-100"
              style={{ top: bracketInset, left: bracketInset, opacity: 0.25 + charge * 0.75 }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute border-t-2 border-r-2 border-[#3B82F6]/70 h-4 w-4 transition-all duration-100"
              style={{ top: bracketInset, right: bracketInset, opacity: 0.25 + charge * 0.75 }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute border-b-2 border-l-2 border-[#3B82F6]/70 h-4 w-4 transition-all duration-100"
              style={{ bottom: bracketInset, left: bracketInset, opacity: 0.25 + charge * 0.75 }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute border-b-2 border-r-2 border-[#3B82F6]/70 h-4 w-4 transition-all duration-100"
              style={{ bottom: bracketInset, right: bracketInset, opacity: 0.25 + charge * 0.75 }}
            />

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <span className="font-display text-5xl sm:text-7xl font-bold tracking-[-0.04em] text-[#3B82F6] leading-none">
                    {next.indexCode}
                  </span>
                  <h2 className="font-display text-[clamp(1.9rem,4.5vw,3.6rem)] font-bold tracking-[-0.035em] leading-[1.02] text-[#F1F5F9] group-hover:translate-x-1 transition-transform">
                    {next.label}
                  </h2>
                </div>
                <p className="font-sans text-sm sm:text-base text-[#94A3B8] max-w-xl">
                  {next.subtitle}
                </p>
              </div>

              <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#F1F5F9] group-hover:text-[#3B82F6] transition-colors shrink-0">
                <span>{charge >= 0.96 ? "Loading" : "Enter Module"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>

            <div className="mt-7 h-[2px] w-full bg-[#1E293B] overflow-hidden">
              <div
                className="h-full bg-[#3B82F6] transition-[width] duration-75 ease-out"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </button>

          {/* Secondary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onMouseEnter={() => AudioEngine.playHoverDetent()}
                onClick={() =>
                  navigateWithCurtain(!loading && user ? dashboardHref : "/login", "Microsoft 365 SSO")
                }
                className="inline-flex items-center gap-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                <MicrosoftLogo className="h-4 w-4" />
                <span>{!loading && user ? "Open Dashboard" : "Continue with Microsoft"}</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => AudioEngine.playHoverDetent()}
                onClick={() => jumpToStep(0)}
                className="inline-flex items-center gap-1.5 border border-[#1E293B] hover:border-[#3B82F6] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#CBD5E1] hover:text-[#F1F5F9] transition-colors cursor-pointer"
              >
                <span>Back to Top</span>
                <ArrowUp className="h-3.5 w-3.5 text-[#3B82F6]" />
              </button>
            </div>

            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#64748B]">
              Evalo · Developed by an STI Teacher
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
