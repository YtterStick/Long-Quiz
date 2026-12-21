import React from "react";
import { ROLE_THEME, type RoleKey } from "@/lib/role-theme";

/**
 * Clean, subtle ambient background gradient for authenticated role layouts.
 */
export function DashboardBackdrop({ role }: { role: RoleKey }) {
  const t = ROLE_THEME[role];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      <div className={`absolute -top-48 -left-40 h-140 w-140 rounded-full blur-[160px] opacity-60 ${t.glowA}`} />
      <div className={`absolute -bottom-48 -right-40 h-140 w-140 rounded-full blur-[160px] opacity-50 ${t.glowB}`} />
    </div>
  );
}
