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
    : "bg-[#165B33] hover:bg-[#114627] dark:bg-[#227A48] dark:hover:bg-[#1D6B3F] text-white";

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
            className="rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-transparent px-3.5 py-1.5 text-sm font-medium text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
      <p className="text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
        {message}
      </p>
    </ModalShell>
  );
}
