"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { auth as authApi } from "@/lib/api";
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { SkeletonDashboardPage } from "@/components/ui/Skeleton";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import { ExamIcon } from "@/components/ui/ExamIcon";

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
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111] dark:bg-[#09090B] dark:text-[#FAFAFA] flex items-center justify-center px-6 py-20 antialiased">
      <main className="w-full max-w-md rounded-lg border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] p-8 sm:p-10 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <ExamIcon className="h-7 w-7 shrink-0" />
            <span className="font-display text-lg font-bold tracking-[-0.02em]">Evalo</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#525252] dark:text-[#A1A1AA]">
            <ShieldCheck className="h-3.5 w-3.5 text-neutral-500" />
            Microsoft 365 SSO
          </span>
        </div>

        <div className="space-y-2 border-t border-[#E5E5E5] dark:border-[#27272A] pt-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#111111] dark:text-[#FAFAFA]">
            Sign In to Evalo
          </h1>
          <p className="font-sans text-sm leading-relaxed text-[#525252] dark:text-[#A1A1AA]">
            Use your institutional{" "}
            <span className="font-mono text-xs text-[#111111] dark:text-[#FAFAFA]">
              @fairview.sti.edu.ph
            </span>{" "}
            Microsoft account. Faculty and students are routed automatically.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleMicrosoftSignIn}
          disabled={submitting}
          className="group flex w-full items-center justify-center gap-2.5 rounded-md bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] py-3 px-5 text-xs font-semibold text-white dark:text-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Redirecting to Microsoft...</span>
            </>
          ) : (
            <>
              <MicrosoftLogo className="h-4 w-4 shrink-0" />
              <span>Continue with Microsoft</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>

        <div className="border-t border-[#E5E5E5] dark:border-[#27272A] pt-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373] dark:text-[#A1A1AA]">
          <Link href="/" className="inline-flex items-center gap-1.5 hover:text-[#111111] dark:hover:text-[#FAFAFA] transition-colors">
            <ArrowLeft className="h-3 w-3" />
            Home
          </Link>
          <span>STI Faculty &amp; Students</span>
        </div>
      </main>
    </div>
  );
}
