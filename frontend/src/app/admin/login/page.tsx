"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { AlertCircle, ArrowLeft, Loader2, Shield } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicShell";

export default function AdminLoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      if (user.role === "ADMIN") router.replace("/admin/dashboard");
      else if (user.role === "TEACHER") router.replace("/teacher/dashboard");
      else router.replace("/student/dashboard");
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await login(username.trim(), password);
      if (res.role === "ADMIN") router.replace("/admin/dashboard");
      else if (res.role === "TEACHER") router.replace("/teacher/dashboard");
      else router.replace("/student/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid administrator credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-surface-base text-text-primary">
      <PublicNavbar />

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-sm rounded-xl border border-border-default bg-surface-raised p-6 sm:p-7 shadow-sm">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-tan-border bg-tan-ghost text-tan">
              <Shield className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-bold tracking-tight text-text-primary">
              Administrator Sign In
            </h1>
            <p className="mt-1 text-xs text-text-muted">
              For institutional system administrators only.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-burgundy-border bg-burgundy-ghost p-3 text-xs text-burgundy-light">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                Username
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-lg border border-border-emphasis bg-surface-base px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-faint focus:border-steel focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-lg border border-border-emphasis bg-surface-base px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-faint focus:border-steel focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg gradient-bg-primary py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-border-subtle text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Microsoft Sign In
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
