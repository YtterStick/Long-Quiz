import type { RoleKey } from "@/lib/role-theme";

/**
 * Intentionally minimal backdrop for an institutional, clutter-free layout.
 */
export function DashboardBackdrop({ role }: { role: RoleKey }) {
  void role;
  return null;
}
