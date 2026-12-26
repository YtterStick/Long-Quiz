"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { StudentHandoutReviewer } from "@/components/StudentHandoutReviewer";

export default function StudentReviewerPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "STUDENT")) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  if (authLoading || !user || user.role !== "STUDENT") {
    return (
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] flex items-center justify-center">
        <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-[#111111] dark:border-[#FAFAFA]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-base text-text-primary flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-3 sm:px-6 py-4 sm:py-6 pb-28 sm:pb-16 space-y-5">
        {/* Streamlined Reviewer Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-white dark:bg-[#111113] border border-[#E5E5E5] dark:border-[#27272A]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px] uppercase tracking-wider text-neutral-500">
              <Link href="/student/dashboard" className="hover:text-[#111111] dark:hover:text-[#FAFAFA] transition-colors">
                Dashboard
              </Link>
              <span>/</span>
              <span>Study Reviewers</span>
            </div>
            <h1 className="font-display text-base sm:text-xl font-bold tracking-[-0.02em] text-[#111111] dark:text-[#FAFAFA] truncate leading-tight mt-0.5">
              AI Handouts &amp; Custom Study Decks
            </h1>
          </div>
        </div>

        <StudentHandoutReviewer />
      </main>
    </div>
  );
}
