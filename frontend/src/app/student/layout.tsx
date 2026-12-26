import { DashboardBackdrop } from "@/components/ui/DashboardBackdrop";

/**
 * Shared shell for every /student/* page — adds the soft, sage-tinted
 * education doodle backdrop.
 */
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="teacher-portal relative isolate min-h-screen bg-[#FAFAFA] text-[#111111] dark:bg-[#09090B] dark:text-[#FAFAFA] antialiased">
      <DashboardBackdrop role="student" />
      {children}
    </div>
  );
}
