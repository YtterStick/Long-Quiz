"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { auth as authApi } from "@/lib/api";
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { SkeletonDashboardPage } from "@/components/ui/Skeleton";
import { MicrosoftLogo } from "@/components/ui/MicrosoftLogo";
import { VensaComputerScene } from "@/components/home/VensaComputerScene";
import { VensaCornerHud } from "@/components/home/VensaCornerHud";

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
    <div className="relative min-h-screen bg-[#0E1117] text-[#F3F4F6] overflow-x-clip flex items-center justify-center px-6 py-24 selection:bg-[#2563EB] selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(59, 130, 246, 0.16) 0%, rgba(14, 17, 23, 0) 66%)",
        }}
      />
      <VensaComputerScene />
      <VensaCornerHud />

      <main className="relative z-10 w-full max-w-md bg-[#161B24]/92 backdrop-blur-md border border-[#263040] border-t-2 border-t-[#3B82F6] p-8 sm:p-10 space-y-6">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-[#60A5FA]">
            <ShieldCheck className="h-4 w-4" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em]">
              Microsoft 365 SSO
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#F3F4F6]">
            Sign In to Evalo
          </h1>
          <p className="font-sans text-sm leading-relaxed text-[#CBD5E1]">
            Use your institutional{" "}
            <span className="font-mono text-xs text-[#F3F4F6]">@fairview.sti.edu.ph</span>{" "}
            Microsoft account. Faculty and students are routed automatically.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 border border-[#F87171] bg-[#F87171]/10 p-3 text-xs text-[#FCA5A5]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#F87171]" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleMicrosoftSignIn}
          disabled={submitting}
          className="group flex w-full items-center justify-center gap-3 bg-[#2563EB] hover:bg-[#1D4ED8] py-3.5 px-5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors disabled:opacity-50 cursor-pointer"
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

        <div className="border-t border-[#263040] pt-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#94A3B8]">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 hover:text-[#F3F4F6] transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            Home
          </Link>
          <span>STI Faculty &amp; Students</span>
        </div>
      </main>
    </div>
  );
}
