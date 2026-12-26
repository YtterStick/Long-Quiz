"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { teacher as teacherApi } from "@/lib/api";
import {
  ScanLine,
  ArrowRight,
  Plus,
  Monitor,
  Users,
  BookOpen,
  ChevronRight,
  Download,
  Loader2,
} from "lucide-react";
import { PasswordChangeModal } from "@/components/PasswordChangeModal";
import { SkeletonDashboardPage } from "@/components/ui/Skeleton";
import { CharacterCreatorModal } from "@/components/avatar/CharacterCreatorModal";
import { toTitleCaseName, formatCourseLabel } from "@/lib/format";
import {
  StudentAvatarConfig,
  parseAvatarConfig,
  DEFAULT_TEACHER_AVATAR_CONFIG,
} from "@/types/avatar";

const SECTION_ACCENTS = [
  "border-l-[#165B33]",
  "border-l-[#B45309]",
  "border-l-[#335C67]",
  "border-l-[#8B3A3A]",
  "border-l-[#5B4B8A]",
];

interface SectionSummary {
  id: string;
  name: string;
  subject: string;
  student_count: number;
  average_score_pct?: number | null;
  last_exam_title?: string | null;
}

interface ExamSummary {
  id: string;
  title: string;
  total_questions: number;
  is_online_active?: boolean;
  is_grades_released?: boolean;
  submission_count?: number;
  assigned_student_count?: number;
  created_at: string;
}

export default function TeacherDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState({
    total_sections: 0,
    total_students: 0,
    total_exams: 0,
    total_submissions: 0,
  });
  const [sections, setSections] = useState<SectionSummary[]>([]);
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [closetModalOpen, setClosetModalOpen] = useState(false);
  const [teacherAvatar, setTeacherAvatar] = useState<StudentAvatarConfig>(DEFAULT_TEACHER_AVATAR_CONFIG);
  const [exportingExamId, setExportingExamId] = useState<string | null>(null);

  const handleExportExamCsv = async (exam: ExamSummary) => {
    setExportingExamId(exam.id);
    try {
      const subs = await teacherApi.listSubmissions(exam.id);
      const esc = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
      const header = ["Student ID", "Student Name", "Score", "Max Score", "Percentage", "Submitted At"].join(",");
      const lines = subs.map((s) => {
        const omr = s.student ? String(s.student.student_number).padStart(6, "0") : "";
        const fullId = omr ? `02000${omr}` : s.student_id;
        const name = s.student?.user
          ? toTitleCaseName(`${s.student.user.first_name} ${s.student.user.last_name}`)
          : "Student";
        const pct = s.max_score ? `${Math.round((s.total_score / s.max_score) * 100)}%` : "0%";
        const dt = s.scanned_at ? new Date(s.scanned_at).toLocaleString() : "";
        return [esc(fullId), esc(name), s.total_score, s.max_score, esc(pct), esc(dt)].join(",");
      });
      const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const slug = exam.title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
      a.download = `${slug || "exam"}_grades.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export exam CSV:", err);
    } finally {
      setExportingExamId(null);
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "TEACHER")) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && user.role === "TEACHER") {
      Promise.allSettled([
        teacherApi.getDashboard().then(setStats),
        teacherApi.listSections().then(setSections),
        teacherApi.listExams(false).then((data) => setExams(data as ExamSummary[])),
      ]).finally(() => setLoading(false));

      const stored = typeof window !== "undefined" ? localStorage.getItem(`evalo_teacher_avatar_${user.id}`) : null;
      if (stored) {
        const cfg = parseAvatarConfig(stored);
        setTeacherAvatar(cfg);
      } else {
        teacherApi
          .getProfile()
          .then((p) => {
            const cfg = parseAvatarConfig(p.avatar_config || JSON.stringify(DEFAULT_TEACHER_AVATAR_CONFIG));
            setTeacherAvatar(cfg);
          })
          .catch(() => {
            setTeacherAvatar(DEFAULT_TEACHER_AVATAR_CONFIG);
          });
      }
    }
  }, [user]);

  const handleSaveAvatar = async (config: StudentAvatarConfig) => {
    if (!user) return;
    try {
      await teacherApi.updateProfile({
        avatar_config: JSON.stringify(config),
        bio: config.bio,
      });
      setTeacherAvatar(config);
      if (typeof window !== "undefined") {
        localStorage.setItem(`evalo_teacher_avatar_${user.id}`, JSON.stringify(config));
        window.dispatchEvent(new Event("evalo_avatar_updated"));
      }
    } catch (err) {
      console.error("Failed to update teacher character:", err);
    }
  };

  if (authLoading || !user || user.role !== "TEACHER" || loading) {
    return <SkeletonDashboardPage role="teacher" />;
  }

  const firstName = user?.first_name ? toTitleCaseName(user.first_name) : "Faculty";
  const sortedSections = [...sections].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#F4F4F5]">
      <Navbar
        onOpenPasswordModal={() => setPasswordModalOpen(true)}
        onOpenCloset={() => setClosetModalOpen(true)}
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 pb-24 sm:pb-12 space-y-6">
        {/* Compact Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 dark:border-white/[0.12] pb-5">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-zinc-950 dark:text-zinc-100">
              Welcome back, {firstName}
            </h1>
            <p className="font-mono text-xs uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              Academic Year 2026 · Faculty Workspace
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/teacher/exams"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#165B33] hover:bg-[#114627] dark:bg-[#227A48] dark:hover:bg-[#1D6B3F] px-4 py-2 text-sm font-medium text-white transition-colors"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Create Exam</span>
            </Link>
          </div>
        </header>

        {/* KPI Strip (Elevated Warm Paper / Warm Graphite Grid) */}
        <section aria-label="Faculty Overview">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200 dark:divide-white/[0.10] border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] rounded-lg shadow-[0_1px_3px_rgba(24,24,27,0.06)]">
            <div className="p-4 sm:p-5 space-y-1.5">
              <p className="font-mono text-xs uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                My Sections
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">
                {stats.total_sections}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Active class sections</p>
            </div>

            <div className="p-4 sm:p-5 space-y-1.5">
              <p className="font-mono text-xs uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                Enrolled Students
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">
                {stats.total_students}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Total student roster</p>
            </div>

            <div className="p-4 sm:p-5 space-y-1.5">
              <p className="font-mono text-xs uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                Created Exams
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">
                {stats.total_exams}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Questionnaires &amp; keys</p>
            </div>

            <div className="p-4 sm:p-5 space-y-1.5">
              <p className="font-mono text-xs uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                Graded Submissions
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">
                {stats.total_submissions}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Bubble sheets scored</p>
            </div>
          </div>
        </section>

        {/* Compact Quick-Launch Bar */}
        <section aria-label="Quick Workflows">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-white/[0.10] border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] rounded-lg shadow-[0_1px_3px_rgba(24,24,27,0.06)] overflow-hidden">
            <Link
              href="/teacher/scan"
              className="group flex items-center justify-between gap-4 p-4 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <ScanLine className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] transition-colors shrink-0" />
                  <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                    OMR Bubble Sheet Scanner
                  </h2>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  Grade printed sheets via camera or image upload.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#71717A] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>

            <Link
              href="/teacher/exams"
              className="group flex items-center justify-between gap-4 p-4 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] transition-colors shrink-0" />
                  <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                    Live Online Exam Lobbies
                  </h2>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  Synchronized lobbies with focus-exit strike logs.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#71717A] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>

            <Link
              href="/teacher/exams?ai=true"
              className="group flex items-center justify-between gap-4 p-4 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] transition-colors shrink-0" />
                  <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                    Handout Exam Generator
                  </h2>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  Draft questions and A–D keys from lecture PDFs.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#71717A] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          </div>
        </section>

        {/* 2-Column Workspace Below */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: My Class Sections */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold tracking-[-0.02em] text-zinc-950 dark:text-zinc-100">
                  My Class Sections
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Assigned student rosters and section performance
                </p>
              </div>
              <Link
                href="/teacher/sections"
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] px-3 py-1.5 text-sm font-medium text-zinc-950 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
              >
                <span>Manage Sections</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
              </Link>
            </div>

            {sortedSections.length === 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-dashed border-zinc-300 dark:border-white/[0.16] bg-white dark:bg-[#111114] p-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-zinc-950 dark:text-zinc-100">
                    No class sections created yet
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Create a section to import students and assign exams.
                  </p>
                </div>
                <Link
                  href="/teacher/sections"
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/[0.12] px-3 py-1.5 text-sm font-medium text-zinc-950 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>Create Section</span>
                </Link>
              </div>
            ) : (
              <div className="border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] rounded-lg shadow-[0_1px_3px_rgba(24,24,27,0.06)] divide-y divide-zinc-200 dark:divide-white/[0.10] overflow-hidden">
                {sortedSections.map((section, idx) => (
                  <Link
                    key={section.id}
                    href={`/teacher/sections?section=${encodeURIComponent(section.name)}`}
                    className={`group flex items-center justify-between gap-4 p-4 border-l-[3px] ${SECTION_ACCENTS[idx % SECTION_ACCENTS.length]} hover:bg-zinc-100 dark:hover:bg-white/[0.05] transition-colors`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                          {section.name}
                        </span>
                        <span className="rounded border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-700 dark:text-zinc-300 truncate max-w-[180px]">
                          {formatCourseLabel(section.subject)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {section.average_score_pct !== null && section.average_score_pct !== undefined
                          ? `Section average: ${Math.round(section.average_score_pct)}%`
                          : section.last_exam_title
                          ? `Last exam: ${section.last_exam_title}`
                          : "No graded exams yet"}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                        <Users className="h-3.5 w-3.5 text-[#71717A]" />
                        {section.student_count}
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#71717A] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Right Column: Recent Questionnaires & Exams */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold tracking-[-0.02em] text-zinc-950 dark:text-zinc-100">
                  Recent Questionnaires &amp; Exams
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Answer keys, bubble sheets, and grade releases
                </p>
              </div>
              <Link
                href="/teacher/exams"
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] px-3 py-1.5 text-sm font-medium text-zinc-950 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
              >
                <span>View All Exams</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
              </Link>
            </div>

            {exams.length === 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-dashed border-zinc-300 dark:border-white/[0.16] bg-white dark:bg-[#111114] p-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-zinc-950 dark:text-zinc-100">
                    No exams created yet
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Build an exam manually or generate one from lecture handouts.
                  </p>
                </div>
                <Link
                  href="/teacher/exams"
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/[0.12] px-3 py-1.5 text-sm font-medium text-zinc-950 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>Create Exam</span>
                </Link>
              </div>
            ) : (
              <div className="border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] rounded-lg shadow-[0_1px_3px_rgba(24,24,27,0.06)] divide-y divide-zinc-200 dark:divide-white/[0.10]">
                {exams.slice(0, 4).map((exam) => {
                  const gradedCount = exam.submission_count ?? 0;
                  const targetCount =
                    exam.assigned_student_count && exam.assigned_student_count > 0
                      ? exam.assigned_student_count
                      : stats.total_students;
                  const remainingCount = targetCount > 0 ? Math.max(0, targetCount - gradedCount) : 0;
                  const hasRemaining = targetCount > 0 && remainingCount > 0;
                  const progressPct =
                    targetCount > 0 ? Math.min(100, Math.round((gradedCount / targetCount) * 100)) : 0;

                  return (
                    <div key={exam.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              {exam.total_questions} Questions
                            </span>
                            <span className="text-[#D6D3CD] dark:text-[#4D515C]">·</span>
                            {exam.is_online_active ? (
                              <span className="inline-flex items-center gap-1.5 rounded border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#165B33] dark:bg-[#34D399] shrink-0" />
                                Online Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#71717A] shrink-0" />
                                Paper / Offline
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                            {exam.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleExportExamCsv(exam)}
                            disabled={exportingExamId === exam.id}
                            className="inline-flex items-center justify-center rounded-md border border-zinc-200 dark:border-white/[0.12] p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
                            title="Export CSV"
                            aria-label="Export CSV"
                          >
                            {exportingExamId === exam.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <Link
                            href="/teacher/exams"
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-white/[0.12] px-2.5 py-1.5 text-xs font-medium text-zinc-950 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
                          >
                            <span>Manage</span>
                          </Link>
                          <Link
                            href="/teacher/scan"
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              hasRemaining
                                ? "bg-[#18181B] hover:bg-[#27272A] text-[#FAFAFA] dark:bg-[#E4E4E7] dark:hover:bg-white dark:text-[#09090B]"
                                : "border border-zinc-200 dark:border-white/[0.12] text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                            }`}
                          >
                            <ScanLine className="h-3.5 w-3.5 shrink-0" />
                            <span>Grade</span>
                          </Link>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                          <span>
                            {targetCount > 0
                              ? `${gradedCount} / ${targetCount} submissions graded`
                              : `${gradedCount} submissions graded`}
                          </span>
                          {targetCount > 0 && (
                            <span className={hasRemaining ? "text-[#B45309] dark:text-[#FBBF24] font-semibold" : "text-[#7C3AED] dark:text-[#A78BFA] font-semibold"}>
                              {hasRemaining ? `${remainingCount} left` : "All graded"}
                            </span>
                          )}
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden">
                          <div
                            style={{ width: `${progressPct}%` }}
                            className="h-full bg-[#165B33] dark:bg-[#34D399] transition-all duration-300"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <PasswordChangeModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        onOpenCloset={() => setClosetModalOpen(true)}
      />

      <CharacterCreatorModal
        isOpen={closetModalOpen}
        onClose={() => setClosetModalOpen(false)}
        initialConfig={teacherAvatar}
        studentName={
          user?.first_name
            ? toTitleCaseName(`${user.first_name} ${user.last_name || ""}`)
            : "Faculty Teacher"
        }
        role="TEACHER"
        onSave={handleSaveAvatar}
      />
    </div>
  );
}
