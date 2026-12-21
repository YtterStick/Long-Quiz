import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { QualityTier } from "../exhibitionManifest";
import { createRevealMaterial, setRevealGroup, type RevealMaterialHandle } from "../RevealMaterial";
import type { ExhibitionArtifact } from "./artifactTypes";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * View 02 Artifact — Optical OMR Bubble-Sheet Scanner Rig + Proctored Exam Terminal
 * - Left: Chamfered anodized scanner bed, 4 fiducial pillars, 4x10 3D bubble matrix
 *   that illuminates as the motorized overhead Cobalt laser gantry sweeps past.
 * - Right: Elevated ultrawide proctored exam console with live attendance bar,
 *   student status tiles, and lock shield wireframe linked via braided data conduit.
 */
export function createSystemArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const bedFrame = createRevealMaterial({ color: 0x1a202c, metalness: 0.78, roughness: 0.34, yBounds: [-1.0, 1.8] });
  const bedSurface = createRevealMaterial({ color: 0x111621, metalness: 0.16, roughness: 0.76, yBounds: [-1.0, 1.8] });
  const brushed = createRevealMaterial({ color: 0x475569, metalness: 0.88, roughness: 0.28, yBounds: [-1.0, 1.8] });
  const sheetMat = createRevealMaterial({ color: 0x1e293b, metalness: 0.12, roughness: 0.84, yBounds: [-0.8, 0.4] });
  const accentMat = createRevealMaterial({
    color: 0x16315e,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 1.55,
    roughness: 0.2,
    metalness: 0.1,
    toneMapped: false,
    yBounds: [-1.0, 1.8],
  });
  const revealHandles: RevealMaterialHandle[] = [bedFrame, bedSurface, brushed, sheetMat, accentMat];
  revealHandles.forEach((h) => track(h.material));

  const wireMat = track(new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.22 }));
  const cobaltWireMat = track(new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.75 }));
  const bubbleOffMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.2 }));
  const bubbleOnMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 1.45,
      roughness: 0.25,
      toneMapped: false,
    })
  );
  const scanPlaneMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.16,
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

  // ── 1. Optical OMR Scanner Rig (Left-Front) ──
  const scannerGroup = new THREE.Group();
  scannerGroup.position.set(-1.05, -0.58, 0.35);
  root.add(scannerGroup);

  const bed = makeRounded(2.4, 0.18, 3.1, 0.03, bedFrame.material, true);
  scannerGroup.add(bed);

  const platen = makeRounded(2.12, 0.04, 2.82, 0.012, bedSurface.material);
  platen.position.y = 0.095;
  scannerGroup.add(platen);

  // Side Guide Rails for Motorized Gantry
  const railGeo = track(new RoundedBoxGeometry(0.06, 0.08, 2.75, 1, 0.012));
  [-1.08, 1.08].forEach((x) => {
    const rail = new THREE.Mesh(railGeo, brushed.material);
    rail.position.set(x, 0.14, 0);
    scannerGroup.add(rail);
  });

  // 4 Corner Fiducial Alignment Pillars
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

  // OMR Bubble Sheet Plate + 4 Registration Squares + 4x10 3D Bubble Matrix
  const sheet = makeRounded(1.75, 0.024, 2.42, 0.008, sheetMat.material, true);
  sheet.position.y = 0.132;
  scannerGroup.add(sheet);

  const fidGeo = track(new THREE.BoxGeometry(0.11, 0.012, 0.11));
  [
    [-0.72, 0.15, -1.04],
    [0.72, 0.15, -1.04],
    [-0.72, 0.15, 1.04],
    [0.72, 0.15, 1.04],
  ].forEach(([x, y, z]) => {
    const fid = new THREE.Mesh(fidGeo, accentMat.material);
    fid.position.set(x, y, z);
    scannerGroup.add(fid);
  });

  // Header Student ID mini-grid lines
  for (let i = 0; i < 6; i++) {
    const idBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.01, 0.08)), brushed.material);
    idBar.position.set(-0.48 + i * 0.19, 0.15, -0.82);
    scannerGroup.add(idBar);
  }

  // 4x10 bubble matrix with deterministic sample answer pattern (zero real data)
  const bubbleGeo = track(new THREE.CylinderGeometry(0.056, 0.056, 0.014, isLow ? 10 : 18));
  const bubblePattern = [1, 2, 0, 3, 2, 1, 3, 0, 2, 1];
  const shadedBubbles: Array<{ mesh: THREE.Mesh; zPos: number }> = [];

  for (let row = 0; row < 10; row++) {
    const zPos = -0.52 + row * 0.17;
    const keyCol = bubblePattern[row];
    for (let col = 0; col < 4; col++) {
      const xPos = -0.45 + col * 0.3;
      const isShaded = col === keyCol;
      const disc = new THREE.Mesh(bubbleGeo, isShaded ? bubbleOffMat : bubbleOffMat);
      disc.position.set(xPos, 0.15, zPos);
      scannerGroup.add(disc);
      if (isShaded) {
        shadedBubbles.push({ mesh: disc, zPos });
      }
    }
  }

  // Motorized Overhead Optical Gantry Bridge + Sweeping Cobalt Scan Bar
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
  gantry.add(bridge);

  const scanBar = makeRounded(1.94, 0.028, 0.036, 0.008, accentMat.material);
  scanBar.position.y = 0.485;
  gantry.add(scanBar);

  const scanPlaneGeo = track(new THREE.PlaneGeometry(1.9, 0.35));
  const scanPlane = new THREE.Mesh(scanPlaneGeo, scanPlaneMat);
  scanPlane.position.y = 0.32;
  gantry.add(scanPlane);

  // ── 2. Proctored Exam Terminal (Right-Rear Elevated) ──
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

  const bezel = makeRounded(2.35, 1.38, 0.09, 0.025, bedFrame.material, true);
  const display = makeRounded(2.18, 1.2, 0.02, 0.01, bedSurface.material);
  display.position.z = 0.048;
  screenHolder.add(bezel, display);

  // Live Attendance Progress Bar + 6 Student Status Tiles
  const progTrack = makeRounded(1.88, 0.05, 0.012, 0.004, brushed.material);
  progTrack.position.set(0, 0.42, 0.062);
  const progFill = makeRounded(1.42, 0.052, 0.016, 0.004, accentMat.material);
  progFill.position.set(-0.23, 0.42, 0.066);
  screenHolder.add(progTrack, progFill);

  const tileGeo = track(new RoundedBoxGeometry(0.56, 0.28, 0.015, 1, 0.006));
  const tiles: THREE.Mesh[] = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const isAlert = r === 1 && c === 2;
      const tile = new THREE.Mesh(tileGeo, isAlert ? accentMat.material : sheetMat.material);
      tile.position.set(-0.62 + c * 0.62, 0.1 - r * 0.36, 0.062);
      tile.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(tileGeo, 25)), isAlert ? cobaltWireMat : wireMat));
      screenHolder.add(tile);
      tiles.push(tile);
    }
  }

  // Braided Data Conduit linking OMR Bed -> Exam Terminal
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -0.56, -0.25),
    new THREE.Vector3(0.45, -0.62, -0.55),
    new THREE.Vector3(0.95, -0.56, -0.68),
    new THREE.Vector3(1.32, -0.52, -0.78),
  ]);
  const conduitMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(conduitCurve, isLow ? 16 : 26, 0.032, 8, false)),
    brushed.material
  );
  root.add(conduitMesh);

  const pulseSphere = new THREE.Mesh(track(new THREE.SphereGeometry(0.04, 10, 10)), accentMat.material);
  root.add(pulseSphere);

  let elapsed = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion) => {
      const p = clamp(progress, 0, 1);
      elapsed += reducedMotion ? 0 : dt;

      const reveal = smoothstep(0.02, 0.24, p);
      setRevealGroup(revealHandles, reveal);
      wireMat.opacity = 0.22 + (1 - reveal) * 0.14;

      // Motorized gantry sweeps across the OMR sheet with progress + subtle oscillation
      const sweepNorm = clamp((p - 0.12) / 0.52, 0, 1);
      const idle = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.08;
      const gantryZ = -0.95 + clamp(sweepNorm + idle, 0, 1) * 1.9;
      gantry.position.z = gantryZ;
      scanPlaneMat.opacity = 0.1 + Math.sin(elapsed * 3.0) * 0.04;

      // Illuminate shaded 3D bubbles behind the passing scan bar
      shadedBubbles.forEach(({ mesh, zPos }) => {
        mesh.material = zPos <= gantryZ + 0.08 ? bubbleOnMat : bubbleOffMat;
      });

      // Live attendance fill grows gently as scroll enters terminal chapters
      const fillScale = 0.45 + smoothstep(0.45, 0.9, p) * 0.55;
      progFill.scale.x = fillScale;
      progFill.position.x = -0.94 + fillScale * 0.71;

      // Data pulse moving from OMR bed to Proctored Terminal
      const t = (elapsed * 0.42) % 1;
      conduitCurve.getPointAt(t, pulseSphere.position);

      return reveal;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
