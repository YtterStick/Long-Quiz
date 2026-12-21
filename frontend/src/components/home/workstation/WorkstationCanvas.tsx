"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createSceneLighting } from "./SceneLighting";
import { createWorkstationModel } from "./WorkstationModel";
import { createCameraRig } from "./CameraRig";
import type { QualityTier } from "./scrollConfig";

export interface DebugTelemetry {
  progress: number;
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  quality: QualityTier;
  reducedMotion: boolean;
  tabHidden: boolean;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
}

interface WorkstationCanvasProps {
  /** Normalized scroll progress [0..1] updated continuously without triggering React re-renders */
  progressRef: React.MutableRefObject<number>;
  /** Optional ref populated each frame for the dev-only DebugOverlay */
  telemetryRef?: React.MutableRefObject<DebugTelemetry>;
  /** Optional loading progress callback (0..100) for the initial hardware loading gate */
  onLoadProgress?: (percent: number) => void;
}

/**
 * Detects mobile/low-GPU devices so we can switch smoothly to simplified LOD geometry,
 * lightweight reflections, and direct rendering without costly post-processing passes.
 */
function detectQualityTier(renderer: THREE.WebGLRenderer): QualityTier {
  if (typeof window === "undefined") return "high";
  const isCoarse = window.matchMedia("(pointer: coarse)").matches;
  const smallViewport = window.innerWidth < 768;
  const lowCores = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4;
  const devMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const lowMem = typeof devMem === "number" && devMem <= 4;

  let softwareGpu = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    if (dbg) {
      const name = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "");
      softwareGpu = /swiftshader|llvmpipe|software|angle.*basic/i.test(name);
    }
  } catch {
    softwareGpu = false;
  }

  if (softwareGpu || (isCoarse && (smallViewport || lowCores || lowMem))) {
    return "low";
  }
  return "high";
}

/**
 * Single pinned 100vh WebGL canvas rendering the chamfered PBR workstation,
 * procedural studio HDRI environment (or low-GPU fallback), CatmullRomCurve3 camera rig,
 * selective UnrealBloomPass (high tier), visibilitychange throttling, and explicit disposal.
 */
export function WorkstationCanvas({
  progressRef,
  telemetryRef,
  onLoadProgress,
}: WorkstationCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    onLoadProgress?.(15);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      onLoadProgress?.(100);
      return;
    }

    const quality = detectQualityTier(renderer);
    const maxDpr = quality === "high" ? 2 : 1.25;

    const getWidth = () => Math.max(1, window.innerWidth);
    const getHeight = () => Math.max(1, window.innerHeight);
    const getDpr = () => Math.min(window.devicePixelRatio || 1, maxDpr);

    const dpr = getDpr();
    renderer.setPixelRatio(dpr);
    renderer.setSize(getWidth(), getHeight());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x0b0b0d, 1);

    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0d);

    const camera = new THREE.PerspectiveCamera(36, getWidth() / getHeight(), 0.1, 80);

    // Phase 1: Lighting & procedural HDRI environment
    const lighting = createSceneLighting(scene, renderer, quality);
    onLoadProgress?.(45);

    // Phase 2: Beveled PBR geometry (LOD-aware) & spline camera rig
    const model = createWorkstationModel(scene, quality);
    const cameraRig = createCameraRig(camera);
    onLoadProgress?.(78);

    // Phase 3: Selective bloom post-processing (high tier only; low tier renders directly)
    let renderTarget: THREE.WebGLRenderTarget | null = null;
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;

    if (quality === "high") {
      renderTarget = new THREE.WebGLRenderTarget(
        Math.floor(getWidth() * dpr),
        Math.floor(getHeight() * dpr),
        {
          type: THREE.HalfFloatType,
          samples: renderer.capabilities.isWebGL2 ? 4 : 0,
        }
      );

      composer = new EffectComposer(renderer, renderTarget);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(getWidth(), getHeight()),
        0.38,
        0.35,
        1.05
      );
      outputPass = new OutputPass();
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
    }

    onLoadProgress?.(92);

    // Motion & pointer preferences
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarseQuery = window.matchMedia("(pointer: coarse)");
    let reducedMotion = reducedQuery.matches;
    let isCoarsePointer = coarseQuery.matches;

    const onReducedChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    const onCoarseChange = (e: MediaQueryListEvent) => {
      isCoarsePointer = e.matches;
    };
    reducedQuery.addEventListener("change", onReducedChange);
    coarseQuery.addEventListener("change", onCoarseChange);

    let pointerX = 0;
    let pointerY = 0;

    const onMouseMove = (e: MouseEvent) => {
      if (isCoarsePointer || reducedMotion) return;
      pointerX = (e.clientX / getWidth() - 0.5) * 2;
      pointerY = (e.clientY / getHeight() - 0.5) * 2;
    };

    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };

    const onResize = () => {
      const w = getWidth();
      const h = getHeight();
      const nextDpr = getDpr();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      if (composer && bloomPass) {
        composer.setPixelRatio(nextDpr);
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let lastTime = performance.now();
    let fpsAccum = 0;
    let fpsFrames = 0;
    let smoothFps = 60;
    let isHidden = document.hidden;
    let firstFrameDone = false;

    const renderFrame = (now: number) => {
      const rawDt = Math.max(0.001, (now - lastTime) / 1000);
      const dt = Math.min(rawDt, 0.05);
      lastTime = now;

      fpsAccum += rawDt;
      fpsFrames += 1;
      if (fpsAccum >= 0.4) {
        smoothFps = Math.round(fpsFrames / fpsAccum);
        fpsAccum = 0;
        fpsFrames = 0;
      }

      const p = progressRef.current;
      model.update(p, dt, reducedMotion);
      lighting.update(p);
      cameraRig.update(
        p,
        isCoarsePointer ? 0 : pointerX,
        isCoarsePointer ? 0 : pointerY,
        reducedMotion
      );

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (telemetryRef) {
        const cam = cameraRig.getState();
        telemetryRef.current = {
          progress: p,
          fps: smoothFps,
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          quality,
          reducedMotion,
          tabHidden: isHidden,
          cameraPos: cam.position,
          lookAt: cam.lookAt,
        };
      }

      if (!firstFrameDone) {
        firstFrameDone = true;
        onLoadProgress?.(100);
      }
    };

    const loop = (now: number) => {
      if (isHidden) {
        rafId = 0;
        return;
      }
      renderFrame(now);
      rafId = requestAnimationFrame(loop);
    };

    // Fully pause the RAF loop when tab is hidden, and resume cleanly when visible again
    const onVisibilityChange = () => {
      isHidden = document.hidden;
      if (telemetryRef) {
        telemetryRef.current.tabHidden = isHidden;
      }
      if (isHidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        lastTime = performance.now();
        if (!rafId) {
          rafId = requestAnimationFrame(loop);
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Render initial frame immediately so loading gate clears without delay
    renderFrame(performance.now());
    if (!isHidden) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedQuery.removeEventListener("change", onReducedChange);
      coarseQuery.removeEventListener("change", onCoarseChange);

      model.dispose();
      lighting.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      composer?.dispose();
      renderTarget?.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef, telemetryRef, onLoadProgress]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
