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
      <div className="min-h-screen bg-[#F4F2EE] dark:bg-[#1A1B1E] flex items-center justify-center">
        <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-[#165B33] dark:border-[#34D399]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-base text-text-primary flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-3 sm:px-6 py-4 sm:py-6 pb-28 sm:pb-16 space-y-4">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
          <Link href="/student/dashboard" className="hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-[#18181B] dark:text-[#F4F4F5]">Study Reviewers</span>
        </div>

        <StudentHandoutReviewer />
      </main>
    </div>
  );
}
