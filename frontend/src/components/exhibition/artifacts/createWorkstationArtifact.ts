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
 * View 01 Artifact — Panoramic Core Workstation / Server Node
 * Features lifted gunmetal/titanium/copper PBR materials AND multi-zone semantic LED lighting:
 *   - PSU & Top I/O Ring:       Cobalt  (#3B82F6)
 *   - Motherboard & CPU AIO:    Emerald (#10B981)
 *   - 4x DDR5 RAM & Dual M.2:   Amber   (#F59E0B)
 *   - Flagship Triple-Fan GPU:  Coral   (#EF4444)
 *   - 120mm Cooling Fan Halos:  Dynamic accent surge per active chapter
 */
export function createWorkstationArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 3;
  const smallBevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const makeZoneMaterials = (yBounds: [number, number], ledHex: number) => {
    const frame = createRevealMaterial({ color: 0x2c374b, metalness: 0.72, roughness: 0.34, yBounds });
    const brushed = createRevealMaterial({ color: 0x8395ae, metalness: 0.85, roughness: 0.25, yBounds });
    const panel = createRevealMaterial({ color: 0x1e2738, metalness: 0.22, roughness: 0.65, yBounds });
    const pcb = createRevealMaterial({ color: 0x172338, metalness: 0.34, roughness: 0.56, yBounds });
    const copper = createRevealMaterial({ color: 0xd97706, metalness: 0.86, roughness: 0.24, yBounds });
    const led = track(
      new THREE.MeshStandardMaterial({
        color: ledHex,
        emissive: new THREE.Color(ledHex),
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.08,
        toneMapped: false,
      })
    );
    const wire = track(new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.24 }));
    [frame, brushed, panel, pcb, copper].forEach((h) => track(h.material));
    return {
      frame,
      brushed,
      panel,
      pcb,
      copper,
      led,
      wire,
      handles: [frame, brushed, panel, pcb, copper] as RevealMaterialHandle[],
    };
  };

  const chassisMats = makeZoneMaterials([-2.0, 2.0], HARDWARE_ACCENTS.cobalt.num);
  const moboMats = makeZoneMaterials([-1.2, 1.6], HARDWARE_ACCENTS.emerald.num);
  const cpuMats = makeZoneMaterials([-0.1, 1.85], HARDWARE_ACCENTS.emerald.num);
  const ramMats = makeZoneMaterials([-0.25, 1.3], HARDWARE_ACCENTS.amber.num);
  const gpuMats = makeZoneMaterials([-0.75, 0.2], HARDWARE_ACCENTS.coral.num);
  const fanMats = makeZoneMaterials([-1.4, 1.7], HARDWARE_ACCENTS.cobalt.num);

  // Separate glowing fan halo torus ring material that reacts to chapter focus
  const fanHaloMat = track(
    new THREE.MeshStandardMaterial({
      color: HARDWARE_ACCENTS.cobalt.num,
      emissive: new THREE.Color(HARDWARE_ACCENTS.cobalt.num),
      emissiveIntensity: 0.22,
      roughness: 0.22,
      toneMapped: false,
    })
  );

  const heroFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.4,
      transparent: true,
      opacity: 0.22,
    })
  );

  const glassMat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial = isLow
    ? track(
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.12,
          metalness: 0.38,
          transparent: true,
          opacity: 0.16,
        })
      )
    : track(
        new THREE.MeshPhysicalMaterial({
          color: 0x1e2d44,
          transmission: 0.9,
          roughness: 0.05,
          metalness: 0.04,
          thickness: 0.18,
          ior: 1.5,
          transparent: true,
          opacity: 1,
        })
      );
  const glassBaseOpacity = isLow ? 0.16 : 0.72;

  const glassTrimReveal = createRevealMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.3,
    yBounds: [-1.8, 1.8],
  });
  track(glassTrimReveal.material);

  const glassEdgeMat = track(new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.28 }));
  const traceMat = track(new THREE.LineBasicMaterial({ color: HARDWARE_ACCENTS.emerald.num, transparent: true, opacity: 0.8 }));
  const combMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.28, roughness: 0.58 }));

  const makeRounded = (
    w: number,
    h: number,
    d: number,
    radius: number,
    mat: THREE.Material,
    wireMat?: THREE.LineBasicMaterial
  ) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, radius));
    const mesh = new THREE.Mesh(geo, mat);
    if (wireMat) {
      mesh.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(geo, 32)), wireMat));
    }
    return mesh;
  };

  const makeFan120 = (size: number, metallicRing: boolean, haloMaterial: THREE.Material) => {
    const group = new THREE.Group();
    const rotor = new THREE.Group();
    const bore = size * 0.44;
    const depth = size * 0.14;
    const railT = size * 0.1;

    const railHGeo = track(new RoundedBoxGeometry(size, railT, depth, smallBevelSegs, 0.01));
    const railVGeo = track(new RoundedBoxGeometry(railT, size - railT * 1.4, depth, smallBevelSegs, 0.01));
    const topR = new THREE.Mesh(railHGeo, fanMats.frame.material);
    topR.position.y = size * 0.45;
    const botR = new THREE.Mesh(railHGeo, fanMats.frame.material);
    botR.position.y = -size * 0.45;
    const leftR = new THREE.Mesh(railVGeo, fanMats.frame.material);
    leftR.position.x = -size * 0.45;
    const rightR = new THREE.Mesh(railVGeo, fanMats.frame.material);
    rightR.position.x = size * 0.45;
    group.add(topR, botR, leftR, rightR);

    const boreGeo = track(new THREE.TorusGeometry(bore, size * 0.025, isLow ? 6 : 10, isLow ? 18 : 30));
    group.add(new THREE.Mesh(boreGeo, metallicRing ? fanMats.brushed.material : fanMats.frame.material));

    // Illuminated inner LED halo ring
    const haloGeo = track(new THREE.TorusGeometry(bore * 0.92, size * 0.014, 8, isLow ? 18 : 30));
    const halo = new THREE.Mesh(haloGeo, haloMaterial);
    halo.position.z = depth * 0.38;
    group.add(halo);

    const hubGeo = track(new THREE.CylinderGeometry(bore * 0.3, bore * 0.3, depth * 0.65, isLow ? 12 : 20));
    hubGeo.rotateX(Math.PI / 2);
    rotor.add(new THREE.Mesh(hubGeo, fanMats.panel.material));

    const capGeo = track(new THREE.CylinderGeometry(bore * 0.21, bore * 0.21, depth * 0.72, isLow ? 12 : 20));
    capGeo.rotateX(Math.PI / 2);
    rotor.add(new THREE.Mesh(capGeo, fanMats.brushed.material));

    const bladeCount = isLow ? 6 : 9;
    const bladeGeo = track(new RoundedBoxGeometry(bore * 0.66, bore * 0.16, 0.014, smallBevelSegs, 0.004));
    for (let i = 0; i < bladeCount; i++) {
      const holder = new THREE.Group();
      holder.rotation.z = (i / bladeCount) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, fanMats.panel.material);
      blade.position.x = bore * 0.57;
      blade.rotation.x = 0.48;
      holder.add(blade);
      rotor.add(holder);
    }

    group.add(rotor);
    return { group, rotor };
  };

  const root = new THREE.Group();

  // Stage 01 subtle staggered perspective frames
  const heroFramesGroup = new THREE.Group();
  root.add(heroFramesGroup);
  const fThick = 0.006;
  const heroFrameItems: Array<{ group: THREE.Group; baseZ: number; baseY: number }> = [];
  const buildThinFrame = (w: number, h: number) => {
    const g = new THREE.Group();
    const topGeo = track(new THREE.BoxGeometry(w, fThick, fThick));
    const sideGeo = track(new THREE.BoxGeometry(fThick, h, fThick));
    const t = new THREE.Mesh(topGeo, heroFrameMat);
    t.position.y = h / 2;
    const b = new THREE.Mesh(topGeo, heroFrameMat);
    b.position.y = -h / 2;
    const l = new THREE.Mesh(sideGeo, heroFrameMat);
    l.position.x = -w / 2;
    const r = new THREE.Mesh(sideGeo, heroFrameMat);
    r.position.x = w / 2;
    g.add(t, b, l, r);
    return g;
  };
  [
    { w: 2.15, h: 3.9, z: 1.92, y: 0.04 },
    { w: 2.38, h: 4.15, z: -1.95, y: 0.08 },
    { w: 2.62, h: 4.35, z: -2.32, y: 0.14 },
    { w: 2.86, h: 4.55, z: -2.68, y: 0.2 },
  ].forEach((spec) => {
    const fg = buildThinFrame(spec.w, spec.h);
    fg.position.set(0, spec.y, spec.z);
    fg.rotation.y = -0.06;
    heroFramesGroup.add(fg);
    heroFrameItems.push({ group: fg, baseZ: spec.z, baseY: spec.y });
  });

  // Chassis & Cobalt PSU Shroud
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const topDeck = makeRounded(1.94, 0.13, 3.52, 0.035, chassisMats.frame.material, chassisMats.wire);
  topDeck.position.set(0, 1.88, 0);
  chassisGroup.add(topDeck);

  const ioBar = makeRounded(1.18, 0.025, 0.22, 0.008, chassisMats.panel.material);
  ioBar.position.set(0.18, 1.945, 1.46);
  const pwrRingGeo = track(new THREE.TorusGeometry(0.042, 0.009, 8, 24));
  pwrRingGeo.rotateX(Math.PI / 2);
  const pwrRing = new THREE.Mesh(pwrRingGeo, chassisMats.led);
  pwrRing.position.set(-0.22, 1.96, 1.46);
  chassisGroup.add(ioBar, pwrRing);

  const usbAGeo = track(new THREE.BoxGeometry(0.075, 0.016, 0.038));
  const usbCGeo = track(new THREE.BoxGeometry(0.048, 0.012, 0.024));
  [0.08, 0.24].forEach((x) => {
    const port = new THREE.Mesh(usbAGeo, chassisMats.brushed.material);
    port.position.set(x, 1.96, 1.46);
    chassisGroup.add(port);
  });
  const usbC = new THREE.Mesh(usbCGeo, chassisMats.brushed.material);
  usbC.position.set(0.4, 1.96, 1.46);
  chassisGroup.add(usbC);

  const bottomDeck = makeRounded(1.94, 0.15, 3.52, 0.035, chassisMats.frame.material, chassisMats.wire);
  bottomDeck.position.set(0, -1.86, 0);
  chassisGroup.add(bottomDeck);

  const footBodyGeo = track(new THREE.CylinderGeometry(0.18, 0.2, 0.13, isLow ? 12 : 24));
  const footRingGeo = track(new THREE.TorusGeometry(0.185, 0.012, 8, isLow ? 12 : 24));
  footRingGeo.rotateX(Math.PI / 2);
  [
    [-0.68, -1.96, -1.32],
    [0.68, -1.96, -1.32],
    [-0.68, -1.96, 1.32],
    [0.68, -1.96, 1.32],
  ].forEach(([x, y, z]) => {
    const f = new THREE.Mesh(footBodyGeo, chassisMats.frame.material);
    f.position.set(x, y, z);
    const fr = new THREE.Mesh(footRingGeo, chassisMats.brushed.material);
    fr.position.set(x, y - 0.02, z);
    chassisGroup.add(f, fr);
  });

  const backPanel = makeRounded(1.88, 3.64, 0.09, 0.025, chassisMats.panel.material, chassisMats.wire);
  backPanel.position.set(0, 0, -1.72);
  const leftPanel = makeRounded(0.09, 3.64, 3.44, 0.025, chassisMats.panel.material, chassisMats.wire);
  leftPanel.position.set(-0.93, 0, 0);
  const frontPillarL = makeRounded(0.11, 3.64, 0.11, 0.022, chassisMats.frame.material, chassisMats.wire);
  frontPillarL.position.set(-0.88, 0, 1.69);
  const frontPillarR = makeRounded(0.08, 3.64, 0.08, 0.018, chassisMats.frame.material, chassisMats.wire);
  frontPillarR.position.set(0.89, 0, 1.69);
  chassisGroup.add(backPanel, leftPanel, frontPillarL, frontPillarR);

  const frontRailGeo = track(new RoundedBoxGeometry(1.76, 0.06, 0.06, smallBevelSegs, 0.012));
  const frontTopRail = new THREE.Mesh(frontRailGeo, chassisMats.brushed.material);
  frontTopRail.position.set(0, 1.78, 1.71);
  const frontBotRail = new THREE.Mesh(frontRailGeo, chassisMats.brushed.material);
  frontBotRail.position.set(0, -1.76, 1.71);
  chassisGroup.add(frontTopRail, frontBotRail);

  const psuShroud = makeRounded(1.76, 0.72, 3.28, 0.03, chassisMats.panel.material, chassisMats.wire);
  psuShroud.position.set(0, -1.44, 0);
  const psuDiffuser = makeRounded(0.026, 0.034, 2.75, 0.008, chassisMats.led);
  psuDiffuser.position.set(0.888, -1.12, 0.05);
  const psuLowerStrip = makeRounded(0.022, 0.022, 2.75, 0.006, chassisMats.led);
  psuLowerStrip.position.set(0.888, -1.68, 0.05);
  chassisGroup.add(psuShroud, psuDiffuser, psuLowerStrip);

  // Motherboard (Emerald Grading Core Accents)
  const moboGroup = new THREE.Group();
  root.add(moboGroup);
  moboGroup.add(makeRounded(0.08, 2.68, 2.4, 0.02, moboMats.pcb.material, moboMats.wire));

  const rearArmor = makeRounded(0.32, 1.05, 0.36, 0.03, moboMats.frame.material, moboMats.wire);
  rearArmor.position.set(0.18, 0.65, -0.92);
  const rearArmorLed = makeRounded(0.024, 0.72, 0.036, 0.006, moboMats.led);
  rearArmorLed.position.set(0.345, 0.65, -0.9);
  moboGroup.add(rearArmor, rearArmorLed);

  const chipset = makeRounded(0.14, 0.62, 0.66, 0.022, moboMats.frame.material, moboMats.wire);
  chipset.position.set(0.1, -0.82, 0.68);
  const chipsetLed = makeRounded(0.02, 0.032, 0.5, 0.006, moboMats.led);
  chipsetLed.position.set(0.176, -0.68, 0.68);
  moboGroup.add(chipset, chipsetLed);

  const grommetGeo = track(new RoundedBoxGeometry(0.04, 0.42, 0.16, smallBevelSegs, 0.015));
  [0.58, -0.1, -0.74].forEach((yPos) => {
    const g = new THREE.Mesh(grommetGeo, combMat);
    g.position.set(0.045, yPos, 1.12);
    moboGroup.add(g);
  });

  const atxCurves = [-0.045, 0, 0.045].map((yOff) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, 0.42 + yOff, 0.88),
      new THREE.Vector3(0.24, 0.42 + yOff, 1.06),
      new THREE.Vector3(0.22, 0.42 + yOff, 1.18),
      new THREE.Vector3(0.02, 0.42 + yOff, 1.24),
    ]);
    moboGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(c, isLow ? 12 : 20, 0.018, 6, false)), moboMats.panel.material));
    return c;
  });
  const combGeo = track(new RoundedBoxGeometry(0.03, 0.16, 0.045, 1, 0.006));
  [0.35, 0.65].forEach((t) => {
    const comb = new THREE.Mesh(combGeo, moboMats.brushed.material);
    comb.position.copy(atxCurves[1].getPointAt(t));
    moboGroup.add(comb);
  });

  const capGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 0.1, isLow ? 8 : 14));
  capGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const cap = new THREE.Mesh(capGeo, moboMats.brushed.material);
    cap.position.set(0.09, 0.05 + i * 0.15, -0.58);
    moboGroup.add(cap);
  }
  const cmosGeo = track(new THREE.CylinderGeometry(0.1, 0.1, 0.028, isLow ? 12 : 20));
  cmosGeo.rotateZ(Math.PI / 2);
  const cmos = new THREE.Mesh(cmosGeo, moboMats.brushed.material);
  cmos.position.set(0.06, -0.78, -0.24);
  moboGroup.add(cmos);

  const pcieGeo = track(new RoundedBoxGeometry(0.09, 0.065, 1.12, smallBevelSegs, 0.008));
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Mesh(pcieGeo, i === 0 ? moboMats.brushed.material : moboMats.frame.material);
    slot.position.set(0.085, -0.35 - i * 0.34, -0.18);
    moboGroup.add(slot);
  }

  const busCurves: THREE.CatmullRomCurve3[] = [];
  [
    [new THREE.Vector3(0.05, 0.52, -0.18), new THREE.Vector3(0.05, 0.52, 0.45), new THREE.Vector3(0.05, 0.52, 0.92)],
    [new THREE.Vector3(0.05, 0.38, -0.18), new THREE.Vector3(0.05, -0.35, -0.18), new THREE.Vector3(0.05, -0.35, 0.65)],
    [new THREE.Vector3(0.05, 0.06, -0.18), new THREE.Vector3(0.05, 0.06, 0.26), new THREE.Vector3(0.05, -0.68, 0.26)],
  ].forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    busCurves.push(curve);
    moboGroup.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(20))), idx === 1 ? traceMat : moboMats.wire));
  });

  const pulseGeo = track(new THREE.SphereGeometry(0.028, 8, 8));
  const dataPulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; speed: number; phase: number }> = [];
  busCurves.forEach((curve, i) => {
    for (let j = 0; j < 2; j++) {
      const mesh = new THREE.Mesh(pulseGeo, moboMats.led);
      moboGroup.add(mesh);
      dataPulses.push({ mesh, curve, speed: 0.22 + i * 0.05, phase: j * 0.5 + i * 0.18 });
    }
  });

  // CPU, VRM & Emerald Infinity-Ring AIO
  const cpuAssemblyGroup = new THREE.Group();
  root.add(cpuAssemblyGroup);
  const vrmFinGeo = track(new RoundedBoxGeometry(0.24, 0.2, 0.03, smallBevelSegs, 0.006));
  for (let i = 0; i < 12; i++) {
    const fin = new THREE.Mesh(vrmFinGeo, cpuMats.brushed.material);
    fin.position.set(-0.62, 1.24, -0.78 + i * 0.088);
    cpuAssemblyGroup.add(fin);
  }
  const socketPlate = makeRounded(0.07, 0.68, 0.68, 0.015, cpuMats.frame.material, cpuMats.wire);
  socketPlate.position.set(-0.64, 0.48, -0.18);
  const cpuDie = makeRounded(0.075, 0.32, 0.32, 0.012, cpuMats.brushed.material);
  cpuDie.position.set(-0.59, 0.48, -0.18);
  cpuAssemblyGroup.add(socketPlate, cpuDie);

  const pumpBlock = new THREE.Group();
  cpuAssemblyGroup.add(pumpBlock);
  const pumpBodyGeo = track(new THREE.CylinderGeometry(0.27, 0.3, 0.25, isLow ? 16 : 32));
  pumpBodyGeo.rotateZ(Math.PI / 2);
  pumpBlock.add(new THREE.Mesh(pumpBodyGeo, cpuMats.frame.material));
  const pumpFaceGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.02, isLow ? 16 : 32));
  pumpFaceGeo.rotateZ(Math.PI / 2);
  const pumpFace = new THREE.Mesh(pumpFaceGeo, cpuMats.panel.material);
  pumpFace.position.x = 0.125;
  const infRingGeo = track(new THREE.TorusGeometry(0.165, 0.016, 10, isLow ? 20 : 36));
  infRingGeo.rotateY(Math.PI / 2);
  const infRing = new THREE.Mesh(infRingGeo, cpuMats.led);
  infRing.position.x = 0.138;
  const infInnerGeo = track(new THREE.TorusGeometry(0.09, 0.008, 8, isLow ? 16 : 24));
  infInnerGeo.rotateY(Math.PI / 2);
  const infInner = new THREE.Mesh(infInnerGeo, cpuMats.led);
  infInner.position.x = 0.14;
  pumpBlock.add(pumpFace, infRing, infInner);

  const fittingGeo = track(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 12));
  [0.08, -0.08].forEach((zOff) => {
    const fit = new THREE.Mesh(fittingGeo, cpuMats.brushed.material);
    fit.position.set(0.04, 0.04 + zOff * 1.1, 0.29);
    fit.rotation.x = Math.PI / 2;
    pumpBlock.add(fit);
  });

  const radFrame = makeRounded(1.12, 0.22, 2.32, 0.028, cpuMats.frame.material, cpuMats.wire);
  radFrame.position.set(0, 1.62, 0.05);
  cpuAssemblyGroup.add(radFrame);
  const radFinGeo = track(new THREE.BoxGeometry(1.04, 0.18, 0.014));
  const radFinCount = isLow ? 8 : 16;
  for (let i = 0; i < radFinCount; i++) {
    const fin = new THREE.Mesh(radFinGeo, cpuMats.brushed.material);
    fin.position.set(0, 1.59, -0.96 + (i / (radFinCount - 1)) * 2.02);
    cpuAssemblyGroup.add(fin);
  }
  [
    [new THREE.Vector3(-0.34, 0.56, 0.12), new THREE.Vector3(0.08, 0.88, 0.58), new THREE.Vector3(0.18, 1.32, 0.88), new THREE.Vector3(0.06, 1.56, 0.94)],
    [new THREE.Vector3(-0.34, 0.39, 0.12), new THREE.Vector3(0.22, 0.74, 0.72), new THREE.Vector3(0.32, 1.24, 1.04), new THREE.Vector3(0.16, 1.56, 1.04)],
  ].forEach((pts) => {
    cpuAssemblyGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), isLow ? 16 : 28, 0.036, isLow ? 6 : 10, false)), cpuMats.panel.material));
  });

  // DDR5 & Dual M.2 (Warm Amber OMR Vision Lights)
  const ramBodyGeo = track(new RoundedBoxGeometry(0.36, 1.04, 0.05, smallBevelSegs, 0.01));
  const ramBarGeo = track(new RoundedBoxGeometry(0.034, 1.0, 0.04, 1, 0.008));
  const latchGeo = track(new RoundedBoxGeometry(0.08, 0.04, 0.06, 1, 0.008));
  const ramSticks: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const stick = new THREE.Group();
    stick.add(new THREE.Mesh(ramBodyGeo, ramMats.frame.material));
    const bar = new THREE.Mesh(ramBarGeo, ramMats.led);
    bar.position.x = 0.195;
    const topLatch = new THREE.Mesh(latchGeo, ramMats.brushed.material);
    topLatch.position.set(-0.14, 0.54, 0);
    const botLatch = new THREE.Mesh(latchGeo, ramMats.brushed.material);
    botLatch.position.set(-0.14, -0.54, 0);
    stick.add(bar, topLatch, botLatch);
    root.add(stick);
    ramSticks.push(stick);
  }
  const nvmeGroup = new THREE.Group();
  root.add(nvmeGroup);
  nvmeGroup.add(makeRounded(0.12, 0.19, 0.88, 0.02, ramMats.frame.material, ramMats.wire));
  const m2Led = makeRounded(0.024, 0.032, 0.72, 0.006, ramMats.led);
  m2Led.position.set(0.072, 0.025, 0);
  const m2Secondary = makeRounded(0.1, 0.17, 0.72, 0.018, ramMats.frame.material, ramMats.wire);
  m2Secondary.position.set(0, -0.58, 0.08);
  nvmeGroup.add(m2Led, m2Secondary);

  // Flagship Triple-Fan GPU (Signal Coral Proctoring Lights)
  const gpuGroup = new THREE.Group();
  root.add(gpuGroup);
  const backplate = makeRounded(1.06, 0.032, 2.42, 0.01, gpuMats.brushed.material, gpuMats.wire);
  backplate.position.set(0, 0.19, 0);
  const gpuPcb = makeRounded(0.98, 0.028, 2.28, 0.008, gpuMats.pcb.material);
  gpuPcb.position.set(0, 0.145, 0);
  gpuGroup.add(backplate, gpuPcb);

  const finGeo = track(new THREE.BoxGeometry(0.98, 0.18, 0.018));
  const finCount = isLow ? 9 : 18;
  for (let i = 0; i < finCount; i++) {
    const fin = new THREE.Mesh(finGeo, gpuMats.brushed.material);
    fin.position.set(0, 0.035, -1.04 + (i / (finCount - 1)) * 2.08);
    gpuGroup.add(fin);
  }
  const pipeGeo = track(new THREE.CylinderGeometry(0.02, 0.02, 2.24, isLow ? 6 : 10));
  pipeGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const pipe = new THREE.Mesh(pipeGeo, gpuMats.copper.material);
    pipe.position.set(0.42 - i * 0.14, -0.065, 0);
    gpuGroup.add(pipe);
  }
  const shroudTop = makeRounded(1.06, 0.09, 2.42, 0.025, gpuMats.frame.material, gpuMats.wire);
  shroudTop.position.set(0, -0.1, 0);
  const gpuTrimBar = makeRounded(0.03, 0.04, 2.18, 0.008, gpuMats.led);
  gpuTrimBar.position.set(0.54, 0.08, 0);
  const bracket = makeRounded(0.96, 0.36, 0.04, 0.01, gpuMats.brushed.material);
  bracket.position.set(-0.04, 0.02, -1.22);
  gpuGroup.add(shroudTop, gpuTrimBar, bracket);

  const gpuFans: Array<{ rotor: THREE.Group }> = [];
  [-0.76, 0, 0.76].forEach((zPos) => {
    const fan = makeFan120(0.68, false, gpuMats.led);
    fan.group.rotation.x = Math.PI / 2;
    fan.group.position.set(0.02, -0.16, zPos);
    gpuGroup.add(fan.group);
    gpuFans.push(fan);
  });
  gpuGroup.add(
    new THREE.Mesh(
      track(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.52, 0.06, 0.36),
            new THREE.Vector3(0.76, 0.02, 0.38),
            new THREE.Vector3(0.78, -0.62, 0.34),
            new THREE.Vector3(0.45, -1.08, 0.32),
          ]),
          isLow ? 12 : 20,
          0.032,
          8,
          false
        )
      ),
      combMat
    )
  );

  // Case Fans with dynamic halo ring
  const frontFans: Array<{ group: THREE.Group; rotor: THREE.Group }> = [];
  [1.04, 0.14, -0.76].forEach((yPos) => {
    const fan = makeFan120(0.84, true, fanHaloMat);
    fan.group.position.set(0, yPos, 1.54);
    chassisGroup.add(fan.group);
    frontFans.push(fan);
  });
  const topFan1 = makeFan120(0.86, false, fanHaloMat);
  topFan1.group.rotation.x = Math.PI / 2;
  topFan1.group.position.set(0, 1.44, -0.46);
  const topFan2 = makeFan120(0.86, false, fanHaloMat);
  topFan2.group.rotation.x = Math.PI / 2;
  topFan2.group.position.set(0, 1.44, 0.56);
  cpuAssemblyGroup.add(topFan1.group, topFan2.group);

  const rearFan = makeFan120(0.82, false, fanHaloMat);
  rearFan.group.position.set(0, 0.65, -1.58);
  chassisGroup.add(rearFan.group);

  // Tempered Glass Side Panel
  const glassGroup = new THREE.Group();
  root.add(glassGroup);
  glassGroup.add(makeRounded(0.04, 3.46, 3.24, 0.015, glassMat, glassEdgeMat));
  const trimTop = makeRounded(0.05, 0.06, 3.28, 0.01, glassTrimReveal.material);
  trimTop.position.set(0, 1.72, 0);
  const trimBot = makeRounded(0.05, 0.06, 3.28, 0.01, glassTrimReveal.material);
  trimBot.position.set(0, -1.72, 0);
  const trimFront = makeRounded(0.05, 3.48, 0.06, 0.01, glassTrimReveal.material);
  trimFront.position.set(0, 0, 1.62);
  const trimBack = makeRounded(0.05, 3.48, 0.06, 0.01, glassTrimReveal.material);
  trimBack.position.set(0, 0, -1.62);
  glassGroup.add(trimTop, trimBot, trimFront, trimBack);

  const targetHaloColor = new THREE.Color(HARDWARE_ACCENTS.cobalt.num);
  let pulseTime = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      pulseTime += reducedMotion ? 0 : dt;
      const zone = activeChapter.activeZone;
      const accentHex = activeChapter.accentColor;

      // Progressive assembly across the unhurried 12-chapter timeline
      const chassisSeat = smoothstep(0.0, 0.05, p);
      const chassisRev = smoothstep(0.01, 0.09, p);
      const moboSeat = smoothstep(0.08, 0.18, p);
      const moboRev = smoothstep(0.11, 0.22, p);
      const cpuSeat = smoothstep(0.18, 0.28, p);
      const cpuRev = smoothstep(0.22, 0.32, p);
      const ramSeat = smoothstep(0.28, 0.38, p);
      const ramRev = smoothstep(0.32, 0.42, p);
      const gpuSeat = smoothstep(0.42, 0.54, p);
      const gpuRev = smoothstep(0.46, 0.56, p);
      const fansRev = smoothstep(0.62, 0.76, p);
      const fanSpin = smoothstep(0.48, 0.72, p);
      const glassSeat = smoothstep(0.76, 0.88, p);
      const glassRev = smoothstep(0.8, 0.9, p);

      const heroFade = 1 - smoothstep(0.07, 0.17, p);
      heroFrameMat.opacity = heroFade * 0.22;
      heroFramesGroup.visible = heroFade > 0.01;
      heroFrameItems.forEach((item, idx) => {
        item.group.position.z = item.baseZ;
        item.group.position.y = item.baseY + Math.sin(pulseTime * 0.7 + idx) * 0.02;
      });

      setRevealGroup(chassisMats.handles, Math.max(0.35, chassisRev), accentHex);
      setRevealGroup(moboMats.handles, Math.max(0.25, moboRev), accentHex);
      setRevealGroup(cpuMats.handles, Math.max(0.25, cpuRev), accentHex);
      setRevealGroup(ramMats.handles, Math.max(0.25, ramRev), accentHex);
      setRevealGroup(gpuMats.handles, Math.max(0.25, gpuRev), accentHex);
      setRevealGroup(fanMats.handles, Math.max(0.25, fansRev), accentHex);
      glassTrimReveal.uniforms.uReveal.value = glassRev;
      glassTrimReveal.uniforms.uScanColor.value.setHex(accentHex);
      glassEdgeMat.color.setHex(accentHex);

      // Emissive discipline: keep ALL subsystems subtle (0.2–0.32) on 01 / OVERVIEW,
      // and only ramp the actively focused subsystem to 1.2–1.5 during close-up chapters.
      const isOverview = activeChapter.index === 0 || zone === "all";
      const pulse = 1 + Math.sin(pulseTime * 2.4) * 0.08;
      const idleLed = 0.24;
      const activeLed = 1.32;
      const chassisActive = !isOverview && (zone === "chassis" || zone === "psu");
      const moboActive = !isOverview && zone === "mobo";
      const cpuActive = !isOverview && (zone === "cpu" || zone === "radiator");
      const ramActive = !isOverview && zone === "ram";
      const gpuActive = !isOverview && zone === "gpu";
      const fansActive = !isOverview && (zone === "fans" || zone === "radiator" || zone === "chassis");

      chassisMats.led.emissiveIntensity = (chassisActive ? activeLed : isOverview ? 0.22 : idleLed) * pulse;
      moboMats.led.emissiveIntensity = (moboActive ? activeLed : idleLed) * pulse;
      cpuMats.led.emissiveIntensity = (cpuActive ? 1.38 : idleLed + 0.02) * pulse;
      ramMats.led.emissiveIntensity = (ramActive ? activeLed : isOverview ? 0.22 : idleLed) * pulse;
      gpuMats.led.emissiveIntensity = (gpuActive ? 1.36 : idleLed) * pulse;

      // Dynamically tint 120mm cooling fan halos to active chapter semantic color
      targetHaloColor.setHex(accentHex);
      fanHaloMat.color.lerp(targetHaloColor, reducedMotion ? 1 : 0.12);
      fanHaloMat.emissive.lerp(targetHaloColor, reducedMotion ? 1 : 0.12);
      fanHaloMat.emissiveIntensity = (fansActive ? 1.26 : isOverview ? 0.24 : 0.28) * pulse;

      chassisGroup.position.y = (1 - chassisSeat) * 0.24;
      const mOff = 1 - moboSeat;
      moboGroup.position.set(-0.77 + mOff * 0.95, 0.2, -0.18 + mOff * 0.14);
      const cOff = 1 - cpuSeat;
      cpuAssemblyGroup.position.set(cOff * 0.75, cOff * 0.22, 0);
      pumpBlock.position.set(-0.42 + cOff * 0.35, 0.48 + cOff * 0.1, -0.18);
      const rOff = 1 - ramSeat;
      ramSticks.forEach((stick, i) => {
        const st = clamp(rOff * 1.25 - i * 0.08, 0, 1);
        stick.position.set(-0.52 + st * 0.75, 0.56 + st * 0.08, 0.42 + i * 0.13);
      });
      nvmeGroup.position.set(-0.62 + rOff * 0.65, 0.06, 0.16 + rOff * 0.18);
      const gOff = 1 - gpuSeat;
      gpuGroup.position.set(-0.14 + gOff * 1.2, -0.26 - gOff * 0.08, -0.02 + gOff * 0.14);
      const glOff = 1 - glassSeat;
      glassGroup.position.set(0.95 + glOff * 2.15, 0, glOff * 0.35);
      glassGroup.rotation.y = glOff * 0.14;
      const glassVis = clamp(glassSeat * 1.4, 0, 1);
      glassMat.opacity = glassVis * glassBaseOpacity;
      glassGroup.visible = p > 0.68 && glassVis > 0.02;

      if (!reducedMotion) {
        const fd = dt * 5.0 * Math.max(0.22, fanSpin);
        frontFans.forEach((f) => (f.rotor.rotation.z -= fd));
        rearFan.rotor.rotation.z -= fd * 0.9;
        topFan1.rotor.rotation.z -= fd * 0.95;
        topFan2.rotor.rotation.z -= fd * 0.95;
        gpuFans.forEach((f) => (f.rotor.rotation.z -= fd * 1.25));
      }

      dataPulses.forEach((dp) => {
        const t = (pulseTime * dp.speed + dp.phase) % 1;
        dp.curve.getPointAt(t, dp.mesh.position);
      });

      return Math.max(chassisRev, zone === "mobo" ? moboRev : zone === "cpu" ? cpuRev : zone === "ram" ? ramRev : zone === "gpu" ? gpuRev : 0.9);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
