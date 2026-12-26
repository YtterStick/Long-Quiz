"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { ModalShell } from "@/components/ui/ModalShell";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "primary" | "danger" | "destructive" | "warning";
  icon?: React.ReactNode;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const isDestructive = variant === "danger" || variant === "destructive";

  const confirmButtonClass = isDestructive
    ? "bg-rose-700 hover:bg-rose-800 text-white"
    : "bg-[#18181B] hover:bg-[#27272A] text-[#FAFAFA] dark:bg-[#E4E4E7] dark:hover:bg-white dark:text-[#09090B]";

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      maxWidth="md"
      disableDismiss={loading}
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-md border border-zinc-200 dark:border-white/[0.12] bg-transparent px-3.5 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait ${confirmButtonClass}`}
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{confirmText}</span>
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
        {message}
      </p>
    </ModalShell>
  );
}
