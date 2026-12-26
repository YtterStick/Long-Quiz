import { DashboardBackdrop } from "@/components/ui/DashboardBackdrop";

/**
 * Shared shell for every /student/* page — adds the soft, sage-tinted
 * education doodle backdrop.
 */
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-screen bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#F4F4F5] md:pl-[256px] antialiased">
      <DashboardBackdrop role="student" />
      {children}
    </div>
  );
}
