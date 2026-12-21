"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { DebugTelemetry } from "./WorkstationCanvas";
import {
  SCROLL_CHAPTERS,
  getActiveStageIndex,
  getChoreographyBandLabel,
} from "./scrollConfig";

interface DebugOverlayProps {
  telemetryRef: React.MutableRefObject<DebugTelemetry>;
  onJumpToStep: (index: number) => void;
}

const fmt = (v: number) => v.toFixed(2);

/**
 * Dev-only telemetry HUD gated behind ?debug=1 or the Shift+D keyboard shortcut.
 * Adds zero render overhead while closed and polls the telemetry ref at 10Hz when open.
 */
export function DebugOverlay({ telemetryRef, onJumpToStep }: DebugOverlayProps) {
  const [open, setOpen] = useState(false);
  const [snap, setSnap] = useState<DebugTelemetry>(telemetryRef.current);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("debug") === "1" || params.get("debug") === "true") {
      setOpen(true);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if (e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    setSnap({ ...telemetryRef.current });
    const id = window.setInterval(() => {
      setSnap({ ...telemetryRef.current });
    }, 100);
    return () => window.clearInterval(id);
  }, [open, telemetryRef]);

  if (!open) return null;

  const activeIdx = getActiveStageIndex(snap.progress);
  const activeChapter = SCROLL_CHAPTERS[activeIdx];
  const band = getChoreographyBandLabel(snap.progress);

  return (
    <aside
      aria-label="3D Scene Debug Telemetry"
      className="fixed top-20 right-5 z-[70] w-72 border border-[#E52521]/60 bg-[#0B0B0D]/92 backdrop-blur-md p-3.5 font-mono text-[10px] leading-relaxed text-[#E6E6E6] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-2 mb-2.5">
        <span className="text-[#E52521] font-bold tracking-[0.18em]">
          DEV TELEMETRY · SHIFT+D
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close debug overlay"
          className="text-white/60 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between">
          <span className="text-white/45">PROGRESS</span>
          <span className="text-[#F2F2F2]">{snap.progress.toFixed(4)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/45">STEP</span>
          <span className="text-[#F2F2F2]">
            {activeChapter.code} / 08 · {activeChapter.stageLabel}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/45">BAND</span>
          <span className="text-[#E52521]">{band}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/45">CAM POS</span>
          <span>
            [{fmt(snap.cameraPos[0])}, {fmt(snap.cameraPos[1])}, {fmt(snap.cameraPos[2])}]
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/45">LOOK AT</span>
          <span>
            [{fmt(snap.lookAt[0])}, {fmt(snap.lookAt[1])}, {fmt(snap.lookAt[2])}]
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-white/12 pt-2 mt-2">
          <div>
            <span className="text-white/45 block">FPS</span>
            <span className={snap.fps < 45 ? "text-[#E52521]" : "text-emerald-400"}>
              {snap.fps} fps
            </span>
          </div>
          <div>
            <span className="text-white/45 block">DRAW CALLS</span>
            <span>{snap.drawCalls} calls</span>
          </div>
          <div>
            <span className="text-white/45 block">TRIANGLES</span>
            <span>{snap.triangles.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-white/45 block">LOD TIER</span>
            <span className="uppercase">{snap.quality}</span>
          </div>
          <div>
            <span className="text-white/45 block">MEM (G/T)</span>
            <span>
              {snap.geometries}g / {snap.textures}t
            </span>
          </div>
          <div>
            <span className="text-white/45 block">REDUCED</span>
            <span>{snap.reducedMotion ? "YES" : "NO"}</span>
          </div>
        </div>

        <div className="border-t border-white/12 pt-2 mt-2">
          <span className="text-white/45 block mb-1.5">GOTO STEP (0–7)</span>
          <div className="grid grid-cols-8 gap-1">
            {SCROLL_CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onJumpToStep(ch.index)}
                className={`py-1 text-center border cursor-pointer transition-colors ${
                  ch.index === activeIdx
                    ? "border-[#E52521] bg-[#E52521] text-white"
                    : "border-white/20 text-white/70 hover:border-white"
                }`}
              >
                {ch.index}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
