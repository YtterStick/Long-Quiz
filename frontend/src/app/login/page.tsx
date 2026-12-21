"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { auth as authApi } from "@/lib/api";
import { ArrowRight, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { SkeletonDashboardPage } from "@/components/ui/Skeleton";
import { MicrosoftLogo, PublicFooter, PublicNavbar } from "@/components/PublicShell";

export default function LoginPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const errParam = params.get("ms_error");
      if (errParam) {
        setError(errParam);
        window.history.replaceState({}, "", "/login");
      }
    }
  }, []);

  useEffect(() => {
    if (user && !loading && !user.must_change_password) {
      if (user.role === "ADMIN") router.push("/admin/dashboard");
      else if (user.role === "TEACHER") router.push("/teacher/dashboard");
      else if (user.role === "STUDENT") {
        try {
          sessionStorage.removeItem("evalo_student_dashboard_state");
        } catch {}
        router.push("/student/dashboard");
      }
    }
  }, [user, loading, router]);

  const handleMicrosoftSignIn = async () => {
    setError(null);
    setSubmitting(true);

    try {
      const redirectUri =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/microsoft/callback`
          : undefined;
      const cfg = await authApi.getMicrosoftConfig(redirectUri);

      if (!cfg.configured || !cfg.auth_url) {
        setError(
          "Microsoft Sign-In is not configured yet. Add MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET to the backend environment."
        );
        setSubmitting(false);
        return;
      }

      window.location.href = cfg.auth_url;
    } catch (err: unknown) {
      if (err instanceof Error) {
        const msg = err.message;
        if (msg.toLowerCase().includes("failed to fetch")) {
          setError("Unable to reach the authentication server. Please try again.");
        } else {
          setError(msg);
        }
      } else {
        setError("Failed to start Microsoft sign-in.");
      }
      setSubmitting(false);
    }
  };

  if (loading || (user && !user.must_change_password)) {
    const targetRole =
      user?.role === "ADMIN"
        ? "admin"
        : user?.role === "TEACHER"
        ? "teacher"
        : "student";
    return <SkeletonDashboardPage role={targetRole} />;
  }

  return (
    <div className="min-h-dvh flex flex-col bg-surface-base text-text-primary">
      <PublicNavbar />

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-xl border border-border-default bg-surface-raised p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-6">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-steel-border bg-steel-ghost text-steel">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-text-primary">
              Sign in to Evalo
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
              Use your institutional Microsoft account (<span className="font-mono">@fairview.sti.edu.ph</span>). Faculty and students are routed automatically.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-burgundy-border bg-burgundy-ghost p-3 text-xs text-burgundy-light">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleMicrosoftSignIn}
            disabled={submitting}
            className="group flex w-full items-center justify-center gap-3 rounded-lg border border-border-emphasis bg-surface-base hover:bg-surface-subtle py-3 px-4 text-sm font-semibold text-text-primary transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-steel" />
                <span>Redirecting to Microsoft...</span>
              </>
            ) : (
              <>
                <MicrosoftLogo className="h-4.5 w-4.5 shrink-0" />
                <span>Continue with Microsoft</span>
                <ArrowRight className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>

          <div className="mt-6 pt-4 border-t border-border-subtle flex items-center justify-between text-[11px] text-text-muted">
            <span>Synced with Microsoft 365</span>
            <Link href="/admin/login" className="font-medium hover:text-text-primary transition-colors">
              Admin sign in
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
