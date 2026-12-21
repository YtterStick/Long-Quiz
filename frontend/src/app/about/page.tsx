import Link from "next/link";
import { ArrowRight, FileSpreadsheet, KeyRound, ShieldCheck, Users } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicShell";

const PRINCIPLES = [
  {
    icon: KeyRound,
    title: "Microsoft Entra ID SSO",
    description:
      "Faculty and students authenticate through their institutional Microsoft 365 account. Evalo syncs account names and Student IDs without storing separate user passwords.",
  },
  {
    icon: Users,
    title: "Role-Aware Routing",
    description:
      "Institutional email patterns automatically distinguish faculty accounts from student accounts, routing each user directly to the appropriate workspace.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Academic Integrity",
    description:
      "Online exam lobbies support fullscreen enforcement, focus-loss tracking, and locked entry. Graded scores are read-only on student views and verified server-side.",
  },
  {
    icon: FileSpreadsheet,
    title: "Clean Data Portability",
    description:
      "Import class rosters from standard .xlsx or .csv files and export alphabetically sorted Excel gradebooks with attendance and scores ready for submission.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-surface-base text-text-primary">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 sm:py-20 space-y-14">
        <section className="space-y-4">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-steel">
            About Evalo
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-text-primary">
            One system for paper exams, online quizzes, and student review.
          </h1>
          <p className="text-base leading-relaxed text-text-secondary">
            Evalo was built to remove the manual friction around classroom assessments. Instructors often switch between printed bubble sheets, spreadsheets, and chat tools just to grade a single long quiz and share feedback. Evalo unifies roster management, OMR scanning, proctored online exams, and answer-key review into one structured workspace.
          </p>
        </section>

        <section className="space-y-5">
          <h2 className="text-xl font-bold tracking-tight text-text-primary">
            Architecture &amp; Security Principles
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-border-default bg-surface-raised p-5 space-y-2.5"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-surface-subtle text-steel">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-text-primary">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-text-muted">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-border-default bg-surface-raised p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-text-primary">Access Portals</h2>
            <p className="mt-1 text-xs text-text-muted">
              Choose the sign-in method appropriate for your account type.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg gradient-bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors"
            >
              <span>Faculty &amp; Student Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-2 rounded-lg border border-border-emphasis bg-surface-base px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-subtle transition-colors"
            >
              <span>Administrator Portal</span>
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
