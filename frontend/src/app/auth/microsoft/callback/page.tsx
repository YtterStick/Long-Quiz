"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { auth as authApi } from "@/lib/api";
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
    <main className="flex min-h-screen w-full items-center justify-center bg-[#0D0C0E] vensa-iso-grid px-4 py-8 text-[#F2F2F2]">
      <div className="w-full max-w-md bg-[#1A0B0B]/95 border border-white/15 border-t-2 border-t-[#E52521] p-7 sm:p-9">
        <div className="flex items-center gap-2.5 mb-6">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3V21" stroke="#E52521" strokeWidth="1.8" />
            <path d="M12 12L20 7.5" stroke="#E52521" strokeWidth="1.8" />
            <path d="M12 12L4 16.5" stroke="#F2F2F2" strokeWidth="1.4" />
            <circle cx="12" cy="12" r="2" fill="#E52521" />
          </svg>
          <span className="font-condensed text-xs font-bold uppercase tracking-[0.26em] text-[#F2F2F2]">
            Evalo
          </span>
        </div>

        {status === "loading" && (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="h-7 w-7 animate-spin text-[#E52521] mx-auto" />
            <h1 className="font-sans text-lg font-medium text-[#F2F2F2]">
              Completing Microsoft Sign-In
            </h1>
            <p className="font-condensed text-xs text-[#A8A8A8]">
              Verifying your Microsoft account and role...
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 border border-[#E52521] bg-[#E52521]/10 p-3.5 text-xs text-[#ffb3b1]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#E52521]" />
              <span>{errorMsg || "Unable to complete Microsoft sign-in."}</span>
            </div>
            <button
              type="button"
              onClick={() => router.replace("/login")}
              className="w-full bg-[#E52521] hover:bg-[#c91e1a] py-3 font-condensed text-xs font-bold uppercase tracking-[0.2em] text-white transition-colors cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        )}

        {status === "needs_id" && (
          <form onSubmit={handleCompleteWithId} className="space-y-4">
            <div className="border border-white/15 bg-[#0D0C0E]/70 p-3.5 flex items-center gap-3">
              <UserCheck className="h-5 w-5 text-[#E52521] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F2F2F2] truncate">
                  {msProfile?.name || `${msProfile?.first_name || ""} ${msProfile?.last_name || ""}`.trim()}
                </p>
                <p className="text-[11px] text-[#9A9A9A] font-mono truncate">{msProfile?.email}</p>
              </div>
            </div>

            <div>
              <h1 className="font-sans text-base font-medium text-[#F2F2F2]">Confirm Your Student ID</h1>
              <p className="font-condensed text-xs text-[#A8A8A8] mt-1">
                We couldn&apos;t auto-detect your Student ID from your Microsoft email. Enter your 6-digit or 11-digit (<code className="font-mono text-[#F2F2F2]">02000...</code>) Student ID once to link your account.
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 border border-[#E52521] bg-[#E52521]/10 p-3 text-xs text-[#ffb3b1]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#E52521]" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block font-condensed text-[11px] font-bold uppercase tracking-[0.18em] text-white/70 mb-1.5">
                Student ID
              </label>
              <div className="relative">
                <IdCard className="absolute left-3.5 top-3 h-4 w-4 text-white/40" />
                <input
                  type="text"
                  required
                  value={studentIdInput}
                  onChange={(e) => setStudentIdInput(e.target.value)}
                  placeholder="e.g. 02000100001 or 100001"
                  className="w-full rounded-none border border-white/20 bg-[#0D0C0E]/80 py-2.5 pl-10 pr-4 font-mono text-sm text-[#F2F2F2] placeholder:text-white/30 focus:border-[#E52521] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingId || !studentIdInput.trim()}
              className="flex w-full items-center justify-center gap-2 bg-[#E52521] hover:bg-[#c91e1a] py-3 font-condensed text-xs font-bold uppercase tracking-[0.2em] text-white transition-colors disabled:opacity-50 cursor-pointer"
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
