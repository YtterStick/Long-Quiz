"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

const TOAST_EVENT = "evalo_toast";

function emitToast(type: ToastType, message: string) {
  if (typeof window === "undefined") return;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  window.dispatchEvent(
    new CustomEvent<ToastItem>(TOAST_EVENT, {
      detail: { id, type, message },
    })
  );
}

export const toast = {
  success: (message: string) => emitToast("success", message),
  error: (message: string) => emitToast("error", message),
  info: (message: string) => emitToast("info", message),
  warning: (message: string) => emitToast("warning", message),
};

const TOAST_STYLES: Record<
  ToastType,
  { border: string; iconColor: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  success: {
    border: "border-sage-border",
    iconColor: "text-sage",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-burgundy-border",
    iconColor: "text-burgundy-light",
    Icon: AlertCircle,
  },
  warning: {
    border: "border-tan-border",
    iconColor: "text-tan",
    Icon: AlertTriangle,
  },
  info: {
    border: "border-steel-border",
    iconColor: "text-steel",
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const handleToast = (event: Event) => {
      const detail = (event as CustomEvent<ToastItem>).detail;
      if (!detail?.message) return;
      setToasts((prev) => [...prev.slice(-4), detail]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== detail.id));
      }, 4500);
    };
    window.addEventListener(TOAST_EVENT, handleToast);
    return () => window.removeEventListener(TOAST_EVENT, handleToast);
  }, []);

  return (
    <>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="false"
          className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none"
        >
          {toasts.map((item) => {
            const { border, iconColor, Icon } = TOAST_STYLES[item.type];
            return (
              <div
                key={item.id}
                role="status"
                className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border ${border} bg-surface-overlay px-3.5 py-3 shadow-md text-text-primary animate-in fade-in slide-in-from-bottom-2 duration-150`}
              >
                <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor}`} />
                <p className="flex-1 text-xs font-medium leading-relaxed break-words">
                  {item.message}
                </p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="shrink-0 rounded-md p-0.5 text-text-muted hover:text-text-primary hover:bg-surface-subtle transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
