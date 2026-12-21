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
 * View 03 Artifact — Color-Coded Architectural 3D Campus Topology Grid
 *   - Center: Cobalt (#3B82F6) Microsoft 365 Entra ID SSO Core Prism
 *   - West Arc: 6 Amber (#F59E0B) Student Device Laptop Nodes & Study Circle pulses
 *   - North: 2 Coral (#EF4444) Faculty Dual-Monitor Consoles
 *   - East: 5-Slab Emerald (#10B981) A–Z .xlsx Gradebook Stack
 */
export function createNetworkArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const baseMat = createRevealMaterial({ color: 0x1c2536, metalness: 0.25, roughness: 0.68, yBounds: [-0.8, 1.8] });
  const frameMat = createRevealMaterial({ color: 0x2c374b, metalness: 0.72, roughness: 0.34, yBounds: [-0.8, 1.8] });
  const brushedMat = createRevealMaterial({ color: 0x8395ae, metalness: 0.85, roughness: 0.25, yBounds: [-0.8, 1.8] });
  const revealHandles: RevealMaterialHandle[] = [baseMat, frameMat, brushedMat];
  revealHandles.forEach((h) => track(h.material));

  const makeLed = (hex: number) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 1.7,
        roughness: 0.2,
        toneMapped: false,
      })
    );

  const cobaltLed = makeLed(HARDWARE_ACCENTS.cobalt.num);
  const amberLed = makeLed(HARDWARE_ACCENTS.amber.num);
  const coralLed = makeLed(HARDWARE_ACCENTS.coral.num);
  const emeraldLed = makeLed(HARDWARE_ACCENTS.emerald.num);

  const wireMat = track(new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.26 }));

  const makeRounded = (w: number, h: number, d: number, r: number, mat: THREE.Material, addWire = false) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, r));
    const mesh = new THREE.Mesh(geo, mat);
    if (addWire) {
      mesh.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(geo, 30)), wireMat));
    }
    return mesh;
  };

  const root = new THREE.Group();

  // Campus Plinth
  const plinth = makeRounded(4.2, 0.14, 4.0, 0.03, baseMat.material, true);
  plinth.position.y = -0.58;
  root.add(plinth);

  const subGrid = new THREE.GridHelper(3.8, 12, 0x3b4f6e, 0x1e2a3f);
  subGrid.position.y = -0.5;
  track(subGrid.geometry);
  if (Array.isArray(subGrid.material)) subGrid.material.forEach(track);
  else track(subGrid.material);
  root.add(subGrid);

  // Central Cobalt Microsoft 365 SSO Core
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, -0.5, 0);
  root.add(coreGroup);

  const coreBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.62, 0.24, 8)), brushedMat.material);
  coreBase.position.y = 0.12;
  const coreColumn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.34, 0.34, 1.38, 8)), frameMat.material);
  coreColumn.position.y = 0.88;
  const coreBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.42, 0.022, 10, 32)), cobaltLed);
  coreBand.rotation.x = Math.PI / 2;
  coreBand.position.y = 1.02;
  const coreRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.014, 8, 36)), brushedMat.material);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 1.48;
  const coreCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.34, 0.18, 8)), cobaltLed);
  coreCap.position.y = 1.66;
  coreGroup.add(coreBase, coreColumn, coreBand, coreRing, coreCap);

  const conduits: Array<{ curve: THREE.CatmullRomCurve3; led: THREE.MeshStandardMaterial }> = [];
  const registerConduit = (from: THREE.Vector3, to: THREE.Vector3, hex: number, led: THREE.MeshStandardMaterial, arcHeight = 0.42) => {
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    mid.y += arcHeight;
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    conduits.push({ curve, led });
    const lMat = track(new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.72 }));
    root.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(22))), lMat));
  };

  // West Arc: 6 Amber Student Device Nodes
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
    registerConduit(new THREE.Vector3(x, -0.28, z), coreAnchor, HARDWARE_ACCENTS.amber.num, amberLed, 0.38);
  }

  // North: 2 Coral Faculty Dual-Monitor Consoles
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
    registerConduit(coreAnchor, new THREE.Vector3(x, -0.15, -1.35), HARDWARE_ACCENTS.coral.num, coralLed, 0.44);
  });

  // East: 5-Slab Emerald A–Z .xlsx Gradebook Stack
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
  registerConduit(coreAnchor, new THREE.Vector3(1.48, 0.18, 0.12), HARDWARE_ACCENTS.emerald.num, emeraldLed, 0.36);

  const pulseGeo = track(new THREE.SphereGeometry(0.04, 8, 8));
  const pulses = conduits.map(({ curve, led }, i) => {
    const mesh = new THREE.Mesh(pulseGeo, led);
    root.add(mesh);
    return { mesh, curve, speed: 0.34 + (i % 3) * 0.08, phase: (i * 0.19) % 1 };
  });

  let elapsed = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      elapsed += reducedMotion ? 0 : dt;
      const reveal = Math.max(0.5, smoothstep(0.02, 0.25, p));
      setRevealGroup(revealHandles, reveal, activeChapter.accentColor);

      const zone = activeChapter.activeZone;
      const pulse = 1 + Math.sin(elapsed * 2.8) * 0.12;
      cobaltLed.emissiveIntensity = (zone === "core" || zone === "all" ? 2.35 : 1.15) * pulse;
      amberLed.emissiveIntensity = (zone === "students" || zone === "all" ? 2.3 : 1.1) * pulse;
      coralLed.emissiveIntensity = (zone === "faculty" || zone === "all" ? 2.2 : 1.1) * pulse;
      emeraldLed.emissiveIntensity = (zone === "excel" || zone === "all" ? 2.35 : 1.1) * pulse;

      if (!reducedMotion) {
        coreBand.rotation.z += dt * 0.65;
        coreRing.rotation.z -= dt * 0.35;
      }

      const stackExpand = smoothstep(0.6, 0.92, p);
      slabs.forEach((slab, i) => {
        slab.position.y = i * (0.14 + stackExpand * 0.14);
        slab.position.z = stackExpand * (i - 2) * 0.09;
      });

      pulses.forEach((pulseItem) => {
        pulseItem.curve.getPointAt((elapsed * pulseItem.speed + pulseItem.phase) % 1, pulseItem.mesh.position);
      });

      return reveal;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
