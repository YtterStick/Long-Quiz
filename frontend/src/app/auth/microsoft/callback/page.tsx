"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { auth as authApi } from "@/lib/api";
import { ExamIcon } from "@/components/ui/ExamIcon";
import { AlertCircle, ArrowRight, IdCard, Loader2, UserCheck } from "lucide-react";

export default function MicrosoftCallbackPage() {
  const router = useRouter();
  const { completeTokenLogin } = useAuth();
  const ranRef = useRef(false);

  const [status, setStatus] = useState<"loading" | "needs_id" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingToken, setPendingToken] = useState<string>("");
  const [msProfile, setMsProfile] = useState<{
    email: string;
    name: string;
    first_name: string;
    last_name: string;
  } | null>(null);
  const [studentIdInput, setStudentIdInput] = useState("");
  const [submittingId, setSubmittingId] = useState(false);

  const redirectByRole = (role: string) => {
    if (role === "ADMIN") router.replace("/admin/dashboard");
    else if (role === "TEACHER") router.replace("/teacher/dashboard");
    else {
      try {
        sessionStorage.removeItem("evalo_student_dashboard_state");
      } catch {}
      router.replace("/student/dashboard");
    }
  };

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const msError = params.get("error_description") || params.get("error");
    const code = params.get("code");

    if (msError) {
      setStatus("error");
      setErrorMsg(msError);
      return;
    }

    if (!code) {
      setStatus("error");
      setErrorMsg("No authorization code was returned by Microsoft.");
      return;
    }

    const redirectUri = `${window.location.origin}/auth/microsoft/callback`;

    authApi
      .microsoftCallback({ code, redirect_uri: redirectUri })
      .then(async (res) => {
        if ("needs_student_id" in res && res.needs_student_id) {
          setPendingToken(res.pending_token);
          setMsProfile(res.microsoft_profile);
          setStatus("needs_id");
          return;
        }
        if ("access_token" in res && res.access_token) {
          const authRes = await completeTokenLogin(res.access_token);
          redirectByRole(authRes.role);
        } else {
          setStatus("error");
          setErrorMsg("Unexpected response from Microsoft sign-in.");
        }
      })
      .catch((err: unknown) => {
        setStatus("error");
        setErrorMsg(err instanceof Error ? err.message : "Microsoft sign-in failed.");
      });
  }, [completeTokenLogin, router]);

  const handleCompleteWithId = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentIdInput.trim() || !pendingToken) return;
    setErrorMsg(null);
    setSubmittingId(true);

    try {
      const res = await authApi.microsoftComplete({
        pending_token: pendingToken,
        student_number: studentIdInput.trim(),
      });
      const authRes = await completeTokenLogin(res.access_token);
      redirectByRole(authRes.role);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to link Student ID.");
    } finally {
      setSubmittingId(false);
    }
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-surface-base px-4 py-8 text-text-primary">
      <div className="w-full max-w-md glass-card rounded-4xl border border-border-emphasis/70 bg-surface-raised/95 p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <ExamIcon className="h-7 w-7" />
          <span className="text-xl font-black tracking-tight text-text-primary">Evalo</span>
        </div>

        {status === "loading" && (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-steel mx-auto" />
            <h1 className="text-base font-bold text-text-primary">Completing Microsoft Sign-In</h1>
            <p className="text-xs text-text-muted">
              Verifying your Microsoft account name and Student ID...
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl bg-burgundy-ghost border border-burgundy-border p-3.5 text-xs text-burgundy-light">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg || "Unable to complete Microsoft sign-in."}</span>
            </div>
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="w-full rounded-2xl bg-steel hover:bg-steel-light py-3 text-xs font-bold text-white transition cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        )}

        {status === "needs_id" && (
          <form onSubmit={handleCompleteWithId} className="space-y-4">
            <div className="rounded-2xl border border-sage-border bg-sage-ghost/40 p-3.5 flex items-center gap-3">
              <UserCheck className="h-5 w-5 text-sage shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-text-primary truncate">
                  {msProfile?.name || `${msProfile?.first_name || ""} ${msProfile?.last_name || ""}`.trim()}
                </p>
                <p className="text-[11px] text-text-muted font-mono truncate">{msProfile?.email}</p>
              </div>
            </div>

            <div>
              <h1 className="text-base font-bold text-text-primary">Confirm Your Student ID</h1>
              <p className="text-xs text-text-muted mt-1">
                We couldn&apos;t auto-detect your Student ID from your Microsoft email. Enter your 6-digit or 11-digit (<code className="font-mono">02000...</code>) Student ID once to link your account.
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-text-secondary mb-1.5">
                Student ID
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={studentIdInput}
                  onChange={(e) => setStudentIdInput(e.target.value)}
                  placeholder="e.g. 02000227872 or 227872"
                  className="w-full rounded-2xl border border-border-default bg-surface-base pl-10 pr-4 py-3 text-sm font-mono text-text-primary placeholder:text-text-faint focus:border-steel focus:outline-none"
                />
                <IdCard className="absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingId}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-steel hover:bg-steel-light py-3 text-xs font-bold text-white transition disabled:opacity-50 cursor-pointer"
            >
              {submittingId ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Linking Account...</span>
                </>
              ) : (
                <>
                  <span>Continue to Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
