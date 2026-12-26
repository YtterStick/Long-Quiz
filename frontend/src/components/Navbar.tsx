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

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#D6D3CD] bg-[#FFFFFF]/95 dark:border-[#3A3D45] dark:bg-[#24262B]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-3 sm:px-5">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <Link href={homeHref} className="flex items-center gap-2.5">
              <ExamIcon className="h-7 w-7 shrink-0" />
              <span className="font-display text-lg font-bold tracking-[-0.02em] text-text-primary leading-none">
                Evalo
              </span>
            </Link>

            {/* Teacher Desktop Navigation Links */}
            {user.role === "TEACHER" && (
              <nav className="hidden md:inline-flex items-center gap-3.5 lg:gap-5 ml-4 lg:ml-6">
                {teacherNav.map((item) => {
                  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
                  const isActive = normalizedPath === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex h-14 items-center gap-2 border-b-2 text-sm whitespace-nowrap transition-colors select-none ${
                        isActive
                          ? "border-[#165B33] text-[#165B33] font-semibold dark:border-[#34D399] dark:text-[#F4F4F5]"
                          : "border-transparent text-[#3F3F46] hover:text-[#18181B] font-medium dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? "text-[#165B33] dark:text-[#34D399]"
                            : "text-[#71717A] dark:text-[#A1A1AA]"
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
                          const url = item.tab === "dashboard" ? "/student/dashboard" : `/student/dashboard?tab=${item.tab}`;
                          window.history.pushState({}, "", url);
                        }
                      }}
                      className={`flex h-14 items-center gap-2 border-b-2 text-sm whitespace-nowrap transition-colors select-none cursor-pointer ${
                        isActive
                          ? "border-[#165B33] text-[#165B33] font-semibold dark:border-[#34D399] dark:text-[#F4F4F5]"
                          : "border-transparent text-[#3F3F46] hover:text-[#18181B] font-medium dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? "text-[#165B33] dark:text-[#34D399]"
                            : "text-[#71717A] dark:text-[#A1A1AA]"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Right Controls: Notification Bell & User Profile */}
          <div className="flex items-center gap-2">
            {user.role !== "TEACHER" && user.role !== "STUDENT" && <ThemeToggle />}
            {user.role === "STUDENT" && <StudentNotificationBell />}

            {/* User Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 rounded-md border border-[#D6D3CD] bg-[#FFFFFF] px-2.5 py-1.5 hover:bg-[#ECE9E2] dark:border-[#3A3D45] dark:bg-[#24262B] dark:hover:bg-[#2E3138] transition-colors focus:outline-none cursor-pointer"
              >
                <UserAvatar
                  name={toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`) || user.username}
                  avatarUrl={user.avatar_url}
                  size="xs"
                />
                <div className="hidden text-left md:block">
                  <p className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                    {toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`)}
                  </p>
                </div>
                {user.role === "TEACHER" ? (
                  <span className="hidden sm:inline-flex rounded border border-[#D6D3CD] bg-[#F4F2EE] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#3F3F46] dark:border-[#3A3D45] dark:bg-[#2E3138] dark:text-[#D4D4D8]">
                    FACULTY
                  </span>
                ) : user.role === "STUDENT" ? (
                  <span className="hidden sm:inline-flex rounded border border-[#D6D3CD] bg-[#F4F2EE] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#3F3F46] dark:border-[#3A3D45] dark:bg-[#2E3138] dark:text-[#D4D4D8]">
                    STUDENT
                  </span>
                ) : (
                  <span className={`hidden sm:inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase border ${roleColors[user.role]}`}>
                    {user.role}
                  </span>
                )}
                <ChevronDown className={`h-3.5 w-3.5 text-[#52525B] dark:text-[#A1A1AA] transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Dropdown Menu */}
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] p-1.5 shadow-lg animate-in fade-in zoom-in-95 duration-150 z-50">
                  <div className="flex items-center gap-2.5 px-2.5 py-2.5 border-b border-[#D6D3CD] dark:border-[#3A3D45] mb-1">
                    <UserAvatar
                      name={toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`) || user.username}
                      avatarUrl={user.avatar_url}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5] truncate">
                        {toTitleCaseName(`${user.first_name || ""} ${user.last_name || ""}`)}
                      </p>
                      <p className="font-mono text-xs text-[#52525B] dark:text-[#A1A1AA] truncate">
                        {user.microsoft_email || `@${user.username}`}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] mt-0.5">
                        Microsoft 365 SSO
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      if (onOpenPasswordModal) onOpenPasswordModal();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer"
                  >
                    <Settings className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA] shrink-0" />
                    <span>Account Settings</span>
                  </button>

                  {/* Inline Segmented Theme Switcher */}
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                    <div className="flex items-center gap-2.5 text-sm font-medium text-[#3F3F46] dark:text-[#D4D4D8]">
                      {theme === "dark" ? (
                        <Moon className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA] shrink-0" />
                      ) : (
                        <Sun className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA] shrink-0" />
                      )}
                      <span>Theme</span>
                    </div>
                    <div className="inline-flex rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#ECE9E2] dark:bg-[#2E3138] p-0.5">
                      <button
                        type="button"
                        onClick={() => setTheme("light")}
                        className={`rounded px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer ${
                          theme === "light"
                            ? "bg-[#165B33] text-white"
                            : "text-[#3F3F46] dark:text-[#D4D4D8] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                        }`}
                      >
                        Light
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheme("dark")}
                        className={`rounded px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer ${
                          theme === "dark"
                            ? "bg-[#227A48] text-white"
                            : "text-[#3F3F46] dark:text-[#D4D4D8] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                        }`}
                      >
                        Dark
                      </button>
                    </div>
                  </div>

                  <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                    Term: AY 2026
                  </div>

                  <div className="my-1 border-t border-[#D6D3CD] dark:border-[#3A3D45]" />

                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      setLogoutModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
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
