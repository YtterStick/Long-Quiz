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

  const normalizedPath = pathname.replace(/\/+$/, "") || "/";

  return (
    <>
      {/* Top Header Bar (Tactiq Zinc / Violet / Emerald Palette) */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-white/[0.12] bg-[#FAFAFA]/90 dark:bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Brand + Inline Navigation */}
          <div className="flex items-center gap-3">
            <Link href={homeHref} className="flex items-center gap-2.5">
              <ExamIcon className="h-7 w-7 shrink-0" />
              <span className="font-display text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-100 leading-none">
                Evalo
              </span>
            </Link>

            {/* Teacher Desktop Navigation Links */}
            {user.role === "TEACHER" && (
              <nav className="hidden md:inline-flex items-center gap-3.5 lg:gap-5 ml-4 lg:ml-6">
                {teacherNav.map((item) => {
                  const isActive = normalizedPath === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex h-14 items-center gap-2 border-b-2 text-[13px] whitespace-nowrap transition-colors select-none ${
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

            {/* Student Desktop Navigation Links */}
            {user.role === "STUDENT" && (
              <nav className="hidden md:inline-flex items-center gap-3.5 lg:gap-5 ml-4 lg:ml-6">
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
                      className={`flex h-14 items-center gap-2 border-b-2 text-[13px] whitespace-nowrap transition-colors select-none cursor-pointer ${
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
                {user.role === "TEACHER" ? (
                  <span className="hidden sm:inline-flex rounded border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                    FACULTY
                  </span>
                ) : user.role === "STUDENT" ? (
                  <span className="hidden sm:inline-flex rounded border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                    STUDENT
                  </span>
                ) : (
                  <span className={`hidden sm:inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase border ${roleColors[user.role]}`}>
                    {user.role}
                  </span>
                )}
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
