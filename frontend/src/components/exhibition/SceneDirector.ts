import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  VIEW_CHAPTERS,
  getActiveChapterIndex,
  type ArtifactViewId,
  type QualityTier,
  type ViewChapter,
} from "./exhibitionManifest";
import { createSceneLighting } from "./SceneLighting";
import type { ExhibitionArtifact } from "./artifacts/artifactTypes";
import { createWorkstationArtifact } from "./artifacts/createWorkstationArtifact";
import { createNetworkArtifact } from "./artifacts/createNetworkArtifact";
import { createBlueprintArtifact } from "./artifacts/createBlueprintArtifact";

export interface DebugTelemetry {
  activeView: ArtifactViewId;
  progress: number;
  activeStageCode: string;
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

export interface SceneDirectorHandle {
  setView: (viewId: ArtifactViewId) => void;
  setProgressRef: (progress: number) => void;
  triggerDollyIntro: () => void;
  dispose: () => void;
}

function createPinpointGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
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

  return softwareGpu || (isCoarse && (smallViewport || lowCores || lowMem)) ? "low" : "high";
}

function buildArtifact(viewId: ArtifactViewId, quality: QualityTier): ExhibitionArtifact {
  switch (viewId) {
    case "network":
      return createNetworkArtifact(quality);
    case "purpose":
      return createBlueprintArtifact(quality);
    case "intro":
    default:
      return createWorkstationArtifact(quality);
  }
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerpAngle = (a: number, b: number, t: number) => {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
};

const _tmpOffA = new THREE.Vector3();
const _tmpOffB = new THREE.Vector3();

/**
 * Cinematic zoom-out -> orbit -> zoom-in camera choreography.
 * Holds steady inside each chapter's settled plateau so monitor & scanner stories
 * stay crisp and legible, then smoothly pulls back, arcs around the blended pivot,
 * and cranes down into the next focused module.
 */
function computeChoreographedCamera(
  chapters: ViewChapter[],
  p: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3
) {
  const count = chapters.length;
  if (count === 0) return;
  if (count === 1) {
    outPos.set(...chapters[0].cameraPos);
    outLook.set(...chapters[0].lookAt);
    return;
  }

  // Compute each chapter's plateau center & half-window
  const centers = chapters.map((ch, i) => {
    if (i === 0) return 0;
    if (i === count - 1) return 1;
    return (ch.scrollRange[0] + ch.scrollRange[1]) * 0.5;
  });

  // Identify segment [i, i+1]
  let idx = 0;
  for (let i = 0; i < count - 1; i++) {
    if (p >= centers[i]) idx = i;
  }
  const chA = chapters[idx];
  const chB = chapters[Math.min(count - 1, idx + 1)];
  const spanA = chA.scrollRange[1] - chA.scrollRange[0];
  const spanB = chB.scrollRange[1] - chB.scrollRange[0];

  // Plateau boundaries inside chapter A & B
  const platEndA = idx === 0 ? chA.scrollRange[1] - spanA * 0.22 : chA.scrollRange[1] - spanA * 0.17;
  const platStartB = idx + 1 === count - 1 ? chB.scrollRange[0] + spanB * 0.22 : chB.scrollRange[0] + spanB * 0.17;

  // Inside A's steady inspection plateau (subtle 0.032 rad micro-drift)
  if (p <= platEndA) {
    const local = clamp((p - chA.scrollRange[0]) / Math.max(0.001, spanA), 0, 1);
    const drift = (local - 0.5) * 0.035;
    outLook.set(...chA.lookAt);
    outPos.set(...chA.cameraPos);
    _tmpOffA.subVectors(outPos, outLook);
    const cosD = Math.cos(drift);
    const sinD = Math.sin(drift);
    const nx = _tmpOffA.x * cosD - _tmpOffA.z * sinD;
    const nz = _tmpOffA.x * sinD + _tmpOffA.z * cosD;
    outPos.set(outLook.x + nx, outLook.y + _tmpOffA.y, outLook.z + nz);
    return;
  }

  // Inside B's steady inspection plateau
  if (p >= platStartB) {
    const local = clamp((p - chB.scrollRange[0]) / Math.max(0.001, spanB), 0, 1);
    const drift = (local - 0.5) * 0.035;
    outLook.set(...chB.lookAt);
    outPos.set(...chB.cameraPos);
    _tmpOffB.subVectors(outPos, outLook);
    const cosD = Math.cos(drift);
    const sinD = Math.sin(drift);
    const nx = _tmpOffB.x * cosD - _tmpOffB.z * sinD;
    const nz = _tmpOffB.x * sinD + _tmpOffB.z * cosD;
    outPos.set(outLook.x + nx, outLook.y + _tmpOffB.y, outLook.z + nz);
    return;
  }

  // Inter-chapter transition: zoom-out -> orbit -> zoom-in
  const rawT = clamp((p - platEndA) / Math.max(0.001, platStartB - platEndA), 0, 1);
  const u = smoothstep(0, 1, rawT);
  const pullback = Math.sin(u * Math.PI);

  outLook.set(
    chA.lookAt[0] + (chB.lookAt[0] - chA.lookAt[0]) * u,
    chA.lookAt[1] + (chB.lookAt[1] - chA.lookAt[1]) * u,
    chA.lookAt[2] + (chB.lookAt[2] - chA.lookAt[2]) * u
  );

  _tmpOffA.set(chA.cameraPos[0] - chA.lookAt[0], chA.cameraPos[1] - chA.lookAt[1], chA.cameraPos[2] - chA.lookAt[2]);
  _tmpOffB.set(chB.cameraPos[0] - chB.lookAt[0], chB.cameraPos[1] - chB.lookAt[1], chB.cameraPos[2] - chB.lookAt[2]);

  const rA = Math.hypot(_tmpOffA.x, _tmpOffA.z);
  const rB = Math.hypot(_tmpOffB.x, _tmpOffB.z);
  const thetaA = Math.atan2(_tmpOffA.x, _tmpOffA.z);
  const thetaB = Math.atan2(_tmpOffB.x, _tmpOffB.z);

  const angleDelta = Math.abs(((thetaB - thetaA + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const orbitDir = idx % 2 === 0 ? 1 : -1;
  const extraArc = angleDelta < 0.25 ? 0.36 : 0.14;
  const theta = lerpAngle(thetaA, thetaB, u) + orbitDir * pullback * extraArc;

  const targetDist = Math.hypot(
    chB.lookAt[0] - chA.lookAt[0],
    chB.lookAt[1] - chA.lookAt[1],
    chB.lookAt[2] - chA.lookAt[2]
  );
  // Movie-style low fly-in swoop for 01 -> 02 (tracks inward past outer routing nodes into PC core)
  if (idx === 0) {
    const theta = lerpAngle(thetaA, thetaB, u) + pullback * 0.24;
    const r = rA + (rB - rA) * u;
    const y = _tmpOffA.y + (_tmpOffB.y - _tmpOffA.y) * u - pullback * 0.48;
    outPos.set(outLook.x + Math.sin(theta) * r, outLook.y + y, outLook.z + Math.cos(theta) * r);
    return;
  }

  const pullbackDist = clamp(1.85 + targetDist * 0.28, 1.85, 2.75);
  const r = rA + (rB - rA) * u + pullback * pullbackDist;
  const y = _tmpOffA.y + (_tmpOffB.y - _tmpOffA.y) * u + pullback * 0.42;

  outPos.set(outLook.x + Math.sin(theta) * r, outLook.y + y, outLook.z + Math.cos(theta) * r);
}

/**
 * Single persistent WebGL director mounted at the app root via CanvasLayout.
 * Hot-swaps between the 4 Evalo 3D tech artifacts with deterministic disposal,
 * dolly-in transitions, shared corner-bracket HUD, selective bloom, LOD fallbacks,
 * visibilitychange RAF pausing, and reduced-motion static keyframes.
 */
export function createSceneDirector(options: {
  container: HTMLElement;
  initialView: ArtifactViewId;
  progressRef: { current: number };
  telemetryRef?: { current: DebugTelemetry };
  onLoadProgress?: (percent: number) => void;
}): SceneDirectorHandle | null {
  const { container, initialView, progressRef, telemetryRef, onLoadProgress } = options;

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
    return null;
  }

  const quality = detectQualityTier(renderer);
  const isLow = quality === "low";
  const maxDpr = isLow ? 1.25 : 2;
  const getW = () => Math.max(1, window.innerWidth);
  const getH = () => Math.max(1, window.innerHeight);
  const getDpr = () => Math.min(window.devicePixelRatio || 1, maxDpr);

  const dpr = getDpr();
  renderer.setPixelRatio(dpr);
  renderer.setSize(getW(), getH());
  const getPortraitFactor = () => clamp((1.18 - getW() / getH()) / 0.72, 0, 1);
  const initPortrait = getPortraitFactor();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x0c111a, 1);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c111a);
  const camera = new THREE.PerspectiveCamera(34 + initPortrait * 8.5, getW() / getH(), 0.1, 80);

  const lighting = createSceneLighting(scene, renderer, quality);
  onLoadProgress?.(42);

  const root = new THREE.Group();
  scene.add(root);

  // Shared HUD Disposables (8 corner brackets, hairline box, drop guides, 3-axis gizmo)
  const hudDisposables: Array<{ dispose: () => void }> = [];
  const trackHud = <T extends { dispose: () => void }>(item: T): T => {
    hudDisposables.push(item);
    return item;
  };

  const focusHud = new THREE.Group();
  root.add(focusHud);

  const cageHairlineMat = trackHud(new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.18 }));
  const focusHairline = new THREE.LineSegments(
    trackHud(new THREE.EdgesGeometry(trackHud(new THREE.BoxGeometry(1, 1, 1)))),
    cageHairlineMat
  );
  focusHud.add(focusHairline);

  const bracketMat = trackHud(
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.72,
      roughness: 0.28,
      transparent: true,
      opacity: 0.72,
      toneMapped: false,
    })
  );
  const bLen = 0.16;
  const bThick = 0.009;
  const bGeoX = trackHud(new THREE.BoxGeometry(bLen, bThick, bThick));
  const bGeoY = trackHud(new THREE.BoxGeometry(bThick, bLen, bThick));
  const bGeoZ = trackHud(new THREE.BoxGeometry(bThick, bThick, bLen));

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

  const gizmoGroup = new THREE.Group();
  root.add(gizmoGroup);
  const gizmoMat = trackHud(
    new THREE.MeshStandardMaterial({
      color: 0xbfdbfe,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.55,
      roughness: 0.28,
      toneMapped: false,
    })
  );
  const gLen = 0.22;
  const gRad = 0.008;
  const gXGeo = trackHud(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
  gXGeo.rotateZ(Math.PI / 2);
  const gX = new THREE.Mesh(gXGeo, gizmoMat);
  gX.position.x = gLen / 2;
  const gYGeo = trackHud(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
  const gY = new THREE.Mesh(gYGeo, gizmoMat);
  gY.position.y = gLen / 2;
  const gZGeo = trackHud(new THREE.CylinderGeometry(gRad, gRad, gLen, 8));
  gZGeo.rotateX(Math.PI / 2);
  const gZ = new THREE.Mesh(gZGeo, gizmoMat);
  gZ.position.z = gLen / 2;
  gizmoGroup.add(gX, gY, gZ, new THREE.Mesh(trackHud(new THREE.SphereGeometry(0.02, 10, 10)), gizmoMat));

  // Crisp Vensa One-style white vertical corner drop-lines & pinpoint landing stars
  const guideLineMat = trackHud(new THREE.LineBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.45 }));
  const glowTex = createPinpointGlowTexture();
  if (glowTex) trackHud(glowTex);
  const pipSpriteMat = trackHud(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffffff,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  const beamGroup = new THREE.Group();
  root.add(beamGroup);
  const beamTopY = 8.5;
  const guides: Array<{ line: THREE.Line; positions: Float32Array; sprite: THREE.Sprite; tAlong: number; currentPos: THREE.Vector3 }> = [];
  for (let i = 0; i < 6; i++) {
    const positions = new Float32Array([0, beamTopY, 0, 0, -1.85, 0]);
    const geo = trackHud(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const line = new THREE.Line(geo, guideLineMat);
    const sprite = new THREE.Sprite(pipSpriteMat);
    sprite.scale.set(0.11, 0.11, 1);
    beamGroup.add(line, sprite);
    guides.push({ line, positions, sprite, tAlong: i / 5, currentPos: new THREE.Vector3(-0.8 + i * 0.32, -1.85, 1.4) });
  }

  // Selective bloom on high-tier GPUs
  let renderTarget: THREE.WebGLRenderTarget | null = null;
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let outputPass: OutputPass | null = null;

  if (!isLow) {
    renderTarget = new THREE.WebGLRenderTarget(Math.floor(getW() * dpr), Math.floor(getH() * dpr), {
      type: THREE.HalfFloatType,
      samples: renderer.capabilities.isWebGL2 ? 4 : 0,
    });
    composer = new EffectComposer(renderer, renderTarget);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(getW(), getH()), 0.12, 0.2, 1.28);
    outputPass = new OutputPass();
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
  }

  // Active Artifact State
  let currentView: ArtifactViewId = initialView;
  let currentArtifact: ExhibitionArtifact = buildArtifact(initialView, quality);
  root.add(currentArtifact.group);
  onLoadProgress?.(76);

  const curFocusCenter = new THREE.Vector3(...VIEW_CHAPTERS[initialView][0].focusCenter);
  const tgtFocusCenter = new THREE.Vector3(...VIEW_CHAPTERS[initialView][0].focusCenter);
  const curFocusSize = new THREE.Vector3(...VIEW_CHAPTERS[initialView][0].focusSize);
  const tgtFocusSize = new THREE.Vector3(...VIEW_CHAPTERS[initialView][0].focusSize);
  const curGizmoPos = new THREE.Vector3(0.95, 1.4, 1.75);
  const tgtGizmoPos = new THREE.Vector3(0.95, 1.4, 1.75);
  const currentPos = new THREE.Vector3(...VIEW_CHAPTERS[initialView][0].cameraPos).multiplyScalar(1.1);
  const currentLook = new THREE.Vector3(...VIEW_CHAPTERS[initialView][0].lookAt);
  const targetAccent = new THREE.Color(VIEW_CHAPTERS[initialView][0].accentColor);
  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();
  const guideTarget = new THREE.Vector3();
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  let dollyProgress = 0; // 0 -> 1 opening camera dolly-in

  const setView = (viewId: ArtifactViewId) => {
    if (viewId === currentView) return;
    // Deterministically dispose previous artifact GPU memory before mounting next
    root.remove(currentArtifact.group);
    currentArtifact.dispose();

    currentView = viewId;
    currentArtifact = buildArtifact(viewId, quality);
    root.add(currentArtifact.group);

    const ch0 = VIEW_CHAPTERS[viewId][0];
    curFocusCenter.set(...ch0.focusCenter);
    curFocusSize.set(...ch0.focusSize);
    dollyProgress = 0;
  };

  // Pre-compile shaders cleanly before releasing the 00% -> 100% preloader
  try {
    renderer.compile(scene, camera);
  } catch {
    // Non-fatal fallback on older drivers
  }
  onLoadProgress?.(92);

  // Motion & pointer tracking
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarseQuery = window.matchMedia("(pointer: coarse)");
  let reducedMotion = reducedQuery.matches;
  let isCoarsePointer = coarseQuery.matches;
  const onReducedChange = (e: MediaQueryListEvent) => (reducedMotion = e.matches);
  const onCoarseChange = (e: MediaQueryListEvent) => (isCoarsePointer = e.matches);
  reducedQuery.addEventListener("change", onReducedChange);
  coarseQuery.addEventListener("change", onCoarseChange);

  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;

  const onMouseMove = (e: MouseEvent) => {
    if (isCoarsePointer || reducedMotion) return;
    pointerX = (e.clientX / getW() - 0.5) * 2;
    pointerY = (e.clientY / getH() - 0.5) * 2;
  };
  const onMouseLeave = () => {
    pointerX = 0;
    pointerY = 0;
  };
  const onResize = () => {
    const w = getW();
    const h = getH();
    const nextDpr = getDpr();
    const pf = getPortraitFactor();
    camera.aspect = w / h;
    camera.fov = 34 + pf * 8.5;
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
  document.addEventListener("mouseleave", onMouseLeave);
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
    const chapters = VIEW_CHAPTERS[currentView];
    const activeIdx = getActiveChapterIndex(currentView, p);
    const activeChapter = chapters[activeIdx];
    pulseTime += reducedMotion ? 0 : dt;
    dollyProgress = reducedMotion ? 1 : Math.min(1, dollyProgress + dt / 0.85);

    const activeReveal = currentArtifact.update(p, dt, reducedMotion, activeChapter);

    // Smoothly tint focus brackets & gizmo to active chapter semantic color
    // (keep vertical corner drop-lines & pinpoint stars crisp architectural white like Vensa One)
    targetAccent.setHex(activeChapter.accentColor);
    const colorLerp = reducedMotion ? 1 : 0.12;
    bracketMat.color.lerp(targetAccent, colorLerp);
    bracketMat.emissive.lerp(targetAccent, colorLerp);
    gizmoMat.color.lerp(targetAccent, colorLerp);
    gizmoMat.emissive.lerp(targetAccent, colorLerp);
    cageHairlineMat.color.lerp(targetAccent, colorLerp);

    // Damped mouse parallax
    smoothPX += ((isCoarsePointer || reducedMotion ? 0 : pointerX) - smoothPX) * 0.08;
    smoothPY += ((isCoarsePointer || reducedMotion ? 0 : pointerY) - smoothPY) * 0.08;

    // Shared corner-bracket focus frame
    tgtFocusCenter.set(...activeChapter.focusCenter);
    tgtFocusSize.set(...activeChapter.focusSize);
    const cageLerp = reducedMotion ? 1 : 0.1;
    curFocusCenter.lerp(tgtFocusCenter, cageLerp);
    curFocusSize.lerp(tgtFocusSize, cageLerp);

    const hasActiveFocus = activeChapter.activeZone !== "none";
    const cageActive = hasActiveFocus ? (currentView === "intro" ? smoothstep(0.08, 0.14, p) : 1) : 0;
    focusHud.visible = cageActive > 0.02;
    focusHud.position.copy(curFocusCenter);
    focusHairline.scale.copy(curFocusSize);
    cageHairlineMat.opacity = cageActive * 0.22;
    bracketMat.opacity = cageActive * 0.72;
    bracketMat.emissiveIntensity = (0.72 + Math.sin(pulseTime * 2.0) * 0.06) * cageActive;

    const hx = curFocusSize.x * 0.5;
    const hy = curFocusSize.y * 0.5;
    const hz = curFocusSize.z * 0.5;
    cornerBrackets.forEach(({ group, sx, sy, sz }) => group.position.set(sx * hx, sy * hy, sz * hz));

    tgtGizmoPos.set(curFocusCenter.x + hx, curFocusCenter.y + hy, curFocusCenter.z + hz);
    curGizmoPos.lerp(tgtGizmoPos, cageLerp);
    gizmoGroup.position.copy(curGizmoPos);
    gizmoGroup.visible = cageActive > 0.05;
    gizmoGroup.rotation.y = smoothPX * 0.4 + pulseTime * 0.3;
    gizmoGroup.rotation.x = smoothPY * 0.22;

    // Crisp white vertical corner guide lines stay visible on 01 / OVERVIEW as well as active chapters
    beamGroup.visible = true;
    guideLineMat.opacity = hasActiveFocus ? 0.48 : 0.32;
    pipSpriteMat.opacity = hasActiveFocus ? 0.8 : 0.58;
    const spreadX = Math.max(0.32, curFocusSize.x * 0.92);
    guides.forEach((g, idx) => {
      guideTarget.set(
        curFocusCenter.x + (g.tAlong - 0.5) * spreadX * 1.1,
        activeChapter.beamLandingY,
        idx % 2 === 0 ? curFocusCenter.z + hz : curFocusCenter.z - hz
      );
      g.currentPos.lerp(guideTarget, reducedMotion ? 1 : 0.09);
      g.positions[0] = g.currentPos.x;
      g.positions[1] = beamTopY;
      g.positions[2] = g.currentPos.z;
      g.positions[3] = g.currentPos.x;
      g.positions[4] = g.currentPos.y;
      g.positions[5] = g.currentPos.z;
      (g.line.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      g.sprite.position.copy(g.currentPos);
    });
    beamGroup.rotation.z = -smoothPX * 0.018;
    beamGroup.rotation.x = smoothPY * 0.015;

    // Continuous mouse gimbal on active artifact group
    root.rotation.y = smoothPX * 0.18;
    root.rotation.x = smoothPY * 0.09;

    // Choreographed zoom-out -> orbit -> zoom-in camera + mobile portrait offsets
    const portraitFactor = getPortraitFactor();
    const mobileDistScale = 1 + portraitFactor * 0.45;
    if (reducedMotion) {
      targetPos.set(...activeChapter.cameraPos);
      targetLook.set(...activeChapter.lookAt);
      targetLook.y -= portraitFactor * 0.12;
      targetPos.sub(targetLook).multiplyScalar(mobileDistScale).add(targetLook);
      currentPos.copy(targetPos);
      currentLook.copy(targetLook);
    } else {
      computeChoreographedCamera(chapters, p, targetPos, targetLook);

      targetLook.y -= portraitFactor * 0.12;
      const dollyScale = 1 + (1 - smoothstep(0, 1, dollyProgress)) * 0.1;
      targetPos.sub(targetLook).multiplyScalar(mobileDistScale * dollyScale).add(targetLook);

      forwardVec.subVectors(targetLook, targetPos).normalize();
      rightVec.crossVectors(forwardVec, worldUp).normalize();
      targetPos.addScaledVector(rightVec, smoothPX * 0.34);
      targetPos.y += -smoothPY * 0.2;

      currentPos.lerp(targetPos, 0.12);
      currentLook.lerp(targetLook, 0.13);
    }
    camera.position.copy(currentPos);
    camera.lookAt(currentLook);

    lighting.update(p, activeChapter.focusCenter, activeChapter.accentColor, reducedMotion, hasActiveFocus);
    if (composer) composer.render();
    else renderer.render(scene, camera);

    if (telemetryRef) {
      telemetryRef.current = {
        activeView: currentView,
        progress: p,
        activeStageCode: activeChapter.code,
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
  if (!isHidden) rafId = requestAnimationFrame(loop);

  return {
    setView,
    setProgressRef: (progress: number) => {
      progressRef.current = progress;
    },
    triggerDollyIntro: () => {
      dollyProgress = 0;
    },
    dispose: () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedQuery.removeEventListener("change", onReducedChange);
      coarseQuery.removeEventListener("change", onCoarseChange);

      currentArtifact.dispose();
      hudDisposables.forEach((d) => d.dispose());
      lighting.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      composer?.dispose();
      renderTarget?.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
