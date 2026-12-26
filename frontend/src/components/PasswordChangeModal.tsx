"use client";

import React, { useState, useEffect } from "react";
import { auth as authApi, student as studentApi, teacher as teacherApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  KeyRound,
  Lock,
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  User,
  X,
  ShieldCheck,
  Check,
  ExternalLink,
} from "lucide-react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import {
  StudentAvatarConfig,
  parseAvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_TEACHER_AVATAR_CONFIG,
} from "@/types/avatar";
import { checkSensitiveMotto } from "@/lib/content-filter";
import { ModalShell } from "@/components/ui/ModalShell";

interface PasswordChangeModalProps {
  isOpen: boolean;
  forced?: boolean;
  onClose?: () => void;
  onOpenCloset?: () => void;
}

export function PasswordChangeModal({
  isOpen,
  forced = false,
  onClose,
  onOpenCloset,
}: PasswordChangeModalProps) {
  const { user, logout, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");

  // Character & Motto state
  const [userAvatar, setUserAvatar] = useState<StudentAvatarConfig | null>(null);
  const [studyMotto, setStudyMotto] = useState<string>("");
  const [mottoLoading, setMottoLoading] = useState(false);
  const [mottoSaved, setMottoSaved] = useState(false);
  const [mottoError, setMottoError] = useState<string | null>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      setError(null);
      setSuccess(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      if (forced) {
        setActiveTab("password");
      }

      if (user.role === "STUDENT") {
        const stored = typeof window !== "undefined" ? localStorage.getItem(`evalo_student_avatar_${user.id}`) : null;
        if (stored) {
          const cfg = parseAvatarConfig(stored);
          setUserAvatar(cfg);
          setStudyMotto(cfg.bio || "");
        } else {
          studentApi
            .getProfile()
            .then((p) => {
              const cfg = parseAvatarConfig(p.avatar_config);
              setUserAvatar(cfg);
              setStudyMotto(p.bio || cfg.bio || "");
            })
            .catch(() => {
              setUserAvatar(DEFAULT_AVATAR_CONFIG);
            });
        }
      } else if (user.role === "TEACHER") {
        const stored = typeof window !== "undefined" ? localStorage.getItem(`evalo_teacher_avatar_${user.id}`) : null;
        if (stored) {
          const cfg = parseAvatarConfig(stored);
          setUserAvatar(cfg);
          setStudyMotto(cfg.bio || "");
        } else {
          teacherApi
            .getProfile()
            .then((p) => {
              const cfg = parseAvatarConfig(p.avatar_config || JSON.stringify(DEFAULT_TEACHER_AVATAR_CONFIG));
              setUserAvatar(cfg);
              setStudyMotto(p.bio || cfg.bio || "");
            })
            .catch(() => {
              setUserAvatar(DEFAULT_TEACHER_AVATAR_CONFIG);
            });
        }
      }
    }
  }, [isOpen, user, forced]);

  if (!isOpen) return null;

  const handleSaveMotto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setMottoError(null);
    const check = checkSensitiveMotto(studyMotto);
    if (!check.isValid) {
      setMottoError(check.error || "Inappropriate words detected in motto.");
      return;
    }
    setMottoLoading(true);
    try {
      const defaultCfg = user.role === "TEACHER" ? DEFAULT_TEACHER_AVATAR_CONFIG : DEFAULT_AVATAR_CONFIG;
      const updatedConfig: StudentAvatarConfig = userAvatar
        ? { ...userAvatar, bio: studyMotto.trim() }
        : { ...defaultCfg, bio: studyMotto.trim() };

      if (user.role === "TEACHER") {
        await teacherApi.updateProfile({
          avatar_config: JSON.stringify(updatedConfig),
          bio: studyMotto.trim(),
        });
        if (typeof window !== "undefined") {
          localStorage.setItem(`evalo_teacher_avatar_${user.id}`, JSON.stringify(updatedConfig));
          window.dispatchEvent(new Event("evalo_avatar_updated"));
        }
      } else if (user.role === "STUDENT") {
        await studentApi.updateProfile({
          avatar_config: JSON.stringify(updatedConfig),
          bio: studyMotto.trim(),
        });
        if (typeof window !== "undefined") {
          localStorage.setItem(`evalo_student_avatar_${user.id}`, JSON.stringify(updatedConfig));
          window.dispatchEvent(new Event("evalo_avatar_updated"));
        }
      }

      setUserAvatar(updatedConfig);
      setMottoSaved(true);
      setTimeout(() => setMottoSaved(false), 1500);
    } catch (err) {
      console.error("Failed to update motto:", err);
    } finally {
      setMottoLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError("New password must contain at least one letter and one number.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setSuccess(true);

      if (forced) {
        const usernameParam = user?.username ? `&u=${encodeURIComponent(user.username)}` : "";
        setTimeout(() => {
          if (typeof window !== "undefined") {
            localStorage.removeItem("token");
            localStorage.removeItem("evalo_user");
            window.location.replace(`/?reset=success${usernameParam}`);
          } else {
            logout();
          }
        }, 1200);
      } else {
        await refreshUser?.();
        setTimeout(() => {
          setSuccess(false);
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          if (onClose) onClose();
        }, 1500);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        const msg = err.message;
        if (msg.toLowerCase().includes("failed to fetch")) {
          setError("Incorrect password");
        } else {
          setError(msg);
        }
      } else {
        setError("Incorrect password");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => {
        if (!forced && onClose) onClose();
      }}
      disableDismiss={forced || loading}
      maxWidth="lg"
      title={forced ? "First-Time Password Change Required" : "Account Settings & Profile"}
      subtitle={
        forced
          ? "For security reasons, you must set a new password before accessing your dashboard."
          : activeTab === "profile"
          ? "Manage your institutional identity and profile."
          : "Manage your account security and password."
      }
    >

        {/* Tab switch bar only for ADMIN accounts (Teacher/Student use Microsoft SSO) */}
        {!forced && user?.role === "ADMIN" && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-surface-base border border-border-default mb-5">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "profile"
                  ? "bg-surface-raised text-text-primary shadow-xs border border-border-default"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Profile
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("password")}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "password"
                  ? "bg-surface-raised text-text-primary shadow-xs border border-border-default"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Security & Password
            </button>
          </div>
        )}

        {/* TAB 1: PROFILE & CHARACTER SETUP */}
        {activeTab === "profile" && !forced ? (
          <div className="space-y-4">
            {/* Official School Record Card (Non-editable) */}
            <div className="p-4 rounded-lg bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.12] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  Official Institutional Record
                </span>
                <span className="rounded border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  {user?.role}
                </span>
              </div>

              <div className="flex items-center gap-3.5 pt-1">
                <UserAvatar
                  name={`${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.username || "User"}
                  avatarUrl={user?.avatar_url}
                  size="lg"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                    {user?.first_name} {user?.last_name}
                  </p>
                  <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {user?.microsoft_email || `@${user?.username}`}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 border-t border-zinc-200 dark:border-white/[0.10] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <Lock className="h-3 w-3 shrink-0" />
                  <span>Synced from Microsoft 365 (read-only).</span>
                </span>
                {user?.role !== "ADMIN" && (
                  <a
                    href="https://myaccount.microsoft.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#7C3AED] dark:text-[#A78BFA] hover:underline shrink-0"
                  >
                    <span>Manage in Microsoft 365</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Study Bio / Status (for Students & Teachers) */}
            {(user?.role === "STUDENT" || user?.role === "TEACHER") && (
              <div className="p-4 rounded-lg border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] space-y-3">
                <form onSubmit={handleSaveMotto} className="space-y-2">
                  <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {user.role === "TEACHER" ? "Teaching Bio / Status" : "Study Bio / Status"}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={studyMotto}
                      onChange={(e) => {
                        setStudyMotto(e.target.value);
                        setMottoError(null);
                      }}
                      placeholder="e.g. Aiming for 100% on every quiz"
                      className={`flex-1 rounded-md border bg-zinc-100 dark:bg-white/[0.05] px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none transition-colors ${
                        mottoError
                          ? "border-rose-500 focus:border-rose-500"
                          : "border-zinc-200 dark:border-white/[0.14] focus:border-[#7C3AED] dark:focus:border-[#A78BFA]"
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={mottoLoading || mottoSaved}
                      className="rounded-md bg-[#18181B] hover:bg-[#27272A] text-[#FAFAFA] dark:bg-[#E4E4E7] dark:hover:bg-white dark:text-[#09090B] px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                    >
                      {mottoLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : mottoSaved ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Saved
                        </>
                      ) : (
                        "Save"
                      )}
                    </button>
                  </div>
                  {mottoError && (
                    <div className="flex items-center gap-1.5 p-2 rounded-xl bg-burgundy-ghost border border-burgundy-border text-[11px] font-medium text-burgundy-light animate-in fade-in duration-150">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{mottoError}</span>
                    </div>
                  )}
                  <span className="text-[10px] text-text-muted block">
                    Displays on your profile card, online exam lobbies, and hero badge.
                  </span>
                </form>
              </div>
            )}

            <div className="flex justify-end pt-2">
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl border border-border-default bg-surface-subtle hover:bg-surface-muted text-xs font-bold text-text-secondary transition-colors cursor-pointer"
                >
                  Close Settings
                </button>
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: PASSWORD CHANGE FORM */
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 rounded-xl bg-sage-ghost border border-sage-border p-3 text-xs text-sage">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {forced
                    ? "Password set successfully! Redirecting to login..."
                    : "Password changed successfully!"}
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                Current / Temporary Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 pl-10 text-sm text-text-primary placeholder-text-faint focus:border-steel focus:outline-none focus:ring-1 focus:ring-steel"
                />
                <Lock className="absolute left-3 top-3 h-4 w-4 text-text-faint" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                New Password (min 8 characters, letters + numbers)
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 pl-10 text-sm text-text-primary placeholder-text-faint focus:border-steel focus:outline-none focus:ring-1 focus:ring-steel"
                />
                <Lock className="absolute left-3 top-3 h-4 w-4 text-text-faint" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 pl-10 text-sm text-text-primary placeholder-text-faint focus:border-steel focus:outline-none focus:ring-1 focus:ring-steel"
                />
                <Lock className="absolute left-3 top-3 h-4 w-4 text-text-faint" />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              {forced ? (
                <button
                  type="button"
                  onClick={logout}
                  className="w-1/2 flex items-center justify-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-subtle py-2.5 text-xs font-semibold text-text-secondary hover:bg-burgundy-ghost hover:text-burgundy-light transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log Out
                </button>
              ) : (
                onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-1/2 rounded-xl border border-border-emphasis bg-surface-subtle py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )
              )}
              <button
                type="submit"
                disabled={loading || success}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#18181B] dark:bg-[#E4E4E7] px-4 py-2 text-xs font-semibold text-[#FAFAFA] dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-white transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Set New Password"
                )}
              </button>
            </div>
          </form>
        )}
    </ModalShell>
  );
}
