"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  FileSpreadsheet,
  MonitorCheck,
  ScanLine,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { PublicFooter, PublicNavbar, MicrosoftLogo } from "@/components/PublicShell";

const PREVIEW_ROWS = [
  { id: "02000263451", name: "Sampana, Rinoa", status: "Graded", score: "44 / 50", pct: "88%" },
  { id: "02000290172", name: "Bico, Quimby", status: "Graded", score: "39 / 50", pct: "78%" },
  { id: "02000295912", name: "Garcera, Carl", status: "Submitted", score: "41 / 50", pct: "82%" },
  { id: "02000302385", name: "Regalario, Ryan", status: "Graded", score: "36 / 50", pct: "72%" },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const [msError, setMsError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const errParam = params.get("ms_error");
      if (errParam) {
        setMsError(errParam);
        window.history.replaceState({}, "", "/");
      }
    }
  }, []);

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  return (
    <div className="min-h-dvh flex flex-col bg-surface-base text-text-primary">
      <PublicNavbar />

      <main className="flex-1">
        {msError && (
          <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
            <div className="rounded-lg border border-burgundy-border bg-burgundy-ghost px-4 py-2.5 text-xs text-burgundy-light">
              {msError}
            </div>
          </div>
        )}

        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6 space-y-6">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel">
                Assessment &amp; Review Platform
              </p>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-text-primary leading-[1.12]">
                Classroom assessments, graded and reviewed in one place.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-text-secondary">
                Evalo brings together OMR bubble-sheet scanning, proctored online exam lobbies, section gradebooks, and student answer-key review — integrated with Microsoft 365.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!loading && user ? (
                  <Link
                    href={dashboardHref}
                    className="inline-flex items-center gap-2 rounded-lg gradient-bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors"
                  >
                    <span>Open Dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2.5 rounded-lg gradient-bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors"
                  >
                    <MicrosoftLogo className="h-4 w-4" />
                    <span>Continue with Microsoft</span>
                  </Link>
                )}
                <Link
                  href="/#how-it-works"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-emphasis bg-surface-raised px-4 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-subtle transition-colors"
                >
                  <span>How it works</span>
                  <ArrowRight className="h-4 w-4 text-text-muted" />
                </Link>
              </div>

              <p className="text-xs text-text-muted">
                Automatic role routing for{" "}
                <span className="font-mono text-text-secondary">@fairview.sti.edu.ph</span>{" "}
                faculty and student accounts.
              </p>
            </div>

            {/* Realistic Product UI Preview */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-border-default bg-surface-raised shadow-sm">
                <div className="flex items-center justify-between border-b border-border-default bg-surface-subtle/60 px-4 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-text-primary truncate">
                      BT501 · Advanced Database
                    </span>
                    <span className="hidden sm:inline-flex items-center rounded-md border border-sage-border bg-sage-ghost px-1.5 py-0.5 text-[10px] font-medium text-sage">
                      Pre-Final Quiz
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-raised px-2 py-0.5 text-[10px] font-medium text-text-secondary shrink-0">
                    <FileSpreadsheet className="h-3 w-3 text-sage" />
                    Export .xlsx
                  </span>
                </div>

                <div className="grid grid-cols-3 divide-x divide-border-subtle border-b border-border-default">
                  <div className="px-4 py-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                      Graded
                    </p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums text-text-primary">
                      32 <span className="text-xs font-normal text-text-muted">/ 34</span>
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                      Class Avg
                    </p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums text-text-primary">
                      80.0%
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                      Mode
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-text-primary leading-7">
                      OMR + Online
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle text-[10px] uppercase tracking-wider text-text-muted">
                        <th className="px-4 py-2 font-medium">Student</th>
                        <th className="px-4 py-2 font-medium">Status</th>
                        <th className="px-4 py-2 text-right font-medium">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {PREVIEW_ROWS.map((row) => (
                        <tr key={row.id} className="hover:bg-surface-subtle/40 transition-colors">
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-text-primary">{row.name}</p>
                            <p className="font-mono text-[10px] text-text-muted">{row.id}</p>
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                                row.status === "Graded"
                                  ? "border-sage-border bg-sage-ghost text-sage"
                                  : "border-steel-border bg-steel-ghost text-steel"
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums">
                            <span className="font-semibold text-text-primary">{row.score}</span>
                            <span className="ml-1.5 text-text-muted">{row.pct}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Section */}
        <section id="features" className="border-t border-border-default bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl mb-10">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                Capabilities
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Built for real classroom workflows
              </h2>
              <p className="mt-2 text-sm text-text-muted">
                Every workflow connects directly to your section rosters, reducing manual encoding and spreadsheet errors.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div className="rounded-xl border border-border-default bg-surface-base p-6 space-y-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-steel-border bg-steel-ghost text-steel">
                  <ScanLine className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-base font-semibold text-text-primary">
                  OMR Bubble Sheet Scanner
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Scan paper answer sheets using a webcam, phone camera, or uploaded photo with automatic bubble reading, answer overrides, and instant scoring.
                </p>
              </div>

              <div className="rounded-xl border border-border-default bg-surface-base p-6 space-y-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sage-border bg-sage-ghost text-sage">
                  <MonitorCheck className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-base font-semibold text-text-primary">
                  Proctored Online Lobbies
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Run synchronized digital exams with fullscreen lockdown, focus-loss detection, lobby locking, live attendance tracking, and automatic grading.
                </p>
              </div>

              <div className="rounded-xl border border-border-default bg-surface-base p-6 space-y-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-tan-border bg-tan-ghost text-tan">
                  <BookOpen className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-base font-semibold text-text-primary">
                  Answer Keys &amp; Study Studio
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Publish verified score breakdowns showing every missed and unanswered item, alongside PDF handout reviewers, flashcards, and classmate sharing.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="border-t border-border-default">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl mb-10">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel mb-2">
                How It Works
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Three steps from roster to gradebook
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="border-t-2 border-border-emphasis pt-5 space-y-2">
                <span className="font-mono text-xs font-semibold text-steel">01</span>
                <h3 className="text-base font-semibold text-text-primary">
                  Sign in with Microsoft 365
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Faculty emails (<span className="font-mono text-xs">name@fairview.sti.edu.ph</span>) open the Teacher portal automatically. Student emails extract the 6-digit ID and open the Student portal.
                </p>
              </div>

              <div className="border-t-2 border-border-emphasis pt-5 space-y-2">
                <span className="font-mono text-xs font-semibold text-steel">02</span>
                <h3 className="text-base font-semibold text-text-primary">
                  Administer Paper or Online Exams
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Build questionnaires and answer keys, assign them to class sections, then grade printed bubble sheets or host a live proctored online exam session.
                </p>
              </div>

              <div className="border-t-2 border-border-emphasis pt-5 space-y-2">
                <span className="font-mono text-xs font-semibold text-steel">03</span>
                <h3 className="text-base font-semibold text-text-primary">
                  Export Grades &amp; Release Reviews
                </h3>
                <p className="text-sm leading-relaxed text-text-muted">
                  Download alphabetically sorted Excel gradebooks with attendance and scores, and let students review verified answer keys to prepare for future exams.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Role Comparison */}
        <section className="border-t border-border-default bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-border-default bg-surface-base p-6 sm:p-7 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-steel-border bg-steel-ghost text-steel">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <h3 className="text-lg font-semibold text-text-primary">For Faculty</h3>
                </div>
                <ul className="space-y-2.5 text-sm text-text-secondary">
                  {[
                    "Manage class sections, enrollments, and student rosters",
                    "Draft questionnaires and answer keys manually or from PDF handouts",
                    "Scan and override OMR bubble sheets with live gradebook totals",
                    "Monitor proctored online exam lobbies with violation logs",
                    "Export alphabetically sorted Excel (.xlsx) attendance and score sheets",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-steel mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-border-default bg-surface-base p-6 sm:p-7 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sage-border bg-sage-ghost text-sage">
                    <Users className="h-4 w-4" />
                  </div>
                  <h3 className="text-lg font-semibold text-text-primary">For Students</h3>
                </div>
                <ul className="space-y-2.5 text-sm text-text-secondary">
                  {[
                    "Take assigned online exams with automatic score recording",
                    "View verified, read-only grades synced directly from faculty records",
                    "Review missed and unanswered items alongside official answer keys",
                    "Convert PDF handouts into study pointers, flashcards, and practice quizzes",
                    "Share custom reviewer decks with classmates in your Study Circle",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-sage mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA Band */}
        <section className="border-t border-border-default">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-xl border border-border-default bg-surface-raised p-6 sm:p-8">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-text-primary">
                  Ready to access your portal?
                </h2>
                <p className="text-sm text-text-muted">
                  Sign in with your school Microsoft account to open your workspace.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href="/about"
                  className="rounded-lg border border-border-emphasis bg-surface-base px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-subtle transition-colors"
                >
                  About Evalo
                </Link>
                <Link
                  href={!loading && user ? dashboardHref : "/login"}
                  className="inline-flex items-center gap-2 rounded-lg gradient-bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors"
                >
                  <span>{!loading && user ? "Open Dashboard" : "Sign In"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
