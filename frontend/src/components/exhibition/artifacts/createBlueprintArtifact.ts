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
 * View 04 Artifact — Orthographic Blueprint Drafting Plate
 * Lifted architectural blueprint slate with bright titanium clamps and semantic rings:
 *   - Outer ring:  Cobalt  (#3B82F6 — Purpose & Origin)
 *   - Middle ring: Emerald (#10B981 — Anti-Tamper Security)
 *   - Inner core:  Amber   (#F59E0B — Compatibility & Adaptive LOD)
 */
export function createBlueprintArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const plateMat = createRevealMaterial({ color: 0x1b263b, metalness: 0.24, roughness: 0.68, yBounds: [-0.8, 1.4] });
  const clampMat = createRevealMaterial({ color: 0x8395ae, metalness: 0.85, roughness: 0.26, yBounds: [-0.8, 1.4] });
  const revealHandles: RevealMaterialHandle[] = [plateMat, clampMat];
  revealHandles.forEach((h) => track(h.material));

  const makeLed = (hex: number) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 1.75,
        roughness: 0.2,
        toneMapped: false,
      })
    );

  const cobaltLed = makeLed(HARDWARE_ACCENTS.cobalt.num);
  const emeraldLed = makeLed(HARDWARE_ACCENTS.emerald.num);
  const amberLed = makeLed(HARDWARE_ACCENTS.amber.num);

  const wireMat = track(new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.34 }));
  const cobaltLineMat = track(new THREE.LineBasicMaterial({ color: HARDWARE_ACCENTS.cobalt.num, transparent: true, opacity: 0.85 }));

  const root = new THREE.Group();
  const monolith = new THREE.Group();
  monolith.rotation.x = 0.08;
  monolith.position.y = -0.18;
  root.add(monolith);

  const plateGeo = track(new RoundedBoxGeometry(3.6, 0.08, 2.5, bevelSegs, 0.02));
  const plate = new THREE.Mesh(plateGeo, plateMat.material);
  plate.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(plateGeo, 30)), wireMat));
  monolith.add(plate);

  const cornerGeo = track(new RoundedBoxGeometry(0.28, 0.14, 0.28, 1, 0.015));
  [
    [-1.72, 0.02, -1.16],
    [1.72, 0.02, -1.16],
    [-1.72, 0.02, 1.16],
    [1.72, 0.02, 1.16],
  ].forEach(([x, y, z]) => {
    const c = new THREE.Mesh(cornerGeo, clampMat.material);
    c.position.set(x, y, z);
    monolith.add(c);
  });

  monolith.add(
    new THREE.LineSegments(
      track(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-1.58, 0.052, 0),
          new THREE.Vector3(1.58, 0.052, 0),
          new THREE.Vector3(0, 0.052, -1.04),
          new THREE.Vector3(0, 0.052, 1.04),
        ])
      ),
      wireMat
    )
  );

  const tickPts: THREE.Vector3[] = [];
  for (let i = -14; i <= 14; i++) {
    const x = i * 0.1;
    const len = i % 5 === 0 ? 0.11 : 0.055;
    tickPts.push(new THREE.Vector3(x, 0.052, 1.08), new THREE.Vector3(x, 0.052, 1.08 - len));
    tickPts.push(new THREE.Vector3(x, 0.052, -1.08), new THREE.Vector3(x, 0.052, -1.08 + len));
  }
  monolith.add(new THREE.LineSegments(track(new THREE.BufferGeometry().setFromPoints(tickPts)), wireMat));

  // Color-coded concentric schematic rings
  const layerA = new THREE.Group();
  layerA.position.y = 0.24;
  monolith.add(layerA);
  [
    { r: 1.0, mat: cobaltLed },
    { r: 0.72, mat: emeraldLed },
    { r: 0.42, mat: amberLed },
  ].forEach(({ r, mat }) => {
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.015, 8, isLow ? 28 : 48)), mat);
    ring.rotation.x = Math.PI / 2;
    layerA.add(ring);
  });

  const compassGroup = new THREE.Group();
  compassGroup.position.y = 0.56;
  monolith.add(compassGroup);
  const isoCube = new THREE.LineSegments(
    track(new THREE.EdgesGeometry(track(new THREE.BoxGeometry(0.68, 0.68, 0.68)))),
    cobaltLineMat
  );
  isoCube.rotation.set(0.6, 0.78, 0);
  const innerCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.18, 0)), amberLed);
  compassGroup.add(isoCube, innerCore);

  const nodeGeo = track(new THREE.CylinderGeometry(0.09, 0.09, 0.045, 16));
  const cornerMats = [cobaltLed, emeraldLed, amberLed, cobaltLed];
  [
    [-1.12, 0.08, -0.68],
    [1.12, 0.08, -0.68],
    [-1.12, 0.08, 0.68],
    [1.12, 0.08, 0.68],
  ].forEach(([x, y, z], i) => {
    const n = new THREE.Mesh(nodeGeo, cornerMats[i]);
    n.position.set(x, y, z);
    monolith.add(n);
  });

  let elapsed = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      elapsed += reducedMotion ? 0 : dt;
      const reveal = Math.max(0.55, smoothstep(0.02, 0.24, p));
      setRevealGroup(revealHandles, reveal, activeChapter.accentColor);

      const zone = activeChapter.activeZone;
      const pulse = 1 + Math.sin(elapsed * 2.6) * 0.12;
      cobaltLed.emissiveIntensity = (zone === "outer" || zone === "all" ? 2.35 : 1.05) * pulse;
      emeraldLed.emissiveIntensity = (zone === "middle" || zone === "all" ? 2.35 : 1.05) * pulse;
      amberLed.emissiveIntensity = (zone === "core" || zone === "all" ? 2.35 : 1.05) * pulse;

      const lift = smoothstep(0.12, 0.85, p);
      layerA.position.y = 0.18 + lift * 0.24;
      compassGroup.position.y = 0.38 + lift * 0.42;

      if (!reducedMotion) {
        compassGroup.rotation.y += dt * 0.45;
        layerA.rotation.y -= dt * 0.14;
      }

      return reveal;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
