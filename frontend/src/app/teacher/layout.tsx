import { DashboardBackdrop } from "@/components/ui/DashboardBackdrop";

/**
 * Shared shell for every /teacher/* page (dashboard, sections, exams, scan) —
 * adds the soft, steel-tinted education doodle backdrop.
 */
export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="teacher-portal relative isolate min-h-screen bg-[#EEF2F6] text-slate-900 dark:bg-[#141923] dark:text-slate-50 antialiased">
      <DashboardBackdrop role="teacher" />
      {children}
    </div>
  );
}
