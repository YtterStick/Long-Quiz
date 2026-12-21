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
  progressRef: React.MutableRefObject<number>;
  telemetryRef?: React.MutableRefObject<DebugTelemetry>;
  onLoadProgress?: (percent: number) => void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function createPinpointGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 64;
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
  grad.addColorStop(0.0, "rgba(219, 234, 254, 0.95)");
  grad.addColorStop(0.28, "rgba(96, 165, 250, 0.35)");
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
 * Panoramic custom showcase workstation photographed in a moody dark hardware studio.
 * Features:
 * - Open-view front chassis (no obstructing horizontal slats), recessed I/O bar, machined feet
 * - Stepped L-shaped VRM heatsinks, chipset armor, cable grommets, combed 24-pin ATX & GPU cables
 * - Machined AIO infinity-ring pump housing, 90° fittings, dense finned top 240mm radiator
 * - Flagship triple-fan GPU with ventilated backplate, 18 exposed heatsink fins & 4 copper heatpipes
 * - 4x DDR5 DIMMs with retention latches + dual M.2 thermal armor plates
 * - 120mm square-framed 9-blade cooling fans with brushed metallic hubs
 * - Delicate non-blooming architectural hairlines + 8 glowing corner brackets + small 3-axis gizmo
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
    renderer.toneMappingExposure = 0.88;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x080b11, 1);

    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080b11);

    const camera = new THREE.PerspectiveCamera(34, getWidth() / getHeight(), 0.1, 80);

    const lighting = createSceneLighting(scene, renderer, quality);
    onLoadProgress?.(36);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const makeRevealSet = (yBounds: [number, number]) => {
      const frame = createRevealMaterial({
        color: 0x1a202c,
        metalness: 0.78,
        roughness: 0.36,
        yBounds,
      });
      const brushed = createRevealMaterial({
        color: 0x475569,
        metalness: 0.88,
        roughness: 0.28,
        yBounds,
      });
      const panel = createRevealMaterial({
        color: 0x111621,
        metalness: 0.18,
        roughness: 0.74,
        yBounds,
      });
      const pcb = createRevealMaterial({
        color: 0x0e141f,
        metalness: 0.32,
        roughness: 0.62,
        yBounds,
      });
      const copper = createRevealMaterial({
        color: 0x9c5a34,
        metalness: 0.9,
        roughness: 0.26,
        yBounds,
      });
      const accent = createRevealMaterial({
        color: 0x16315e,
        emissive: new THREE.Color(0x3b82f6),
        emissiveIntensity: 1.45,
        roughness: 0.24,
        metalness: 0.1,
        toneMapped: false,
        yBounds,
      });
      const wire = track(
        new THREE.LineBasicMaterial({
          color: 0x64748b,
          transparent: true,
          opacity: 0.18,
        })
      );

      [frame, brushed, panel, pcb, copper, accent].forEach((h) => track(h.material));
      return {
        frame,
        brushed,
        panel,
        pcb,
        copper,
        accent,
        wire,
        handles: [frame, brushed, panel, pcb, copper, accent] as RevealMaterialHandle[],
      };
    };

    const chassisMats = makeRevealSet([-2.0, 2.0]);
    const moboMats = makeRevealSet([-1.2, 1.6]);
    const cpuMats = makeRevealSet([-0.1, 1.85]);
    const ramMats = makeRevealSet([-0.25, 1.3]);
    const gpuMats = makeRevealSet([-0.75, 0.2]);
    const fanMats = makeRevealSet([-1.4, 1.7]);

    // Restrained dark-studio accent & HUD materials (never cause screen blowout)
    const heroFrameMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: new THREE.Color(0x60a5fa),
        emissiveIntensity: 0.55,
        roughness: 0.3,
        metalness: 0.6,
        transparent: true,
        opacity: 0.28,
      })
    );

    const bracketMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        emissive: new THREE.Color(0x3b82f6),
        emissiveIntensity: 1.55,
        roughness: 0.18,
        metalness: 0.1,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
      })
    );

    const gizmoMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xbfdbfe,
        emissive: new THREE.Color(0x60a5fa),
        emissiveIntensity: 1.65,
        roughness: 0.18,
        metalness: 0.1,
        toneMapped: false,
      })
    );

    const guideLineMat = track(
      new THREE.LineBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.16,
      })
    );

    const cageHairlineMat = track(
      new THREE.LineBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.18,
      })
    );

    const glassMat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial = isLow
      ? track(
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            roughness: 0.12,
            metalness: 0.42,
            transparent: true,
            opacity: 0.22,
          })
        )
      : track(
          new THREE.MeshPhysicalMaterial({
            color: 0x162033,
            transmission: 0.88,
            roughness: 0.06,
            metalness: 0.05,
            thickness: 0.24,
            ior: 1.52,
            transparent: true,
            opacity: 1,
          })
        );
    const glassBaseOpacity = isLow ? 0.22 : 0.9;

    const glassTrimReveal = createRevealMaterial({
      color: 0x202938,
      metalness: 0.8,
      roughness: 0.32,
      yBounds: [-1.8, 1.8],
    });
    track(glassTrimReveal.material);

    const glassEdgeMat = track(
      new THREE.LineBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.24,
      })
    );

    const traceMat = track(
      new THREE.LineBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.65,
      })
    );

    const combMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b0f17,
        metalness: 0.3,
        roughness: 0.6,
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
        const edges = track(new THREE.EdgesGeometry(geo, 32));
        mesh.add(new THREE.LineSegments(edges, wireMat));
      }
      return mesh;
    };

    // Upgraded 120mm Square-Framed 9-Blade Cooling Fan with Metallic Center Hub
    const makeFan120 = (size: number, metallicRing: boolean) => {
      const group = new THREE.Group();
      const rotor = new THREE.Group();
      const bore = size * 0.44;
      const depth = size * 0.14;

      // Chamfered square outer housing built from 4 sleek corner rails
      const railT = size * 0.1;
      const railHGeo = track(new RoundedBoxGeometry(size, railT, depth, smallBevelSegs, 0.01));
      const railVGeo = track(new RoundedBoxGeometry(railT, size - railT * 1.4, depth, smallBevelSegs, 0.01));

      const topR = new THREE.Mesh(railHGeo, fanMats.frame.material);
      topR.position.y = size * 0.45;
      const botR = new THREE.Mesh(railHGeo, fanMats.frame.material);
      botR.position.y = -size * 0.45;
      const leftR = new THREE.Mesh(railVGeo, fanMats.frame.material);
      leftR.position.x = -size * 0.45;
      const rightR = new THREE.Mesh(railVGeo, fanMats.frame.material);
      rightR.position.x = size * 0.45;
      group.add(topR, botR, leftR, rightR);

      // Circular shroud bore ring
      const boreGeo = track(
        new THREE.TorusGeometry(bore, size * 0.025, isLow ? 6 : 10, isLow ? 18 : 30)
      );
      group.add(
        new THREE.Mesh(boreGeo, metallicRing ? fanMats.brushed.material : fanMats.frame.material)
      );

      // Hub + brushed aluminum center cap
      const hubGeo = track(
        new THREE.CylinderGeometry(bore * 0.3, bore * 0.3, depth * 0.65, isLow ? 12 : 20)
      );
      hubGeo.rotateX(Math.PI / 2);
      rotor.add(new THREE.Mesh(hubGeo, fanMats.panel.material));

      const capGeo = track(
        new THREE.CylinderGeometry(bore * 0.21, bore * 0.21, depth * 0.72, isLow ? 12 : 20)
      );
      capGeo.rotateX(Math.PI / 2);
      rotor.add(new THREE.Mesh(capGeo, fanMats.brushed.material));

      // 9 curved dark matte blades (6 on low LOD)
      const bladeCount = isLow ? 6 : 9;
      const bladeGeo = track(
        new RoundedBoxGeometry(bore * 0.66, bore * 0.16, 0.014, smallBevelSegs, 0.004)
      );
      for (let i = 0; i < bladeCount; i++) {
        const holder = new THREE.Group();
        holder.rotation.z = (i / bladeCount) * Math.PI * 2;
        const blade = new THREE.Mesh(bladeGeo, fanMats.panel.material);
        blade.position.x = bore * 0.57;
        blade.rotation.x = 0.48;
        holder.add(blade);
        rotor.add(holder);
      }

      group.add(rotor);
      return { group, rotor };
    };

    const root = new THREE.Group();
    scene.add(root);

    // ── A. STAGE 01: SUBTLE STAGGERED DARK-STEEL PERSPECTIVE FRAMES ──
    const heroFramesGroup = new THREE.Group();
    root.add(heroFramesGroup);

    const fThick = 0.006;
    const heroFrameItems: Array<{ group: THREE.Group; baseZ: number; baseY: number; baseRotY: number }> = [];
    const buildThinFrame = (w: number, h: number) => {
      const g = new THREE.Group();
      const topGeo = track(new THREE.BoxGeometry(w, fThick, fThick));
      const sideGeo = track(new THREE.BoxGeometry(fThick, h, fThick));
      const t = new THREE.Mesh(topGeo, heroFrameMat);
      t.position.y = h / 2;
      const b = new THREE.Mesh(topGeo, heroFrameMat);
      b.position.y = -h / 2;
      const l = new THREE.Mesh(sideGeo, heroFrameMat);
      l.position.x = -w / 2;
      const r = new THREE.Mesh(sideGeo, heroFrameMat);
      r.position.x = w / 2;
      g.add(t, b, l, r);
      return g;
    };

    [
      { w: 2.15, h: 3.9, z: 1.92, y: 0.04, rotY: -0.06 },
      { w: 2.38, h: 4.15, z: -1.95, y: 0.08, rotY: -0.06 },
      { w: 2.62, h: 4.35, z: -2.32, y: 0.14, rotY: -0.06 },
      { w: 2.86, h: 4.55, z: -2.68, y: 0.2, rotY: -0.06 },
    ].forEach((spec) => {
      const fg = buildThinFrame(spec.w, spec.h);
      fg.position.set(0, spec.y, spec.z);
      fg.rotation.y = spec.rotY;
      heroFramesGroup.add(fg);
      heroFrameItems.push({ group: fg, baseZ: spec.z, baseY: spec.y, baseRotY: spec.rotY });
    });

    // ── B. PANORAMIC SHOWCASE CHASSIS (NO THICK FRONT SLATS!) ──
    const chassisGroup = new THREE.Group();
    root.add(chassisGroup);

    const topDeck = makeRounded(1.94, 0.13, 3.52, 0.035, chassisMats.frame.material, chassisMats.wire);
    topDeck.position.set(0, 1.88, 0);
    chassisGroup.add(topDeck);

    // Top recessed front I/O bar (illuminated power ring + USB-C & USB-A ports)
    const ioBar = makeRounded(1.18, 0.025, 0.22, 0.008, chassisMats.panel.material);
    ioBar.position.set(0.18, 1.945, 1.46);
    chassisGroup.add(ioBar);

    const pwrRingGeo = track(new THREE.TorusGeometry(0.038, 0.007, 8, 24));
    pwrRingGeo.rotateX(Math.PI / 2);
    const pwrRing = new THREE.Mesh(pwrRingGeo, chassisMats.accent.material);
    pwrRing.position.set(-0.22, 1.96, 1.46);
    chassisGroup.add(pwrRing);

    const usbAGeo = track(new THREE.BoxGeometry(0.075, 0.016, 0.038));
    const usbCGeo = track(new THREE.BoxGeometry(0.048, 0.012, 0.024));
    [0.08, 0.24].forEach((x) => {
      const port = new THREE.Mesh(usbAGeo, chassisMats.brushed.material);
      port.position.set(x, 1.96, 1.46);
      chassisGroup.add(port);
    });
    const usbC = new THREE.Mesh(usbCGeo, chassisMats.brushed.material);
    usbC.position.set(0.4, 1.96, 1.46);
    chassisGroup.add(usbC);

    const bottomDeck = makeRounded(1.94, 0.15, 3.52, 0.035, chassisMats.frame.material, chassisMats.wire);
    bottomDeck.position.set(0, -1.86, 0);
    chassisGroup.add(bottomDeck);

    // 4 Machined Aluminum Case Feet with Brushed Silver Accent Rings
    const footBodyGeo = track(new THREE.CylinderGeometry(0.18, 0.2, 0.13, isLow ? 12 : 24));
    const footRingGeo = track(new THREE.TorusGeometry(0.185, 0.012, 8, isLow ? 12 : 24));
    footRingGeo.rotateX(Math.PI / 2);
    [
      [-0.68, -1.96, -1.32],
      [0.68, -1.96, -1.32],
      [-0.68, -1.96, 1.32],
      [0.68, -1.96, 1.32],
    ].forEach(([x, y, z]) => {
      const f = new THREE.Mesh(footBodyGeo, chassisMats.frame.material);
      f.position.set(x, y, z);
      chassisGroup.add(f);
      const fr = new THREE.Mesh(footRingGeo, chassisMats.brushed.material);
      fr.position.set(x, y - 0.02, z);
      chassisGroup.add(fr);
    });

    // Rear, Left solid panel, and Slim Corner Pillars (leaving front & right panoramic!)
    const backPanel = makeRounded(1.88, 3.64, 0.09, 0.025, chassisMats.panel.material, chassisMats.wire);
    backPanel.position.set(0, 0, -1.72);
    chassisGroup.add(backPanel);

    const leftPanel = makeRounded(0.09, 3.64, 3.44, 0.025, chassisMats.panel.material, chassisMats.wire);
    leftPanel.position.set(-0.93, 0, 0);
    chassisGroup.add(leftPanel);

    const frontPillarL = makeRounded(0.11, 3.64, 0.11, 0.022, chassisMats.frame.material, chassisMats.wire);
    frontPillarL.position.set(-0.88, 0, 1.69);
    chassisGroup.add(frontPillarL);

    const frontPillarR = makeRounded(0.08, 3.64, 0.08, 0.018, chassisMats.frame.material, chassisMats.wire);
    frontPillarR.position.set(0.89, 0, 1.69);
    chassisGroup.add(frontPillarR);

    // Subtle open-view front smoked edge rails (top & bottom of panoramic front)
    const frontRailGeo = track(new RoundedBoxGeometry(1.76, 0.06, 0.06, smallBevelSegs, 0.012));
    const frontTopRail = new THREE.Mesh(frontRailGeo, chassisMats.brushed.material);
    frontTopRail.position.set(0, 1.78, 1.71);
    const frontBotRail = new THREE.Mesh(frontRailGeo, chassisMats.brushed.material);
    frontBotRail.position.set(0, -1.76, 1.71);
    chassisGroup.add(frontTopRail, frontBotRail);

    // Minimalist PSU Shroud with subtle Cobalt side diffuser strip
    const psuShroud = makeRounded(1.76, 0.72, 3.28, 0.03, chassisMats.panel.material, chassisMats.wire);
    psuShroud.position.set(0, -1.44, 0);
    chassisGroup.add(psuShroud);

    const psuDiffuser = makeRounded(0.018, 0.018, 2.38, 0.006, chassisMats.accent.material);
    psuDiffuser.position.set(0.885, -1.12, 0.05);
    chassisGroup.add(psuDiffuser);

    // ── C. MOTHERBOARD, STEPPED L-SHAPED VRM ARMOR, CHIPSET & COMBED CABLES ──
    const moboGroup = new THREE.Group();
    root.add(moboGroup);

    moboGroup.add(makeRounded(0.08, 2.68, 2.4, 0.02, moboMats.pcb.material, moboMats.wire));

    // Stepped Rear I/O & VRM Armor Block
    const rearArmor = makeRounded(0.32, 1.05, 0.36, 0.03, moboMats.frame.material, moboMats.wire);
    rearArmor.position.set(0.18, 0.65, -0.92);
    moboGroup.add(rearArmor);

    const rearArmorAccent = makeRounded(0.015, 0.62, 0.025, 0.005, moboMats.accent.material);
    rearArmorAccent.position.set(0.34, 0.65, -0.9);
    moboGroup.add(rearArmorAccent);

    // Lower-Right Chipset Heatsink Armor
    const chipset = makeRounded(0.14, 0.62, 0.66, 0.022, moboMats.frame.material, moboMats.wire);
    chipset.position.set(0.1, -0.82, 0.68);
    moboGroup.add(chipset);

    const chipsetAccent = makeRounded(0.012, 0.018, 0.44, 0.004, moboMats.accent.material);
    chipsetAccent.position.set(0.175, -0.68, 0.68);
    moboGroup.add(chipsetAccent);

    // 3 Rubberized Cable Pass-Through Grommets along front PCB edge
    const grommetGeo = track(new RoundedBoxGeometry(0.04, 0.42, 0.16, smallBevelSegs, 0.015));
    [0.58, -0.1, -0.74].forEach((yPos) => {
      const g = new THREE.Mesh(grommetGeo, combMat);
      g.position.set(0.045, yPos, 1.12);
      moboGroup.add(g);
    });

    // Combed 24-Pin ATX Braided Cable Bundle (3 parallel curves + cable combs)
    const atxCurves = [-0.045, 0, 0.045].map((yOff) => {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.09, 0.42 + yOff, 0.88),
        new THREE.Vector3(0.24, 0.42 + yOff, 1.06),
        new THREE.Vector3(0.22, 0.42 + yOff, 1.18),
        new THREE.Vector3(0.02, 0.42 + yOff, 1.24),
      ]);
      const geo = track(new THREE.TubeGeometry(c, isLow ? 12 : 20, 0.018, 6, false));
      moboGroup.add(new THREE.Mesh(geo, moboMats.panel.material));
      return c;
    });
    const combGeo = track(new RoundedBoxGeometry(0.03, 0.16, 0.045, 1, 0.006));
    [0.35, 0.65].forEach((t) => {
      const p = atxCurves[1].getPointAt(t);
      const comb = new THREE.Mesh(combGeo, moboMats.brushed.material);
      comb.position.copy(p);
      moboGroup.add(comb);
    });

    // Solid Capacitors & CMOS Cell
    const capGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 0.1, isLow ? 8 : 14));
    capGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const cap = new THREE.Mesh(capGeo, moboMats.brushed.material);
      cap.position.set(0.09, 0.05 + i * 0.15, -0.58);
      moboGroup.add(cap);
    }

    const cmosGeo = track(new THREE.CylinderGeometry(0.1, 0.1, 0.028, isLow ? 12 : 20));
    cmosGeo.rotateZ(Math.PI / 2);
    const cmos = new THREE.Mesh(cmosGeo, moboMats.brushed.material);
    cmos.position.set(0.06, -0.78, -0.24);
    moboGroup.add(cmos);

    // 3x Armored PCIe x16 Slots
    const pcieGeo = track(new RoundedBoxGeometry(0.09, 0.065, 1.12, smallBevelSegs, 0.008));
    for (let i = 0; i < 3; i++) {
      const slot = new THREE.Mesh(
        pcieGeo,
        i === 0 ? moboMats.brushed.material : moboMats.frame.material
      );
      slot.position.set(0.085, -0.35 - i * 0.34, -0.18);
      moboGroup.add(slot);
    }

    // Circuit traces + subtle animated cobalt bus pulses
    const busCurves: THREE.CatmullRomCurve3[] = [];
    [
      [
        new THREE.Vector3(0.05, 0.52, -0.18),
        new THREE.Vector3(0.05, 0.52, 0.45),
        new THREE.Vector3(0.05, 0.52, 0.92),
      ],
      [
        new THREE.Vector3(0.05, 0.38, -0.18),
        new THREE.Vector3(0.05, -0.35, -0.18),
        new THREE.Vector3(0.05, -0.35, 0.65),
      ],
      [
        new THREE.Vector3(0.05, 0.06, -0.18),
        new THREE.Vector3(0.05, 0.06, 0.26),
        new THREE.Vector3(0.05, -0.68, 0.26),
      ],
    ].forEach((pts, idx) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      busCurves.push(curve);
      const geo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)));
      moboGroup.add(new THREE.Line(geo, idx === 1 ? traceMat : moboMats.wire));
    });

    const pulseGeo = track(new THREE.SphereGeometry(0.022, 8, 8));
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
        dataPulses.push({ mesh, curve, speed: 0.22 + i * 0.05, phase: j * 0.5 + i * 0.18 });
      }
    });

    // ── D. VRM MICRO-FINS, CPU SOCKET, INFINITY-RING AIO & FINNED 240MM RADIATOR ──
    const cpuAssemblyGroup = new THREE.Group();
    root.add(cpuAssemblyGroup);

    const vrmFinGeo = track(new RoundedBoxGeometry(0.24, 0.2, 0.03, smallBevelSegs, 0.006));
    for (let i = 0; i < 12; i++) {
      const fin = new THREE.Mesh(vrmFinGeo, cpuMats.frame.material);
      fin.position.set(-0.62, 1.24, -0.78 + i * 0.088);
      cpuAssemblyGroup.add(fin);
    }

    const socketPlate = makeRounded(0.07, 0.68, 0.68, 0.015, cpuMats.frame.material, cpuMats.wire);
    socketPlate.position.set(-0.64, 0.48, -0.18);
    cpuAssemblyGroup.add(socketPlate);

    const cpuDie = makeRounded(0.075, 0.32, 0.32, 0.012, cpuMats.brushed.material);
    cpuDie.position.set(-0.59, 0.48, -0.18);
    cpuAssemblyGroup.add(cpuDie);

    // Precision machined AIO Waterblock with thin Cobalt infinity ring & 90° rotary fittings
    const pumpBlock = new THREE.Group();
    cpuAssemblyGroup.add(pumpBlock);

    const pumpBodyGeo = track(new THREE.CylinderGeometry(0.27, 0.3, 0.25, isLow ? 16 : 32));
    pumpBodyGeo.rotateZ(Math.PI / 2);
    pumpBlock.add(new THREE.Mesh(pumpBodyGeo, cpuMats.frame.material));

    const pumpFaceGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.02, isLow ? 16 : 32));
    pumpFaceGeo.rotateZ(Math.PI / 2);
    const pumpFace = new THREE.Mesh(pumpFaceGeo, cpuMats.panel.material);
    pumpFace.position.x = 0.125;
    pumpBlock.add(pumpFace);

    const infRingGeo = track(new THREE.TorusGeometry(0.165, 0.009, 10, isLow ? 20 : 36));
    infRingGeo.rotateY(Math.PI / 2);
    const infRing = new THREE.Mesh(infRingGeo, cpuMats.accent.material);
    infRing.position.x = 0.138;
    pumpBlock.add(infRing);

    const fittingGeo = track(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 12));
    [0.08, -0.08].forEach((zOff) => {
      const fit = new THREE.Mesh(fittingGeo, cpuMats.brushed.material);
      fit.position.set(0.04, 0.04 + zOff * 1.1, 0.29);
      fit.rotation.x = Math.PI / 2;
      pumpBlock.add(fit);
    });

    // Top 240mm Radiator Housing + Visible Dense Fin Core
    const radFrame = makeRounded(1.12, 0.22, 2.32, 0.028, cpuMats.frame.material, cpuMats.wire);
    radFrame.position.set(0, 1.62, 0.05);
    cpuAssemblyGroup.add(radFrame);

    const radFinGeo = track(new THREE.BoxGeometry(1.04, 0.18, 0.014));
    const radFinCount = isLow ? 8 : 16;
    for (let i = 0; i < radFinCount; i++) {
      const fin = new THREE.Mesh(radFinGeo, cpuMats.brushed.material);
      fin.position.set(0, 1.59, -0.96 + (i / (radFinCount - 1)) * 2.02);
      cpuAssemblyGroup.add(fin);
    }

    // Braided Curved AIO Coolant Tubes
    [
      [
        new THREE.Vector3(-0.34, 0.56, 0.12),
        new THREE.Vector3(0.08, 0.88, 0.58),
        new THREE.Vector3(0.18, 1.32, 0.88),
        new THREE.Vector3(0.06, 1.56, 0.94),
      ],
      [
        new THREE.Vector3(-0.34, 0.39, 0.12),
        new THREE.Vector3(0.22, 0.74, 0.72),
        new THREE.Vector3(0.32, 1.24, 1.04),
        new THREE.Vector3(0.16, 1.56, 1.04),
      ],
    ].forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = track(new THREE.TubeGeometry(curve, isLow ? 16 : 28, 0.036, isLow ? 6 : 10, false));
      cpuAssemblyGroup.add(new THREE.Mesh(geo, cpuMats.panel.material));
    });

    // ── E. 4x DDR5 DIMMs (WITH LATCHES + THIN DIFFUSERS) & DUAL M.2 ARMOR ──
    const ramBodyGeo = track(new RoundedBoxGeometry(0.36, 1.04, 0.05, smallBevelSegs, 0.01));
    const ramBarGeo = track(new RoundedBoxGeometry(0.022, 0.98, 0.032, 1, 0.006));
    const latchGeo = track(new RoundedBoxGeometry(0.08, 0.04, 0.06, 1, 0.008));
    const ramSticks: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const stick = new THREE.Group();
      stick.add(new THREE.Mesh(ramBodyGeo, ramMats.frame.material));
      const bar = new THREE.Mesh(ramBarGeo, ramMats.accent.material);
      bar.position.x = 0.19;
      stick.add(bar);

      const topLatch = new THREE.Mesh(latchGeo, ramMats.brushed.material);
      topLatch.position.set(-0.14, 0.54, 0);
      const botLatch = new THREE.Mesh(latchGeo, ramMats.brushed.material);
      botLatch.position.set(-0.14, -0.54, 0);
      stick.add(topLatch, botLatch);

      root.add(stick);
      ramSticks.push(stick);
    }

    // Dual Stepped M.2 Thermal Armor Shields
    const nvmeGroup = new THREE.Group();
    root.add(nvmeGroup);
    const m2Primary = makeRounded(0.12, 0.19, 0.88, 0.02, ramMats.frame.material, ramMats.wire);
    nvmeGroup.add(m2Primary);
    const m2Accent = makeRounded(0.014, 0.02, 0.66, 0.005, ramMats.accent.material);
    m2Accent.position.set(0.068, 0.025, 0);
    nvmeGroup.add(m2Accent);

    const m2Secondary = makeRounded(0.1, 0.17, 0.72, 0.018, ramMats.frame.material, ramMats.wire);
    m2Secondary.position.set(0, -0.58, 0.08);
    nvmeGroup.add(m2Secondary);

    // ── F. FLAGSHIP TRIPLE-FAN GPU (BACKPLATE + 18 HEATSINK FINS + 4 HEATPIPES + SHROUD + 12VHPWR) ──
    const gpuGroup = new THREE.Group();
    root.add(gpuGroup);

    // Top ventilated brushed backplate
    const backplate = makeRounded(1.06, 0.032, 2.42, 0.01, gpuMats.brushed.material, gpuMats.wire);
    backplate.position.set(0, 0.19, 0);
    gpuGroup.add(backplate);

    // GPU PCB Layer
    const gpuPcb = makeRounded(0.98, 0.028, 2.28, 0.008, gpuMats.pcb.material);
    gpuPcb.position.set(0, 0.145, 0);
    gpuGroup.add(gpuPcb);

    // Exposed Aluminum Heatsink Fin Array (18 transverse cooling plates!)
    const finGeo = track(new THREE.BoxGeometry(0.98, 0.18, 0.018));
    const finCount = isLow ? 9 : 18;
    for (let i = 0; i < finCount; i++) {
      const fin = new THREE.Mesh(finGeo, gpuMats.brushed.material);
      fin.position.set(0, 0.035, -1.04 + (i / (finCount - 1)) * 2.08);
      gpuGroup.add(fin);
    }

    // 4x Exposed Copper Heatpipes
    const pipeGeo = track(new THREE.CylinderGeometry(0.02, 0.02, 2.24, isLow ? 6 : 10));
    pipeGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const pipe = new THREE.Mesh(pipeGeo, gpuMats.copper.material);
      pipe.position.set(0.42 - i * 0.14, -0.065, 0);
      gpuGroup.add(pipe);
    }

    // Chamfered Lower Gunmetal Shroud Frame + Subtle Cobalt Side Trim Bar
    const shroudTop = makeRounded(1.06, 0.09, 2.42, 0.025, gpuMats.frame.material, gpuMats.wire);
    shroudTop.position.set(0, -0.1, 0);
    gpuGroup.add(shroudTop);

    const gpuTrimBar = makeRounded(0.018, 0.022, 1.98, 0.006, gpuMats.accent.material);
    gpuTrimBar.position.set(0.538, 0.08, 0);
    gpuGroup.add(gpuTrimBar);

    // Rear PCIe Bracket
    const bracket = makeRounded(0.96, 0.36, 0.04, 0.01, gpuMats.brushed.material);
    bracket.position.set(-0.04, 0.02, -1.22);
    gpuGroup.add(bracket);

    // 3x Recessed 9-Blade GPU Cooling Fans
    const gpuFans: Array<{ rotor: THREE.Group }> = [];
    [-0.76, 0, 0.76].forEach((zPos) => {
      const fan = makeFan120(0.68, false);
      fan.group.rotation.x = Math.PI / 2;
      fan.group.position.set(0.02, -0.16, zPos);
      gpuGroup.add(fan.group);
      gpuFans.push(fan);
    });

    // Combed 12VHPWR GPU Power Cable Arc
    const gpuCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.52, 0.06, 0.36),
      new THREE.Vector3(0.76, 0.02, 0.38),
      new THREE.Vector3(0.78, -0.62, 0.34),
      new THREE.Vector3(0.45, -1.08, 0.32),
    ]);
    const gpuCableGeo = track(new THREE.TubeGeometry(gpuCableCurve, isLow ? 12 : 20, 0.032, 8, false));
    gpuGroup.add(new THREE.Mesh(gpuCableGeo, combMat));

    // ── G. 3x FRONT INTAKE, 2x TOP RADIATOR & 1x REAR EXHAUST 120MM FANS ──
    const frontFans: Array<{ group: THREE.Group; rotor: THREE.Group }> = [];
    [1.04, 0.14, -0.76].forEach((yPos) => {
      const fan = makeFan120(0.84, true);
      fan.group.position.set(0, yPos, 1.54);
      chassisGroup.add(fan.group);
      frontFans.push(fan);
    });

    const topFan1 = makeFan120(0.86, false);
    topFan1.group.rotation.x = Math.PI / 2;
    topFan1.group.position.set(0, 1.44, -0.46);
    cpuAssemblyGroup.add(topFan1.group);

    const topFan2 = makeFan120(0.86, false);
    topFan2.group.rotation.x = Math.PI / 2;
    topFan2.group.position.set(0, 1.44, 0.56);
    cpuAssemblyGroup.add(topFan2.group);

    const rearFan = makeFan120(0.82, false);
    rearFan.group.position.set(0, 0.65, -1.58);
    chassisGroup.add(rearFan.group);

    // ── H. TEMPERED GLASS SIDE PANEL ──
    const glassGroup = new THREE.Group();
    root.add(glassGroup);

    const glassPane = makeRounded(0.04, 3.46, 3.24, 0.015, glassMat, glassEdgeMat);
    glassGroup.add(glassPane);

    const trimTop = makeRounded(0.05, 0.06, 3.28, 0.01, glassTrimReveal.material);
    trimTop.position.set(0, 1.72, 0);
    const trimBot = makeRounded(0.05, 0.06, 3.28, 0.01, glassTrimReveal.material);
    trimBot.position.set(0, -1.72, 0);
    const trimFront = makeRounded(0.05, 3.48, 0.06, 0.01, glassTrimReveal.material);
    trimFront.position.set(0, 0, 1.62);
    const trimBack = makeRounded(0.05, 3.48, 0.06, 0.01, glassTrimReveal.material);
    trimBack.position.set(0, 0, -1.62);
    glassGroup.add(trimTop, trimBot, trimFront, trimBack);

    // ── I. SUBTLE HAIRLINE FOCUS BOX + 8 GLOWING L-SHAPED 3D CORNER BRACKETS ──
    const focusHud = new THREE.Group();
    root.add(focusHud);

    const unitBoxGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const unitBoxEdgesGeo = track(new THREE.EdgesGeometry(unitBoxGeo));
    const focusHairline = new THREE.LineSegments(unitBoxEdgesGeo, cageHairlineMat);
    focusHud.add(focusHairline);

    const bLen = 0.16;
    const bThick = 0.009;
    const bGeoX = track(new THREE.BoxGeometry(bLen, bThick, bThick));
    const bGeoY = track(new THREE.BoxGeometry(bThick, bLen, bThick));
    const bGeoZ = track(new THREE.BoxGeometry(bThick, bThick, bLen));

    const cornerBrackets: Array<{ group: THREE.Group; sx: number; sy: number; sz: number }> = [];
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const cg = new THREE.Group();
          const mx = new THREE.Mesh(bGeoX, bracketMat);
          mx.position.x = -sx * (bLen / 2);
          const my = new THREE.Mesh(bGeoY, bracketMat);
          my.position.y = -sy * (bLen / 2);
          const mz = new THREE.Mesh(bGeoZ, bracketMat);
          mz.position.z = -sz * (bLen / 2);
          cg.add(mx, my, mz);
          focusHud.add(cg);
          cornerBrackets.push({ group: cg, sx, sy, sz });
        }
      }
    }

    // Refined 0.22-unit glowing 3-axis coordinate gizmo
    const gizmoGroup = new THREE.Group();
    root.add(gizmoGroup);
    const gLen = 0.22;
    const gRad = 0.008;
    const gXGeo = track(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
    gXGeo.rotateZ(Math.PI / 2);
    const gX = new THREE.Mesh(gXGeo, gizmoMat);
    gX.position.x = gLen / 2;
    const gYGeo = track(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
    const gY = new THREE.Mesh(gYGeo, gizmoMat);
    gY.position.y = gLen / 2;
    const gZGeo = track(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
    gZGeo.rotateX(Math.PI / 2);
    const gZ = new THREE.Mesh(gZGeo, gizmoMat);
    gZ.position.z = gLen / 2;
    const gNodeGeo = track(new THREE.SphereGeometry(0.02, 10, 10));
    gizmoGroup.add(gX, gY, gZ, new THREE.Mesh(gNodeGeo, gizmoMat));

    // ── J. DELICATE 1PX VERTICAL ARCHITECTURAL HAIRLINE GUIDES + TINY CONTACT PIPS ──
    const beamGroup = new THREE.Group();
    root.add(beamGroup);

    const glowTex = createPinpointGlowTexture();
    if (glowTex) track(glowTex);

    const pipSpriteMat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xbfdbfe,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.42,
      })
    );

    const beamTopY = 8.5;
    interface HairlineGuide {
      line: THREE.Line;
      positions: Float32Array;
      sprite: THREE.Sprite;
      tAlong: number;
      currentPos: THREE.Vector3;
    }

    const guides: HairlineGuide[] = [];
    for (let i = 0; i < 6; i++) {
      const positions = new Float32Array([0, beamTopY, 0, 0, -1.85, 0]);
      const geo = track(new THREE.BufferGeometry());
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const line = new THREE.Line(geo, guideLineMat);
      const sprite = new THREE.Sprite(pipSpriteMat);
      sprite.scale.set(0.11, 0.11, 1);
      beamGroup.add(line, sprite);

      guides.push({
        line,
        positions,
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

    const curFocusCenter = new THREE.Vector3(...BUILD_STAGES[0].focusCenter);
    const tgtFocusCenter = new THREE.Vector3(...BUILD_STAGES[0].focusCenter);
    const curFocusSize = new THREE.Vector3(...BUILD_STAGES[0].focusSize);
    const tgtFocusSize = new THREE.Vector3(...BUILD_STAGES[0].focusSize);
    const curGizmoPos = new THREE.Vector3(0.95, 1.4, 1.75);
    const tgtGizmoPos = new THREE.Vector3(0.95, 1.4, 1.75);
    const guideTarget = new THREE.Vector3();

    let smoothPointerX = 0;
    let smoothPointerY = 0;
    let camInitialized = false;

    camera.position.copy(currentPos);
    camera.lookAt(currentLook);

    // 4. Restrained Selective HDR Bloom (only high-emissive LEDs & brackets gently bloom)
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
        0.22,
        0.26,
        1.15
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

      // Continuous damped pointer tracking
      const targetPX = isCoarsePointer || reducedMotion ? 0 : pointerX;
      const targetPY = isCoarsePointer || reducedMotion ? 0 : pointerY;
      smoothPointerX += (targetPX - smoothPointerX) * 0.08;
      smoothPointerY += (targetPY - smoothPointerY) * 0.08;

      // Stage 01 subtle staggered perspective frames
      const heroFade = 1 - smoothstep(0.1, 0.22, p);
      heroFrameMat.opacity = heroFade * 0.28;
      heroFramesGroup.visible = heroFade > 0.01;
      if (heroFramesGroup.visible) {
        heroFrameItems.forEach((item, idx) => {
          item.group.position.z = item.baseZ;
          item.group.position.y = item.baseY;
          item.group.rotation.y = item.baseRotY + smoothPointerX * (0.03 + idx * 0.018);
          item.group.position.x = smoothPointerX * (idx - 1.5) * 0.05;
        });
      }

      // Stealth-graphite-to-PBR shader reveal uniforms
      setRevealGroup(chassisMats.handles, state.reveal.chassis);
      chassisMats.wire.opacity = 0.2 - state.reveal.chassis * 0.08;

      setRevealGroup(moboMats.handles, state.reveal.motherboard);
      moboMats.wire.opacity = 0.22 - state.reveal.motherboard * 0.09;

      setRevealGroup(cpuMats.handles, state.reveal.cpuCooler);
      cpuMats.wire.opacity = 0.22 - state.reveal.cpuCooler * 0.09;

      setRevealGroup(ramMats.handles, state.reveal.ramNvme);
      ramMats.wire.opacity = 0.24 - state.reveal.ramNvme * 0.1;

      setRevealGroup(gpuMats.handles, state.reveal.gpu);
      gpuMats.wire.opacity = 0.24 - state.reveal.gpu * 0.1;

      setRevealGroup(fanMats.handles, state.reveal.fans);
      fanMats.wire.opacity = 0.2 - state.reveal.fans * 0.08;

      glassTrimReveal.uniforms.uReveal.value = state.reveal.glass;
      glassEdgeMat.opacity = 0.28 - state.reveal.glass * 0.1;

      // PC Assembly Seating Offsets
      chassisGroup.position.y = (1 - state.seated.chassis) * 0.26;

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

      // Fan spin-up & subtle cobalt data pulses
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

      // Active Subsystem Corner-Bracket Focus Frame
      tgtFocusCenter.set(...activeStage.focusCenter);
      tgtFocusSize.set(...activeStage.focusSize);
      const cageLerp = reducedMotion ? 1 : 0.1;
      curFocusCenter.lerp(tgtFocusCenter, cageLerp);
      curFocusSize.lerp(tgtFocusSize, cageLerp);

      const cageActive = smoothstep(0.09, 0.15, p);
      focusHud.visible = cageActive > 0.02;
      focusHud.position.copy(curFocusCenter);
      focusHairline.scale.copy(curFocusSize);
      cageHairlineMat.opacity = cageActive * 0.18;
      bracketMat.opacity = cageActive * 0.9;
      bracketMat.emissiveIntensity = (1.45 + Math.sin(pulseTime * 2.2) * 0.18) * cageActive;

      const hx = curFocusSize.x * 0.5;
      const hy = curFocusSize.y * 0.5;
      const hz = curFocusSize.z * 0.5;
      cornerBrackets.forEach(({ group, sx, sy, sz }) => {
        group.position.set(sx * hx, sy * hy, sz * hz);
      });

      // Small 3-axis coordinate gizmo at front-top corner
      tgtGizmoPos.set(curFocusCenter.x + hx, curFocusCenter.y + hy, curFocusCenter.z + hz);
      curGizmoPos.lerp(tgtGizmoPos, cageLerp);
      gizmoGroup.position.copy(curGizmoPos);
      gizmoGroup.visible = cageActive > 0.05;
      gizmoGroup.rotation.y = smoothPointerX * 0.4 + pulseTime * 0.3;
      gizmoGroup.rotation.x = smoothPointerY * 0.22;

      // Delicate 1px vertical architectural hairlines + tiny contact pips
      const guideAlpha = smoothstep(0.08, 0.16, p);
      guideLineMat.opacity = guideAlpha * 0.16;
      pipSpriteMat.opacity = guideAlpha * 0.42;
      beamGroup.visible = guideAlpha > 0.02;

      const landY = activeStage.beamLandingY;
      const spreadX = Math.max(0.32, curFocusSize.x * 0.92);
      const frontZ = curFocusCenter.z + hz;
      const backZ = curFocusCenter.z - hz;

      guides.forEach((guide, idx) => {
        const bx = curFocusCenter.x + (guide.tAlong - 0.5) * spreadX * 1.1;
        const bz = idx % 2 === 0 ? frontZ : backZ;
        guideTarget.set(bx, landY, bz);
        guide.currentPos.lerp(guideTarget, reducedMotion ? 1 : 0.09);

        guide.positions[0] = guide.currentPos.x;
        guide.positions[1] = beamTopY;
        guide.positions[2] = guide.currentPos.z;
        guide.positions[3] = guide.currentPos.x;
        guide.positions[4] = guide.currentPos.y;
        guide.positions[5] = guide.currentPos.z;
        (guide.line.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

        guide.sprite.position.copy(guide.currentPos);
      });

      beamGroup.rotation.z = -smoothPointerX * 0.018;
      beamGroup.rotation.x = smoothPointerY * 0.015;

      // Responsive 3D PC gimbal pivot following mouse movement
      const baseScrollYaw = Math.sin(p * Math.PI * 1.15) * 0.06;
      root.rotation.y = baseScrollYaw + smoothPointerX * 0.28;
      root.rotation.x = smoothPointerY * 0.13;

      // Smooth CatmullRom spline camera + damped local right/up parallax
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
        targetPos.addScaledVector(rightVec, smoothPointerX * 0.48);
        targetPos.y += -smoothPointerY * 0.28;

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
