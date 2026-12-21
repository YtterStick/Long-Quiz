"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { DebugTelemetry } from "./PcAssemblyRig";
import { BUILD_STAGES, getActiveStageIndex } from "./buildStages";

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
  const activeStage = BUILD_STAGES[activeIdx];

  return (
    <aside
      aria-label="3D Scene Debug Telemetry"
      className="fixed top-20 right-5 z-[70] w-72 border border-[#3B82F6]/60 bg-[#0E1117]/94 backdrop-blur-md p-3.5 font-mono text-[10px] leading-relaxed text-[#E2E8F0] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[#263040] pb-2 mb-2.5">
        <span className="text-[#60A5FA] font-bold tracking-[0.18em]">
          DEV TELEMETRY · SHIFT+D
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close debug overlay"
          className="text-[#94A3B8] hover:text-[#F3F4F6] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between">
          <span className="text-[#64748B]">PROGRESS</span>
          <span className="text-[#F3F4F6]">{snap.progress.toFixed(4)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">STAGE</span>
          <span className="text-[#F3F4F6]">
            {activeStage.code} / 08 · {activeStage.railLabel}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">uREVEAL</span>
          <span className="text-[#60A5FA]">
            {(snap.activeReveal * 100).toFixed(0)}% ({activeStage.revealTarget})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">CAM POS</span>
          <span>
            [{fmt(snap.cameraPos[0])}, {fmt(snap.cameraPos[1])}, {fmt(snap.cameraPos[2])}]
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">LOOK AT</span>
          <span>
            [{fmt(snap.lookAt[0])}, {fmt(snap.lookAt[1])}, {fmt(snap.lookAt[2])}]
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-[#263040] pt-2 mt-2">
          <div>
            <span className="text-[#64748B] block">FPS</span>
            <span className={snap.fps < 45 ? "text-[#F87171]" : "text-[#4ADE80]"}>
              {snap.fps} fps
            </span>
          </div>
          <div>
            <span className="text-[#64748B] block">DRAW CALLS</span>
            <span>{snap.drawCalls} calls</span>
          </div>
          <div>
            <span className="text-[#64748B] block">TRIANGLES</span>
            <span>{snap.triangles.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-[#64748B] block">LOD TIER</span>
            <span className="uppercase">{snap.quality}</span>
          </div>
          <div>
            <span className="text-[#64748B] block">MEM (G/T)</span>
            <span>
              {snap.geometries}g / {snap.textures}t
            </span>
          </div>
          <div>
            <span className="text-[#64748B] block">REDUCED</span>
            <span>{snap.reducedMotion ? "YES" : "NO"}</span>
          </div>
        </div>

        <div className="border-t border-[#263040] pt-2 mt-2">
          <span className="text-[#64748B] block mb-1.5">GOTO STEP (0–7)</span>
          <div className="grid grid-cols-8 gap-1">
            {BUILD_STAGES.map((stage) => (
              <button
                key={stage.anchor}
                type="button"
                onClick={() => onJumpToStep(stage.index)}
                className={`py-1 text-center border cursor-pointer transition-colors ${
                  stage.index === activeIdx
                    ? "border-[#60A5FA] bg-[#2563EB] text-white"
                    : "border-[#263040] text-[#94A3B8] hover:border-[#F3F4F6] hover:text-[#F3F4F6]"
                }`}
              >
                {stage.index}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
