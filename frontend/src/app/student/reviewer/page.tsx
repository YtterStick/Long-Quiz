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
        <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-[#18181B] dark:border-[#E4E4E7]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-base text-text-primary flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-[1600px] px-3 sm:px-5 py-4 sm:py-6 pb-28 sm:pb-16 space-y-4">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
          <Link href="/student/dashboard" className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-zinc-950 dark:text-zinc-100">Study Reviewers</span>
        </div>

        <StudentHandoutReviewer />
      </main>
    </div>
  );
}
