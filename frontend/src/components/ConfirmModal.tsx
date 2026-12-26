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
    ? "bg-rose-600 hover:bg-rose-700 text-white"
    : "bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] text-white dark:text-[#111111]";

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
            className="rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent px-3.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait ${confirmButtonClass}`}
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{confirmText}</span>
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
        {message}
      </p>
    </ModalShell>
  );
}
