"use client";

import React from "react";
import { ArrowRight, ArrowUp } from "lucide-react";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import { useAuth } from "@/lib/auth-context";
import { AudioEngine } from "./AudioEngine";
import { KEEP_EXPLORING_LINKS, type ArtifactViewId } from "./exhibitionManifest";
import { useExhibition } from "./CanvasLayout";

interface KeepExploringDockProps {
  view: ArtifactViewId;
}

/**
 * Vensa-style end-of-view architectural handoff dock.
 * Triggers SystemTransitionCurtain and morphs the persistent SceneDirector to the next artifact.
 */
export function KeepExploringDock({ view }: KeepExploringDockProps) {
  const { navigateWithCurtain, jumpToStep } = useExhibition();
  const { user, loading } = useAuth();
  const next = KEEP_EXPLORING_LINKS[view];

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  return (
    <section
      aria-label="Keep Exploring"
      className="px-6 sm:px-12 lg:px-20 pt-24 pb-28 border-t border-[#1E293B]"
    >
      <div className="mx-auto w-full max-w-6xl space-y-12">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.26em] text-[#3B82F6]">
            Keep Exploring
          </p>
          <p className="font-sans text-sm text-[#94A3B8]">
            Continue through the Evalo 3D exhibition without reloading the WebGL scene.
          </p>
        </div>

        {/* Next View Hardware Trigger Card */}
        <button
          type="button"
          onMouseEnter={() => AudioEngine.playHoverDetent()}
          onClick={() => navigateWithCurtain(next.href, `${next.indexCode} ${next.label}`, next.targetView)}
          className="group w-full text-left border border-[#1E293B] hover:border-[#3B82F6] bg-[#161B24]/80 p-7 sm:p-10 transition-colors cursor-pointer"
        >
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
              <span>Enter Module</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
          <div className="mt-7 h-px w-full bg-[#1E293B] overflow-hidden">
            <div className="h-full w-1/4 bg-[#3B82F6] group-hover:w-full transition-all duration-500 ease-out" />
          </div>
        </button>

        {/* Secondary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onMouseEnter={() => AudioEngine.playHoverDetent()}
              onClick={() => navigateWithCurtain(!loading && user ? dashboardHref : "/login", "Microsoft 365 SSO")}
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
    </section>
  );
}
