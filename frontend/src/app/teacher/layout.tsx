import { DashboardBackdrop } from "@/components/ui/DashboardBackdrop";

/**
 * Shared shell for every /teacher/* page (dashboard, sections, exams, scan) —
 * adds the soft, steel-tinted education doodle backdrop.
 */
export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="teacher-portal relative isolate min-h-screen bg-[#F4F2EE] text-[#18181B] dark:bg-[#1A1B1E] dark:text-[#F4F4F5] antialiased">
      <DashboardBackdrop role="teacher" />
      {children}
    </div>
  );
}
