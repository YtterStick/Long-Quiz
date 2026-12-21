"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { ExamIcon } from "@/components/ui/ExamIcon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/lib/auth-context";

export function MicrosoftLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 21 21" className={className} aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname === href;
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border-default bg-surface-raised/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <ExamIcon className="h-7 w-7" />
          <span className="text-lg font-bold tracking-tight text-text-primary">Evalo</span>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive(link.href)
                  ? "text-text-primary bg-surface-subtle"
                  : "text-text-muted hover:text-text-primary hover:bg-surface-subtle/60"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {!loading && user ? (
            <Link
              href={dashboardHref}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg gradient-bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              <span>Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg gradient-bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              <span>Sign In</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-border-default text-text-secondary hover:bg-surface-subtle transition-colors"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border-default bg-surface-raised px-4 py-3 space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive(link.href)
                  ? "bg-surface-subtle text-text-primary"
                  : "text-text-secondary hover:bg-surface-subtle/60 hover:text-text-primary"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-border-subtle">
            <Link
              href={!loading && user ? dashboardHref : "/login"}
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg gradient-bg-primary px-4 py-2.5 text-sm font-semibold text-white"
            >
              <span>{!loading && user ? "Open Dashboard" : "Sign In"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-border-default bg-surface-raised">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-4">
          <div className="sm:col-span-2 space-y-2.5">
            <Link href="/" className="inline-flex items-center gap-2">
              <ExamIcon className="h-6 w-6" />
              <span className="text-base font-bold tracking-tight text-text-primary">Evalo</span>
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-text-muted">
              Classroom assessment, OMR bubble-sheet grading, proctored online exams, and verified answer-key review integrated with Microsoft 365.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-primary mb-3">
              Platform
            </h3>
            <ul className="space-y-2 text-xs text-text-muted">
              <li>
                <Link href="/" className="hover:text-text-primary transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-text-primary transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-text-primary transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-text-primary transition-colors">
                  About
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-primary mb-3">
              Access
            </h3>
            <ul className="space-y-2 text-xs text-text-muted">
              <li>
                <Link href="/login" className="hover:text-text-primary transition-colors">
                  Sign in with Microsoft
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-text-primary transition-colors">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-muted">
          <p>© {new Date().getFullYear()} Evalo. Built for academic assessment workflows.</p>
          <p className="font-mono text-[11px] text-text-faint">Microsoft 365 Single Sign-On</p>
        </div>
      </div>
    </footer>
  );
}
