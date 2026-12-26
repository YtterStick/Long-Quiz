"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Laptop,
  Layers,
  Monitor,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { ScrollController } from "@/components/exhibition/ScrollController";
import { ExhibitionStageHud } from "@/components/exhibition/ExhibitionStageHud";
import { DeveloperSupportSection } from "@/components/exhibition/DeveloperSupportSection";
import { KeepExploringDock } from "@/components/exhibition/KeepExploringDock";
import { AudioEngine } from "@/components/exhibition/AudioEngine";
import { CanvasLayout } from "@/components/exhibition/CanvasLayout";
import { VIEW_META } from "@/components/exhibition/exhibitionManifest";

type RoleTab = "faculty" | "student";

const WORKFLOW_COMPARISONS: Record<
  RoleTab,
  Array<{
    title: string;
    before: string;
    after: string;
    metric: string;
    accent: string;
    pct: number;
  }>
> = {
  faculty: [
    {
      title: "Checking Paper Quizzes",
      before: "Manual red-pen marking across 40+ sheets per section.",
      after: "Camera/photo OMR deskewing reads sheets in under 2 seconds with one-click overrides.",
      metric: "< 2s / sheet",
      accent: "#F59E0B",
      pct: 94,
    },
    {
      title: "Proctoring Online Exams",
      before: "External quiz links with no focus tracking or latecomer lock.",
      after: "Synchronized live lobbies log alt-tab exits and lock late entries automatically.",
      metric: "Live guard",
      accent: "#EF4444",
      pct: 92,
    },
    {
      title: "Encoding Final Grades",
      before: "Re-typing paper and web scores into spreadsheets manually.",
      after: "One-click A–Z alphabetically sorted .xlsx gradebooks with remarks & status.",
      metric: "A–Z .xlsx",
      accent: "#10B981",
      pct: 98,
    },
  ],
  student: [
    {
      title: "Signing In To Exams",
      before: "Forgetting separate quiz accounts or joining the wrong section link.",
      after: "One STI Microsoft 365 login routes automatically to enrolled quizzes and grades.",
      metric: "1-click SSO",
      accent: "#3B82F6",
      pct: 96,
    },
    {
      title: "Understanding Mistakes",
      before: "Seeing only a raw score without knowing which blank or wrong items were missed.",
      after: "Read-only breakdown shows every answered and blank item beside the official key.",
      metric: "Full keys",
      accent: "#10B981",
      pct: 95,
    },
    {
      title: "Preparing For Long Quizzes",
      before: "Re-reading flat static PDF handouts alone before exam day.",
      after: "Interactive 3D flip flashcards shareable across multiple Study Circle classmates at once.",
      metric: "Batch share",
      accent: "#F59E0B",
      pct: 90,
    },
  ],
};

const ARCH_STAGES = [
  {
    id: "sso",
    code: "01",
    label: "Institutional SSO",
    title: "Automatic Microsoft 365 Role Routing",
    accent: "#3B82F6",
    icon: KeyRound,
    spec: "FIRST.LAST@ -> FACULTY · LAST.ID@ -> STUDENT",
    detail:
      "Authenticates exclusively through Microsoft Entra ID OAuth 2.0. Prefix pattern detection separates faculty and student accounts automatically while extracting the 6-digit Student ID with zero extra registration.",
    chips: ["Entra ID OAuth 2.0", "Single-Tab Conflict Guard", "Role-Scoped APIs"],
  },
  {
    id: "capture",
    code: "02",
    label: "OMR & Live Lobbies",
    title: "Unified Paper & Digital Capture",
    accent: "#F59E0B",
    icon: Camera,
    spec: "WEBCAM / PHONE PHOTO / PROCTORED WEB LOBBY",
    detail:
      "One official answer key scores both printed 4-corner fiducial bubble sheets and timed browser exam lobbies with live attendance tracking, lobby lock gates, and instant override review.",
    chips: ["4-Corner Fiducial Lock", "Alt-Tab Exit Counter", "1-Click Overrides"],
  },
  {
    id: "study",
    code: "03",
    label: "3D Study & Keys",
    title: "Transparent Breakdowns & Recall",
    accent: "#10B981",
    icon: Sparkles,
    spec: "READ-ONLY SCORES · 180° FLASHCARDS · STUDY CIRCLE",
    detail:
      "Scores stay strictly read-only on the client while students inspect every correct, missed, and blank item beside the key — then drill weak topics via 3D flashcards shared to multiple friends at once.",
    chips: ["Unanswered Keys Shown", "PDF-to-Flashcards", "Multi-Friend Broadcast"],
  },
  {
    id: "export",
    code: "04",
    label: "A–Z Gradebooks",
    title: "Institutional Excel Workbooks",
    accent: "#3B82F6",
    icon: FileSpreadsheet,
    spec: "AUTO SURNAME SORT · ATTENDANCE & REMARKS · .XLSX",
    detail:
      "Every paper scan and live web attempt merges into one section roster. Export ready-to-submit .xlsx spreadsheets ordered strictly A–Z by surname with Graded/Absent tags and timestamps.",
    chips: ["A–Z Surname Order", "Bulk CSV/XLSX Import", "Zero Re-Encoding"],
  },
] as const;

const DEVICE_PILLS = [
  { icon: Monitor, label: "School Lab PCs", meta: "60fps High Tier" },
  { icon: Laptop, label: "Student Laptops", meta: "Auto Viewport Fit" },
  { icon: Smartphone, label: "Phone Cameras", meta: "1.3s OMR Capture" },
  { icon: Layers, label: "Low-GPU Fallback", meta: "Adaptive LOD" },
];

export default function AboutPage() {
  const stageRef = useRef<HTMLElement>(null);
  const [roleTab, setRoleTab] = useState<RoleTab>("faculty");
  const [stageIdx, setStageIdx] = useState(0);

  const activeStage = ARCH_STAGES[stageIdx];
  const StageIcon = activeStage.icon;

  return (
    <CanvasLayout>
      <main>
      <ScrollController view="purpose" stageRef={stageRef} />

      <section id="purpose-stage" ref={stageRef} className={`relative ${VIEW_META.purpose.scrollHeightClass}`}>
        <div className="sticky top-0 h-screen w-full">
          <ExhibitionStageHud view="purpose" />
        </div>
      </section>

      <div className="relative bg-[#0C111A]/68 backdrop-blur-md border-t border-white/[0.08]">
        {/* Section A — Interactive Before vs With Evalo Switcher + Vision & Mission */}
        <section className="px-6 sm:px-12 lg:px-20 pt-24 pb-14">
          <div className="mx-auto w-full max-w-6xl space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                  Classroom Story
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
                  Before vs. With Evalo.
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#CBD5E1]">
                  Switch between faculty and student perspectives to see the exact friction Evalo removes.
                </p>
              </div>

              <div className="inline-flex border border-white/[0.12] bg-[#161B24]/85 p-1 shrink-0 self-start">
                {(
                  [
                    { id: "faculty", label: "Faculty Workflow", icon: Users },
                    { id: "student", label: "Student Experience", icon: GraduationCap },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = roleTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        AudioEngine.playHoverDetent();
                        setRoleTab(t.id);
                      }}
                      className={`inline-flex items-center gap-2 px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                        active
                          ? "bg-[#3B82F6] text-white"
                          : "text-[#94A3B8] hover:text-[#F1F5F9]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={roleTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-5"
              >
                {WORKFLOW_COMPARISONS[roleTab].map((item, idx) => (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.06, duration: 0.3 }}
                    className="border border-white/[0.1] bg-[#161B24]/84 backdrop-blur-md p-6 flex flex-col justify-between gap-5"
                    style={{ borderTop: `2px solid ${item.accent}` }}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[#F1F5F9]">{item.title}</h3>
                        <span
                          className="font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 border shrink-0"
                          style={{
                            color: item.accent,
                            borderColor: `${item.accent}55`,
                            backgroundColor: `${item.accent}14`,
                          }}
                        >
                          {item.metric}
                        </span>
                      </div>

                      <div className="space-y-3 text-xs leading-relaxed">
                        <div className="border-l-2 border-[#475569] pl-3">
                          <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#64748B] block mb-0.5">
                            Before
                          </span>
                          <p className="text-[#94A3B8]">{item.before}</p>
                        </div>
                        <div className="border-l-2 pl-3" style={{ borderColor: item.accent }}>
                          <span
                            className="font-mono text-[9.5px] uppercase tracking-[0.18em] block mb-0.5"
                            style={{ color: item.accent }}
                          >
                            With Evalo
                          </span>
                          <p className="text-[#E2E8F0]">{item.after}</p>
                        </div>
                      </div>
                    </div>

                    <div className="h-[3px] w-full bg-[#1E293B] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.pct}%` }}
                        transition={{ duration: 0.65, ease: "easeOut", delay: idx * 0.08 }}
                        className="h-full"
                        style={{ backgroundColor: item.accent }}
                      />
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>

            {/* Vision & Mission Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45 }}
                whileHover={{ y: -3 }}
                className="bg-[#161B24]/82 backdrop-blur-md border border-white/[0.1] border-l-2 border-l-[#3B82F6] p-7 space-y-2.5"
              >
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#3B82F6]">
                  Vision
                </p>
                <p className="font-sans text-base sm:text-lg leading-relaxed text-[#F1F5F9]">
                  A transparent, paperless-ready STI classroom where every student understands every missed question and every teacher spends more time mentoring than encoding scores.
                </p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                whileHover={{ y: -3 }}
                className="bg-[#161B24]/82 backdrop-blur-md border border-white/[0.1] border-l-2 border-l-[#10B981] p-7 space-y-2.5"
              >
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#10B981]">
                  Mission
                </p>
                <p className="font-sans text-base sm:text-lg leading-relaxed text-[#CBD5E1]">
                  Equip STI faculty and students with automated OMR bubble-sheet scanning, fair proctored online exam lobbies, and engaging 3D study reviewers under one Microsoft 365 sign-in.
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Section B — Interactive 4-Stage Architecture & Compatibility Explorer */}
        <section className="px-6 sm:px-12 lg:px-20 py-14 border-t border-white/[0.08]">
          <div className="mx-auto w-full max-w-6xl space-y-8">
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#F59E0B]">
                How It Connects
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
                4-Stage Classroom Pipeline
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-5 flex flex-col gap-2">
                {ARCH_STAGES.map((st, idx) => {
                  const active = idx === stageIdx;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        AudioEngine.playHoverDetent();
                        setStageIdx(idx);
                      }}
                      className={`w-full text-left border px-4 py-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        active
                          ? "bg-[#161B24]/95 text-[#F1F5F9]"
                          : "border-white/[0.08] bg-[#0C111A]/60 text-[#94A3B8] hover:border-white/[0.2] hover:text-[#E2E8F0]"
                      }`}
                      style={active ? { borderColor: st.accent, borderLeftWidth: 3 } : undefined}
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className="font-mono text-[11px] font-bold tracking-[0.16em]"
                          style={{ color: active ? st.accent : "#64748B" }}
                        >
                          {st.code}
                        </span>
                        <span className="font-display text-sm font-semibold">{st.label}</span>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 transition-transform"
                        style={{
                          color: active ? st.accent : "#475569",
                          transform: active ? "translateX(2px)" : "none",
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStage.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.22 }}
                    className="h-full border border-white/[0.1] bg-[#161B24]/86 backdrop-blur-md p-7 sm:p-8 flex flex-col justify-between gap-6"
                    style={{ borderTop: `2px solid ${activeStage.accent}` }}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className="inline-flex h-10 w-10 items-center justify-center border bg-[#0C111A]/85"
                          style={{ borderColor: `${activeStage.accent}66`, color: activeStage.accent }}
                        >
                          <StageIcon className="h-5 w-5" />
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#94A3B8]">
                          {activeStage.spec}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#F1F5F9]">
                        {activeStage.title}
                      </h3>
                      <p className="font-sans text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                        {activeStage.detail}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-3 border-t border-white/[0.08]">
                      {activeStage.chips.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1.5 border border-white/[0.12] bg-[#0C111A]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#E2E8F0]"
                        >
                          <CheckCircle2 className="h-3 w-3" style={{ color: activeStage.accent }} />
                          <span>{c}</span>
                        </span>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Campus Device Readiness Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {DEVICE_PILLS.map((dp) => {
                const Icon = dp.icon;
                return (
                  <div
                    key={dp.label}
                    className="border border-white/[0.08] bg-[#161B24]/70 px-4 py-3 flex items-center gap-3"
                  >
                    <Icon className="h-4 w-4 text-[#3B82F6] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-display text-xs font-semibold text-[#F1F5F9] truncate">{dp.label}</p>
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#94A3B8] truncate">{dp.meta}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <DeveloperSupportSection />

        <KeepExploringDock view="purpose" />
      </div>
    </main>
    </CanvasLayout>
  );
}
