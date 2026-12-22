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
 * View 01 Artifact (/network) — Campus Topology Grid converging into a Central Core PC Tower.
 * - Outer Student & Faculty nodes route live satin packets INWARD into the middle PC tower.
 * - East conduit routes processed results OUTWARD from the tower into the A–Z .xlsx stack.
 * - Zero neon glow on 01 / CAMPUS GRID (activeZone: "none"); satin 0.66 highlight on active focus.
 */
export function createNetworkArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const baseMat = createRevealMaterial({ color: 0x15181e, metalness: 0.15, roughness: 0.75, yBounds: [-0.8, 1.8] });
  const frameMat = createRevealMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32, yBounds: [-0.8, 1.8] });
  const brushedMat = createRevealMaterial({ color: 0x3c4350, metalness: 0.85, roughness: 0.25, yBounds: [-0.8, 1.8] });
  const revealHandles: RevealMaterialHandle[] = [baseMat, frameMat, brushedMat];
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
        roughness: 0.28,
        toneMapped: false,
      })
    );

  const applyFocus = (mat: THREE.MeshStandardMaterial, hex: number, h: number) => {
    tmpColor.setHex(hex);
    mat.color.copy(offBase).lerp(tmpColor, h);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * 0.92;
  };
  const applyBodyTint = (mat: THREE.MeshStandardMaterial, hex: number, h: number, strength = 0.24) => {
    tmpColor.setHex(hex);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * strength;
  };

  // Dedicated body materials per unit so ONLY the focused unit tints with color
  const towerFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32 }));
  const towerBrushedMat = track(new THREE.MeshStandardMaterial({ color: 0x3c4350, metalness: 0.85, roughness: 0.25 }));
  const studentBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.7, roughness: 0.36 }));
  const facultyBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.7, roughness: 0.36 }));
  const excelSlabMat = track(new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.72, roughness: 0.34 }));

  const cobaltLed = makeLed();
  const amberLed = makeLed();
  const coralLed = makeLed();
  const emeraldLed = makeLed();

  const makeRounded = (w: number, h: number, d: number, r: number, mat: THREE.Material) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, r));
    return new THREE.Mesh(geo, mat);
  };

  const root = new THREE.Group();

  const plinth = makeRounded(4.6, 0.14, 4.2, 0.03, baseMat.material);
  plinth.position.y = -0.58;
  root.add(plinth);

  const subGrid = new THREE.GridHelper(4.1, 14, 0x263245, 0x151d2b);
  subGrid.position.y = -0.5;
  track(subGrid.geometry);
  if (Array.isArray(subGrid.material)) subGrid.material.forEach(track);
  else track(subGrid.material);
  root.add(subGrid);

  // Central Core Workstation / Server Tower
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0, -0.5, 0);
  root.add(towerGroup);

  const towerBase = makeRounded(1.06, 0.1, 1.58, 0.02, towerBrushedMat);
  towerBase.position.y = 0.05;
  const towerTop = makeRounded(1.06, 0.09, 1.58, 0.02, towerBrushedMat);
  towerTop.position.y = 1.72;
  const towerBack = makeRounded(0.08, 1.62, 1.48, 0.015, towerFrameMat);
  towerBack.position.set(-0.46, 0.88, 0);
  const towerFront = makeRounded(0.96, 1.62, 0.06, 0.015, towerFrameMat);
  towerFront.position.set(0, 0.88, 0.72);
  const towerRear = makeRounded(0.96, 1.62, 0.06, 0.015, towerFrameMat);
  towerRear.position.set(0, 0.88, -0.72);
  const psuFloor = makeRounded(0.92, 0.34, 1.38, 0.018, towerFrameMat);
  psuFloor.position.set(0, 0.27, 0);
  towerGroup.add(towerBase, towerTop, towerBack, towerFront, towerRear, psuFloor);

  // Internal server blade / motherboard core planes & routing prism
  const bladeGeo = track(new RoundedBoxGeometry(0.62, 0.05, 0.98, 1, 0.01));
  [0.64, 0.9, 1.16].forEach((by, i) => {
    const blade = new THREE.Mesh(bladeGeo, i === 1 ? towerBrushedMat : towerFrameMat);
    blade.position.set(-0.06, by, 0);
    towerGroup.add(blade);
  });

  const coreBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.014, 10, 32)), cobaltLed);
  coreBand.rotation.x = Math.PI / 2;
  coreBand.position.y = 0.88;
  const coreRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.46, 0.01, 8, 36)), brushedMat.material);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 1.48;
  const frontStrip = makeRounded(0.022, 1.12, 0.022, 0.005, cobaltLed);
  frontStrip.position.set(0.42, 0.96, 0.755);
  towerGroup.add(coreBand, coreRing, frontStrip);

  const conduits: Array<{
    curve: THREE.CatmullRomCurve3;
    led: THREE.MeshStandardMaterial;
    lineMat: THREE.LineBasicMaterial;
    group: "students" | "faculty" | "excel";
  }> = [];

  const registerConduit = (
    from: THREE.Vector3,
    to: THREE.Vector3,
    led: THREE.MeshStandardMaterial,
    group: "students" | "faculty" | "excel",
    arcHeight = 0.36
  ) => {
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    mid.y += arcHeight;
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    const lineMat = track(new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.32 }));
    conduits.push({ curve, led, lineMat, group });
    root.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24))), lineMat));
  };

  // West Arc: 6 Student Device Nodes -> converge INWARD into the middle PC tower
  const kbGeo = track(new RoundedBoxGeometry(0.42, 0.03, 0.3, 1, 0.006));
  const scrGeo = track(new RoundedBoxGeometry(0.4, 0.26, 0.022, 1, 0.005));
  const coreAnchor = new THREE.Vector3(0, 0.38, 0);

  for (let i = 0; i < 6; i++) {
    const angle = Math.PI * 0.62 + (i / 5) * (Math.PI * 0.76);
    const x = Math.cos(angle) * 1.72;
    const z = Math.sin(angle) * 1.6;
    const dev = new THREE.Group();
    dev.position.set(x, -0.42, z);
    dev.lookAt(0, -0.42, 0);
    const kb = new THREE.Mesh(kbGeo, studentBodyMat);
    const scr = new THREE.Mesh(scrGeo, studentBodyMat);
    scr.position.set(0, 0.13, -0.14);
    scr.rotation.x = -0.22;
    const glow = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.18, 0.012)), amberLed);
    glow.position.set(0, 0.13, -0.125);
    dev.add(kb, scr, glow);
    root.add(dev);
    registerConduit(new THREE.Vector3(x, -0.28, z), coreAnchor, amberLed, "students", 0.36);
  }

  // North: 2 Faculty Dual-Monitor Consoles -> converge INWARD into the middle PC tower
  const deskGeo = track(new RoundedBoxGeometry(0.76, 0.06, 0.42, 1, 0.01));
  const fMonGeo = track(new RoundedBoxGeometry(0.32, 0.22, 0.028, 1, 0.006));
  const fGlowGeo = track(new THREE.BoxGeometry(0.26, 0.15, 0.012));
  [-0.86, 0.86].forEach((x) => {
    const fc = new THREE.Group();
    fc.position.set(x, -0.32, -1.48);
    const desk = new THREE.Mesh(deskGeo, facultyBodyMat);
    [-0.18, 0.18].forEach((ox) => {
      const m = new THREE.Mesh(fMonGeo, facultyBodyMat);
      m.position.set(ox, 0.18, -0.06);
      m.rotation.y = ox < 0 ? 0.12 : -0.12;
      const g = new THREE.Mesh(fGlowGeo, coralLed);
      g.position.set(0, 0, 0.018);
      m.add(g);
      fc.add(m);
    });
    fc.add(desk);
    root.add(fc);
    registerConduit(new THREE.Vector3(x, -0.15, -1.35), coreAnchor, coralLed, "faculty", 0.42);
  });

  // East: 5-Slab A–Z .xlsx Gradebook Stack <- receives routed exports from middle PC tower
  const excelGroup = new THREE.Group();
  excelGroup.position.set(1.72, -0.22, 0.12);
  root.add(excelGroup);
  const slabGeo = track(new RoundedBoxGeometry(0.92, 0.055, 1.18, bevelSegs, 0.01));
  const slabs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const slab = new THREE.Mesh(slabGeo, i >= 3 ? emeraldLed : excelSlabMat);
    slab.position.y = i * 0.16;
    excelGroup.add(slab);
    slabs.push(slab);
  }
  registerConduit(coreAnchor, new THREE.Vector3(1.58, 0.18, 0.12), emeraldLed, "excel", 0.36);

  const pulseGeo = track(new THREE.SphereGeometry(0.032, 8, 8));
  const pulses = conduits.map((c, i) => {
    const mesh = new THREE.Mesh(pulseGeo, c.led);
    root.add(mesh);
    return { mesh, ...c, speed: 0.36 + (i % 3) * 0.08, phase: (i * 0.19) % 1 };
  });

  let elapsed = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      elapsed += reducedMotion ? 0 : dt;
      const reveal = Math.max(0.92, smoothstep(0.02, 0.2, p));
      setRevealGroup(revealHandles, reveal, activeChapter.accentColor);

      const coreH = computeZoneHighlight("network", p, ["core"]);
      const studentsH = computeZoneHighlight("network", p, ["students"]);
      const facultyH = computeZoneHighlight("network", p, ["faculty"]);
      const excelH = computeZoneHighlight("network", p, ["excel"]);

      // Keep student/faculty inbound streams subtly active during core fly-in too
      const studEff = Math.max(studentsH, coreH * 0.72);
      const facEff = Math.max(facultyH, coreH * 0.65);
      applyFocus(cobaltLed, HARDWARE_ACCENTS.cobalt.num, coreH);
      applyFocus(amberLed, HARDWARE_ACCENTS.amber.num, studEff);
      applyFocus(coralLed, HARDWARE_ACCENTS.coral.num, facEff);
      applyFocus(emeraldLed, HARDWARE_ACCENTS.emerald.num, excelH);

      // Tint the actual 3D body of each focused unit (monochrome 0 when unfocused)
      applyBodyTint(towerFrameMat, HARDWARE_ACCENTS.cobalt.num, coreH, 0.22);
      applyBodyTint(towerBrushedMat, HARDWARE_ACCENTS.cobalt.num, coreH, 0.26);
      applyBodyTint(studentBodyMat, HARDWARE_ACCENTS.amber.num, studEff, 0.24);
      applyBodyTint(facultyBodyMat, HARDWARE_ACCENTS.coral.num, facEff, 0.24);
      applyBodyTint(excelSlabMat, HARDWARE_ACCENTS.emerald.num, excelH, 0.26);

      if (!reducedMotion) {
        coreBand.rotation.z += dt * 0.42;
        coreRing.rotation.z -= dt * 0.22;
      }

      const stackExpand = smoothstep(0.6, 0.92, p);
      slabs.forEach((slab, i) => {
        slab.position.y = i * (0.14 + stackExpand * 0.14);
        slab.position.z = stackExpand * (i - 2) * 0.09;
      });

      pulses.forEach((item) => {
        const h =
          item.group === "students"
            ? Math.max(studentsH, coreH * 0.72)
            : item.group === "faculty"
            ? Math.max(facultyH, coreH * 0.65)
            : excelH;
        const hex =
          item.group === "students"
            ? HARDWARE_ACCENTS.amber.num
            : item.group === "faculty"
            ? HARDWARE_ACCENTS.coral.num
            : HARDWARE_ACCENTS.emerald.num;
        tmpColor.setHex(hex);
        item.lineMat.color.setHex(0x334155).lerp(tmpColor, h);
        item.lineMat.opacity = 0.2 + h * 0.5;
        item.mesh.visible = h > 0.08;
        item.curve.getPointAt((elapsed * item.speed + item.phase) % 1, item.mesh.position);
      });

      return Math.max(coreH, studentsH, facultyH, excelH);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
