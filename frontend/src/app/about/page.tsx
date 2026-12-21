"use client";

import React, { useRef } from "react";
import { ScrollController } from "@/components/exhibition/ScrollController";
import { ExhibitionStageHud } from "@/components/exhibition/ExhibitionStageHud";
import { DeveloperSupportSection } from "@/components/exhibition/DeveloperSupportSection";
import { KeepExploringDock } from "@/components/exhibition/KeepExploringDock";
import { VIEW_META } from "@/components/exhibition/exhibitionManifest";

export default function AboutPage() {
  const stageRef = useRef<HTMLElement>(null);

  return (
    <main>
      <ScrollController view="purpose" stageRef={stageRef} />

      {/* VIEW 04: Orthographic Blueprint Drafting Plate */}
      <section id="purpose-stage" ref={stageRef} className={`relative ${VIEW_META.purpose.scrollHeightClass}`}>
        <div className="sticky top-0 h-screen w-full">
          <ExhibitionStageHud view="purpose" />
        </div>
      </section>

      <div className="relative bg-[#0C111A]/92 backdrop-blur-xs border-t border-[#1E293B]">
        {/* Vision & Mission */}
        <section className="px-6 sm:px-12 lg:px-20 pt-24 pb-10">
          <div className="mx-auto w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#161B24]/92 border border-[#1E293B] border-l-2 border-l-[#3B82F6] p-8 space-y-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#3B82F6]">
                Vision
              </p>
              <p className="font-sans text-lg leading-relaxed text-[#F1F5F9]">
                A transparent, paperless-ready STI classroom where every student understands every missed question and every teacher spends more time mentoring than encoding scores.
              </p>
            </div>
            <div className="bg-[#161B24]/92 border border-[#1E293B] border-l-2 border-l-[#334155] p-8 space-y-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#94A3B8]">
                Mission
              </p>
              <p className="font-sans text-lg leading-relaxed text-[#CBD5E1]">
                Equip STI faculty and students with automated OMR bubble-sheet scanning, fair proctored online exam lobbies, and engaging 3D study reviewers under one Microsoft 365 sign-in.
              </p>
            </div>
          </div>
        </section>

        {/* Developer Portfolio (https://portfolio-tnu.pages.dev/), Security & Support Intake */}
        <DeveloperSupportSection />

        {/* Keep Exploring Handoff Dock -> 00 Core Workstation */}
        <KeepExploringDock view="purpose" />
      </div>
    </main>
  );
}
