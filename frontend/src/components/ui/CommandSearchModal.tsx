"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  FileText,
  LayoutDashboard,
  Moon,
  PenTool,
  Plus,
  ScanLine,
  School,
  Search,
  Settings,
  Sparkles,
  Sun,
  Monitor,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "@/lib/theme-context";

interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

interface CommandSearchModalProps {
  isOpen: boolean;
  role: "TEACHER" | "STUDENT" | "ADMIN";
  onClose: () => void;
  onOpenSettings?: () => void;
}

export function CommandSearchModal({
  isOpen,
  role,
  onClose,
  onOpenSettings,
}: CommandSearchModalProps) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const go = (url: string) => () => {
      onClose();
      router.push(url);
    };

    const roleItems: CommandItem[] =
      role === "TEACHER"
        ? [
            { id: "t-new-exam", label: "Create New Exam", group: "Quick Create", hint: "Exam Bank", icon: Plus, action: go("/teacher/exams") },
            { id: "t-ai-exam", label: "Generate Exam from Handout (AI)", group: "Quick Create", hint: "PDF / Notes", icon: Sparkles, action: go("/teacher/exams?ai=true") },
            { id: "t-scan", label: "Scan Bubble Sheet (OMR)", group: "Quick Create", hint: "Camera / Upload", icon: ScanLine, action: go("/teacher/scan") },
            { id: "t-dash", label: "Faculty Dashboard", group: "Navigate", icon: LayoutDashboard, action: go("/teacher/dashboard") },
            { id: "t-sections", label: "Class Sections", group: "Navigate", icon: School, action: go("/teacher/sections") },
            { id: "t-students", label: "Student Directory", group: "Navigate", icon: Users, action: go("/teacher/students") },
            { id: "t-exams", label: "Questionnaires & Exam Bank", group: "Navigate", icon: FileText, action: go("/teacher/exams") },
          ]
        : role === "STUDENT"
        ? [
            { id: "s-rev", label: "Open Study Reviewers Studio", group: "Quick Actions", hint: "Flashcards & Quiz", icon: BookOpen, action: go("/student/reviewer") },
            { id: "s-avail", label: "Available Exams", group: "Navigate", icon: PenTool, action: go("/student/dashboard?tab=available") },
            { id: "s-grades", label: "My Graded Exams", group: "Navigate", icon: Award, action: go("/student/dashboard?tab=grades") },
            { id: "s-friends", label: "Friends Circle", group: "Navigate", icon: Users, action: go("/student/dashboard?tab=friends") },
            { id: "s-dash", label: "Student Dashboard", group: "Navigate", icon: LayoutDashboard, action: go("/student/dashboard") },
          ]
        : [
            { id: "a-dash", label: "Admin Dashboard", group: "Navigate", icon: LayoutDashboard, action: go("/admin/dashboard") },
          ];

    const sharedItems: CommandItem[] = [
      ...(onOpenSettings
        ? [{ id: "acc", label: "Edit Profile & Account", group: "Preferences", icon: Settings, action: () => { onClose(); onOpenSettings(); } }]
        : []),
      { id: "theme-system", label: "Theme: System", group: "Preferences", icon: Monitor, action: () => { setTheme("system"); onClose(); } },
      { id: "theme-light", label: "Theme: Light", group: "Preferences", icon: Sun, action: () => { setTheme("light"); onClose(); } },
      { id: "theme-dark", label: "Theme: Dark", group: "Preferences", icon: Moon, action: () => { setTheme("dark"); onClose(); } },
    ];

    return [...roleItems, ...sharedItems];
  }, [role, router, onClose, onOpenSettings, setTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint || "").toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, filtered, selectedIndex, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Search"
      className="fixed inset-0 z-70 flex items-start justify-center bg-black/55 backdrop-blur-[2px] pt-[14vh] px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-zinc-200 dark:border-white/[0.14] bg-white dark:bg-[#141418] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-200 dark:border-white/[0.10]">
          <Search className="h-4 w-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              role === "TEACHER"
                ? "Search exams, sections, students, or actions..."
                : "Search exams, grades, reviewers, or actions..."
            }
            className="flex-1 bg-transparent text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              No matching pages or actions for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.action}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-zinc-100 text-zinc-950 dark:bg-white/[0.08] dark:text-zinc-100"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 text-zinc-400" />
                    <span className="font-medium truncate">{item.label}</span>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 shrink-0">
                    {item.hint || item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-zinc-200 dark:border-white/[0.10] bg-zinc-50 dark:bg-white/[0.02] font-mono text-[10px] text-zinc-400">
          <span>↑↓ Navigate · ↵ Select</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
