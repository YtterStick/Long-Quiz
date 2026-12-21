"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import Lenis from "lenis";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { VensaComputerScene } from "@/components/home/VensaComputerScene";
import { VensaCornerHud } from "@/components/home/VensaCornerHud";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";

const PRINCIPLES = [
  {
    code: "01",
    icon: KeyRound,
    title: "Microsoft Entra ID SSO",
    description:
      "Faculty and students authenticate through their institutional Microsoft 365 account. Evalo syncs account names and Student IDs without storing separate user passwords.",
  },
  {
    code: "02",
    icon: ShieldCheck,
    title: "Anti-Tamper Score Verification",
    description:
      "Scores are calculated and verified strictly server-side. Student grade views are read-only so displayed scores always match official faculty records.",
  },
  {
    code: "03",
    icon: Lock,
    title: "Proctored Lobby Integrity",
    description:
      "Live online exam lobbies support lobby locking against latecomers, fullscreen monitoring, alt-tab strike logs, and real-time attendance tracking.",
  },
  {
    code: "04",
    icon: FileSpreadsheet,
    title: "Alphabetical Excel Portability",
    description:
      "Import class rosters from standard .xlsx or .csv files and export alphabetically sorted Excel gradebooks with attendance and scores ready for submission.",
  },
];

export default function AboutPage() {
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#0E1117] text-[#F3F4F6] overflow-x-clip selection:bg-[#2563EB] selection:text-white">
      <VensaComputerScene />
      <VensaCornerHud />

      <main className="relative z-10 px-6 sm:px-12 lg:px-20 pt-28 pb-28">
        <div className="mx-auto w-full max-w-6xl space-y-24">
          {/* 01 · Origin & Purpose */}
          <section className="space-y-6 pt-6">
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#60A5FA]">
              01 — About Evalo
            </span>
            <h1 className="font-display text-[clamp(2.6rem,6vw,5rem)] font-bold tracking-[-0.035em] leading-[1.02] text-[#F3F4F6] max-w-4xl">
              Built Inside The Classroom.
            </h1>
            <p className="font-sans text-base sm:text-lg leading-relaxed text-[#CBD5E1] max-w-2xl">
              Developed by an STI teacher specifically for STI faculty and students, Evalo removes the manual friction around classroom assessments — uniting OMR bubble-sheet grading, proctored online quizzes, and guided answer-key review into one fast workspace.
            </p>
          </section>

          {/* 02 · Vision & Mission */}
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="bg-[#161B24]/92 backdrop-blur-md border border-[#263040] border-l-2 border-l-[#3B82F6] p-8 space-y-3"
            >
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#60A5FA]">
                Vision
              </p>
              <p className="font-sans text-lg leading-relaxed text-[#F3F4F6]">
                A transparent, paperless-ready STI classroom where every student understands every missed question and every teacher spends more time mentoring than encoding scores.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.08 }}
              className="bg-[#161B24]/88 backdrop-blur-md border border-[#263040] border-l-2 border-l-[#37455C] p-8 space-y-3"
            >
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#94A3B8]">
                Mission
              </p>
              <p className="font-sans text-lg leading-relaxed text-[#CBD5E1]">
                Equip STI faculty and students with automated OMR bubble-sheet scanning, fair proctored online exam lobbies, and engaging 3D study reviewers under one Microsoft 365 sign-in.
              </p>
            </motion.div>
          </section>

          {/* 03 · How Microsoft 365 Auto-Routing Works */}
          <section className="space-y-8 border-t border-[#263040] pt-16">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#60A5FA]">
                03 — Automatic Role Routing
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F3F4F6] mt-2">
                One Microsoft Account. Right Portal.
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="bg-[#161B24]/92 backdrop-blur-md border border-[#263040] p-7 space-y-3">
                <div className="flex items-center gap-2.5 text-[#60A5FA]">
                  <Users className="h-5 w-5" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em]">
                    Faculty Accounts
                  </span>
                </div>
                <p className="font-mono text-sm text-[#F3F4F6] bg-[#0E1117]/85 border border-[#263040] px-3 py-2">
                  firstname.lastname@fairview.sti.edu.ph
                </p>
                <p className="font-sans text-sm text-[#94A3B8] leading-relaxed">
                  Automatically detected as a Faculty account and routed straight to the Teacher Dashboard, Sections, OMR Scanner, and Exam Builder.
                </p>
              </div>

              <div className="bg-[#161B24]/92 backdrop-blur-md border border-[#263040] p-7 space-y-3">
                <div className="flex items-center gap-2.5 text-[#60A5FA]">
                  <GraduationCap className="h-5 w-5" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em]">
                    Student Accounts
                  </span>
                </div>
                <p className="font-mono text-sm text-[#F3F4F6] bg-[#0E1117]/85 border border-[#263040] px-3 py-2">
                  lastname.100001@fairview.sti.edu.ph
                </p>
                <p className="font-sans text-sm text-[#94A3B8] leading-relaxed">
                  Automatically extracts the 6-digit Student ID, links your official account name, and opens the Student Dashboard &amp; Study Reviewer Studio.
                </p>
              </div>
            </div>
          </section>

          {/* 04 · Architecture & Security Principles */}
          <section className="space-y-6 border-t border-[#263040] pt-16">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#60A5FA]">
                04 — Architecture &amp; Integrity
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F3F4F6] mt-2">
                Engineering Principles
              </h2>
            </div>

            <div className="divide-y divide-[#263040] border-t border-b border-[#263040] bg-[#0E1117]/75 backdrop-blur-xs px-4 sm:px-6">
              {PRINCIPLES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.code}
                    className="grid grid-cols-1 gap-4 py-7 md:grid-cols-12 md:items-center"
                  >
                    <div className="md:col-span-1 font-mono text-xs text-[#60A5FA]">
                      {item.code}
                    </div>
                    <div className="md:col-span-4 flex items-center gap-3">
                      <Icon className="h-5 w-5 text-[#60A5FA] shrink-0" />
                      <h3 className="font-display text-lg font-semibold text-[#F3F4F6]">
                        {item.title}
                      </h3>
                    </div>
                    <p className="md:col-span-7 font-sans text-sm text-[#94A3B8] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 05 · Keep Exploring */}
          <section className="border-t border-[#263040] pt-16 space-y-6">
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F3F4F6]">
              Ready to open your portal?
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-6 py-3.5 font-display text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                <MicrosoftLogo className="h-4 w-4" />
                <span>Continue with Microsoft</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 border border-[#37455C] hover:border-[#F3F4F6] text-[#F3F4F6] px-6 py-3.5 font-display text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Home</span>
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
