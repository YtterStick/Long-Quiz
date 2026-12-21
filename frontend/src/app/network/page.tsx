"use client";

import React, { useRef } from "react";
import { ScrollController } from "@/components/exhibition/ScrollController";
import { ExhibitionStageHud } from "@/components/exhibition/ExhibitionStageHud";
import { KeepExploringDock } from "@/components/exhibition/KeepExploringDock";
import { VIEW_META } from "@/components/exhibition/exhibitionManifest";

const TOPOLOGY_ROWS = [
  ["Faculty Pattern", "firstname.lastname@fairview.sti.edu.ph -> Teacher Dashboard, OMR & Sections"],
  ["Student Pattern", "lastname.100001@fairview.sti.edu.ph -> Student Portal & 3D Reviewer Studio"],
  ["Study Circle Bus", "Multi-select deck broadcasting shares PDF flashcards across classmates at once"],
  ["Gradebook Export", "Alphabetically sorted (A–Z) .xlsx workbooks with status, score, % & remarks"],
];

export default function NetworkPage() {
  const stageRef = useRef<HTMLElement>(null);

  return (
    <main>
      <ScrollController view="network" stageRef={stageRef} />

      {/* VIEW 03: Architectural 3D Campus Topology Grid */}
      <section id="network-stage" ref={stageRef} className={`relative ${VIEW_META.network.scrollHeightClass}`}>
        <div className="sticky top-0 h-screen w-full">
          <ExhibitionStageHud view="network" />
        </div>
      </section>

      <div className="relative bg-[#0C111A]/92 backdrop-blur-xs border-t border-[#1E293B]">
        <section className="px-6 sm:px-12 lg:px-20 py-24">
          <div className="mx-auto w-full max-w-6xl space-y-10">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                Campus Topology
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
                Every Account Routed Automatically.
              </h2>
              <p className="font-sans text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                Built around STI Microsoft 365 accounts, Evalo eliminates manual account provisioning and keeps student devices, faculty consoles, and exported Excel gradebooks cleanly connected.
              </p>
            </div>

            <div className="divide-y divide-[#1E293B] border-t border-b border-[#1E293B]">
              {TOPOLOGY_ROWS.map(([label, desc]) => (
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

        {/* Keep Exploring Handoff Dock -> 03 Purpose & Developer */}
        <KeepExploringDock view="network" />
      </div>
    </main>
  );
}
