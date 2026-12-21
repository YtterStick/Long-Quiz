"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { DebugTelemetry } from "./SceneDirector";
import { VIEW_CHAPTERS, VIEW_META, type ArtifactViewId } from "./exhibitionManifest";

interface DebugOverlayProps {
  telemetryRef: React.MutableRefObject<DebugTelemetry>;
  onJumpToStep: (index: number) => void;
  onSwitchView: (viewId: ArtifactViewId) => void;
}

const fmt = (v: number) => v.toFixed(2);
const VIEW_IDS: ArtifactViewId[] = ["intro", "system", "network", "purpose"];

/**
 * Dev-only telemetry HUD gated behind ?debug=1 or Shift+D.
 * Shows active view/artifact, scroll progress, uReveal, cameraPos, lookAt, FPS, draw calls,
 * plus instant chapter and artifact switching buttons.
 */
export function DebugOverlay({ telemetryRef, onJumpToStep, onSwitchView }: DebugOverlayProps) {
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
    const id = window.setInterval(() => setSnap({ ...telemetryRef.current }), 100);
    return () => window.clearInterval(id);
  }, [open, telemetryRef]);

  if (!open) return null;

  const meta = VIEW_META[snap.activeView];
  const chapters = VIEW_CHAPTERS[snap.activeView];

  return (
    <aside
      aria-label="3D Exhibition Debug Telemetry"
      className="fixed top-20 right-5 z-[80] w-76 border border-[#3B82F6]/60 bg-[#0C111A]/94 backdrop-blur-md p-3.5 font-mono text-[10px] leading-relaxed text-[#E2E8F0] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[#1E293B] pb-2 mb-2.5">
        <span className="text-[#3B82F6] font-bold tracking-[0.18em]">
          DEV TELEMETRY · SHIFT+D
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close debug overlay"
          className="text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between gap-2">
          <span className="text-[#64748B]">VIEW</span>
          <span className="text-[#F1F5F9] truncate">{snap.activeView.toUpperCase()} ({meta.code})</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[#64748B]">ARTIFACT</span>
          <span className="text-[#3B82F6] truncate">{meta.artifactName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">PROGRESS</span>
          <span className="text-[#F1F5F9]">
            {snap.progress.toFixed(4)} · {snap.activeStageCode} / {String(chapters.length).padStart(2, "0")}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">uREVEAL</span>
          <span className="text-[#3B82F6]">{(snap.activeReveal * 100).toFixed(0)}%</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">CAM POS</span>
          <span>[{fmt(snap.cameraPos[0])}, {fmt(snap.cameraPos[1])}, {fmt(snap.cameraPos[2])}]</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">LOOK AT</span>
          <span>[{fmt(snap.lookAt[0])}, {fmt(snap.lookAt[1])}, {fmt(snap.lookAt[2])}]</span>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#1E293B] pt-2 mt-2">
          <div>
            <span className="text-[#64748B] block">FPS</span>
            <span className={snap.fps < 45 ? "text-[#F87171]" : "text-[#4ADE80]"}>{snap.fps} fps</span>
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
            <span className="text-[#64748B] block">LOD / MEM</span>
            <span className="uppercase">
              {snap.quality} · {snap.geometries}g/{snap.textures}t
            </span>
          </div>
        </div>

        <div className="border-t border-[#1E293B] pt-2 mt-2">
          <span className="text-[#64748B] block mb-1.5">SWITCH ARTIFACT VIEW</span>
          <div className="grid grid-cols-4 gap-1">
            {VIEW_IDS.map((vid) => (
              <button
                key={vid}
                type="button"
                onClick={() => onSwitchView(vid)}
                className={`py-1 text-center uppercase border cursor-pointer transition-colors ${
                  snap.activeView === vid
                    ? "border-[#3B82F6] bg-[#3B82F6] text-white"
                    : "border-[#1E293B] text-[#94A3B8] hover:border-[#F1F5F9]"
                }`}
              >
                {vid.slice(0, 4)}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-[#1E293B] pt-2 mt-2">
          <span className="text-[#64748B] block mb-1.5">GOTO STEP</span>
          <div className="grid grid-cols-8 gap-1">
            {chapters.map((ch) => (
              <button
                key={ch.anchor}
                type="button"
                onClick={() => onJumpToStep(ch.index)}
                className={`py-1 text-center border cursor-pointer transition-colors ${
                  ch.code === snap.activeStageCode
                    ? "border-[#3B82F6] bg-[#3B82F6] text-white"
                    : "border-[#1E293B] text-[#94A3B8] hover:border-[#F1F5F9]"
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
