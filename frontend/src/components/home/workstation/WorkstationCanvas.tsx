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

interface WorkstationCanvasProps {
  /** Normalized scroll progress [0..1] updated continuously without triggering React re-renders */
  progressRef: React.MutableRefObject<number>;
}

/**
 * Single pinned 100vh WebGL canvas rendering the chamfered PBR workstation,
 * procedural studio HDRI environment, CatmullRomCurve3 camera rig, and
 * restrained selective UnrealBloomPass for true emissive red accents.
 */
export function WorkstationCanvas({ progressRef }: WorkstationCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const getWidth = () => Math.max(1, window.innerWidth);
    const getHeight = () => Math.max(1, window.innerHeight);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    // Mount modular lighting, workstation hardware, and smooth CatmullRom camera rig
    const lighting = createSceneLighting(scene, renderer);
    const model = createWorkstationModel(scene);
    const cameraRig = createCameraRig(camera);

    // HDR multisampled render target so selective bloom only triggers on emissives > 1.05
    const renderTarget = new THREE.WebGLRenderTarget(
      Math.floor(getWidth() * dpr),
      Math.floor(getHeight() * dpr),
      {
        type: THREE.HalfFloatType,
        samples: renderer.capabilities.isWebGL2 ? 4 : 0,
      }
    );

    const composer = new EffectComposer(renderer, renderTarget);
    const renderPass = new RenderPass(scene, camera);
    // threshold: 1.05 isolates emissiveIntensity: 2.25 red accents without washing dark metal/wireframes
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(getWidth(), getHeight()),
      0.38,
      0.35,
      1.05
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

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
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      composer.setPixelRatio(nextDpr);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let lastTime = performance.now();
    let isHidden = document.hidden;

    const onVisibilityChange = () => {
      isHidden = document.hidden;
      if (!isHidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (isHidden) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const p = progressRef.current;
      model.update(p, dt, reducedMotion);
      lighting.update(p);
      cameraRig.update(
        p,
        isCoarsePointer ? 0 : pointerX,
        isCoarsePointer ? 0 : pointerY,
        reducedMotion
      );

      composer.render();
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedQuery.removeEventListener("change", onReducedChange);
      coarseQuery.removeEventListener("change", onCoarseChange);

      model.dispose();
      lighting.dispose();
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
      renderTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
