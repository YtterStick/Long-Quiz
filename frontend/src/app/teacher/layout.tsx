import { DashboardBackdrop } from "@/components/ui/DashboardBackdrop";

/**
 * Shared shell for every /teacher/* page (dashboard, sections, exams, scan) —
 * adds the soft, steel-tinted education doodle backdrop.
 */
export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="teacher-portal relative isolate min-h-screen bg-[#FAFAFA] text-[#111111] dark:bg-[#09090B] dark:text-[#FAFAFA] antialiased">
      <DashboardBackdrop role="teacher" />
      {children}
    </div>
  );
}
