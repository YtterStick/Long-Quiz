"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { auth as authApi } from "@/lib/api";
import {
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import { PasswordChangeModal } from "@/components/PasswordChangeModal";
import { ExamIcon } from "@/components/ui/ExamIcon";
import { SkeletonDashboardPage } from "@/components/ui/Skeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  StudentDeskIllustration,
  ExamSheetIllustration,
  DoodleBackgroundElements,
} from "@/components/ui/Illustrations";

function MicrosoftLogo({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 21 21" className={className} aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

export default function LoginPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [mustResetPassword, setMustResetPassword] = useState(false);

  // Check for OAuth error or reset status in URL query
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const errParam = params.get("ms_error");
      if (errParam) {
        setError(errParam);
        window.history.replaceState({}, "", "/");
      } else if (params.get("reset") === "success") {
        setSuccessMsg("Password updated successfully.");
        window.history.replaceState({}, "", "/");
      }
    }
  }, []);

  // Auto-redirect if already logged in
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
    setSuccessMsg(null);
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
    <main className="relative flex min-h-dvh w-full flex-col justify-between bg-surface-base px-4 py-4 sm:px-8 sm:py-6 text-text-primary overflow-x-hidden selection:bg-steel/20">
      <DoodleBackgroundElements />

      {/* Top Header Bar */}
      <header className="relative z-20 flex items-center justify-between w-full max-w-7xl mx-auto py-2">
        <div className="flex items-center gap-3 group cursor-default">
          <ExamIcon className="h-8 w-8 transition-transform group-hover:scale-110 duration-200" />
          <span className="text-2xl font-black tracking-tight text-text-primary">
            Evalo
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Hero & Auth Section */}
      <div className="relative z-10 my-auto flex w-full max-w-7xl mx-auto items-center justify-center lg:justify-between py-6 lg:py-10">
        {/* Left Decorative Column (Desktop) */}
        <div className="hidden lg:flex flex-col items-center justify-center flex-1 max-w-md pr-8 animate-in fade-in slide-in-from-left-6 duration-700">
          <ExamSheetIllustration className="w-80 h-80 drop-shadow-xl" />
        </div>

        {/* Center: Main Elevated Microsoft Sign-In Card */}
        <div className="relative w-full max-w-md mx-auto">
          <div className="glass-card rounded-4xl p-6 sm:p-10 shadow-2xl border border-border-emphasis/70 backdrop-blur-2xl bg-surface-raised/95">
            {/* Card Title */}
            <div className="text-center mb-7">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-steel-ghost border border-steel-border text-steel">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary">
                Sign In to Evalo
              </h2>
              <p className="text-xs text-text-muted mt-2 leading-relaxed">
                Use your Microsoft account to automatically sync your Student ID and account name.
              </p>
            </div>

            {/* Success Notification */}
            {successMsg && (
              <div className="mb-5 flex items-center gap-2.5 rounded-2xl bg-sage-ghost border border-sage-border p-3.5 text-xs text-sage animate-in fade-in duration-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Error Notification */}
            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-burgundy-ghost border border-burgundy-border p-3.5 text-xs text-burgundy-light animate-in fade-in duration-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Primary Microsoft Sign-In CTA */}
            <button
              type="button"
              onClick={handleMicrosoftSignIn}
              disabled={submitting}
              className="group flex w-full items-center justify-center gap-3 rounded-2xl border border-border-emphasis bg-surface-base hover:bg-surface-subtle py-4 px-5 text-sm font-bold text-text-primary shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-steel" />
                  <span>Redirecting to Microsoft...</span>
                </>
              ) : (
                <>
                  <MicrosoftLogo className="h-5 w-5 shrink-0" />
                  <span>Continue with Microsoft</span>
                  <ArrowRight className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>

            {/* Student Helper Tip */}
            <div className="mt-6 pt-5 border-t border-border-default/70 text-center space-y-1.5">
              <p className="text-xs text-text-muted flex items-center justify-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-sage shrink-0" />
                <span>Your Student ID and display name are pulled from Microsoft</span>
              </p>
            </div>
          </div>
        </div>

        {/* Right Decorative Column (Desktop) */}
        <div className="hidden lg:flex flex-col items-center justify-center flex-1 max-w-md pl-8 animate-in fade-in slide-in-from-right-6 duration-700">
          <StudentDeskIllustration className="w-80 h-80 drop-shadow-xl" />
        </div>
      </div>

      {/* Clean Single-Line Footer */}
      <footer className="relative z-20 w-full max-w-7xl mx-auto py-4 text-center text-xs text-text-muted border-t border-border-default/40">
        <p>© {new Date().getFullYear()} Evalo. Designed for classroom assessments & student learning.</p>
      </footer>

      <PasswordChangeModal
        isOpen={mustResetPassword || Boolean(user?.must_change_password)}
        forced={true}
        onClose={() => setMustResetPassword(false)}
      />
    </main>
  );
}
