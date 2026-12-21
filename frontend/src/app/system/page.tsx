"use client";

import React, { useRef } from "react";
import { motion } from "framer-motion";
import { Activity, Camera, CheckCircle2, Lock } from "lucide-react";
import { ScrollController } from "@/components/exhibition/ScrollController";
import { ExhibitionStageHud } from "@/components/exhibition/ExhibitionStageHud";
import { KeepExploringDock } from "@/components/exhibition/KeepExploringDock";
import { VIEW_META } from "@/components/exhibition/exhibitionManifest";

const SYSTEM_CARDS = [
  {
    code: "S01",
    icon: Camera,
    accent: "#F59E0B",
    badge: "OPTICS // < 2S",
    title: "Optical Capture",
    desc: "Webcam, mobile camera, or batch image uploads with automatic four-corner fiducial deskewing.",
  },
  {
    code: "S02",
    icon: CheckCircle2,
    accent: "#10B981",
    badge: "READ // VERIFIED",
    title: "Bubble Recognition",
    desc: "Adaptive lighting contrast reading with instant one-click manual overrides per ambiguous row.",
  },
  {
    code: "S03",
    icon: Lock,
    accent: "#3B82F6",
    badge: "LOBBY // SYNCED",
    title: "Proctored Lobbies",
    desc: "Real-time presence counts, lobby locking against latecomers, and live submission tracking.",
  },
  {
    code: "S04",
    icon: Activity,
    accent: "#EF4444",
    badge: "GUARD // ARMED",
    title: "Integrity Telemetry",
    desc: "Fullscreen exit alerts, alt-tab strike logs, and tamper-proof server-side score verification.",
  },
];

export default function SystemPage() {
  const stageRef = useRef<HTMLElement>(null);

  return (
    <main>
      <ScrollController view="system" stageRef={stageRef} />

      <section id="system-stage" ref={stageRef} className={`relative ${VIEW_META.system.scrollHeightClass}`}>
        <div className="sticky top-0 h-screen w-full">
          <ExhibitionStageHud view="system" />
        </div>
      </section>

      <div className="relative bg-[#0C111A]/62 backdrop-blur-md border-t border-white/[0.08]">
        <section className="px-6 sm:px-12 lg:px-20 py-24">
          <div className="mx-auto w-full max-w-6xl space-y-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5 }}
              className="space-y-3 max-w-2xl"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#F59E0B]">
                System Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
                One Key. Paper &amp; Live Exams.
              </h2>
              <p className="font-sans text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                Whether you hand out printed bubble sheets in the classroom or launch a timed online lobby, Evalo routes both workflows through the exact same verification pipeline and section gradebook.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {SYSTEM_CARDS.map((card, i) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={card.code}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: i * 0.08 }}
                    whileHover={{ y: -4 }}
                    className="border border-white/[0.1] bg-[#161B24]/82 backdrop-blur-md p-7 space-y-4"
                    style={{ borderTop: `2px solid ${card.accent}` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex h-10 w-10 items-center justify-center border bg-[#0C111A]/80"
                        style={{ borderColor: `${card.accent}55`, color: card.accent }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.16em]"
                        style={{ borderColor: `${card.accent}55`, color: card.accent }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: card.accent }} />
                        {card.badge}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-[#F1F5F9]">{card.title}</h3>
                    <p className="font-sans text-sm leading-relaxed text-[#CBD5E1]">{card.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        <KeepExploringDock view="system" />
      </div>
    </main>
  );
}
