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
 * View 03 Artifact (/network) — Monochrome-Base Campus Topology Grid with Focus-Only Color.
 * All nodes rest in dark brushed charcoal with ZERO glow on 01 / CAMPUS GRID (activeZone: "none").
 */
export function createNetworkArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const baseMat = createRevealMaterial({ color: 0x131923, metalness: 0.25, roughness: 0.7, yBounds: [-0.8, 1.8] });
  const frameMat = createRevealMaterial({ color: 0x1d2432, metalness: 0.72, roughness: 0.36, yBounds: [-0.8, 1.8] });
  const brushedMat = createRevealMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.28, yBounds: [-0.8, 1.8] });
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
        roughness: 0.24,
        toneMapped: false,
      })
    );

  const applyFocus = (mat: THREE.MeshStandardMaterial, hex: number, h: number) => {
    tmpColor.setHex(hex);
    mat.color.copy(offBase).lerp(tmpColor, h);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * 1.22;
  };

  const cobaltLed = makeLed();
  const amberLed = makeLed();
  const coralLed = makeLed();
  const emeraldLed = makeLed();

  const wireMat = track(new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.2 }));

  const makeRounded = (w: number, h: number, d: number, r: number, mat: THREE.Material, addWire = false) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, r));
    const mesh = new THREE.Mesh(geo, mat);
    if (addWire) {
      mesh.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(geo, 30)), wireMat));
    }
    return mesh;
  };

  const root = new THREE.Group();

  const plinth = makeRounded(4.2, 0.14, 4.0, 0.03, baseMat.material, true);
  plinth.position.y = -0.58;
  root.add(plinth);

  const subGrid = new THREE.GridHelper(3.8, 12, 0x263245, 0x151d2b);
  subGrid.position.y = -0.5;
  track(subGrid.geometry);
  if (Array.isArray(subGrid.material)) subGrid.material.forEach(track);
  else track(subGrid.material);
  root.add(subGrid);

  // Central SSO Core
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, -0.5, 0);
  root.add(coreGroup);

  const coreBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.62, 0.24, 8)), brushedMat.material);
  coreBase.position.y = 0.12;
  const coreColumn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.34, 0.34, 1.38, 8)), frameMat.material);
  coreColumn.position.y = 0.88;
  const coreBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.42, 0.02, 10, 32)), cobaltLed);
  coreBand.rotation.x = Math.PI / 2;
  coreBand.position.y = 1.02;
  const coreRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.012, 8, 36)), brushedMat.material);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 1.48;
  const coreCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.34, 0.18, 8)), cobaltLed);
  coreCap.position.y = 1.66;
  coreGroup.add(coreBase, coreColumn, coreBand, coreRing, coreCap);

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
    arcHeight = 0.42
  ) => {
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    mid.y += arcHeight;
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    const lineMat = track(new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.35 }));
    conduits.push({ curve, led, lineMat, group });
    root.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(22))), lineMat));
  };

  // West Arc: 6 Student Device Nodes
  const kbGeo = track(new RoundedBoxGeometry(0.42, 0.03, 0.3, 1, 0.006));
  const scrGeo = track(new RoundedBoxGeometry(0.4, 0.26, 0.022, 1, 0.005));
  const coreAnchor = new THREE.Vector3(0, 0.52, 0);

  for (let i = 0; i < 6; i++) {
    const angle = Math.PI * 0.62 + (i / 5) * (Math.PI * 0.76);
    const x = Math.cos(angle) * 1.62;
    const z = Math.sin(angle) * 1.52;
    const dev = new THREE.Group();
    dev.position.set(x, -0.42, z);
    dev.lookAt(0, -0.42, 0);
    const kb = new THREE.Mesh(kbGeo, frameMat.material);
    const scr = new THREE.Mesh(scrGeo, brushedMat.material);
    scr.position.set(0, 0.13, -0.14);
    scr.rotation.x = -0.22;
    const glow = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.18, 0.012)), amberLed);
    glow.position.set(0, 0.13, -0.125);
    dev.add(kb, scr, glow);
    root.add(dev);
    registerConduit(new THREE.Vector3(x, -0.28, z), coreAnchor, amberLed, "students", 0.38);
  }

  // North: 2 Faculty Dual-Monitor Consoles
  const deskGeo = track(new RoundedBoxGeometry(0.76, 0.06, 0.42, 1, 0.01));
  const fMonGeo = track(new RoundedBoxGeometry(0.32, 0.22, 0.028, 1, 0.006));
  const fGlowGeo = track(new THREE.BoxGeometry(0.26, 0.15, 0.012));
  [-0.78, 0.78].forEach((x) => {
    const fc = new THREE.Group();
    fc.position.set(x, -0.32, -1.42);
    const desk = new THREE.Mesh(deskGeo, frameMat.material);
    [-0.18, 0.18].forEach((ox) => {
      const m = new THREE.Mesh(fMonGeo, brushedMat.material);
      m.position.set(ox, 0.18, -0.06);
      m.rotation.y = ox < 0 ? 0.12 : -0.12;
      const g = new THREE.Mesh(fGlowGeo, coralLed);
      g.position.set(0, 0, 0.018);
      m.add(g);
      fc.add(m);
    });
    fc.add(desk);
    root.add(fc);
    registerConduit(coreAnchor, new THREE.Vector3(x, -0.15, -1.35), coralLed, "faculty", 0.44);
  });

  // East: 5-Slab A–Z .xlsx Gradebook Stack
  const excelGroup = new THREE.Group();
  excelGroup.position.set(1.58, -0.22, 0.12);
  root.add(excelGroup);
  const slabGeo = track(new RoundedBoxGeometry(0.92, 0.055, 1.18, bevelSegs, 0.01));
  const slabs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const slab = new THREE.Mesh(slabGeo, i >= 3 ? emeraldLed : frameMat.material);
    slab.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(slabGeo, 28)), wireMat));
    slab.position.y = i * 0.16;
    excelGroup.add(slab);
    slabs.push(slab);
  }
  registerConduit(coreAnchor, new THREE.Vector3(1.48, 0.18, 0.12), emeraldLed, "excel", 0.36);

  const pulseGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
  const pulses = conduits.map((c, i) => {
    const mesh = new THREE.Mesh(pulseGeo, c.led);
    root.add(mesh);
    return { mesh, ...c, speed: 0.34 + (i % 3) * 0.08, phase: (i * 0.19) % 1 };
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

      applyFocus(cobaltLed, HARDWARE_ACCENTS.cobalt.num, coreH);
      applyFocus(amberLed, HARDWARE_ACCENTS.amber.num, studentsH);
      applyFocus(coralLed, HARDWARE_ACCENTS.coral.num, facultyH);
      applyFocus(emeraldLed, HARDWARE_ACCENTS.emerald.num, excelH);

      if (!reducedMotion) {
        coreBand.rotation.z += dt * 0.45;
        coreRing.rotation.z -= dt * 0.25;
      }

      const stackExpand = smoothstep(0.6, 0.92, p);
      slabs.forEach((slab, i) => {
        slab.position.y = i * (0.14 + stackExpand * 0.14);
        slab.position.z = stackExpand * (i - 2) * 0.09;
      });

      pulses.forEach((item) => {
        const h = item.group === "students" ? studentsH : item.group === "faculty" ? facultyH : excelH;
        const hex =
          item.group === "students"
            ? HARDWARE_ACCENTS.amber.num
            : item.group === "faculty"
            ? HARDWARE_ACCENTS.coral.num
            : HARDWARE_ACCENTS.emerald.num;
        tmpColor.setHex(hex);
        item.lineMat.color.setHex(0x334155).lerp(tmpColor, h);
        item.lineMat.opacity = 0.22 + h * 0.58;
        item.mesh.visible = h > 0.1;
        item.curve.getPointAt((elapsed * item.speed + item.phase) % 1, item.mesh.position);
      });

      return Math.max(coreH, studentsH, facultyH, excelH);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
