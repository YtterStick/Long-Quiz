"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Copy, ShieldCheck, Terminal } from "lucide-react";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import { useAuth } from "@/lib/auth-context";
import { AudioEngine } from "./AudioEngine";
import { useExhibition } from "./CanvasLayout";

const STACK_LAYERS = [
  {
    name: "Three.js WebGL2",
    accent: "#F59E0B",
    detail: "Powers the persistent multi-view 3D exhibition, studio lighting, scroll-choreographed camera rig, and adaptive low-GPU LOD tier.",
  },
  {
    name: "Next.js 16",
    accent: "#3B82F6",
    detail: "App Router static-export frontend serving instant portals for faculty, students, Reviewer Studio, and the interactive landing showcase.",
  },
  {
    name: "Microsoft Entra ID",
    accent: "#60A5FA",
    detail: "OAuth 2.0 institutional SSO for @fairview.sti.edu.ph accounts with automatic Faculty/Student routing and single-tab conflict guard.",
  },
  {
    name: "OpenCV OMR",
    accent: "#10B981",
    detail: "Computer-vision perspective deskewing and bubble density scoring for sub-2-second webcam, photo, and batch answer-sheet grading.",
  },
  {
    name: "Sorted .xlsx Engine",
    accent: "#10B981",
    detail: "Generates clean alphabetically sorted (A–Z surname) Excel gradebooks with attendance tags, percentages, and verified remarks.",
  },
];

const BUILD_MILESTONES = [
  { step: "01", title: "Classroom Need", note: "Long-quiz checking backlog & missed-item blind spots." },
  { step: "02", title: "OMR Engine", note: "4-corner fiducial deskew & instant override review." },
  { step: "03", title: "Live Proctoring", note: "Timed lobbies, alt-tab logs & Microsoft 365 SSO." },
  { step: "04", title: "3D Web Exhibition", note: "Interactive hardware showcase & 3D study decks." },
];

const GUARDRAIL_ROWS = [
  {
    label: "Authentication",
    value: "Microsoft Entra ID OAuth 2.0 (@fairview.sti.edu.ph auto role routing)",
    accent: "#3B82F6",
    tag: "SSO",
  },
  {
    label: "Score Integrity",
    value: "Server-side grading keys with strictly read-only student score views",
    accent: "#10B981",
    tag: "VERIFIED",
  },
  {
    label: "Session Security",
    value: "Single-session conflict guard & role-scoped backend API verification",
    accent: "#EF4444",
    tag: "GUARD",
  },
  {
    label: "Campus Compatibility",
    value: "Desktop labs, laptops, mobile cameras, and adaptive low-GPU LOD fallback",
    accent: "#F59E0B",
    tag: "ADAPTIVE",
  },
];

/**
 * Developer & Support hub for View 02 (/about).
 * Includes interactive engineering stack inspector, build evolution timeline,
 * direct link to https://portfolio-tnu.pages.dev/, support intake composer, and security guardrails.
 */
export function DeveloperSupportSection() {
  const { navigateWithCurtain } = useExhibition();
  const { user, loading } = useAuth();

  const [role, setRole] = useState<"Faculty" | "Student" | "IT / Admin">("Faculty");
  const [topic, setTopic] = useState("OMR Scanner Calibration");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [activeStackIdx, setActiveStackIdx] = useState(0);

  const activeStack = STACK_LAYERS[activeStackIdx];

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const handleLogSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    AudioEngine.playChapterSnap(4);
    const summary = `[Evalo Support] Role: ${role} | Topic: ${topic} | Note: ${message.trim()}`;
    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      // Clipboard optional in restricted contexts
    }
    setSubmitted(true);
  };

  return (
    <section
      id="developer"
      className="px-6 sm:px-12 lg:px-20 py-20 border-t border-white/[0.08]"
    >
      <div className="mx-auto w-full max-w-6xl space-y-14">
        {/* Developer & Creator Feature Card + Support Intake */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 border border-white/[0.1] border-l-2 border-l-[#3B82F6] bg-[#161B24]/84 backdrop-blur-md p-7 sm:p-10 flex flex-col justify-between gap-7"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
                <Terminal className="h-4 w-4" />
                <span>Developer &amp; Architecture</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
                Developed by an STI Teacher.
              </h2>
              <p className="font-sans text-sm sm:text-base leading-relaxed text-[#CBD5E1] max-w-2xl">
                Built to serve STI faculty and students with practical, reliable classroom software — uniting automated OMR scanning, fair live proctoring, and interactive 3D study tools. Explore more web and interactive 3D engineering work on the creator&apos;s portfolio.
              </p>

              {/* Interactive Stack Inspector */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap gap-2">
                  {STACK_LAYERS.map((layer, idx) => {
                    const active = idx === activeStackIdx;
                    return (
                      <button
                        key={layer.name}
                        type="button"
                        onClick={() => {
                          AudioEngine.playHoverDetent();
                          setActiveStackIdx(idx);
                        }}
                        className={`border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                          active
                            ? "text-[#F1F5F9]"
                            : "border-white/[0.1] bg-[#0C111A]/80 text-[#94A3B8] hover:border-white/[0.25] hover:text-[#E2E8F0]"
                        }`}
                        style={
                          active
                            ? {
                                borderColor: layer.accent,
                                backgroundColor: `${layer.accent}1A`,
                              }
                            : undefined
                        }
                      >
                        {layer.name}
                      </button>
                    );
                  })}
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={activeStack.name}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="border border-white/[0.08] bg-[#0C111A]/75 px-3.5 py-2.5 font-sans text-xs leading-relaxed text-[#CBD5E1]"
                    style={{ borderLeft: `2px solid ${activeStack.accent}` }}
                  >
                    {activeStack.detail}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/[0.08]">
              <a
                href="https://portfolio-tnu.pages.dev/"
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => AudioEngine.playHoverDetent()}
                className="inline-flex items-center gap-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                <span>Visit Developer Portfolio</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                onMouseEnter={() => AudioEngine.playHoverDetent()}
                onClick={() =>
                  navigateWithCurtain(!loading && user ? dashboardHref : "/login", "Microsoft 365 SSO")
                }
                className="inline-flex items-center gap-2 border border-white/[0.12] hover:border-[#3B82F6] bg-[#0C111A]/80 px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#F1F5F9] transition-colors cursor-pointer"
              >
                <MicrosoftLogo className="h-3.5 w-3.5" />
                <span>{!loading && user ? "Open Dashboard" : "Institutional Sign In"}</span>
              </button>
            </div>
          </motion.div>

          {/* Support Intake Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-5 border border-white/[0.1] border-t-2 border-t-[#10B981] bg-[#161B24]/84 backdrop-blur-md p-7 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-1.5">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#3B82F6]">
                Support Intake
              </p>
              <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[#F1F5F9]">
                Campus Help &amp; Onboarding
              </h3>
              <p className="font-sans text-xs text-[#94A3B8]">
                Prepare a concise request for Microsoft SSO setup, roster imports, or OMR calibration.
              </p>
            </div>

            {submitted ? (
              <div className="border border-[#3B82F6]/40 bg-[#3B82F6]/10 p-5 space-y-3 my-auto">
                <div className="flex items-center gap-2 text-[#3B82F6] font-mono text-xs uppercase tracking-[0.14em]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Summary Copied</span>
                </div>
                <p className="font-sans text-xs leading-relaxed text-[#CBD5E1]">
                  Your support note has been copied to your clipboard so you can paste it directly into your campus channel or portfolio contact form.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setMessage("");
                  }}
                  className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#F1F5F9] hover:text-[#3B82F6] underline underline-offset-4 cursor-pointer"
                >
                  New Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleLogSupport} className="space-y-4">
                <div className="grid grid-cols-3 gap-1.5">
                  {(["Faculty", "Student", "IT / Admin"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`border py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                        role === r
                          ? "border-[#3B82F6] bg-[#3B82F6]/15 text-[#F1F5F9]"
                          : "border-[#1E293B] bg-[#0C111A]/60 text-[#64748B] hover:text-[#CBD5E1]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Support topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full border border-[#1E293B] bg-[#0C111A]/85 px-3 py-2 font-mono text-[11px] text-[#F1F5F9] focus:border-[#3B82F6] focus:outline-none"
                >
                  <option>OMR Scanner Calibration</option>
                  <option>Microsoft 365 SSO Access</option>
                  <option>Roster Import / Excel Export</option>
                  <option>Proctored Lobby Issue</option>
                  <option>Feature Feedback</option>
                </select>

                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your section, device, or question..."
                  className="w-full border border-[#1E293B] bg-[#0C111A]/85 px-3 py-2 font-sans text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:outline-none resize-none"
                />

                <button
                  type="submit"
                  onMouseEnter={() => AudioEngine.playHoverDetent()}
                  className="w-full inline-flex items-center justify-center gap-2 border border-[#3B82F6] bg-[#3B82F6]/15 hover:bg-[#3B82F6] text-[#F1F5F9] hover:text-white py-2.5 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Support Summary</span>
                </button>
              </form>
            )}
          </motion.div>
        </div>

        {/* 4-Step Build Evolution Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BUILD_MILESTONES.map((m, idx) => (
            <motion.div
              key={m.step}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="border border-white/[0.08] bg-[#161B24]/72 p-4 space-y-1.5"
            >
              <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#3B82F6]">
                PHASE {m.step}
              </span>
              <h4 className="font-display text-sm font-bold text-[#F1F5F9]">{m.title}</h4>
              <p className="font-sans text-xs text-[#94A3B8] leading-relaxed">{m.note}</p>
            </motion.div>
          ))}
        </div>

        {/* Security Guardrails & Campus Compatibility Matrix */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#3B82F6]">
            <ShieldCheck className="h-4 w-4" />
            <span>Security Guardrails &amp; Campus Compatibility</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {GUARDRAIL_ROWS.map((row, idx) => (
              <motion.div
                key={row.label}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                whileHover={{ y: -3 }}
                className="border border-white/[0.1] bg-[#161B24]/82 backdrop-blur-md p-6 flex flex-col gap-2"
                style={{ borderLeftWidth: 3, borderLeftColor: row.accent }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-base font-semibold text-[#F1F5F9]">
                    {row.label}
                  </span>
                  <span
                    className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] px-2 py-0.5 border"
                    style={{
                      color: row.accent,
                      borderColor: `${row.accent}44`,
                      backgroundColor: `${row.accent}14`,
                    }}
                  >
                    {row.tag}
                  </span>
                </div>
                <span className="font-mono text-xs leading-relaxed text-[#CBD5E1]">
                  {row.value}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
