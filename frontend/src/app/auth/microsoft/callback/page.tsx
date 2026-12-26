"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { auth as authApi } from "@/lib/api";
import { AlertCircle, ArrowRight, IdCard, Loader2, UserCheck } from "lucide-react";
import { ExamIcon } from "@/components/ui/ExamIcon";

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
    <main className="flex min-h-screen w-full items-center justify-center bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#F4F4F5] px-4 py-8 antialiased">
      <div className="w-full max-w-md rounded-lg border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] p-7 sm:p-9">
        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-zinc-200 dark:border-white/[0.12]">
          <ExamIcon className="h-6 w-6 shrink-0" />
          <span className="font-display text-[16px] font-semibold tracking-[-0.03em] leading-none">
            Evalo
          </span>
        </div>

        {status === "loading" && (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-950 dark:text-zinc-100 mx-auto" />
            <h1 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-100">
              Completing Microsoft Sign-In
            </h1>
            <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              Verifying your Microsoft account and role...
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg || "Unable to complete Microsoft sign-in."}</span>
            </div>
            <button
              type="button"
              onClick={() => router.replace("/login")}
              className="w-full rounded-md bg-[#165B33] hover:bg-[#114627] dark:bg-[#227A48] dark:hover:bg-[#1D6B3F] py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        )}

        {status === "needs_id" && (
          <form onSubmit={handleCompleteWithId} className="space-y-4">
            <div className="rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] p-3.5 flex items-center gap-3">
              <UserCheck className="h-4 w-4 text-neutral-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                  {msProfile?.name || `${msProfile?.first_name || ""} ${msProfile?.last_name || ""}`.trim()}
                </p>
                <p className="text-[11px] text-neutral-500 font-mono truncate">{msProfile?.email}</p>
              </div>
            </div>

            <div>
              <h1 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-100">
                Confirm Your Student ID
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                We couldn&apos;t auto-detect your Student ID from your Microsoft email. Enter your 6-digit or 11-digit (<code className="font-mono text-zinc-950 dark:text-zinc-100">02000...</code>) Student ID once to link your account.
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block font-mono text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                Student ID
              </label>
              <div className="relative">
                <IdCard className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  required
                  value={studentIdInput}
                  onChange={(e) => setStudentIdInput(e.target.value)}
                  placeholder="e.g. 02000100001 or 100001"
                  className="w-full rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] py-2 pl-9 pr-3 font-mono text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-neutral-400 focus:border-[#7C3AED] dark:focus:border-[#A78BFA] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingId || !studentIdInput.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#165B33] hover:bg-[#114627] dark:bg-[#227A48] dark:hover:bg-[#1D6B3F] py-2.5 text-xs font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submittingId ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Linking Student ID...</span>
                </>
              ) : (
                <>
                  <span>Complete Sign-In</span>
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
