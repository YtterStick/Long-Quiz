"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  LogOut,
  Shield,
  GraduationCap,
  School,
  Settings,
  LayoutDashboard,
  FileText,
  ScanLine,
  ChevronDown,
  Sun,
  Moon,
  PenTool,
  Award,
  BookOpen,
  Users,
} from "lucide-react";
import { ExamIcon } from "@/components/ui/ExamIcon";
import { MobileNav } from "@/components/MobileNav";
import { ConfirmModal } from "@/components/ConfirmModal";
import { StudentNotificationBell } from "@/components/StudentNotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useTheme } from "@/lib/theme-context";
import { CharacterCreatorModal } from "@/components/avatar/CharacterCreatorModal";
import { toTitleCaseName } from "@/lib/format";
import {
  StudentAvatarConfig,
  parseAvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_TEACHER_AVATAR_CONFIG,
} from "@/types/avatar";
import { teacher as teacherApi, student as studentApi } from "@/lib/api";

interface NavbarProps {
  onOpenPasswordModal?: () => void;
  onOpenCloset?: () => void;
}

export function Navbar({ onOpenPasswordModal, onOpenCloset }: NavbarProps) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [userAvatar, setUserAvatar] = useState<StudentAvatarConfig | null>(null);
  const [closetModalOpen, setClosetModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user?.role === "STUDENT" || user?.role === "TEACHER") {
      const isTeacher = user.role === "TEACHER";
      const storageKey = isTeacher ? `evalo_teacher_avatar_${user.id}` : `evalo_student_avatar_${user.id}`;
      const defaultCfg = isTeacher ? DEFAULT_TEACHER_AVATAR_CONFIG : DEFAULT_AVATAR_CONFIG;

      const loadAvatar = () => {
        const stored = typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
        if (stored) {
          setUserAvatar(parseAvatarConfig(stored));
        } else {
          // If not in localStorage, fetch from backend profile and cache it
          if (isTeacher) {
            teacherApi
              .getProfile()
              .then((p) => {
                const cfg = parseAvatarConfig(p.avatar_config || JSON.stringify(defaultCfg));
                setUserAvatar(cfg);
                if (typeof window !== "undefined") {
                  localStorage.setItem(storageKey, JSON.stringify(cfg));
                }
              })
              .catch(() => setUserAvatar(defaultCfg));
          } else {
            studentApi
              .getProfile()
              .then((p) => {
                const cfg = parseAvatarConfig(p.avatar_config || JSON.stringify(defaultCfg));
                setUserAvatar(cfg);
                if (typeof window !== "undefined") {
                  localStorage.setItem(storageKey, JSON.stringify(cfg));
                }
              })
              .catch(() => setUserAvatar(defaultCfg));
          }
        }
      };

      loadAvatar();
      window.addEventListener("evalo_avatar_updated", loadAvatar);
      return () => window.removeEventListener("evalo_avatar_updated", loadAvatar);
    }
  }, [user]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // NOTE: All hooks must run before any early return. Previously these lived below
  // `if (!user) return null`, which crashed the page ("This page couldn't load")
  // the moment logout cleared the user, because React saw fewer hooks than before.
  const [studentCurrentTab, setStudentCurrentTab] = useState<string>("dashboard");

  useEffect(() => {
    if (user?.role === "STUDENT") {
      const syncFromLocation = () => {
        if (pathname.startsWith("/student/reviewer")) {
          setStudentCurrentTab("reviewers");
          return;
        }
        if (pathname.startsWith("/student/dashboard") && typeof window !== "undefined") {
          const tab = new URLSearchParams(window.location.search).get("tab") || "dashboard";
          setStudentCurrentTab(tab);
        }
      };

      syncFromLocation();

      const handler = (e: Event) => {
        const detail = (e as CustomEvent).detail;
        if (detail) {
          setStudentCurrentTab(detail);
        }
      };
      window.addEventListener("studentTabChange", handler);
      window.addEventListener("popstate", syncFromLocation);
      return () => {
        window.removeEventListener("studentTabChange", handler);
        window.removeEventListener("popstate", syncFromLocation);
      };
    }
  }, [user, pathname]);

  if (!user) return null;

  const effectiveAvatar =
    userAvatar ||
    (user.role === "TEACHER"
      ? DEFAULT_TEACHER_AVATAR_CONFIG
      : user.role === "STUDENT"
      ? DEFAULT_AVATAR_CONFIG
      : null);

  const roleColors = {
    ADMIN: "bg-tan-ghost text-tan border-tan-border",
    TEACHER: "bg-steel-ghost text-steel border-steel-border",
    STUDENT: "bg-sage-ghost text-sage border-sage-border",
  };

  const teacherNav = [
    { href: "/teacher/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/teacher/sections", label: "Sections", icon: School },
    { href: "/teacher/students", label: "Students", icon: Users },
    { href: "/teacher/exams", label: "Exams", icon: FileText },
    { href: "/teacher/scan", label: "Scan Sheet", icon: ScanLine },
  ];

  const studentNav = [
    { href: "/student/dashboard", tab: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/student/dashboard?tab=available", tab: "available", label: "Available Exams", icon: PenTool },
    { href: "/student/dashboard?tab=grades", tab: "grades", label: "My Graded Exams", icon: Award },
    { href: "/student/reviewer", tab: "reviewers", label: "Study Reviewers", icon: BookOpen },
    { href: "/student/dashboard?tab=friends", tab: "friends", label: "Friends Circle", icon: Users },
  ];

  const homeHref = user
    ? user.role === "ADMIN"
      ? "/admin/dashboard"
      : user.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard"
    : "/";

  const firstName = toTitleCaseName(user.first_name || "") || user.username;
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";

  const activeBreadcrumbLabel = (() => {
    if (user.role === "TEACHER") {
      const match = teacherNav.find((n) => n.href === normalizedPath);
      return match ? match.label : "Workspace";
    }
    if (user.role === "STUDENT") {
      if (pathname.startsWith("/student/reviewer")) return "Study Reviewers";
      const match = studentNav.find((n) => n.tab === studentCurrentTab);
      return match ? match.label : "Dashboard";
    }
    return "Admin";
  })();

  const isWorkspaceShell = user.role === "TEACHER" || user.role === "STUDENT";

  return (
    <>
      {/* Tactiq Dual-Layer Left Workspace Sidebar (Desktop) */}
      {isWorkspaceShell && (
        <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-[256px] border-r border-zinc-200 dark:border-white/[0.12] bg-[#F4F4F5] dark:bg-[#0F0F13]">
          {/* Far-Left Suite App Rail (52px) */}
          <div className="flex w-[52px] shrink-0 flex-col items-center justify-between border-r border-zinc-200 dark:border-white/[0.10] py-3 bg-[#EFEFF1] dark:bg-[#0B0B0E]">
            <div className="flex flex-col items-center gap-3">
              <Link
                href={homeHref}
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors"
                title="Evalo Home"
              >
                <ExamIcon className="h-6 w-6" />
              </Link>
              <div className="h-px w-5 bg-zinc-300 dark:bg-white/[0.10]" />
              <Link
                href={homeHref}
                title={user.role === "TEACHER" ? "Faculty Portal" : "Student Portal"}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C3AED] text-white shadow-xs"
              >
                {user.role === "TEACHER" ? (
                  <School className="h-4.5 w-4.5" />
                ) : (
                  <GraduationCap className="h-4.5 w-4.5" />
                )}
              </Link>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                title={`Switch to ${theme === "dark" ? "Light" : "Dark"} mode`}
                aria-label="Toggle theme"
                className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              {onOpenPasswordModal && (
                <button
                  type="button"
                  onClick={onOpenPasswordModal}
                  title="Account Settings"
                  aria-label="Account Settings"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  <Settings className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Workspace Module Column (204px) */}
          <div className="flex flex-1 min-w-0 flex-col justify-between p-3">
            <div className="space-y-4">
              {/* Workspace Switcher / Brand Header */}
              <div className="flex items-center justify-between gap-2 px-2 py-1">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
                    Evalo
                  </p>
                  <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                    {firstName}&apos;s Workspace
                  </p>
                </div>
                <span className="rounded border border-zinc-300/80 dark:border-white/[0.12] bg-white dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 shrink-0">
                  {user.role === "TEACHER" ? "FACULTY" : "STUDENT"}
                </span>
              </div>

              <div className="space-y-1">
                <p className="px-2 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-500">
                  {user.role === "TEACHER" ? "Faculty Workspace" : "Student Workspace"}
                </p>

                {user.role === "TEACHER" &&
                  teacherNav.map((item) => {
                    const isActive = normalizedPath === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                          isActive
                            ? "bg-zinc-200/80 text-zinc-950 font-medium dark:bg-white/[0.09] dark:text-zinc-100"
                            : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? "text-[#7C3AED] dark:text-[#A78BFA]" : "text-zinc-400 dark:text-zinc-500"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}

                {user.role === "STUDENT" &&
                  studentNav.map((item) => {
                    const isReviewerRoute = pathname.startsWith("/student/reviewer");
                    const isActive = isReviewerRoute
                      ? item.tab === "reviewers"
                      : pathname.startsWith("/student/dashboard")
                      ? studentCurrentTab === item.tab
                      : false;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.tab}
                        href={item.href}
                        onClick={(e) => {
                          if (pathname.startsWith("/student/dashboard")) {
                            if (item.tab === "reviewers") return;
                            e.preventDefault();
                            setStudentCurrentTab(item.tab);
                            window.dispatchEvent(new CustomEvent("studentTabChange", { detail: item.tab }));
                            const url =
                              item.tab === "dashboard"
                                ? "/student/dashboard"
                                : `/student/dashboard?tab=${item.tab}`;
                            window.history.pushState({}, "", url);
                          }
                        }}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                          isActive
                            ? "bg-zinc-200/80 text-zinc-950 font-medium dark:bg-white/[0.09] dark:text-zinc-100"
                            : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? "text-[#7C3AED] dark:text-[#A78BFA]" : "text-zinc-400 dark:text-zinc-500"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
              </div>
            </div>

            {/* Bottom-Pinned Primary CTA */}
            <div className="pt-3 border-t border-zinc-200 dark:border-white/[0.10] space-y-2">
              {user.role === "TEACHER" ? (
                <Link
                  href="/teacher/exams"
                  className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#18181B] px-3 py-2 text-xs font-semibold text-[#FAFAFA] hover:bg-[#27272A] dark:bg-[#E4E4E7] dark:text-[#09090B] dark:hover:bg-white transition-colors"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Create Exam</span>
                </Link>
              ) : (
                <Link
                  href="/student/reviewer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#18181B] px-3 py-2 text-xs font-semibold text-[#FAFAFA] hover:bg-[#27272A] dark:bg-[#E4E4E7] dark:text-[#09090B] dark:hover:bg-white transition-colors"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Study Reviewers</span>
                </Link>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* Top Breadcrumb Bar */}
      <header className="sticky top-0 z-30 w-full border-b border-zinc-200 dark:border-white/[0.12] bg-[#FAFAFA]/90 dark:bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Left: Mobile Brand + Desktop Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href={homeHref}
              className={`flex items-center gap-2 ${isWorkspaceShell ? "md:hidden" : ""}`}
            >
              <ExamIcon className="h-6 w-6 shrink-0" />
              <span className="font-display text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-100">
                Evalo
              </span>
            </Link>

            {isWorkspaceShell && (
              <div className="hidden md:flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-medium text-zinc-600 dark:text-zinc-400">
                  {firstName}&apos;s Workspace
                </span>
                <span className="text-zinc-400 dark:text-zinc-600">/</span>
                <span className="text-zinc-500 dark:text-zinc-400">
                  {user.role === "TEACHER" ? "Faculty" : "Student"}
                </span>
                <span className="text-zinc-400 dark:text-zinc-600">/</span>
                <span className="font-medium text-zinc-950 dark:text-zinc-100">
                  {activeBreadcrumbLabel}
                </span>
              </div>
            )}
          </div>

          {/* Right Controls: Notification Bell, Theme, User Profile */}
          <div className="flex items-center gap-2">
            {user.role !== "TEACHER" && user.role !== "STUDENT" && <ThemeToggle />}
            {user.role === "STUDENT" && <StudentNotificationBell />}

            {/* User Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 rounded-md border border-zinc-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.04] px-2.5 py-1.5 hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition-colors focus:outline-none cursor-pointer"
              >
                <div className="relative">
                  <UserAvatar
                    name={toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`) || user.username}
                    avatarUrl={user.avatar_url}
                    size="xs"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-1 ring-white dark:ring-[#09090B]" />
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-medium text-zinc-950 dark:text-zinc-100">
                    {toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`)}
                  </p>
                </div>
                <ChevronDown className={`h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Dropdown Menu */}
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-lg border border-zinc-200 dark:border-white/[0.14] bg-white dark:bg-[#141418] p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150 z-50">
                  <div className="flex items-center gap-2.5 px-2.5 py-2.5 border-b border-zinc-200 dark:border-white/[0.10] mb-1">
                    <UserAvatar
                      name={toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`) || user.username}
                      avatarUrl={user.avatar_url}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                        {toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`)}
                      </p>
                      <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {user.microsoft_email || `@${user.username}`}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mt-0.5">
                        Microsoft 365 SSO
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      if (onOpenPasswordModal) onOpenPasswordModal();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                  >
                    <Settings className="h-4 w-4 text-zinc-400 shrink-0" />
                    <span>Account Settings</span>
                  </button>

                  {/* Inline Segmented Theme Switcher */}
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                    <div className="flex items-center gap-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {theme === "dark" ? (
                        <Moon className="h-4 w-4 text-zinc-400 shrink-0" />
                      ) : (
                        <Sun className="h-4 w-4 text-zinc-400 shrink-0" />
                      )}
                      <span>Theme</span>
                    </div>
                    <div className="inline-flex rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.04] p-0.5">
                      <button
                        type="button"
                        onClick={() => setTheme("light")}
                        className={`rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          theme === "light"
                            ? "bg-[#18181B] text-[#FAFAFA]"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                        }`}
                      >
                        Light
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheme("dark")}
                        className={`rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          theme === "dark"
                            ? "bg-[#E4E4E7] text-[#09090B]"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                        }`}
                      >
                        Dark
                      </button>
                    </div>
                  </div>

                  <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    Term: AY 2026
                  </div>

                  <div className="my-1 border-t border-zinc-200 dark:border-white/[0.10]" />

                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      setLogoutModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <MobileNav />

      {/* Logout Confirmation Dialog */}
      <ConfirmModal
        isOpen={logoutModalOpen}
        title="Sign out of Evalo?"
        message="You will be returned to the sign-in screen. Any unsaved changes on this page may be lost."
        confirmText="Sign Out"
        cancelText="Cancel"
        variant="default"
        onConfirm={() => {
          setLogoutModalOpen(false);
          logout();
        }}
        onCancel={() => setLogoutModalOpen(false)}
      />

      {/* Standalone Wardrobe / Avatar Studio Modal */}
      {user && (user.role === "STUDENT" || user.role === "TEACHER") && (
        <CharacterCreatorModal
          isOpen={closetModalOpen}
          onClose={() => setClosetModalOpen(false)}
          initialConfig={effectiveAvatar || undefined}
          studentName={toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`)}
          role={user.role as "STUDENT" | "TEACHER"}
          onSave={async (config) => {
            if (user.role === "TEACHER") {
              await teacherApi.updateProfile({
                avatar_config: JSON.stringify(config),
                bio: config.bio,
              });
              if (typeof window !== "undefined") {
                localStorage.setItem(`evalo_teacher_avatar_${user.id}`, JSON.stringify(config));
              }
            } else {
              await studentApi.updateProfile({
                avatar_config: JSON.stringify(config),
                bio: config.bio,
              });
              if (typeof window !== "undefined") {
                localStorage.setItem(`evalo_student_avatar_${user.id}`, JSON.stringify(config));
              }
            }
            setUserAvatar(config);
            if (typeof window !== "undefined") {
              window.dispatchEvent(new Event("evalo_avatar_updated"));
            }
          }}
        />
      )}
    </>
  );
}
