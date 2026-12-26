import { DashboardBackdrop } from "@/components/ui/DashboardBackdrop";

/**
 * Shared shell for every /teacher/* page (dashboard, sections, exams, scan) —
 * adds the soft, steel-tinted education doodle backdrop.
 */
export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-screen bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#F4F4F5] md:pl-[256px] antialiased">
      <DashboardBackdrop role="teacher" />
      {children}
    </div>
  );
}
