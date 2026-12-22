import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  HARDWARE_ACCENTS,
  computeZoneHighlight,
  type QualityTier,
} from "../exhibitionManifest";
import { createRevealMaterial, setRevealGroup, type RevealMaterialHandle } from "../RevealMaterial";
import type { ExhibitionArtifact } from "./artifactTypes";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * View 04 Artifact (/about) — Monochrome-Base Orthographic Blueprint Plate.
 * Concentric rings rest dark charcoal at idle and illuminate individually per active chapter.
 */
export function createBlueprintArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const plateMat = createRevealMaterial({ color: 0x15181e, metalness: 0.15, roughness: 0.75, yBounds: [-0.8, 1.4] });
  const clampMat = createRevealMaterial({ color: 0x3c4350, metalness: 0.85, roughness: 0.25, yBounds: [-0.8, 1.4] });
  const revealHandles: RevealMaterialHandle[] = [plateMat, clampMat];
  revealHandles.forEach((h) => track(h.material));

  const offBase = new THREE.Color(0x1a2230);
  const blackColor = new THREE.Color(0x000000);
  const tmpColor = new THREE.Color();

  const makeLed = () =>
    track(
      new THREE.MeshStandardMaterial({
        color: 0x1a2230,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        roughness: 0.24,
        toneMapped: false,
      })
    );

  const applyFocus = (mat: THREE.MeshStandardMaterial, hex: number, h: number) => {
    tmpColor.setHex(hex);
    mat.color.copy(offBase).lerp(tmpColor, h);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * 0.92;
  };

  const cobaltLed = makeLed();
  const emeraldLed = makeLed();
  const amberLed = makeLed();

  const wireMat = track(new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.5 }));
  const cobaltLineMat = track(new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.48 }));

  const root = new THREE.Group();
  const monolith = new THREE.Group();
  monolith.rotation.x = 0.08;
  monolith.position.y = -0.18;
  root.add(monolith);

  const plateGeo = track(new RoundedBoxGeometry(3.6, 0.08, 2.5, bevelSegs, 0.02));
  const plate = new THREE.Mesh(plateGeo, plateMat.material);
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

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      const reveal = Math.max(0.92, smoothstep(0.02, 0.2, p));
      setRevealGroup(revealHandles, reveal, activeChapter.accentColor);

      const outerH = computeZoneHighlight("purpose", p, ["outer", "all"]);
      const middleH = computeZoneHighlight("purpose", p, ["middle", "all"]);
      const coreH = computeZoneHighlight("purpose", p, ["core", "all"]);

      applyFocus(cobaltLed, HARDWARE_ACCENTS.cobalt.num, outerH);
      applyFocus(emeraldLed, HARDWARE_ACCENTS.emerald.num, middleH);
      applyFocus(amberLed, HARDWARE_ACCENTS.amber.num, coreH);

      // Subtle focus-only color tint on the blueprint plate & clamps
      tmpColor.setHex(activeChapter.accentColor);
      const anyH = Math.max(outerH, middleH, coreH);
      plateMat.material.emissive.copy(blackColor).lerp(tmpColor, anyH);
      plateMat.material.emissiveIntensity = anyH * 0.14;
      clampMat.material.emissive.copy(blackColor).lerp(tmpColor, anyH);
      clampMat.material.emissiveIntensity = anyH * 0.24;

      tmpColor.setHex(HARDWARE_ACCENTS.cobalt.num);
      cobaltLineMat.color.setHex(0x334155).lerp(tmpColor, outerH);
      cobaltLineMat.opacity = 0.32 + outerH * 0.55;

      const lift = smoothstep(0.12, 0.85, p);
      layerA.position.y = 0.18 + lift * 0.24;
      compassGroup.position.y = 0.38 + lift * 0.42;

      if (!reducedMotion) {
        compassGroup.rotation.y += dt * 0.38;
        layerA.rotation.y -= dt * 0.12;
      }

      return Math.max(outerH, middleH, coreH);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
