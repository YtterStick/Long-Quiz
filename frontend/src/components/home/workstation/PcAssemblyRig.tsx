"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  BUILD_STAGES,
  type QualityTier,
  evaluateAssemblyState,
  getActiveStageIndex,
} from "./buildStages";
import {
  createRevealMaterial,
  setRevealGroup,
  type RevealMaterialHandle,
} from "./RevealMaterial";
import { createSceneLighting } from "./SceneLighting";

export interface DebugTelemetry {
  progress: number;
  activeReveal: number;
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

interface PcAssemblyRigProps {
  /** Normalized scroll progress [0..1] updated continuously by ScrollEngine */
  progressRef: React.MutableRefObject<number>;
  /** Optional ref populated each frame for the dev-only DebugOverlay */
  telemetryRef?: React.MutableRefObject<DebugTelemetry>;
  /** Optional loading progress callback (0..100) for the initial hardware loading gate */
  onLoadProgress?: (percent: number) => void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Generates a lightweight radial glow texture (hot white center -> soft ice-blue halo)
 * for pinpoint contact light sprites at the base of the vertical laser guide beams.
 */
function createPinpointGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
  grad.addColorStop(0.18, "rgba(219, 234, 254, 0.85)");
  grad.addColorStop(0.45, "rgba(96, 165, 250, 0.25)");
  grad.addColorStop(1.0, "rgba(59, 130, 246, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function detectQualityTier(renderer: THREE.WebGLRenderer): QualityTier {
  if (typeof window === "undefined") return "high";
  const isCoarse = window.matchMedia("(pointer: coarse)").matches;
  const smallViewport = window.innerWidth < 768;
  const lowCores =
    typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4;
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
 * Architectural 3D PC assembly rig with:
 * - Stage 01 staggered double-line white perspective bezel frames
 * - 6 double-strand vertical white laser guide beams + glowing pinpoint contact sprites
 * - Active subsystem 3D neon Cobalt contour cage + glowing 3-axis coordinate gizmo
 * - Ghost CAD wireframe silhouette across all PC internals
 * - Scroll-driven white-to-color PBR reveal shader + selective HDR bloom
 * - Visceral continuous mouse-move gimbal & multi-plane depth parallax
 */
export function PcAssemblyRig({
  progressRef,
  telemetryRef,
  onLoadProgress,
}: PcAssemblyRigProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    onLoadProgress?.(12);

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
    const isLow = quality === "low";
    const bevelSegs = isLow ? 1 : 3;
    const smallBevelSegs = isLow ? 1 : 2;
    const maxDpr = isLow ? 1.25 : 2;

    const getWidth = () => Math.max(1, window.innerWidth);
    const getHeight = () => Math.max(1, window.innerHeight);
    const getDpr = () => Math.min(window.devicePixelRatio || 1, maxDpr);

    const dpr = getDpr();
    renderer.setPixelRatio(dpr);
    renderer.setSize(getWidth(), getHeight());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x080b11, 1);

    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080b11);

    const camera = new THREE.PerspectiveCamera(35, getWidth() / getHeight(), 0.1, 80);

    // 1. Deep Midnight Obsidian Studio HDRI Lighting
    const lighting = createSceneLighting(scene, renderer, quality);
    onLoadProgress?.(36);

    // 2. Track all GPU disposables for deterministic cleanup on unmount
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const makeRevealSet = (yBounds: [number, number]) => {
      const frame = createRevealMaterial({
        color: 0x1f2735,
        metalness: 0.78,
        roughness: 0.34,
        yBounds,
      });
      const panel = createRevealMaterial({
        color: 0x131924,
        metalness: 0.16,
        roughness: 0.72,
        yBounds,
      });
      const pcb = createRevealMaterial({
        color: 0x101722,
        metalness: 0.3,
        roughness: 0.6,
        yBounds,
      });
      const copper = createRevealMaterial({
        color: 0xb06e44,
        metalness: 0.88,
        roughness: 0.25,
        yBounds,
      });
      const accent = createRevealMaterial({
        color: 0x1d3f75,
        emissive: new THREE.Color(0x3b82f6),
        emissiveIntensity: 2.35,
        roughness: 0.22,
        metalness: 0.12,
        toneMapped: false,
        yBounds,
      });
      const wire = track(
        new THREE.LineBasicMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.22,
        })
      );

      [frame, panel, pcb, copper, accent].forEach((h) => track(h.material));
      return {
        frame,
        panel,
        pcb,
        copper,
        accent,
        wire,
        handles: [frame, panel, pcb, copper, accent] as RevealMaterialHandle[],
      };
    };

    const chassisMats = makeRevealSet([-2.0, 2.0]);
    const moboMats = makeRevealSet([-1.2, 1.6]);
    const cpuMats = makeRevealSet([-0.1, 1.85]);
    const ramMats = makeRevealSet([-0.25, 1.3]);
    const gpuMats = makeRevealSet([-0.75, 0.2]);
    const fanMats = makeRevealSet([-1.4, 1.7]);

    // HDR Glowing Emissive Materials for Architectural Beams, Contour Cage, Frames & Gizmo
    const whiteBeamMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0xe2e8f0),
        emissiveIntensity: 2.5,
        roughness: 0.1,
        metalness: 0.0,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
      })
    );

    const heroFrameMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0xf1f5f9),
        emissiveIntensity: 2.4,
        roughness: 0.12,
        metalness: 0.0,
        transparent: true,
        opacity: 0.92,
        toneMapped: false,
      })
    );

    const neonCageMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        emissive: new THREE.Color(0x3b82f6),
        emissiveIntensity: 3.4,
        roughness: 0.1,
        metalness: 0.0,
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      })
    );

    const gizmoRodMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xbfdbfe,
        emissive: new THREE.Color(0x60a5fa),
        emissiveIntensity: 3.6,
        roughness: 0.1,
        metalness: 0.0,
        toneMapped: false,
      })
    );

    const glassMat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial = isLow
      ? track(
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.14,
            metalness: 0.4,
            transparent: true,
            opacity: 0.3,
          })
        )
      : track(
          new THREE.MeshPhysicalMaterial({
            color: 0x1e293b,
            transmission: 0.86,
            roughness: 0.08,
            metalness: 0.08,
            thickness: 0.32,
            ior: 1.52,
            transparent: true,
            opacity: 1,
          })
        );
    const glassBaseOpacity = isLow ? 0.3 : 1;

    const glassTrimReveal = createRevealMaterial({
      color: 0x263144,
      metalness: 0.78,
      roughness: 0.3,
      yBounds: [-1.8, 1.8],
    });
    track(glassTrimReveal.material);

    const glassWireMat = track(
      new THREE.LineBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.45,
      })
    );

    const cobaltTraceMat = track(
      new THREE.LineBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.85,
      })
    );

    const makeRounded = (
      w: number,
      h: number,
      d: number,
      radius: number,
      mat: THREE.Material,
      wireMat?: THREE.LineBasicMaterial
    ) => {
      const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, radius));
      const mesh = new THREE.Mesh(geo, mat);
      if (wireMat) {
        const edges = track(new THREE.EdgesGeometry(geo, 30));
        mesh.add(new THREE.LineSegments(edges, wireMat));
      }
      return mesh;
    };

    const makeFan = (radius: number, useCopperHub: boolean, wireMat: THREE.LineBasicMaterial) => {
      const group = new THREE.Group();
      const rotor = new THREE.Group();

      const shroudGeo = track(
        new THREE.TorusGeometry(radius, 0.028, isLow ? 6 : 10, isLow ? 16 : 28)
      );
      group.add(new THREE.Mesh(shroudGeo, fanMats.frame.material));

      const hubGeo = track(
        new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, 0.064, isLow ? 10 : 18)
      );
      hubGeo.rotateX(Math.PI / 2);
      rotor.add(
        new THREE.Mesh(hubGeo, useCopperHub ? fanMats.copper.material : fanMats.frame.material)
      );

      const bladeGeo = track(
        new RoundedBoxGeometry(radius * 0.62, radius * 0.14, 0.018, smallBevelSegs, 0.005)
      );
      const bladeEdges = track(new THREE.EdgesGeometry(bladeGeo, 35));
      const bladeCount = isLow ? 5 : 7;
      for (let i = 0; i < bladeCount; i++) {
        const holder = new THREE.Group();
        holder.rotation.z = (i / bladeCount) * Math.PI * 2;
        const blade = new THREE.Mesh(bladeGeo, fanMats.panel.material);
        blade.position.x = radius * 0.54;
        blade.rotation.x = 0.42;
        blade.add(new THREE.LineSegments(bladeEdges, wireMat));
        holder.add(blade);
        rotor.add(holder);
      }

      group.add(rotor);
      return { group, rotor };
    };

    const root = new THREE.Group();
    scene.add(root);

    // ── A. STAGE 01: 4 STAGGERED DOUBLE-LINE WHITE ARCHITECTURAL FRAMES ──
    const heroFramesGroup = new THREE.Group();
    root.add(heroFramesGroup);

    const frameThickness = 0.013;
    const heroFrameItems: Array<{ group: THREE.Group; baseZ: number; baseY: number; baseRotY: number }> = [];
    const buildDoubleRectFrame = (w: number, h: number) => {
      const g = new THREE.Group();
      [0, 0.075].forEach((inset) => {
        const fw = w - inset * 2;
        const fh = h - inset * 2;
        const topGeo = track(new THREE.BoxGeometry(fw, frameThickness, frameThickness));
        const sideGeo = track(new THREE.BoxGeometry(frameThickness, fh, frameThickness));
        const top = new THREE.Mesh(topGeo, heroFrameMat);
        top.position.y = fh / 2;
        const bot = new THREE.Mesh(topGeo, heroFrameMat);
        bot.position.y = -fh / 2;
        const left = new THREE.Mesh(sideGeo, heroFrameMat);
        left.position.x = -fw / 2;
        const right = new THREE.Mesh(sideGeo, heroFrameMat);
        right.position.x = fw / 2;
        g.add(top, bot, left, right);
      });
      return g;
    };

    [
      { w: 2.08, h: 3.12, z: 1.85, y: 0.25, rotY: -0.14 },
      { w: 2.02, h: 3.04, z: 1.48, y: 0.34, rotY: -0.14 },
      { w: 1.96, h: 2.96, z: 1.11, y: 0.43, rotY: -0.14 },
      { w: 1.9, h: 2.88, z: 0.74, y: 0.52, rotY: -0.14 },
    ].forEach((spec) => {
      const fg = buildDoubleRectFrame(spec.w, spec.h);
      fg.position.set(0, spec.y, spec.z);
      fg.rotation.y = spec.rotY;
      heroFramesGroup.add(fg);
      heroFrameItems.push({ group: fg, baseZ: spec.z, baseY: spec.y, baseRotY: spec.rotY });
    });

    // ── B. CHASSIS FRAME & PSU PODIUM ──
    const chassisGroup = new THREE.Group();
    root.add(chassisGroup);

    const topFrame = makeRounded(1.94, 0.13, 3.52, 0.035, chassisMats.frame.material, chassisMats.wire);
    topFrame.position.set(0, 1.88, 0);
    chassisGroup.add(topFrame);

    const bottomFrame = makeRounded(1.94, 0.16, 3.52, 0.035, chassisMats.frame.material, chassisMats.wire);
    bottomFrame.position.set(0, -1.86, 0);
    chassisGroup.add(bottomFrame);

    const footGeo = track(new RoundedBoxGeometry(0.32, 0.12, 0.42, smallBevelSegs, 0.025));
    [
      [-0.72, -1.96, -1.35],
      [0.72, -1.96, -1.35],
      [-0.72, -1.96, 1.35],
      [0.72, -1.96, 1.35],
    ].forEach(([x, y, z]) => {
      const foot = new THREE.Mesh(footGeo, chassisMats.frame.material);
      foot.position.set(x, y, z);
      chassisGroup.add(foot);
    });

    const backPanel = makeRounded(1.88, 3.64, 0.09, 0.025, chassisMats.panel.material, chassisMats.wire);
    backPanel.position.set(0, 0, -1.72);
    chassisGroup.add(backPanel);

    const leftPanel = makeRounded(0.09, 3.64, 3.44, 0.025, chassisMats.panel.material, chassisMats.wire);
    leftPanel.position.set(-0.93, 0, 0);
    chassisGroup.add(leftPanel);

    const frontFrameL = makeRounded(0.18, 3.64, 0.16, 0.025, chassisMats.frame.material, chassisMats.wire);
    frontFrameL.position.set(-0.84, 0, 1.68);
    chassisGroup.add(frontFrameL);

    const frontFrameR = makeRounded(0.18, 3.64, 0.16, 0.025, chassisMats.frame.material, chassisMats.wire);
    frontFrameR.position.set(0.84, 0, 1.68);
    chassisGroup.add(frontFrameR);

    const psuShroud = makeRounded(1.76, 0.76, 3.24, 0.03, chassisMats.panel.material, chassisMats.wire);
    psuShroud.position.set(0, -1.42, 0);
    chassisGroup.add(psuShroud);

    const psuAccent = makeRounded(0.026, 0.032, 2.25, 0.008, chassisMats.accent.material);
    psuAccent.position.set(0.89, -1.07, 0);
    chassisGroup.add(psuAccent);

    const louverGeo = track(new RoundedBoxGeometry(1.48, 0.045, 0.08, smallBevelSegs, 0.01));
    for (let i = 0; i < 11; i++) {
      const isAccent = i === 0 || i === 10;
      const slat = new THREE.Mesh(
        louverGeo,
        isAccent ? chassisMats.accent.material : chassisMats.frame.material
      );
      slat.position.set(0, -0.78 + i * 0.23, 1.72);
      chassisGroup.add(slat);
    }

    // ── C. MOTHERBOARD, REAR I/O ARMOR & CIRCUIT BUS ──
    const moboGroup = new THREE.Group();
    root.add(moboGroup);

    moboGroup.add(makeRounded(0.08, 2.66, 2.36, 0.02, moboMats.pcb.material, moboMats.wire));

    const ioArmor = makeRounded(0.32, 0.94, 0.36, 0.03, moboMats.frame.material, moboMats.wire);
    ioArmor.position.set(0.19, 0.68, -0.88);
    moboGroup.add(ioArmor);

    const capGeo = track(new THREE.CylinderGeometry(0.042, 0.042, 0.12, isLow ? 8 : 14));
    capGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const cap = new THREE.Mesh(capGeo, moboMats.frame.material);
      cap.position.set(0.1, 0.06 + i * 0.16, -0.58);
      moboGroup.add(cap);
    }

    const cmosGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.032, isLow ? 12 : 20));
    cmosGeo.rotateZ(Math.PI / 2);
    const cmos = new THREE.Mesh(cmosGeo, moboMats.copper.material);
    cmos.position.set(0.06, -0.78, -0.24);
    moboGroup.add(cmos);

    const pcieGeo = track(new RoundedBoxGeometry(0.09, 0.07, 1.12, smallBevelSegs, 0.01));
    for (let i = 0; i < 3; i++) {
      const slot = new THREE.Mesh(
        pcieGeo,
        i === 0 ? moboMats.accent.material : moboMats.frame.material
      );
      slot.position.set(0.085, -0.35 - i * 0.34, -0.18);
      moboGroup.add(slot);
    }

    const busCurves: THREE.CatmullRomCurve3[] = [];
    [
      [
        new THREE.Vector3(0.055, 0.52, -0.18),
        new THREE.Vector3(0.055, 0.52, 0.45),
        new THREE.Vector3(0.055, 0.52, 0.92),
      ],
      [
        new THREE.Vector3(0.055, 0.38, -0.18),
        new THREE.Vector3(0.055, -0.35, -0.18),
        new THREE.Vector3(0.055, -0.35, 0.65),
      ],
      [
        new THREE.Vector3(0.055, 0.06, -0.18),
        new THREE.Vector3(0.055, 0.06, 0.26),
        new THREE.Vector3(0.055, -0.68, 0.26),
      ],
    ].forEach((pts, idx) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      busCurves.push(curve);
      const geo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)));
      moboGroup.add(new THREE.Line(geo, idx === 1 ? cobaltTraceMat : moboMats.wire));
    });

    const pulseGeo = track(new THREE.SphereGeometry(0.032, 10, 10));
    const dataPulses: Array<{
      mesh: THREE.Mesh;
      curve: THREE.CatmullRomCurve3;
      speed: number;
      phase: number;
    }> = [];
    busCurves.forEach((curve, i) => {
      for (let j = 0; j < 2; j++) {
        const mesh = new THREE.Mesh(pulseGeo, moboMats.accent.material);
        moboGroup.add(mesh);
        dataPulses.push({ mesh, curve, speed: 0.24 + i * 0.05, phase: j * 0.5 + i * 0.18 });
      }
    });

    // ── D. CPU SOCKET, 12-FIN VRM HEATSINKS & LIQUID COOLING BLOCK ──
    const cpuAssemblyGroup = new THREE.Group();
    root.add(cpuAssemblyGroup);

    const vrmFinGeo = track(new RoundedBoxGeometry(0.24, 0.2, 0.036, smallBevelSegs, 0.008));
    for (let i = 0; i < 12; i++) {
      const fin = new THREE.Mesh(vrmFinGeo, cpuMats.frame.material);
      fin.position.set(-0.62, 1.28, -0.76 + i * 0.095);
      cpuAssemblyGroup.add(fin);
    }

    const socketPlate = makeRounded(0.07, 0.68, 0.68, 0.015, cpuMats.frame.material, cpuMats.wire);
    socketPlate.position.set(-0.64, 0.48, -0.18);
    cpuAssemblyGroup.add(socketPlate);

    const cpuDie = makeRounded(0.075, 0.34, 0.34, 0.012, cpuMats.accent.material);
    cpuDie.position.set(-0.59, 0.48, -0.18);
    cpuAssemblyGroup.add(cpuDie);

    const pumpBlock = new THREE.Group();
    cpuAssemblyGroup.add(pumpBlock);

    const pumpBodyGeo = track(new THREE.CylinderGeometry(0.28, 0.31, 0.26, isLow ? 16 : 28));
    pumpBodyGeo.rotateZ(Math.PI / 2);
    pumpBlock.add(new THREE.Mesh(pumpBodyGeo, cpuMats.frame.material));

    const pumpRingGeo = track(new THREE.TorusGeometry(0.22, 0.018, 10, isLow ? 18 : 32));
    pumpRingGeo.rotateY(Math.PI / 2);
    const pumpRing = new THREE.Mesh(pumpRingGeo, cpuMats.accent.material);
    pumpRing.position.x = 0.135;
    pumpBlock.add(pumpRing);

    const radBody = makeRounded(1.12, 0.22, 2.28, 0.03, cpuMats.panel.material, cpuMats.wire);
    radBody.position.set(0, 1.58, 0.05);
    cpuAssemblyGroup.add(radBody);

    [
      [
        new THREE.Vector3(-0.34, 0.58, -0.04),
        new THREE.Vector3(0.08, 0.88, 0.58),
        new THREE.Vector3(0.18, 1.3, 0.88),
        new THREE.Vector3(0.06, 1.5, 0.94),
      ],
      [
        new THREE.Vector3(-0.34, 0.38, 0.04),
        new THREE.Vector3(0.22, 0.74, 0.72),
        new THREE.Vector3(0.32, 1.24, 1.04),
        new THREE.Vector3(0.16, 1.5, 1.04),
      ],
    ].forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = track(new THREE.TubeGeometry(curve, isLow ? 16 : 28, 0.036, isLow ? 6 : 10, false));
      cpuAssemblyGroup.add(new THREE.Mesh(geo, cpuMats.panel.material));
    });

    // ── E. 4x RAM STICKS & ARMORED NVMe HEATSINK ──
    const ramBodyGeo = track(new RoundedBoxGeometry(0.38, 1.08, 0.052, smallBevelSegs, 0.01));
    const ramLedGeo = track(new RoundedBoxGeometry(0.036, 1.06, 0.054, smallBevelSegs, 0.008));
    const ramSticks: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const stick = new THREE.Group();
      const body = new THREE.Mesh(ramBodyGeo, ramMats.frame.material);
      const bodyEdges = track(new THREE.EdgesGeometry(ramBodyGeo, 32));
      body.add(new THREE.LineSegments(bodyEdges, ramMats.wire));
      stick.add(body);
      const led = new THREE.Mesh(ramLedGeo, ramMats.accent.material);
      led.position.x = 0.2;
      stick.add(led);
      root.add(stick);
      ramSticks.push(stick);
    }

    const nvmeGroup = new THREE.Group();
    root.add(nvmeGroup);
    nvmeGroup.add(makeRounded(0.16, 0.2, 0.84, 0.025, ramMats.frame.material, ramMats.wire));
    const nvmeStripe = makeRounded(0.025, 0.035, 0.68, 0.008, ramMats.accent.material);
    nvmeStripe.position.set(0.085, 0.03, 0);
    nvmeGroup.add(nvmeStripe);

    // ── F. GPU SHROUD, COPPER HEATPIPES & TRIPLE FANS ──
    const gpuGroup = new THREE.Group();
    root.add(gpuGroup);

    gpuGroup.add(makeRounded(1.04, 0.38, 2.38, 0.04, gpuMats.frame.material, gpuMats.wire));
    const gpuLightBar = makeRounded(0.04, 0.045, 2.02, 0.01, gpuMats.accent.material);
    gpuLightBar.position.set(0.52, 0.11, 0);
    gpuGroup.add(gpuLightBar);

    const pipeGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 2.16, isLow ? 6 : 10));
    pipeGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const pipe = new THREE.Mesh(pipeGeo, gpuMats.copper.material);
      pipe.position.set(0.42 - i * 0.16, -0.18, 0);
      gpuGroup.add(pipe);
    }

    const gpuFans: Array<{ rotor: THREE.Group }> = [];
    [-0.72, 0, 0.72].forEach((zPos) => {
      const fan = makeFan(0.32, false, fanMats.wire);
      fan.group.rotation.x = Math.PI / 2;
      fan.group.position.set(0.04, -0.21, zPos);
      gpuGroup.add(fan.group);
      gpuFans.push(fan);
    });

    // ── G. FRONT INTAKE, TOP RADIATOR & REAR EXHAUST FANS ──
    const frontFans: Array<{ group: THREE.Group; rotor: THREE.Group }> = [];
    [0.98, 0.06, -0.86].forEach((yPos) => {
      const fan = makeFan(0.43, true, fanMats.wire);
      fan.group.position.set(0, yPos, 1.54);
      chassisGroup.add(fan.group);
      frontFans.push(fan);
    });

    const topFan1 = makeFan(0.45, false, fanMats.wire);
    topFan1.group.rotation.x = Math.PI / 2;
    topFan1.group.position.set(0, 1.45, -0.47);
    cpuAssemblyGroup.add(topFan1.group);

    const topFan2 = makeFan(0.45, false, fanMats.wire);
    topFan2.group.rotation.x = Math.PI / 2;
    topFan2.group.position.set(0, 1.45, 0.57);
    cpuAssemblyGroup.add(topFan2.group);

    const rearFan = makeFan(0.43, false, fanMats.wire);
    rearFan.group.position.set(0, 0.65, -1.58);
    chassisGroup.add(rearFan.group);

    // ── H. TEMPERED GLASS SIDE PANEL ──
    const glassGroup = new THREE.Group();
    root.add(glassGroup);

    const glassPane = makeRounded(0.045, 3.46, 3.24, 0.015, glassMat, glassWireMat);
    glassGroup.add(glassPane);

    const trimTop = makeRounded(0.055, 0.07, 3.28, 0.01, glassTrimReveal.material);
    trimTop.position.set(0, 1.72, 0);
    glassGroup.add(trimTop);

    const trimBot = makeRounded(0.055, 0.07, 3.28, 0.01, glassTrimReveal.material);
    trimBot.position.set(0, -1.72, 0);
    glassGroup.add(trimBot);

    const trimFront = makeRounded(0.055, 3.48, 0.07, 0.01, glassTrimReveal.material);
    trimFront.position.set(0, 0, 1.62);
    glassGroup.add(trimFront);

    const trimBack = makeRounded(0.055, 3.48, 0.07, 0.01, glassTrimReveal.material);
    trimBack.position.set(0, 0, -1.62);
    glassGroup.add(trimBack);

    // ── I. ARCHITECTURAL 12-EDGE GLOWING NEON CONTOUR CAGE ──
    const contourCage = new THREE.Group();
    root.add(contourCage);

    const unitRodXGeo = track(new THREE.BoxGeometry(1, 0.018, 0.018));
    const unitRodYGeo = track(new THREE.BoxGeometry(0.018, 1, 0.018));
    const unitRodZGeo = track(new THREE.BoxGeometry(0.018, 0.018, 1));

    const cageEdgesX: THREE.Mesh[] = [];
    const cageEdgesY: THREE.Mesh[] = [];
    const cageEdgesZ: THREE.Mesh[] = [];

    [
      [-0.5, -0.5],
      [-0.5, 0.5],
      [0.5, -0.5],
      [0.5, 0.5],
    ].forEach(([a, b]) => {
      const rx = new THREE.Mesh(unitRodXGeo, neonCageMat);
      rx.position.set(0, a, b);
      contourCage.add(rx);
      cageEdgesX.push(rx);

      const ry = new THREE.Mesh(unitRodYGeo, neonCageMat);
      ry.position.set(a, 0, b);
      contourCage.add(ry);
      cageEdgesY.push(ry);

      const rz = new THREE.Mesh(unitRodZGeo, neonCageMat);
      rz.position.set(a, b, 0);
      contourCage.add(rz);
      cageEdgesZ.push(rz);
    });

    // ── J. SIGNATURE GLOWING 3-AXIS COORDINATE GIZMO ──
    const gizmoGroup = new THREE.Group();
    root.add(gizmoGroup);

    const gLen = 0.34;
    const gRad = 0.012;
    const gXGeo = track(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
    gXGeo.rotateZ(Math.PI / 2);
    const gX = new THREE.Mesh(gXGeo, gizmoRodMat);
    gX.position.x = gLen / 2;

    const gYGeo = track(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
    const gY = new THREE.Mesh(gYGeo, gizmoRodMat);
    gY.position.y = gLen / 2;

    const gZGeo = track(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
    gZGeo.rotateX(Math.PI / 2);
    const gZ = new THREE.Mesh(gZGeo, gizmoRodMat);
    gZ.position.z = gLen / 2;

    const gNodeGeo = track(new THREE.SphereGeometry(0.032, 12, 12));
    const gNode = new THREE.Mesh(gNodeGeo, gizmoRodMat);
    gizmoGroup.add(gX, gY, gZ, gNode);

    // ── K. 6 DOUBLE-STRAND VERTICAL WHITE LASER GUIDE BEAMS + PINPOINT CONTACT SPRITES ──
    const beamGroup = new THREE.Group();
    root.add(beamGroup);

    const glowTex = createPinpointGlowTexture();
    if (glowTex) track(glowTex);

    const beamRodGeo = track(new THREE.CylinderGeometry(0.009, 0.009, 1, 6));
    const contactNodeGeo = track(new THREE.SphereGeometry(0.03, 10, 10));
    const spriteMat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xeef6ff,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.92,
      })
    );

    const beamTopY = 9.5;
    interface BeamItem {
      wrapper: THREE.Group;
      strandA: THREE.Mesh;
      strandB: THREE.Mesh;
      node: THREE.Mesh;
      sprite: THREE.Sprite;
      tAlong: number;
      currentPos: THREE.Vector3;
    }

    const beams: BeamItem[] = [];
    for (let i = 0; i < 6; i++) {
      const wrapper = new THREE.Group();
      const strandA = new THREE.Mesh(beamRodGeo, whiteBeamMat);
      const strandB = new THREE.Mesh(beamRodGeo, whiteBeamMat);
      strandA.position.x = -0.022;
      strandB.position.x = 0.022;

      const node = new THREE.Mesh(contactNodeGeo, whiteBeamMat);
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(0.46, 0.46, 1);

      wrapper.add(strandA, strandB, node, sprite);
      beamGroup.add(wrapper);

      beams.push({
        wrapper,
        strandA,
        strandB,
        node,
        sprite,
        tAlong: i / 5,
        currentPos: new THREE.Vector3(-0.8 + i * 0.32, -1.85, 1.4),
      });
    }

    onLoadProgress?.(74);

    // 3. Spline Camera Rig generated directly from BUILD_STAGES manifest
    const posCurve = new THREE.CatmullRomCurve3(
      BUILD_STAGES.map((s) => new THREE.Vector3(...s.cameraPos)),
      false,
      "centripetal",
      0.5
    );
    const lookCurve = new THREE.CatmullRomCurve3(
      BUILD_STAGES.map((s) => new THREE.Vector3(...s.lookAt)),
      false,
      "centripetal",
      0.5
    );

    const targetPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    const currentPos = new THREE.Vector3(...BUILD_STAGES[0].cameraPos);
    const currentLook = new THREE.Vector3(...BUILD_STAGES[0].lookAt);
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);

    // Smoothly interpolated focus cage & gizmo state
    const curFocusCenter = new THREE.Vector3(...BUILD_STAGES[0].focusCenter);
    const tgtFocusCenter = new THREE.Vector3(...BUILD_STAGES[0].focusCenter);
    const curFocusSize = new THREE.Vector3(...BUILD_STAGES[0].focusSize);
    const tgtFocusSize = new THREE.Vector3(...BUILD_STAGES[0].focusSize);
    const curGizmoPos = new THREE.Vector3(0.95, 1.4, 1.75);
    const tgtGizmoPos = new THREE.Vector3(0.95, 1.4, 1.75);
    const beamTarget = new THREE.Vector3();

    let smoothPointerX = 0;
    let smoothPointerY = 0;
    let camInitialized = false;

    camera.position.copy(currentPos);
    camera.lookAt(currentLook);

    // 4. Selective HDR Bloom Post-Processing (high tier only; low tier renders directly)
    let renderTarget: THREE.WebGLRenderTarget | null = null;
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;

    if (!isLow) {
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
        0.58,
        0.42,
        1.02
      );
      outputPass = new OutputPass();
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
    }

    onLoadProgress?.(92);

    // 5. Preferences, Continuous Pointer Parallax & Tab Throttling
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
    let pulseTime = 0;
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

      const p = clamp(progressRef.current, 0, 1);
      const activeIdx = getActiveStageIndex(p);
      const activeStage = BUILD_STAGES[activeIdx];
      const state = evaluateAssemblyState(p);
      pulseTime += reducedMotion ? 0 : dt;

      // ── Continuous Damped Mouse Parallax (Visceral, Multi-Plane) ──
      const targetPX = isCoarsePointer || reducedMotion ? 0 : pointerX;
      const targetPY = isCoarsePointer || reducedMotion ? 0 : pointerY;
      smoothPointerX += (targetPX - smoothPointerX) * 0.085;
      smoothPointerY += (targetPY - smoothPointerY) * 0.085;

      // ── Stage 01 Staggered Double-Line White Frames ──
      const heroFade = 1 - smoothstep(0.11, 0.22, p);
      heroFrameMat.opacity = heroFade * 0.92;
      heroFramesGroup.visible = heroFade > 0.01;
      if (heroFramesGroup.visible) {
        const seatT = smoothstep(0.06, 0.22, p);
        heroFrameItems.forEach((item, idx) => {
          item.group.position.z = item.baseZ + (1.72 - item.baseZ) * seatT;
          item.group.position.y = item.baseY * (1 - seatT * 0.55);
          item.group.rotation.y =
            item.baseRotY * (1 - seatT) + smoothPointerX * (0.04 + idx * 0.028);
          item.group.position.x = smoothPointerX * (idx - 1.5) * 0.07;
        });
      }

      // ── White-to-Color Reveal Shader + Ghost CAD Wireframes (always subtly visible) ──
      setRevealGroup(chassisMats.handles, state.reveal.chassis);
      chassisMats.wire.opacity = 0.24 - state.reveal.chassis * 0.08;

      setRevealGroup(moboMats.handles, state.reveal.motherboard);
      moboMats.wire.opacity = 0.26 - state.reveal.motherboard * 0.09;

      setRevealGroup(cpuMats.handles, state.reveal.cpuCooler);
      cpuMats.wire.opacity = 0.26 - state.reveal.cpuCooler * 0.09;

      setRevealGroup(ramMats.handles, state.reveal.ramNvme);
      ramMats.wire.opacity = 0.28 - state.reveal.ramNvme * 0.1;

      setRevealGroup(gpuMats.handles, state.reveal.gpu);
      gpuMats.wire.opacity = 0.28 - state.reveal.gpu * 0.1;

      setRevealGroup(fanMats.handles, state.reveal.fans);
      fanMats.wire.opacity = 0.24 - state.reveal.fans * 0.08;

      glassTrimReveal.uniforms.uReveal.value = state.reveal.glass;
      glassWireMat.opacity = 0.45 - state.reveal.glass * 0.18;

      // ── PC Assembly Seating Offsets (Ghost silhouettes remain visible inside chassis) ──
      chassisGroup.position.y = (1 - state.seated.chassis) * 0.28;

      const moboOffset = 1 - state.seated.motherboard;
      moboGroup.position.set(-0.77 + moboOffset * 1.15, 0.2, -0.18 + moboOffset * 0.18);

      const cpuOffset = 1 - state.seated.cpuCooler;
      cpuAssemblyGroup.position.set(cpuOffset * 0.9, cpuOffset * 0.28, 0);
      pumpBlock.position.set(-0.42 + cpuOffset * 0.45, 0.48 + cpuOffset * 0.12, -0.18);

      const ramBaseOffset = 1 - state.seated.ramNvme;
      ramSticks.forEach((stick, i) => {
        const stagger = clamp(ramBaseOffset * 1.3 - i * 0.08, 0, 1);
        stick.position.set(-0.52 + stagger * 0.95, 0.56 + stagger * 0.09, 0.42 + i * 0.13);
      });
      nvmeGroup.position.set(-0.62 + ramBaseOffset * 0.85, 0.06, 0.16 + ramBaseOffset * 0.22);

      const gpuOffset = 1 - state.seated.gpu;
      gpuGroup.position.set(
        -0.14 + gpuOffset * 1.45,
        -0.26 - gpuOffset * 0.08,
        -0.02 + gpuOffset * 0.16
      );

      const glassOffset = 1 - state.seated.glass;
      glassGroup.position.set(0.95 + glassOffset * 2.15, 0, glassOffset * 0.35);
      glassGroup.rotation.y = glassOffset * 0.14;
      const glassVis = clamp(state.seated.glass * 1.4, 0, 1);
      glassMat.opacity = glassVis * glassBaseOpacity;
      glassGroup.visible = p > 0.62 && glassVis > 0.02;

      // ── Fan Spin-Up & Cobalt Bus Data Pulses ──
      if (!reducedMotion) {
        const spinMult = Math.max(0.18, state.fanSpin);
        const fanDelta = dt * 5.0 * spinMult;
        frontFans.forEach((f) => {
          f.rotor.rotation.z -= fanDelta;
        });
        rearFan.rotor.rotation.z -= fanDelta * 0.9;
        topFan1.rotor.rotation.z -= fanDelta * 0.95;
        topFan2.rotor.rotation.z -= fanDelta * 0.95;
        gpuFans.forEach((f) => {
          f.rotor.rotation.z -= fanDelta * 1.25;
        });
      }

      dataPulses.forEach((pulse) => {
        const t = (pulseTime * pulse.speed + pulse.phase) % 1;
        pulse.curve.getPointAt(t, pulse.mesh.position);
        pulse.mesh.visible = state.reveal.motherboard > 0.2;
      });

      // ── Active Subsystem 3D Neon Cobalt Contour Cage (Smoothly Lerps Between Stages) ──
      tgtFocusCenter.set(...activeStage.focusCenter);
      tgtFocusSize.set(...activeStage.focusSize);
      const cageLerp = reducedMotion ? 1 : 0.1;
      curFocusCenter.lerp(tgtFocusCenter, cageLerp);
      curFocusSize.lerp(tgtFocusSize, cageLerp);

      const cageActive = smoothstep(0.09, 0.15, p);
      contourCage.visible = cageActive > 0.02;
      contourCage.position.copy(curFocusCenter);
      const pulseGlow = 1 + Math.sin(pulseTime * 2.4) * 0.14;
      neonCageMat.emissiveIntensity = 3.2 * pulseGlow * cageActive;
      neonCageMat.opacity = cageActive * 0.96;

      cageEdgesX.forEach((rod, idx) => {
        rod.scale.x = curFocusSize.x;
        rod.position.y = (idx < 2 ? -0.5 : 0.5) * curFocusSize.y;
        rod.position.z = (idx % 2 === 0 ? -0.5 : 0.5) * curFocusSize.z;
      });
      cageEdgesY.forEach((rod, idx) => {
        rod.scale.y = curFocusSize.y;
        rod.position.x = (idx < 2 ? -0.5 : 0.5) * curFocusSize.x;
        rod.position.z = (idx % 2 === 0 ? -0.5 : 0.5) * curFocusSize.z;
      });
      cageEdgesZ.forEach((rod, idx) => {
        rod.scale.z = curFocusSize.z;
        rod.position.x = (idx < 2 ? -0.5 : 0.5) * curFocusSize.x;
        rod.position.y = (idx % 2 === 0 ? -0.5 : 0.5) * curFocusSize.y;
      });

      // ── Floating Glowing 3-Axis Coordinate Gizmo at Front-Top Corner of Active Cage ──
      tgtGizmoPos.set(
        curFocusCenter.x + curFocusSize.x * 0.5,
        curFocusCenter.y + curFocusSize.y * 0.5,
        curFocusCenter.z + curFocusSize.z * 0.5
      );
      curGizmoPos.lerp(tgtGizmoPos, cageLerp);
      gizmoGroup.position.copy(curGizmoPos);
      gizmoGroup.visible = cageActive > 0.05;
      gizmoGroup.rotation.y = smoothPointerX * 0.45 + pulseTime * 0.35;
      gizmoGroup.rotation.x = smoothPointerY * 0.25;

      // ── 6 Double-Strand Vertical White Laser Guide Beams + Pinpoint Contact Lights ──
      const beamAlpha = smoothstep(0.08, 0.16, p);
      whiteBeamMat.opacity = beamAlpha * 0.9;
      spriteMat.opacity = beamAlpha * 0.92;
      beamGroup.visible = beamAlpha > 0.02;

      const landY = activeStage.beamLandingY;
      const spreadX = Math.max(0.32, curFocusSize.x * 0.92);
      const frontZ = curFocusCenter.z + curFocusSize.z * 0.5;
      const backZ = curFocusCenter.z - curFocusSize.z * 0.5;

      beams.forEach((beam, idx) => {
        const bx = curFocusCenter.x + (beam.tAlong - 0.5) * spreadX * 1.15;
        const bz = idx % 2 === 0 ? frontZ : backZ;
        beamTarget.set(bx, landY, bz);
        beam.currentPos.lerp(beamTarget, reducedMotion ? 1 : 0.09);

        beam.wrapper.position.set(beam.currentPos.x, 0, beam.currentPos.z);
        const len = Math.max(0.5, beamTopY - beam.currentPos.y);
        const midY = beam.currentPos.y + len / 2;

        beam.strandA.scale.y = len;
        beam.strandB.scale.y = len;
        beam.strandA.position.y = midY;
        beam.strandB.position.y = midY;
        beam.node.position.y = beam.currentPos.y;
        beam.sprite.position.y = beam.currentPos.y;
        const haloPulse = 0.42 + Math.sin(pulseTime * 3.0 + idx * 0.9) * 0.08;
        beam.sprite.scale.set(haloPulse, haloPulse, 1);
      });

      // Subtle counter-tilt on vertical laser beams responding to cursor
      beamGroup.rotation.z = -smoothPointerX * 0.025;
      beamGroup.rotation.x = smoothPointerY * 0.02;

      // ── Visceral 3D PC Assembly Gimbal Pivot Responding to Mouse Movement ──
      const baseScrollYaw = Math.sin(p * Math.PI * 1.15) * 0.08;
      root.rotation.y = baseScrollYaw + smoothPointerX * 0.3;
      root.rotation.x = smoothPointerY * 0.15;

      // ── Camera Spline + Local Right/Up Parallax ──
      if (reducedMotion) {
        currentPos.set(...activeStage.cameraPos);
        currentLook.set(...activeStage.lookAt);
        camera.position.copy(currentPos);
        camera.lookAt(currentLook);
      } else {
        posCurve.getPointAt(p, targetPos);
        lookCurve.getPointAt(p, targetLook);

        forwardVec.subVectors(targetLook, targetPos).normalize();
        rightVec.crossVectors(forwardVec, worldUp).normalize();
        targetPos.addScaledVector(rightVec, smoothPointerX * 0.58);
        targetPos.y += -smoothPointerY * 0.36;

        if (!camInitialized) {
          currentPos.copy(targetPos);
          currentLook.copy(targetLook);
          camInitialized = true;
        } else {
          currentPos.lerp(targetPos, 0.11);
          currentLook.lerp(targetLook, 0.12);
        }

        camera.position.copy(currentPos);
        camera.lookAt(currentLook);
      }

      lighting.update(p);

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (telemetryRef) {
        const activeReveal =
          activeStage.revealTarget === "complete"
            ? 1
            : state.reveal[activeStage.revealTarget];
        telemetryRef.current = {
          progress: p,
          activeReveal,
          fps: smoothFps,
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          quality,
          reducedMotion,
          tabHidden: isHidden,
          cameraPos: [currentPos.x, currentPos.y, currentPos.z],
          lookAt: [currentLook.x, currentLook.y, currentLook.z],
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

    const onVisibilityChange = () => {
      isHidden = document.hidden;
      if (telemetryRef) telemetryRef.current.tabHidden = isHidden;
      if (isHidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        lastTime = performance.now();
        if (!rafId) rafId = requestAnimationFrame(loop);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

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

      disposables.forEach((d) => d.dispose());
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
