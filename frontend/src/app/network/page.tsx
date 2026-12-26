"use client";

import React, { useRef } from "react";
import { motion } from "framer-motion";
import { FileSpreadsheet, GraduationCap, KeyRound, Users } from "lucide-react";
import { ScrollController } from "@/components/exhibition/ScrollController";
import { ExhibitionStageHud } from "@/components/exhibition/ExhibitionStageHud";
import { KeepExploringDock } from "@/components/exhibition/KeepExploringDock";
import { CanvasLayout } from "@/components/exhibition/CanvasLayout";
import { VIEW_META } from "@/components/exhibition/exhibitionManifest";

const TOPOLOGY_CARDS = [
  {
    code: "N01",
    icon: KeyRound,
    accent: "#3B82F6",
    badge: "FACULTY // AUTO",
    title: "Faculty Accounts",
    desc: "firstname.lastname@fairview.sti.edu.ph routes automatically to sections, exam builder, OMR scanning, and live lobbies.",
  },
  {
    code: "N02",
    icon: GraduationCap,
    accent: "#EF4444",
    badge: "STUDENT // AUTO",
    title: "Student Accounts",
    desc: "lastname.100001@fairview.sti.edu.ph extracts the 6-digit ID and opens read-only grades and Reviewer Studio.",
  },
  {
    code: "N03",
    icon: Users,
    accent: "#F59E0B",
    badge: "CIRCLE // BATCH",
    title: "Study Circle Bus",
    desc: "Multi-select classmate sharing broadcasts PDF-generated 3D flashcard decks to your whole group at once.",
  },
  {
    code: "N04",
    icon: FileSpreadsheet,
    accent: "#10B981",
    badge: "XLSX // A–Z",
    title: "Gradebook Export",
    desc: "Alphabetically sorted (A–Z) .xlsx workbooks complete with status, score, max score, percentage, and remarks.",
  },
];

export default function NetworkPage() {
  const stageRef = useRef<HTMLElement>(null);

  return (
    <CanvasLayout>
      <main>
      <ScrollController view="network" stageRef={stageRef} />

      <section id="network-stage" ref={stageRef} className={`relative ${VIEW_META.network.scrollHeightClass}`}>
        <div className="sticky top-0 h-screen w-full">
          <ExhibitionStageHud view="network" />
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
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                Campus Topology
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
                Every Account Routed Automatically.
              </h2>
              <p className="font-sans text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                Built around STI Microsoft 365 accounts, Evalo eliminates manual account provisioning and keeps student devices, faculty consoles, and exported Excel gradebooks cleanly connected.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {TOPOLOGY_CARDS.map((card, i) => {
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

        <KeepExploringDock view="network" />
      </div>
    </main>
    </CanvasLayout>
  );
}
