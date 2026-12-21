import React from "react";
import { GraduationCap, School, Shield } from "lucide-react";
import { ROLE_THEME, type RoleKey } from "@/lib/role-theme";
import { toTitleCaseName } from "@/lib/format";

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
  /** Whether to show the role portal badge (e.g. Student Portal). Defaults to false */
  showRoleBadge?: boolean;
  description: string;
  /** Primary call-to-action buttons */
  actions?: React.ReactNode;
  /** Extra widget shown next to the header (e.g. a score card) */
  aside?: React.ReactNode;
  /** Optional custom right-side element */
  customIllustration?: React.ReactNode;
  /** Kept for backward compatibility; ignored for cleaner layout */
  showQuote?: boolean;
  /** Tighter header padding for compact above-the-fold layout */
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
  compact = false,
}: WelcomeHeroProps) {
  const t = ROLE_THEME[role];
  const RoleIcon = ROLE_ICON[role];

  const hasBadgesRow = showRoleBadge || Boolean(badges) || Boolean(meta);

  return (
    <header
      aria-labelledby="welcome-hero-title"
      className={compact ? "pb-4 border-b border-border-default" : "pb-5 border-b border-border-default"}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          {hasBadgesRow && (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {showRoleBadge && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${t.badge}`}
                >
                  <RoleIcon className="h-3 w-3" />
                  {t.label}
                </span>
              )}
              {badges}
              {meta && <span className="text-xs font-medium text-text-muted">{meta}</span>}
            </div>
          )}

          <h1
            id="welcome-hero-title"
            className="flex flex-wrap items-center gap-x-1.5 text-2xl sm:text-[26px] font-semibold tracking-tight text-text-primary leading-tight"
          >
            <span>Welcome back,</span>
            {loading || !name ? (
              <span className="inline-block h-6 w-28 animate-pulse rounded-md bg-surface-muted align-middle" />
            ) : (
              <span>{toTitleCaseName(name)}</span>
            )}
          </h1>

          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-text-muted">
            {description}
          </p>

          {aside && <div className="mt-3 md:hidden">{aside}</div>}
        </div>

        {(aside || customIllustration || actions) && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {aside && <div className="hidden md:block">{aside}</div>}
            {customIllustration && <div className="hidden md:block">{customIllustration}</div>}
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        )}
      </div>
    </header>
  );
}
