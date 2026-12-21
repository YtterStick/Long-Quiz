import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  HARDWARE_ACCENTS,
  computeChapterStoryProgress,
  computeZoneHighlight,
  type QualityTier,
} from "../exhibitionManifest";
import { createRevealMaterial, setRevealGroup, type RevealMaterialHandle } from "../RevealMaterial";
import type { ExhibitionArtifact } from "./artifactTypes";
import { createMonitorCanvas, type MonitorScreenMode } from "./createMonitorCanvas";
import { createOmrScannerUnit } from "./createOmrScannerUnit";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * View 02 Artifact (/system) — Dark Matte-Glass OMR Scanner Rig + Story-Driven Exam Terminal.
 * - Replaces blown-out white sheet with shared dark matte-glass OMR scanner & 4 fiducial anchors.
 * - Replaces 6 flat pastel monitor rectangles with sharp dark-mode CanvasTexture story frames:
 *     01–02: OMR optical sweep & fiducial lock
 *     03:    Live faculty proctor lobby console
 *     04:    Focus Guard story (Live Exam -> ALT+TAB -> FOCUS EXIT DETECTED lock)
 */
export function createSystemArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const bedFrame = createRevealMaterial({ color: 0x1d2432, metalness: 0.72, roughness: 0.36, yBounds: [-1.0, 1.8] });
  const brushed = createRevealMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.28, yBounds: [-1.0, 1.8] });
  const revealHandles: RevealMaterialHandle[] = [bedFrame, brushed];
  revealHandles.forEach((h) => track(h.material));

  const wireMat = track(new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.22 }));
  const offColor = new THREE.Color(0x1a2230);
  const blackColor = new THREE.Color(0x000000);
  const tmpColor = new THREE.Color();

  const pulseLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.25,
      toneMapped: false,
    })
  );
  const monChinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.25,
      toneMapped: false,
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

  // ── 1. Dark Matte-Glass Optical OMR Scanner Rig ──
  const scannerUnit = createOmrScannerUnit(quality, 1.0);
  scannerUnit.group.position.set(-1.05, -0.58, 0.35);
  root.add(scannerUnit.group);

  // ── 2. Proctored Exam Terminal with Sharp Dark-Mode CanvasTexture ──
  const monitorCanvas = createMonitorCanvas(quality);
  const terminalGroup = new THREE.Group();
  terminalGroup.position.set(1.35, -0.58, -0.75);
  terminalGroup.rotation.y = -0.24;
  root.add(terminalGroup);

  const standBase = makeRounded(1.15, 0.08, 0.72, 0.018, bedFrame.material, true);
  standBase.position.y = 0.04;
  const standNeck = makeRounded(0.15, 1.05, 0.11, 0.02, brushed.material);
  standNeck.position.set(0, 0.54, -0.14);
  terminalGroup.add(standBase, standNeck);

  const screenHolder = new THREE.Group();
  screenHolder.position.set(0, 1.24, 0);
  screenHolder.rotation.x = -0.04;
  terminalGroup.add(screenHolder);

  screenHolder.add(makeRounded(2.38, 1.4, 0.09, 0.024, bedFrame.material, true));
  const display = new THREE.Mesh(track(new THREE.PlaneGeometry(2.24, 1.26)), monitorCanvas.material);
  display.position.z = 0.048;
  const chinLed = makeRounded(1.62, 0.012, 0.016, 0.003, monChinMat);
  chinLed.position.set(0, -0.665, 0.048);
  screenHolder.add(display, chinLed);

  // Conduit linking OMR Bed -> Terminal
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -0.56, -0.25),
    new THREE.Vector3(0.45, -0.62, -0.55),
    new THREE.Vector3(0.95, -0.56, -0.68),
    new THREE.Vector3(1.32, -0.52, -0.78),
  ]);
  root.add(new THREE.Mesh(track(new THREE.TubeGeometry(conduitCurve, isLow ? 16 : 26, 0.028, 8, false)), brushed.material));

  const pulseSphere = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 10, 10)), pulseLedMat);
  root.add(pulseSphere);

  let elapsed = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      elapsed += reducedMotion ? 0 : dt;

      const reveal = Math.max(0.85, smoothstep(0.02, 0.2, p));
      setRevealGroup(revealHandles, reveal, activeChapter.accentColor);
      setRevealGroup(scannerUnit.revealHandles, reveal, activeChapter.accentColor);

      const scanH = computeZoneHighlight("system", p, ["bed", "sheet"]);
      const termH = computeZoneHighlight("system", p, ["terminal", "monitor-guard"]);
      const storyP = computeChapterStoryProgress(p, activeChapter);

      // Optical sweep scrubs cleanly across steps 01–02
      const scanProg =
        activeChapter.activeZone === "bed"
          ? 0.06 + storyP * 0.28
          : activeChapter.activeZone === "sheet"
          ? 0.28 + storyP * 0.72
          : 0.95;

      scannerUnit.update(
        scanProg,
        scanH,
        0,
        activeChapter.activeZone === "sheet" ? HARDWARE_ACCENTS.emerald.num : HARDWARE_ACCENTS.amber.num,
        reducedMotion,
        dt
      );

      // Story-driven 3D Monitor UI
      let mode: MonitorScreenMode = "omr";
      let monAccent: number = HARDWARE_ACCENTS.amber.num;
      if (activeChapter.activeZone === "terminal") {
        mode = "lobby";
        monAccent = HARDWARE_ACCENTS.cobalt.num;
      } else if (activeChapter.activeZone === "monitor-guard") {
        mode = "focus-guard";
        monAccent =
          storyP >= 0.62
            ? HARDWARE_ACCENTS.coral.num
            : storyP >= 0.32
            ? HARDWARE_ACCENTS.amber.num
            : HARDWARE_ACCENTS.emerald.num;
      }
      monitorCanvas.update(mode, mode === "omr" ? scanProg : storyP, false);

      tmpColor.setHex(monAccent);
      monChinMat.color.copy(offColor).lerp(tmpColor, termH);
      monChinMat.emissive.copy(blackColor).lerp(tmpColor, termH);
      monChinMat.emissiveIntensity = termH * 1.05;

      const conduitH = Math.max(scanH * 0.6, termH);
      tmpColor.setHex(activeChapter.accentColor);
      pulseLedMat.color.copy(offColor).lerp(tmpColor, conduitH);
      pulseLedMat.emissive.copy(blackColor).lerp(tmpColor, conduitH);
      pulseLedMat.emissiveIntensity = conduitH * 1.05;
      pulseSphere.visible = conduitH > 0.1;
      conduitCurve.getPointAt((elapsed * 0.42) % 1, pulseSphere.position);

      return reveal;
    },
    dispose: () => {
      scannerUnit.dispose();
      monitorCanvas.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
