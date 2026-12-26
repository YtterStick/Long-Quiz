"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { AlertCircle, ArrowLeft, Loader2, Shield } from "lucide-react";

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
    <div className="min-h-screen bg-[#0C111A] text-[#F1F5F9] flex items-center justify-center px-6 py-24">
      <main className="w-full max-w-sm bg-[#161B24]/92 backdrop-blur-md border border-[#1E293B] border-t-2 border-t-[#3B82F6] p-8 space-y-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[#3B82F6]">
            <Shield className="h-4 w-4" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em]">
              Restricted Access
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
            Administrator Sign In
          </h1>
          <p className="font-sans text-xs text-[#94A3B8]">
            For institutional system administrators only.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 border border-[#F87171] bg-[#F87171]/10 p-3 text-xs text-[#FCA5A5]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#F87171]" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#94A3B8] mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full border border-[#1E293B] bg-[#0C111A]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#94A3B8] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full border border-[#1E293B] bg-[#0C111A]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-[#3B82F6] hover:bg-[#2563EB] py-3 font-display text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors disabled:opacity-50 cursor-pointer"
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

        <div className="border-t border-[#1E293B] pt-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#94A3B8] hover:text-[#F1F5F9] transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            Back to Microsoft Sign In
          </Link>
        </div>
      </main>
    </div>
  );
}
