import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HARDWARE_ACCENTS, type QualityTier } from "../exhibitionManifest";
import { createRevealMaterial, setRevealGroup, type RevealMaterialHandle } from "../RevealMaterial";
import type { ExhibitionArtifact } from "./artifactTypes";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * View 02 Artifact — Optical OMR Bubble-Sheet Scanner Rig + Proctored Exam Terminal
 * - Readable slate-ivory OMR sheet on dark anodized scanner bed
 * - Vivid Amber (#F59E0B) motorized laser gantry + local downward Amber PointLight
 * - Verified 3D bubbles ignite Emerald (#10B981); 1 demo row ignites Coral (#EF4444) for override
 * - Terminal features Emerald completion bar, Cobalt active tiles, and Coral focus alert tile
 */
export function createSystemArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const bedFrame = createRevealMaterial({ color: 0x253042, metalness: 0.72, roughness: 0.34, yBounds: [-1.0, 1.8] });
  const bedSurface = createRevealMaterial({ color: 0x161f2e, metalness: 0.2, roughness: 0.72, yBounds: [-1.0, 1.8] });
  const brushed = createRevealMaterial({ color: 0x8395ae, metalness: 0.85, roughness: 0.25, yBounds: [-1.0, 1.8] });
  // Crisp readable slate-ivory OMR sheet (below bloom threshold)
  const sheetMat = createRevealMaterial({ color: 0xcbd5e1, metalness: 0.04, roughness: 0.85, yBounds: [-0.8, 0.4] });
  const revealHandles: RevealMaterialHandle[] = [bedFrame, bedSurface, brushed, sheetMat];
  revealHandles.forEach((h) => track(h.material));

  const amberLed = track(
    new THREE.MeshStandardMaterial({
      color: HARDWARE_ACCENTS.amber.num,
      emissive: new THREE.Color(HARDWARE_ACCENTS.amber.num),
      emissiveIntensity: 2.35,
      roughness: 0.18,
      toneMapped: false,
    })
  );
  const emeraldLed = track(
    new THREE.MeshStandardMaterial({
      color: HARDWARE_ACCENTS.emerald.num,
      emissive: new THREE.Color(HARDWARE_ACCENTS.emerald.num),
      emissiveIntensity: 1.9,
      roughness: 0.2,
      toneMapped: false,
    })
  );
  const cobaltLed = track(
    new THREE.MeshStandardMaterial({
      color: HARDWARE_ACCENTS.cobalt.num,
      emissive: new THREE.Color(HARDWARE_ACCENTS.cobalt.num),
      emissiveIntensity: 1.6,
      roughness: 0.22,
      toneMapped: false,
    })
  );
  const coralLed = track(
    new THREE.MeshStandardMaterial({
      color: HARDWARE_ACCENTS.coral.num,
      emissive: new THREE.Color(HARDWARE_ACCENTS.coral.num),
      emissiveIntensity: 2.0,
      roughness: 0.2,
      toneMapped: false,
    })
  );

  const wireMat = track(new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.26 }));
  const bubbleOffMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.15 }));
  const scanPlaneMat = track(
    new THREE.MeshBasicMaterial({
      color: HARDWARE_ACCENTS.amber.num,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  const makeRounded = (w: number, h: number, d: number, r: number, mat: THREE.Material, addWire = false) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, r));
    const mesh = new THREE.Mesh(geo, mat);
    if (addWire) {
      mesh.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(geo, 30)), wireMat));
    }
    return mesh;
  };

  const root = new THREE.Group();

  // ── 1. Optical OMR Scanner Rig ──
  const scannerGroup = new THREE.Group();
  scannerGroup.position.set(-1.05, -0.58, 0.35);
  root.add(scannerGroup);

  scannerGroup.add(makeRounded(2.4, 0.18, 3.1, 0.03, bedFrame.material, true));
  const platen = makeRounded(2.12, 0.04, 2.82, 0.012, bedSurface.material);
  platen.position.y = 0.095;
  scannerGroup.add(platen);

  const railGeo = track(new RoundedBoxGeometry(0.06, 0.08, 2.75, 1, 0.012));
  [-1.08, 1.08].forEach((x) => {
    const rail = new THREE.Mesh(railGeo, brushed.material);
    rail.position.set(x, 0.14, 0);
    scannerGroup.add(rail);
  });

  const pillarGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 0.28, isLow ? 8 : 14));
  [
    [-0.96, 0.22, -1.26],
    [0.96, 0.22, -1.26],
    [-0.96, 0.22, 1.26],
    [0.96, 0.22, 1.26],
  ].forEach(([x, y, z]) => {
    const p = new THREE.Mesh(pillarGeo, brushed.material);
    p.position.set(x, y, z);
    scannerGroup.add(p);
  });

  const sheet = makeRounded(1.75, 0.024, 2.42, 0.008, sheetMat.material);
  sheet.position.y = 0.132;
  scannerGroup.add(sheet);

  const fidGeo = track(new THREE.BoxGeometry(0.11, 0.014, 0.11));
  [
    [-0.72, 0.15, -1.04],
    [0.72, 0.15, -1.04],
    [-0.72, 0.15, 1.04],
    [0.72, 0.15, 1.04],
  ].forEach(([x, y, z]) => {
    const fid = new THREE.Mesh(fidGeo, amberLed);
    fid.position.set(x, y, z);
    scannerGroup.add(fid);
  });

  for (let i = 0; i < 6; i++) {
    const idBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.012, 0.08)), bedFrame.material);
    idBar.position.set(-0.48 + i * 0.19, 0.15, -0.82);
    scannerGroup.add(idBar);
  }

  const bubbleGeo = track(new THREE.CylinderGeometry(0.056, 0.056, 0.016, isLow ? 10 : 18));
  const bubblePattern = [1, 2, 0, 3, 2, 1, 3, 0, 2, 1];
  const shadedBubbles: Array<{ mesh: THREE.Mesh; zPos: number; isOverrideDemo: boolean }> = [];
  for (let row = 0; row < 10; row++) {
    const zPos = -0.52 + row * 0.17;
    const keyCol = bubblePattern[row];
    for (let col = 0; col < 4; col++) {
      const disc = new THREE.Mesh(bubbleGeo, bubbleOffMat);
      disc.position.set(-0.45 + col * 0.3, 0.152, zPos);
      scannerGroup.add(disc);
      if (col === keyCol) {
        shadedBubbles.push({ mesh: disc, zPos, isOverrideDemo: row === 4 });
      }
    }
  }

  // Motorized Overhead Amber Optical Gantry Bridge + local downward Amber light
  const gantry = new THREE.Group();
  scannerGroup.add(gantry);
  const armGeo = track(new RoundedBoxGeometry(0.09, 0.44, 0.14, 1, 0.015));
  [-1.08, 1.08].forEach((x) => {
    const arm = new THREE.Mesh(armGeo, bedFrame.material);
    arm.position.set(x, 0.36, 0);
    gantry.add(arm);
  });
  const bridge = makeRounded(2.3, 0.12, 0.22, 0.02, bedFrame.material, true);
  bridge.position.y = 0.56;
  const scanBar = makeRounded(1.94, 0.034, 0.044, 0.008, amberLed);
  scanBar.position.y = 0.485;
  const scanPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(1.92, 0.36)), scanPlaneMat);
  scanPlane.position.y = 0.32;
  const scanLight = new THREE.PointLight(HARDWARE_ACCENTS.amber.num, 3.8, 3.2, 1.5);
  scanLight.position.set(0, 0.42, 0);
  gantry.add(bridge, scanBar, scanPlane, scanLight);

  // ── 2. Proctored Exam Terminal ──
  const terminalGroup = new THREE.Group();
  terminalGroup.position.set(1.35, -0.58, -0.75);
  terminalGroup.rotation.y = -0.28;
  root.add(terminalGroup);

  const standBase = makeRounded(1.15, 0.08, 0.72, 0.018, bedFrame.material, true);
  standBase.position.y = 0.04;
  const standNeck = makeRounded(0.16, 1.05, 0.12, 0.02, brushed.material);
  standNeck.position.set(0, 0.54, -0.14);
  terminalGroup.add(standBase, standNeck);

  const screenHolder = new THREE.Group();
  screenHolder.position.set(0, 1.24, 0);
  screenHolder.rotation.x = -0.06;
  terminalGroup.add(screenHolder);

  screenHolder.add(makeRounded(2.35, 1.38, 0.09, 0.025, bedFrame.material, true));
  const display = makeRounded(2.18, 1.2, 0.02, 0.01, bedSurface.material);
  display.position.z = 0.048;
  screenHolder.add(display);

  // Emerald live attendance progress bar
  const progTrack = makeRounded(1.88, 0.055, 0.012, 0.004, brushed.material);
  progTrack.position.set(0, 0.42, 0.062);
  const progFill = makeRounded(1.42, 0.06, 0.018, 0.005, emeraldLed);
  progFill.position.set(-0.23, 0.42, 0.068);
  screenHolder.add(progTrack, progFill);

  // 6 Colored Student Tiles (Cobalt active, Emerald submitted, Coral alert)
  const tileGeo = track(new RoundedBoxGeometry(0.56, 0.28, 0.016, 1, 0.006));
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const isAlert = r === 1 && c === 2;
      const isDone = r === 0 && c < 2;
      const mat = isAlert ? coralLed : isDone ? emeraldLed : cobaltLed;
      const tile = new THREE.Mesh(tileGeo, mat);
      tile.position.set(-0.62 + c * 0.62, 0.1 - r * 0.36, 0.062);
      screenHolder.add(tile);
    }
  }

  // Conduit linking OMR Bed -> Terminal
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -0.56, -0.25),
    new THREE.Vector3(0.45, -0.62, -0.55),
    new THREE.Vector3(0.95, -0.56, -0.68),
    new THREE.Vector3(1.32, -0.52, -0.78),
  ]);
  root.add(new THREE.Mesh(track(new THREE.TubeGeometry(conduitCurve, isLow ? 16 : 26, 0.032, 8, false)), brushed.material));

  const pulseSphere = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 10, 10)), emeraldLed);
  root.add(pulseSphere);

  let elapsed = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      elapsed += reducedMotion ? 0 : dt;

      const reveal = Math.max(0.45, smoothstep(0.02, 0.24, p));
      setRevealGroup(revealHandles, reveal, activeChapter.accentColor);

      const sweepNorm = clamp((p - 0.1) / 0.5, 0, 1);
      const idle = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.08;
      const gantryZ = -0.95 + clamp(sweepNorm + idle, 0, 1) * 1.9;
      gantry.position.z = gantryZ;
      scanPlaneMat.opacity = 0.14 + Math.sin(elapsed * 3.2) * 0.05;

      shadedBubbles.forEach(({ mesh, zPos, isOverrideDemo }) => {
        if (zPos <= gantryZ + 0.08) {
          mesh.material = isOverrideDemo ? coralLed : emeraldLed;
        } else {
          mesh.material = bubbleOffMat;
        }
      });

      const fillScale = 0.45 + smoothstep(0.42, 0.88, p) * 0.55;
      progFill.scale.x = fillScale;
      progFill.position.x = -0.94 + fillScale * 0.71;

      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.14;
      coralLed.emissiveIntensity = (activeChapter.activeZone === "all" ? 2.4 : 1.7) * pulse;
      amberLed.emissiveIntensity = (activeChapter.activeZone === "bed" || activeChapter.activeZone === "sheet" ? 2.45 : 1.55) * pulse;

      conduitCurve.getPointAt((elapsed * 0.42) % 1, pulseSphere.position);

      return reveal;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
