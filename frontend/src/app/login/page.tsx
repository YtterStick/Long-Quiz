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
    <div className="relative min-h-screen bg-[#0D0C0E] text-[#F2F2F2] vensa-iso-grid overflow-x-clip flex items-center justify-center px-6 py-24 selection:bg-[#E52521] selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(229, 37, 33, 0.22) 0%, rgba(26, 11, 11, 0.4) 36%, rgba(13, 12, 14, 0) 70%)",
        }}
      />
      <VensaComputerScene />
      <VensaCornerHud />

      <main className="relative z-10 w-full max-w-md bg-[#1A0B0B]/92 backdrop-blur-md border border-white/15 border-t-2 border-t-[#E52521] p-8 sm:p-10 space-y-6">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-[#E52521]">
            <ShieldCheck className="h-4.5 w-4.5" />
            <span className="font-condensed text-[11px] font-bold uppercase tracking-[0.26em]">
              Microsoft 365 SSO
            </span>
          </div>
          <h1 className="font-sans text-3xl font-medium tracking-[-0.03em] text-[#F2F2F2]">
            Sign In to Evalo
          </h1>
          <p className="font-condensed text-sm leading-relaxed text-[#B5B5B5]">
            Use your institutional{" "}
            <span className="font-mono text-xs text-[#F2F2F2]">@fairview.sti.edu.ph</span>{" "}
            Microsoft account. Faculty and students are routed automatically.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 border border-[#E52521] bg-[#E52521]/10 p-3 text-xs text-[#ffb3b1]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#E52521]" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleMicrosoftSignIn}
          disabled={submitting}
          className="group flex w-full items-center justify-center gap-3 bg-[#E52521] hover:bg-[#c91e1a] py-3.5 px-5 font-condensed text-xs font-bold uppercase tracking-[0.2em] text-white transition-colors disabled:opacity-50 cursor-pointer"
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

        <div className="border-t border-white/12 pt-4 flex items-center justify-between font-condensed text-[11px] uppercase tracking-[0.18em] text-white/55">
          <Link href="/" className="inline-flex items-center gap-1.5 hover:text-[#F2F2F2] transition-colors">
            <ArrowLeft className="h-3 w-3" />
            Home
          </Link>
          <span>STI Faculty &amp; Students</span>
        </div>
      </main>
    </div>
  );
}
