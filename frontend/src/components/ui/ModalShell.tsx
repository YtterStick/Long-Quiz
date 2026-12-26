"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "4xl" | "5xl";
  disableDismiss?: boolean;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  bodyClassName?: string;
}

const MAX_WIDTH_MAP: Record<NonNullable<ModalShellProps["maxWidth"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
};

export function ModalShell({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidth = "md",
  disableDismiss = false,
  headerActions,
  footer,
  children,
  bodyClassName = "px-5 py-4",
}: ModalShellProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !disableDismiss) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, disableDismiss, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !disableDismiss) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full ${MAX_WIDTH_MAP[maxWidth]} max-h-[92vh] flex flex-col overflow-hidden rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] shadow-xl animate-in zoom-in-95 duration-150`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Editorial Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#D6D3CD] dark:border-[#3A3D45] shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-[-0.01em] text-[#18181B] dark:text-[#F4F4F5] leading-snug">
              {title}
            </h2>
            {subtitle && (
              <div className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5 leading-relaxed">
                {subtitle}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              disabled={disableDismiss}
              aria-label="Close modal"
              className="rounded-md p-1 text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className={`flex-1 overflow-y-auto ${bodyClassName}`}>{children}</div>

        {/* Right-Aligned Compact Footer */}
        {footer && (
          <div className="px-5 py-3.5 border-t border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#1E2025] flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
