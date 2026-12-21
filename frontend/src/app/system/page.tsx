"use client";

import React, { useRef } from "react";
import { ScrollController } from "@/components/exhibition/ScrollController";
import { ExhibitionStageHud } from "@/components/exhibition/ExhibitionStageHud";
import { KeepExploringDock } from "@/components/exhibition/KeepExploringDock";
import { VIEW_META } from "@/components/exhibition/exhibitionManifest";

const SYSTEM_SPECS = [
  ["Optical Capture", "Webcam, mobile camera, or batch image uploads with automatic deskew"],
  ["Bubble Recognition", "Adaptive lighting contrast reading with 1-click manual override per row"],
  ["Proctored Lobbies", "Real-time presence, lobby locking against latecomers, and submission counters"],
  ["Integrity Telemetry", "Fullscreen exit tracking, alt-tab strike logs, and server-side score locks"],
];

export default function SystemPage() {
  const stageRef = useRef<HTMLElement>(null);

  return (
    <main>
      <ScrollController view="system" stageRef={stageRef} />

      {/* VIEW 02: Optical OMR Scanner Rig & Proctored Exam Terminal */}
      <section id="system-stage" ref={stageRef} className={`relative ${VIEW_META.system.scrollHeightClass}`}>
        <div className="sticky top-0 h-screen w-full">
          <ExhibitionStageHud view="system" />
        </div>
      </section>

      <div className="relative bg-[#0C111A]/92 backdrop-blur-xs border-t border-[#1E293B]">
        <section className="px-6 sm:px-12 lg:px-20 py-24">
          <div className="mx-auto w-full max-w-6xl space-y-10">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                System Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
                One Key. Paper &amp; Live Exams.
              </h2>
              <p className="font-sans text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                Whether you hand out printed bubble sheets in the classroom or launch a timed online lobby, Evalo routes both workflows through the exact same verification pipeline and section gradebook.
              </p>
            </div>

            <div className="divide-y divide-[#1E293B] border-t border-b border-[#1E293B]">
              {SYSTEM_SPECS.map(([label, desc]) => (
                <div key={label} className="grid grid-cols-1 sm:grid-cols-12 gap-2 py-4.5">
                  <span className="sm:col-span-4 font-display text-sm font-semibold text-[#F1F5F9]">
                    {label}
                  </span>
                  <span className="sm:col-span-8 font-mono text-xs text-[#94A3B8]">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Keep Exploring Handoff Dock -> 02 The Network */}
        <KeepExploringDock view="system" />
      </div>
    </main>
  );
}
