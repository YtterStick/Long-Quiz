"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  LogOut,
  ShieldCheck,
  School,
  FileText,
  ScanLine,
  ChevronDown,
  Sun,
  Moon,
  Monitor,
  PenTool,
  Award,
  BookOpen,
  Users,
  Plus,
  Search,
  Sparkles,
  UserCog,
} from "lucide-react";
import { ExamIcon } from "@/components/ui/ExamIcon";
import { MobileNav } from "@/components/MobileNav";
import { ConfirmModal } from "@/components/ConfirmModal";
import { StudentNotificationBell } from "@/components/StudentNotificationBell";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { CommandSearchModal } from "@/components/ui/CommandSearchModal";
import { useTheme, Theme } from "@/lib/theme-context";
import { CharacterCreatorModal } from "@/components/avatar/CharacterCreatorModal";
import { toTitleCaseName } from "@/lib/format";
import {
  StudentAvatarConfig,
  parseAvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_TEACHER_AVATAR_CONFIG,
} from "@/types/avatar";
import { teacher as teacherApi, student as studentApi } from "@/lib/api";

type PresenceStatus = "available" | "busy" | "dnd" | "away";

const STATUS_OPTIONS: Array<{
  id: PresenceStatus;
  label: string;
  dotClass: string;
}> = [
  { id: "available", label: "Available", dotClass: "bg-emerald-500" },
  { id: "busy", label: "Busy", dotClass: "bg-amber-500" },
  { id: "dnd", label: "Do Not Disturb", dotClass: "bg-rose-500" },
  { id: "away", label: "Away", dotClass: "bg-zinc-400" },
];

interface NavbarProps {
  onOpenPasswordModal?: () => void;
  onOpenCloset?: () => void;
}

export function Navbar({ onOpenPasswordModal }: NavbarProps) {
  const { user, logout } = useAuth();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [userAvatar, setUserAvatar] = useState<StudentAvatarConfig | null>(null);
  const [closetModalOpen, setClosetModalOpen] = useState(false);
  const [presence, setPresence] = useState<PresenceStatus>("available");
  const [studentCurrentTab, setStudentCurrentTab] = useState<string>("dashboard");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const quickCreateRef = useRef<HTMLDivElement>(null);
  const appearanceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("evalo_presence_status") as PresenceStatus | null;
      if (saved && STATUS_OPTIONS.some((s) => s.id === saved)) {
        setPresence(saved);
      }
    } catch {}
  }, []);

  const updatePresence = (next: PresenceStatus) => {
    setPresence(next);
    try {
      localStorage.setItem("evalo_presence_status", next);
    } catch {}
  };

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (user?.role === "STUDENT" || user?.role === "TEACHER") {
      const isTeacher = user.role === "TEACHER";
      const storageKey = isTeacher ? `evalo_teacher_avatar_${user.id}` : `evalo_student_avatar_${user.id}`;
      const defaultCfg = isTeacher ? DEFAULT_TEACHER_AVATAR_CONFIG : DEFAULT_AVATAR_CONFIG;

      const loadAvatar = () => {
        const stored = typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
        if (stored) {
          setUserAvatar(parseAvatarConfig(stored));
        } else if (isTeacher) {
          teacherApi
            .getProfile()
            .then((p) => {
              const cfg = parseAvatarConfig(p.avatar_config || JSON.stringify(defaultCfg));
              setUserAvatar(cfg);
              try {
                localStorage.setItem(storageKey, JSON.stringify(cfg));
              } catch {}
            })
            .catch(() => setUserAvatar(defaultCfg));
        } else {
          studentApi
            .getProfile()
            .then((p) => {
              const cfg = parseAvatarConfig(p.avatar_config || JSON.stringify(defaultCfg));
              setUserAvatar(cfg);
              try {
                localStorage.setItem(storageKey, JSON.stringify(cfg));
              } catch {}
            })
            .catch(() => setUserAvatar(defaultCfg));
        }
      };

      loadAvatar();
      window.addEventListener("evalo_avatar_updated", loadAvatar);
      return () => window.removeEventListener("evalo_avatar_updated", loadAvatar);
    }
  }, [user]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
      if (quickCreateRef.current && !quickCreateRef.current.contains(event.target as Node)) {
        setQuickCreateOpen(false);
      }
      if (appearanceRef.current && !appearanceRef.current.contains(event.target as Node)) {
        setAppearanceOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
        if (detail) setStudentCurrentTab(detail);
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

  const teacherNav = [
    { href: "/teacher/sections", label: "Sections", icon: School },
    { href: "/teacher/students", label: "Students", icon: Users },
    { href: "/teacher/exams", label: "Exams", icon: FileText },
    { href: "/teacher/scan", label: "Scan Sheet", icon: ScanLine },
  ];

  const studentNav = [
    { href: "/student/dashboard?tab=available", tab: "available", label: "Available Exams", icon: PenTool },
    { href: "/student/dashboard?tab=grades", tab: "grades", label: "My Graded Exams", icon: Award },
    { href: "/student/reviewer", tab: "reviewers", label: "Study Reviewers", icon: BookOpen },
    { href: "/student/dashboard?tab=friends", tab: "friends", label: "Friends Circle", icon: Users },
  ];

  const homeHref =
    user.role === "ADMIN"
      ? "/admin/dashboard"
      : user.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const activeStatus = STATUS_OPTIONS.find((s) => s.id === presence) || STATUS_OPTIONS[0];
  const fullName = toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`) || user.username;

  const navigateStudentTab = (tab: string, href: string) => {
    setDropdownOpen(false);
    setQuickCreateOpen(false);
    if (tab === "reviewers") {
      router.push("/student/reviewer");
      return;
    }
    if (pathname.startsWith("/student/dashboard")) {
      setStudentCurrentTab(tab);
      window.dispatchEvent(new CustomEvent("studentTabChange", { detail: tab }));
      const url = tab === "dashboard" ? "/student/dashboard" : `/student/dashboard?tab=${tab}`;
      window.history.pushState({}, "", url);
    } else {
      router.push(href);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-white/[0.12] bg-[#FAFAFA]/92 dark:bg-[#09090B]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5">
          {/* Left: Evalo Brand + Compact Inline Nav */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={homeHref}
              className="flex items-center gap-2.5 shrink-0"
              title="Go to Dashboard"
            >
              <ExamIcon className="h-7 w-7 shrink-0" />
              <span className="font-display text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-100 leading-none">
                Evalo
              </span>
            </Link>

            {user.role === "TEACHER" && (
              <nav className="hidden lg:inline-flex items-center gap-4 ml-3">
                {teacherNav.map((item) => {
                  const isActive = normalizedPath === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex h-14 items-center gap-1.5 border-b-2 text-[13px] whitespace-nowrap transition-colors select-none ${
                        isActive
                          ? "border-[#7C3AED] text-zinc-950 font-semibold dark:border-[#A78BFA] dark:text-zinc-100"
                          : "border-transparent text-zinc-600 hover:text-zinc-950 font-medium dark:text-zinc-400 dark:hover:text-zinc-100"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? "text-[#7C3AED] dark:text-[#A78BFA]"
                            : "text-zinc-400 dark:text-zinc-500"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}

            {user.role === "STUDENT" && (
              <nav className="hidden lg:inline-flex items-center gap-4 ml-3">
                {studentNav.map((item) => {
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
                        if (pathname.startsWith("/student/dashboard") && item.tab !== "reviewers") {
                          e.preventDefault();
                          navigateStudentTab(item.tab, item.href);
                        }
                      }}
                      className={`flex h-14 items-center gap-1.5 border-b-2 text-[13px] whitespace-nowrap transition-colors select-none cursor-pointer ${
                        isActive
                          ? "border-[#7C3AED] text-zinc-950 font-semibold dark:border-[#A78BFA] dark:text-zinc-100"
                          : "border-transparent text-zinc-600 hover:text-zinc-950 font-medium dark:text-zinc-400 dark:hover:text-zinc-100"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? "text-[#7C3AED] dark:text-[#A78BFA]"
                            : "text-zinc-400 dark:text-zinc-500"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Center: Global Search (Ctrl+K) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden sm:flex flex-1 max-w-xs items-center justify-between gap-2 h-8 rounded-lg border border-zinc-200 dark:border-white/[0.12] bg-zinc-100/80 dark:bg-white/[0.04] px-3 text-xs text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-white/[0.22] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="truncate">
                {user.role === "TEACHER"
                  ? "Search exams, sections..."
                  : "Search exams, reviewers..."}
              </span>
            </span>
            <kbd className="hidden md:inline-flex items-center rounded border border-zinc-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 dark:text-zinc-400 shrink-0">
              Ctrl K
            </kbd>
          </button>

          {/* Right: Quick Create, Mobile Search, Notifications, User Profile */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="sm:hidden flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-white/[0.04] text-zinc-500 dark:text-zinc-400 cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* + Quick Create Dropdown */}
            {(user.role === "TEACHER" || user.role === "STUDENT") && (
              <div className="relative" ref={quickCreateRef}>
                <button
                  type="button"
                  onClick={() => setQuickCreateOpen((prev) => !prev)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/[0.16] bg-white dark:bg-white/[0.05] px-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.09] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-300" />
                  <span className="hidden sm:inline">Quick Create</span>
                  <ChevronDown className="h-3 w-3 text-zinc-400" />
                </button>

                {quickCreateOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-lg border border-zinc-200 dark:border-white/[0.14] bg-white dark:bg-[#141418] p-1.5 shadow-xl z-50">
                    {user.role === "TEACHER" ? (
                      <>
                        <p className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                          Faculty Quick Actions
                        </p>
                        <Link
                          href="/teacher/exams"
                          onClick={() => setQuickCreateOpen(false)}
                          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                        >
                          <FileText className="h-4 w-4 text-zinc-400" />
                          <span>New Exam &amp; Keys</span>
                        </Link>
                        <Link
                          href="/teacher/exams?ai=true"
                          onClick={() => setQuickCreateOpen(false)}
                          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                        >
                          <Sparkles className="h-4 w-4 text-amber-500" />
                          <span>Generate Exam (AI)</span>
                        </Link>
                        <Link
                          href="/teacher/scan"
                          onClick={() => setQuickCreateOpen(false)}
                          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                        >
                          <ScanLine className="h-4 w-4 text-emerald-500" />
                          <span>Scan Bubble Sheet</span>
                        </Link>
                        <Link
                          href="/teacher/sections"
                          onClick={() => setQuickCreateOpen(false)}
                          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                        >
                          <School className="h-4 w-4 text-[#7C3AED] dark:text-[#A78BFA]" />
                          <span>Manage Class Sections</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <p className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                          Student Quick Actions
                        </p>
                        <button
                          type="button"
                          onClick={() => navigateStudentTab("reviewers", "/student/reviewer")}
                          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                        >
                          <BookOpen className="h-4 w-4 text-emerald-500" />
                          <span>Study Reviewers Studio</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateStudentTab("available", "/student/dashboard?tab=available")}
                          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                        >
                          <PenTool className="h-4 w-4 text-amber-500" />
                          <span>Available Exams</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateStudentTab("grades", "/student/dashboard?tab=grades")}
                          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Award className="h-4 w-4 text-[#7C3AED] dark:text-[#A78BFA]" />
                          <span>My Graded Exams</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {user.role === "STUDENT" && <StudentNotificationBell />}

            {/* Appearance Dropdown (Light / Dark / System) */}
            <div className="relative" ref={appearanceRef}>
              <button
                type="button"
                onClick={() => {
                  setAppearanceOpen((prev) => !prev);
                  setDropdownOpen(false);
                  setQuickCreateOpen(false);
                }}
                aria-label="Appearance theme"
                title="Appearance"
                className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                {resolvedTheme === "dark" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>

              {appearanceOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl border border-zinc-200 dark:border-white/[0.14] bg-white dark:bg-[#18181B] shadow-2xl overflow-hidden z-50">
                  <div className="px-3.5 py-2.5 border-b border-zinc-200 dark:border-white/[0.10]">
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                      Appearance
                    </p>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    {(
                      [
                        { id: "light" as Theme, label: "Light", icon: Sun },
                        { id: "dark" as Theme, label: "Dark", icon: Moon },
                        { id: "system" as Theme, label: "System", icon: Monitor },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTheme(opt.id);
                            setAppearanceOpen(false);
                          }}
                          className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-zinc-100 dark:bg-white/[0.08] text-zinc-950 dark:text-zinc-100"
                              : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-950 dark:hover:text-zinc-100"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-400" />
                            <span>{opt.label}</span>
                          </span>
                          {active && (
                            <span className="h-1.5 w-1.5 rounded-full bg-zinc-950 dark:bg-zinc-100 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Tactiq-Style User Profile Avatar & Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-label="Open profile menu"
                className="flex items-center gap-2 rounded-full border border-transparent p-0.5 hover:border-zinc-200 dark:hover:border-white/[0.16] transition-colors focus:outline-none cursor-pointer"
              >
                <div className="relative">
                  <UserAvatar
                    name={fullName}
                    avatarUrl={user.avatar_url}
                    size="sm"
                  />
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ${activeStatus.dotClass} ring-2 ring-[#FAFAFA] dark:ring-[#09090B]`}
                  />
                </div>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-xl border border-zinc-200 dark:border-white/[0.14] bg-white dark:bg-[#18181B] shadow-2xl overflow-hidden z-50">
                  {/* Profile Header (Synced Microsoft 365 Photo & Info) */}
                  <div className="p-3 flex items-start gap-2.5 border-b border-zinc-200 dark:border-white/[0.10]">
                    <div className="relative shrink-0">
                      <UserAvatar
                        name={fullName}
                        avatarUrl={user.avatar_url}
                        size="md"
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ${activeStatus.dotClass} ring-2 ring-white dark:ring-[#18181B]`}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[13px] font-semibold text-zinc-950 dark:text-zinc-100 truncate leading-tight">
                        {fullName}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {user.microsoft_email || `@${user.username}`}
                      </p>
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E4E4E7] dark:bg-[#E4E4E7] px-1.5 py-[1px] text-[10px] font-semibold text-[#09090B]">
                          <ShieldCheck className="h-2.5 w-2.5" />
                          {user.role === "TEACHER"
                            ? "Faculty"
                            : user.role === "STUDENT"
                            ? "Student"
                            : "Administrator"}
                        </span>
                        <span className="inline-flex items-center rounded-full border border-zinc-200 dark:border-white/[0.14] bg-zinc-100 dark:bg-white/[0.06] px-1.5 py-[1px] text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
                          Microsoft 365
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 2x2 Status Selector */}
                  <div className="px-3 py-2.5 border-b border-zinc-200 dark:border-white/[0.10] space-y-1.5">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Status · {activeStatus.label}
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {STATUS_OPTIONS.map((opt) => {
                        const isSelected = presence === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updatePresence(opt.id)}
                            className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                              isSelected
                                ? "border-zinc-400 dark:border-white/30 bg-zinc-100 dark:bg-white/[0.09] text-zinc-950 dark:text-zinc-100"
                                : "border-transparent bg-zinc-50 dark:bg-white/[0.03] text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${opt.dotClass} shrink-0`} />
                            <span className="truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tactiq-Style Shortcuts List */}
                  <div className="p-1.5 border-b border-zinc-200 dark:border-white/[0.10] space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onOpenPasswordModal) onOpenPasswordModal();
                      }}
                      className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                      <UserCog className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      <span>Edit Profile &amp; Account</span>
                    </button>

                    {user.role === "TEACHER" ? (
                      <>
                        <Link
                          href="/teacher/sections"
                          onClick={() => setDropdownOpen(false)}
                          className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
                        >
                          <School className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                          <span>My Sections</span>
                        </Link>
                        <Link
                          href="/teacher/exams"
                          onClick={() => setDropdownOpen(false)}
                          className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
                        >
                          <FileText className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          <span>Exam Bank</span>
                        </Link>
                        <Link
                          href="/teacher/students"
                          onClick={() => setDropdownOpen(false)}
                          className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
                        >
                          <Users className="h-3.5 w-3.5 text-[#7C3AED] dark:text-[#A78BFA] shrink-0" />
                          <span>Student Directory</span>
                        </Link>
                        <Link
                          href="/teacher/scan"
                          onClick={() => setDropdownOpen(false)}
                          className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
                        >
                          <ScanLine className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                          <span>Scan Bubble Sheet</span>
                        </Link>
                      </>
                    ) : user.role === "STUDENT" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateStudentTab("available", "/student/dashboard?tab=available")}
                          className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          <PenTool className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                          <span>Available Exams</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateStudentTab("grades", "/student/dashboard?tab=grades")}
                          className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          <Award className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          <span>My Graded Exams</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateStudentTab("reviewers", "/student/reviewer")}
                          className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                          <span>Study Reviewers</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateStudentTab("friends", "/student/dashboard?tab=friends")}
                          className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          <Users className="h-3.5 w-3.5 text-[#7C3AED] dark:text-[#A78BFA] shrink-0" />
                          <span>Friends Circle</span>
                        </button>
                      </>
                    ) : null}
                  </div>

                  {/* Sign Out */}
                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        setLogoutModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Global Ctrl+K Command Palette */}
      <CommandSearchModal
        isOpen={searchOpen}
        role={user.role as "TEACHER" | "STUDENT" | "ADMIN"}
        onClose={() => setSearchOpen(false)}
        onOpenSettings={onOpenPasswordModal}
      />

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

      {/* Standalone Wardrobe Modal (kept for legacy callers) */}
      {user && (user.role === "STUDENT" || user.role === "TEACHER") && (
        <CharacterCreatorModal
          isOpen={closetModalOpen}
          onClose={() => setClosetModalOpen(false)}
          initialConfig={effectiveAvatar || undefined}
          studentName={fullName}
          role={user.role as "STUDENT" | "TEACHER"}
          onSave={async (config) => {
            if (user.role === "TEACHER") {
              await teacherApi.updateProfile({
                avatar_config: JSON.stringify(config),
                bio: config.bio,
              });
              localStorage.setItem(`evalo_teacher_avatar_${user.id}`, JSON.stringify(config));
            } else {
              await studentApi.updateProfile({
                avatar_config: JSON.stringify(config),
                bio: config.bio,
              });
              localStorage.setItem(`evalo_student_avatar_${user.id}`, JSON.stringify(config));
            }
            setUserAvatar(config);
            window.dispatchEvent(new Event("evalo_avatar_updated"));
          }}
        />
      )}
    </>
  );
}
