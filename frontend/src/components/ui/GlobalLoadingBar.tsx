"use client";

import React, { useEffect, useState, useRef } from "react";
import { subscribeToNetworkActivity } from "@/lib/api";
import { Loader2 } from "lucide-react";

export function GlobalLoadingBar() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const [showSlowNetworkBadge, setShowSlowNetworkBadge] = useState(false);
  const trickleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isVisibleRef = useRef(false);

  useEffect(() => {
    const clearTimers = () => {
      if (trickleTimerRef.current) {
        clearInterval(trickleTimerRef.current);
        trickleTimerRef.current = null;
      }
      if (slowTimerRef.current) {
        clearTimeout(slowTimerRef.current);
        slowTimerRef.current = null;
      }
    };

    const unsubscribe = subscribeToNetworkActivity((count) => {
      if (count > 0) {
        if (completeTimerRef.current) {
          clearTimeout(completeTimerRef.current);
          completeTimerRef.current = null;
        }
        isVisibleRef.current = true;
        setVisible(true);
        setProgress((prev) => (prev === 0 ? 25 : prev));

        if (!trickleTimerRef.current) {
          trickleTimerRef.current = setInterval(() => {
            setProgress((prev) => {
              if (prev >= 85) return prev;
              const diff = 85 - prev;
              return prev + Math.max(0.6, diff * 0.1);
            });
          }, 180);
        }

        if (!slowTimerRef.current) {
          slowTimerRef.current = setTimeout(() => {
            setShowSlowNetworkBadge(true);
          }, 2000);
        }
      } else {
        clearTimers();
        setShowSlowNetworkBadge(false);

        if (isVisibleRef.current) {
          setProgress(100);
          completeTimerRef.current = setTimeout(() => {
            isVisibleRef.current = false;
            setVisible(false);
            setProgress(0);
          }, 260);
        }
      }
    });

    return () => {
      unsubscribe();
      clearTimers();
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, []);

  if (!visible && progress === 0) return null;

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none h-0.5 bg-transparent"
        style={{
          opacity: visible ? 1 : 0,
          transition: "opacity 180ms ease-out",
        }}
      >
        <div
          className="h-full bg-steel transition-all ease-out"
          style={{
            width: `${progress}%`,
            transitionDuration: progress === 100 ? "160ms" : "240ms",
          }}
        />
      </div>

      {showSlowNetworkBadge && (
        <div className="fixed top-3 right-4 z-[9999] pointer-events-none animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center gap-2 rounded-lg border border-border-default bg-surface-overlay px-3 py-1.5 text-[11px] font-medium text-text-secondary shadow-sm">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-steel" />
            <span>Syncing with server...</span>
          </div>
        </div>
      )}
    </>
  );
}
