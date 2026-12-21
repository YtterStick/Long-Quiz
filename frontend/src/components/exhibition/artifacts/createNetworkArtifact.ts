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
 * View 03 Artifact — Architectural 3D Campus Topology Grid
 * Connects:
 *  - Center: Octagonal Microsoft 365 Entra ID SSO Core Pillar
 *  - West Arc: 6 Student Device Laptop Nodes
 *  - North: 2 Faculty Console Stations
 *  - East: 5-Slab Elevated A–Z .xlsx Gradebook Stack
 *  - Curved CatmullRom conduits with restrained Cobalt signal pulses
 */
export function createNetworkArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const baseMat = createRevealMaterial({ color: 0x111621, metalness: 0.25, roughness: 0.72, yBounds: [-0.8, 1.8] });
  const frameMat = createRevealMaterial({ color: 0x1f2735, metalness: 0.78, roughness: 0.34, yBounds: [-0.8, 1.8] });
  const brushedMat = createRevealMaterial({ color: 0x475569, metalness: 0.88, roughness: 0.28, yBounds: [-0.8, 1.8] });
  const accentMat = createRevealMaterial({
    color: 0x16315e,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 1.55,
    roughness: 0.22,
    metalness: 0.1,
    toneMapped: false,
    yBounds: [-0.8, 1.8],
  });
  const revealHandles: RevealMaterialHandle[] = [baseMat, frameMat, brushedMat, accentMat];
  revealHandles.forEach((h) => track(h.material));

  const wireMat = track(new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.22 }));
  const conduitMat = track(new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.58 }));

  const makeRounded = (w: number, h: number, d: number, r: number, mat: THREE.Material, addWire = false) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, r));
    const mesh = new THREE.Mesh(geo, mat);
    if (addWire) {
      mesh.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(geo, 30)), wireMat));
    }
    return mesh;
  };

  const root = new THREE.Group();

  // Tiered Architectural Campus Plinth
  const plinth = makeRounded(4.2, 0.14, 4.0, 0.03, baseMat.material, true);
  plinth.position.y = -0.58;
  root.add(plinth);

  const subGrid = new THREE.GridHelper(3.8, 12, 0x2a3b55, 0x172030);
  subGrid.position.y = -0.5;
  track(subGrid.geometry);
  if (Array.isArray(subGrid.material)) subGrid.material.forEach(track);
  else track(subGrid.material);
  root.add(subGrid);

  // Central Microsoft 365 Entra ID SSO Core Node (Octagonal Prism + Floating Cobalt Ring)
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, -0.5, 0);
  root.add(coreGroup);

  const coreBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.62, 0.24, 8)), brushedMat.material);
  coreBase.position.y = 0.12;
  const coreColumn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.34, 0.34, 1.38, 8)), frameMat.material);
  coreColumn.position.y = 0.88;
  coreColumn.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(coreColumn.geometry, 20)), wireMat));

  const coreBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.42, 0.018, 10, 32)), accentMat.material);
  coreBand.rotation.x = Math.PI / 2;
  coreBand.position.y = 1.02;

  const coreRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.014, 8, 36)), brushedMat.material);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 1.48;

  const coreCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.34, 0.18, 8)), accentMat.material);
  coreCap.position.y = 1.66;
  coreGroup.add(coreBase, coreColumn, coreBand, coreRing, coreCap);

  // Signal Conduits & Traveling Pulses
  const conduits: THREE.CatmullRomCurve3[] = [];
  const registerConduit = (from: THREE.Vector3, to: THREE.Vector3, arcHeight = 0.42) => {
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    mid.y += arcHeight;
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    conduits.push(curve);
    const geo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(22)));
    root.add(new THREE.Line(geo, conduitMat));
  };

  // West Arc: 6 Student Device Nodes (angled laptop silhouettes)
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
    const pip = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.02, 0.012)), accentMat.material);
    pip.position.set(0, 0.13, -0.125);
    dev.add(kb, scr, pip);
    root.add(dev);

    registerConduit(new THREE.Vector3(x, -0.28, z), coreAnchor, 0.38);
  }

  // North: 2 Faculty Console Stations (dual-monitor silhouettes)
  const deskGeo = track(new RoundedBoxGeometry(0.76, 0.06, 0.42, 1, 0.01));
  const fMonGeo = track(new RoundedBoxGeometry(0.32, 0.22, 0.028, 1, 0.006));
  [-0.78, 0.78].forEach((x) => {
    const fc = new THREE.Group();
    fc.position.set(x, -0.32, -1.42);
    const desk = new THREE.Mesh(deskGeo, frameMat.material);
    const mL = new THREE.Mesh(fMonGeo, brushedMat.material);
    mL.position.set(-0.18, 0.18, -0.06);
    mL.rotation.y = 0.12;
    const mR = new THREE.Mesh(fMonGeo, brushedMat.material);
    mR.position.set(0.18, 0.18, -0.06);
    mR.rotation.y = -0.12;
    fc.add(desk, mL, mR);
    root.add(fc);

    registerConduit(coreAnchor, new THREE.Vector3(x, -0.15, -1.35), 0.44);
  });

  // East: 5-Slab Elevated A–Z .xlsx Gradebook Stack
  const excelGroup = new THREE.Group();
  excelGroup.position.set(1.58, -0.22, 0.12);
  root.add(excelGroup);

  const slabGeo = track(new RoundedBoxGeometry(0.92, 0.055, 1.18, bevelSegs, 0.01));
  const slabs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const slab = new THREE.Mesh(slabGeo, i === 4 ? accentMat.material : frameMat.material);
    slab.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(slabGeo, 28)), wireMat));
    slab.position.y = i * 0.16;
    excelGroup.add(slab);
    slabs.push(slab);
  }
  registerConduit(coreAnchor, new THREE.Vector3(1.48, 0.18, 0.12), 0.36);

  // Traveling Cobalt Signal Pulses along topology curves
  const pulseGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
  const pulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; speed: number; phase: number }> = [];
  conduits.forEach((curve, i) => {
    const mesh = new THREE.Mesh(pulseGeo, accentMat.material);
    root.add(mesh);
    pulses.push({ mesh, curve, speed: 0.32 + (i % 3) * 0.08, phase: (i * 0.19) % 1 });
  });

  let elapsed = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion) => {
      const p = clamp(progress, 0, 1);
      elapsed += reducedMotion ? 0 : dt;

      const reveal = smoothstep(0.02, 0.28, p);
      setRevealGroup(revealHandles, reveal);

      // Floating SSO rings gently counter-rotate
      if (!reducedMotion) {
        coreBand.rotation.z += dt * 0.65;
        coreRing.rotation.z -= dt * 0.35;
      }

      // Fan out A–Z .xlsx Gradebook stack cleanly during final export chapter
      const stackExpand = smoothstep(0.62, 0.92, p);
      slabs.forEach((slab, i) => {
        slab.position.y = i * (0.14 + stackExpand * 0.13);
        slab.position.z = stackExpand * (i - 2) * 0.09;
      });

      // Advance signal pulses along campus links
      pulses.forEach((pulse) => {
        const t = (elapsed * pulse.speed + pulse.phase) % 1;
        pulse.curve.getPointAt(t, pulse.mesh.position);
      });

      return reveal;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
