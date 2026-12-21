import React from "react";
import { GraduationCap, School, Shield } from "lucide-react";
import { ROLE_THEME, type RoleKey } from "@/lib/role-theme";
import { toTitleCaseName } from "@/lib/format";

/* ─────────────────────────────────────────────────────────────────────────
   WelcomeHero
   ───────────────────────────────────────────────────────────────────────── */

const ROLE_ICON = { admin: Shield, teacher: School, student: GraduationCap } as const;

interface WelcomeHeroProps {
  role: RoleKey;
  /** Name to greet; shows a skeleton while `loading` */
  name?: string | null;
  loading?: boolean;
  /** Small muted text beside the role badge (e.g. "Academic Year 2026") */
  meta?: string;
  /** Extra pill badges beside the role badge */
  badges?: React.ReactNode;
  /** Whether to show the role portal badge (e.g. Student Portal). Defaults to true */
  showRoleBadge?: boolean;
  description: string;
  /** Primary call-to-action buttons */
  actions?: React.ReactNode;
  /** Extra widget shown next to the illustration (e.g. a score card) */
  aside?: React.ReactNode;
  /** Custom illustration/avatar override (e.g. customized Student Avatar) */
  customIllustration?: React.ReactNode;
  /** Whether to display the daily quote footer bar inside the hero (default true) */
  showQuote?: boolean;
  /** Tighter hero padding for compact above-the-fold layout */
  compact?: boolean;
}

export function WelcomeHero({
  role,
  name,
  loading = false,
  meta,
  badges,
  showRoleBadge = false,
  description,
  actions,
  aside,
  customIllustration,
  showQuote = true,
  compact = false,
}: WelcomeHeroProps) {
  const t = ROLE_THEME[role];
  const RoleIcon = ROLE_ICON[role];

  const hasBadgesRow = showRoleBadge || Boolean(badges) || Boolean(meta);

  return (
    <section
      aria-labelledby="welcome-hero-title"
      className="relative overflow-hidden rounded-3xl border border-border-default bg-surface-raised shadow-sm"
    >
      {/* Role accent strip */}
      <div className={`h-1 w-full bg-linear-to-r ${t.bar}`} />

      <div className={`relative z-10 ${compact ? "p-3.5 sm:px-6 sm:py-4" : "p-5 sm:p-8"}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-5">
          {/* Header row on mobile: avatar + text side-by-side */}
          <div className="flex items-start gap-4 flex-1 min-w-0">
            {customIllustration && (
              <div className="shrink-0 md:hidden pt-0.5">{customIllustration}</div>
            )}
            <div className="min-w-0 flex-1">
              {hasBadgesRow && (
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  {showRoleBadge && (
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${t.badge}`}>
                      <RoleIcon className="h-3.5 w-3.5" />
                      {t.label}
                    </span>
                  )}
                  {badges}
                  {meta && <span className="text-xs font-medium text-text-muted">{meta}</span>}
                </div>
              )}

              <h1
                id="welcome-hero-title"
                className={`flex flex-wrap items-center gap-x-2 font-black tracking-tight text-text-primary ${
                  compact ? "text-xl sm:text-2xl lg:text-3xl" : "text-xl sm:text-3xl lg:text-4xl"
                }`}
              >
                Welcome back,
                {loading || !name ? (
                  <span className="inline-block h-7 sm:h-8 w-32 sm:w-36 animate-pulse rounded-lg bg-surface-muted align-middle" />
                ) : (
                  <span className="gradient-text">{toTitleCaseName(name)}</span>
                )}
              </h1>

              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-text-muted sm:text-sm">{description}</p>

              {/* Mobile aside widget (e.g. Overall Average) */}
              {aside && (
                <div className="mt-3.5 md:hidden">
                  {aside}
                </div>
              )}
            </div>
          </div>

          {/* Desktop avatar / aside */}
          {(aside || customIllustration) && (
            <div className="hidden md:flex items-center gap-6 justify-end shrink-0">
              {aside}
              {customIllustration && <div className="shrink-0">{customIllustration}</div>}
            </div>
          )}
        </div>

        {actions && <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">{actions}</div>}
      </div>
    </section>
  );
}
