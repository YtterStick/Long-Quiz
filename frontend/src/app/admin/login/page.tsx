"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { AlertCircle, ArrowLeft, Loader2, Shield } from "lucide-react";
import { VensaComputerScene } from "@/components/home/VensaComputerScene";
import { VensaCornerHud } from "@/components/home/VensaCornerHud";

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
    <div className="relative min-h-screen bg-[#0D0C0E] text-[#F2F2F2] vensa-iso-grid overflow-x-clip flex items-center justify-center px-6 py-24 selection:bg-[#E52521] selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(229, 37, 33, 0.2) 0%, rgba(26, 11, 11, 0.4) 36%, rgba(13, 12, 14, 0) 70%)",
        }}
      />
      <VensaComputerScene />
      <VensaCornerHud />

      <main className="relative z-10 w-full max-w-sm bg-[#1A0B0B]/92 backdrop-blur-md border border-white/15 border-t-2 border-t-[#E52521] p-8 space-y-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[#E52521]">
            <Shield className="h-4 w-4" />
            <span className="font-condensed text-[11px] font-bold uppercase tracking-[0.26em]">
              Restricted Access
            </span>
          </div>
          <h1 className="font-sans text-2xl font-medium tracking-[-0.03em] text-[#F2F2F2]">
            Administrator Sign In
          </h1>
          <p className="font-condensed text-xs text-[#A8A8A8]">
            For institutional system administrators only.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 border border-[#E52521] bg-[#E52521]/10 p-3 text-xs text-[#ffb3b1]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#E52521]" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block font-condensed text-[11px] font-bold uppercase tracking-[0.18em] text-white/70 mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full rounded-none border border-white/20 bg-[#0D0C0E]/80 px-3.5 py-2.5 text-sm text-[#F2F2F2] placeholder:text-white/30 focus:border-[#E52521] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-condensed text-[11px] font-bold uppercase tracking-[0.18em] text-white/70 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-none border border-white/20 bg-[#0D0C0E]/80 px-3.5 py-2.5 text-sm text-[#F2F2F2] placeholder:text-white/30 focus:border-[#E52521] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-[#E52521] hover:bg-[#c91e1a] py-3 font-condensed text-xs font-bold uppercase tracking-[0.2em] text-white transition-colors disabled:opacity-50 cursor-pointer"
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

        <div className="border-t border-white/12 pt-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-condensed text-[11px] uppercase tracking-[0.18em] text-white/60 hover:text-[#F2F2F2] transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            Back to Microsoft Sign In
          </Link>
        </div>
      </main>
    </div>
  );
}
