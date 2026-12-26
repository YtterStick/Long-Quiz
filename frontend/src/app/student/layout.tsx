import { DashboardBackdrop } from "@/components/ui/DashboardBackdrop";

/**
 * Shared shell for every /student/* page — adds the soft, sage-tinted
 * education doodle backdrop.
 */
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="teacher-portal relative isolate min-h-screen bg-[#F4F2EE] text-[#18181B] dark:bg-[#1A1B1E] dark:text-[#F4F4F5] antialiased">
      <DashboardBackdrop role="student" />
      {children}
    </div>
  );
}
