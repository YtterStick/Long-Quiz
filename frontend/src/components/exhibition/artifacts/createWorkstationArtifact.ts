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
 * View 01 Artifact — Stealth Monochrome Workstation + Companion OMR Scanner & 3D Monitor.
 * - ALL parts default to dark matte / brushed charcoal with ZERO neon glow on 01 / OVERVIEW.
 * - Per-part highlightFactor (0 -> 1) illuminates ONLY the currently focused subsystem.
 * - Companion dark matte-glass OMR Scanner sits at (-2.55, -1.78, 0.25) for steps 05–06.
 * - Companion 16:9 3D Monitor with CanvasTexture sits at (2.55, -1.86, -0.22) for steps 07, 08, 10, 12.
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

  const offBaseColor = new THREE.Color(0x1a2230);
  const blackColor = new THREE.Color(0x000000);
  const tmpColor = new THREE.Color();

  const applyFocusLed = (
    mat: THREE.MeshStandardMaterial,
    accentHex: number,
    highlightFactor: number,
    maxIntensity = 0.64
  ) => {
    const h = clamp(highlightFactor, 0, 1);
    tmpColor.setHex(accentHex);
    mat.color.copy(offBaseColor).lerp(tmpColor, h);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * maxIntensity;
  };

  // Focus-only satin color tint on the actual 3D body of each unit (0 glow at idle!)
  const applyUnitBodyTint = (
    handles: RevealMaterialHandle[],
    accentHex: number,
    highlightFactor: number
  ) => {
    const h = clamp(highlightFactor, 0, 1);
    tmpColor.setHex(accentHex);
    // [0: frame, 1: brushed, 2: panel, 3: pcb, 4: copper]
    handles.forEach((handle, idx) => {
      const m = handle.material;
      const strength = idx <= 1 ? 0.24 : idx <= 3 ? 0.14 : 0.18;
      m.emissive.copy(blackColor).lerp(tmpColor, h);
      m.emissiveIntensity = h * strength;
    });
  };

  const makeZoneMaterials = (yBounds: [number, number]) => {
    const frame = createRevealMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32, yBounds });
    // Brushed titanium/slate catches softbox specular highlights naturally
    const brushed = createRevealMaterial({ color: 0x3c4350, metalness: 0.85, roughness: 0.25, yBounds });
    const panel = createRevealMaterial({ color: 0x15181e, metalness: 0.15, roughness: 0.75, yBounds });
    const pcb = createRevealMaterial({ color: 0x161b24, metalness: 0.2, roughness: 0.65, yBounds });
    const copper = createRevealMaterial({ color: 0x5c4225, metalness: 0.76, roughness: 0.36, yBounds });
    // Pure monochrome off-state LED material (zero neon glow until focused)
    const led = track(
      new THREE.MeshStandardMaterial({
        color: 0x1a2230,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        roughness: 0.26,
        metalness: 0.14,
        toneMapped: false,
      })
    );
    const wire = track(new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.34 }));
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

  const chassisMats = makeZoneMaterials([-2.0, 2.0]);
  chassisMats.wire.opacity = 0.52;
  const moboMats = makeZoneMaterials([-1.2, 1.6]);
  const cpuMats = makeZoneMaterials([-0.1, 1.85]);
  const ramMats = makeZoneMaterials([-0.25, 1.3]);
  const gpuMats = makeZoneMaterials([-0.75, 0.2]);
  const fanMats = makeZoneMaterials([-1.4, 1.7]);

  const frontFanHaloMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.26,
      toneMapped: false,
    })
  );
  const topFanHaloMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.26,
      toneMapped: false,
    })
  );
  const rearFanHaloMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.26,
      toneMapped: false,
    })
  );

  const glassMat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial = isLow
    ? track(
        new THREE.MeshStandardMaterial({
          color: 0x111827,
          roughness: 0.14,
          metalness: 0.35,
          transparent: true,
          opacity: 0.14,
        })
      )
    : track(
        new THREE.MeshPhysicalMaterial({
          color: 0x141d2c,
          transmission: 0.88,
          roughness: 0.06,
          metalness: 0.05,
          thickness: 0.16,
          ior: 1.5,
          transparent: true,
          opacity: 1,
        })
      );
  const glassBaseOpacity = isLow ? 0.14 : 0.62;

  // Dedicated transparent metal trim material so glass frame completely vanishes & never clips monitor
  const glassTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x222c3c,
      metalness: 0.7,
      roughness: 0.42,
      transparent: true,
      opacity: 1,
    })
  );

  const traceMat = track(new THREE.LineBasicMaterial({ color: 0x2a364a, transparent: true, opacity: 0.55 }));
  const combMat = track(new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.18, roughness: 0.72 }));

  const makeRounded = (
    w: number,
    h: number,
    d: number,
    radius: number,
    mat: THREE.Material,
    _ignoredWire?: THREE.LineBasicMaterial
  ) => {
    void _ignoredWire;
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, radius));
    return new THREE.Mesh(geo, mat);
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

    const screwGeo = track(new THREE.CylinderGeometry(size * 0.022, size * 0.022, depth * 1.06, 8));
    screwGeo.rotateX(Math.PI / 2);
    const so = size * 0.44;
    [
      [-so, -so],
      [so, -so],
      [-so, so],
      [so, so],
    ].forEach(([sx, sy]) => {
      const screw = new THREE.Mesh(screwGeo, fanMats.brushed.material);
      screw.position.set(sx, sy, 0);
      group.add(screw);
    });

    const boreGeo = track(new THREE.TorusGeometry(bore, size * 0.025, isLow ? 6 : 10, isLow ? 18 : 30));
    group.add(new THREE.Mesh(boreGeo, metallicRing ? fanMats.brushed.material : fanMats.frame.material));

    const haloGeo = track(new THREE.TorusGeometry(bore * 0.92, size * 0.012, 8, isLow ? 18 : 30));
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

  // ── 1. Stealth Workstation Tower ──
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const topDeck = makeRounded(1.94, 0.13, 3.52, 0.035, chassisMats.frame.material, chassisMats.wire);
  topDeck.position.set(0, 1.88, 0);
  chassisGroup.add(topDeck);

  const ioBar = makeRounded(1.18, 0.025, 0.22, 0.008, chassisMats.panel.material);
  ioBar.position.set(0.18, 1.945, 1.46);
  const pwrRingGeo = track(new THREE.TorusGeometry(0.042, 0.008, 8, 24));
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

  const psuBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.15, roughness: 0.75 })
  );
  const psuShroud = makeRounded(1.76, 0.72, 3.28, 0.03, psuBodyMat, chassisMats.wire);
  psuShroud.position.set(0, -1.44, 0);
  const psuDiffuser = makeRounded(0.024, 0.026, 2.75, 0.006, chassisMats.led);
  psuDiffuser.position.set(0.888, -1.12, 0.05);
  const psuLowerStrip = makeRounded(0.02, 0.018, 2.75, 0.005, chassisMats.led);
  psuLowerStrip.position.set(0.888, -1.68, 0.05);
  chassisGroup.add(psuShroud, psuDiffuser, psuLowerStrip);

  // PSU shroud top ventilation slots (recessed dark slats)
  const ventSlotGeo = track(new THREE.BoxGeometry(0.68, 0.016, 0.045));
  for (let i = 0; i < 12; i++) {
    const slot = new THREE.Mesh(ventSlotGeo, combMat);
    slot.position.set(0.18, -1.076, -0.95 + i * 0.16);
    chassisGroup.add(slot);
  }

  // Motherboard with procedural PCB silkscreen CanvasTexture
  const moboGroup = new THREE.Group();
  root.add(moboGroup);
  const pcbCanvas = document.createElement("canvas");
  pcbCanvas.width = 512;
  pcbCanvas.height = 512;
  const pCtx = pcbCanvas.getContext("2d");
  if (pCtx) {
    pCtx.fillStyle = "#141923";
    pCtx.fillRect(0, 0, 512, 512);
    // Subtle orthogonal copper trace lines
    pCtx.strokeStyle = "rgba(100, 116, 139, 0.22)";
    pCtx.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) {
      const y = 32 + i * 26;
      pCtx.beginPath();
      pCtx.moveTo(40, y);
      pCtx.lineTo(472, y);
      pCtx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const x = 48 + i * 36;
      pCtx.beginPath();
      pCtx.moveTo(x, 24);
      pCtx.lineTo(x + (i % 2 === 0 ? 18 : -18), 160);
      pCtx.lineTo(x + (i % 2 === 0 ? 18 : -18), 460);
      pCtx.stroke();
    }
    // Standoff ring silkscreens
    pCtx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    pCtx.lineWidth = 2;
    [
      [24, 24], [256, 24], [488, 24],
      [24, 256], [256, 256], [488, 256],
      [24, 488], [256, 488], [488, 488],
    ].forEach(([sx, sy]) => {
      pCtx.beginPath();
      pCtx.arc(sx, sy, 8, 0, Math.PI * 2);
      pCtx.stroke();
    });
    // Audio isolation trace line
    pCtx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    pCtx.beginPath();
    pCtx.moveTo(28, 340);
    pCtx.lineTo(132, 340);
    pCtx.lineTo(132, 492);
    pCtx.stroke();
    // Stencil labels
    pCtx.fillStyle = "rgba(203, 213, 225, 0.32)";
    pCtx.font = '600 13px "JetBrains Mono", monospace';
    pCtx.fillText("EVALO ATX // Z-CORE", 168, 48);
    pCtx.fillText("PCIEX16_1", 190, 290);
    pCtx.fillText("M.2_GEN4", 210, 355);
    pCtx.fillText("DDR5_DIMM", 365, 130);
  }
  const pcbTex = track(new THREE.CanvasTexture(pcbCanvas));
  pcbTex.colorSpace = THREE.SRGBColorSpace;
  moboMats.pcb.material.map = pcbTex;
  moboMats.pcb.material.needsUpdate = true;

  moboGroup.add(makeRounded(0.08, 2.68, 2.4, 0.02, moboMats.pcb.material, moboMats.wire));

  // 9 real motherboard standoff screws around perimeter
  const standoffGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.036, 8));
  standoffGeo.rotateZ(Math.PI / 2);
  [-1.2, 0, 1.2].forEach((sy) => {
    [-1.06, 0, 1.06].forEach((sz) => {
      const st = new THREE.Mesh(standoffGeo, moboMats.brushed.material);
      st.position.set(0.048, sy, sz);
      moboGroup.add(st);
    });
  });

  // Rear I/O shield cutouts facing back
  const ioPortGeo = track(new THREE.BoxGeometry(0.14, 0.08, 0.035));
  for (let i = 0; i < 6; i++) {
    const port = new THREE.Mesh(ioPortGeo, combMat);
    port.position.set(0.12, 0.34 + i * 0.13, -1.11);
    moboGroup.add(port);
  }

  // Right-angle SATA header stack along front bottom edge
  const sataGeo = track(new RoundedBoxGeometry(0.11, 0.12, 0.16, 1, 0.01));
  [0, 0.14].forEach((dy) => {
    const sata = new THREE.Mesh(sataGeo, combMat);
    sata.position.set(0.08, -0.98 + dy, 1.08);
    moboGroup.add(sata);
  });

  // 4 Gold-capped audio capacitors at lower rear PCB corner
  const audioCapMat = track(new THREE.MeshStandardMaterial({ color: 0xb08a42, metalness: 0.72, roughness: 0.32 }));
  const audioCapGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 10));
  audioCapGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const ac = new THREE.Mesh(audioCapGeo, audioCapMat);
    ac.position.set(0.085, -0.82 - i * 0.11, -0.96);
    moboGroup.add(ac);
  }

  const rearArmor = makeRounded(0.32, 1.05, 0.36, 0.03, moboMats.frame.material, moboMats.wire);
  rearArmor.position.set(0.18, 0.65, -0.92);
  const rearArmorLed = makeRounded(0.02, 0.72, 0.028, 0.005, moboMats.led);
  rearArmorLed.position.set(0.345, 0.65, -0.9);
  moboGroup.add(rearArmor, rearArmorLed);

  const chipset = makeRounded(0.14, 0.62, 0.66, 0.022, moboMats.frame.material, moboMats.wire);
  chipset.position.set(0.1, -0.82, 0.68);
  const chipsetLed = makeRounded(0.018, 0.024, 0.5, 0.005, moboMats.led);
  chipsetLed.position.set(0.176, -0.68, 0.68);
  moboGroup.add(chipset, chipsetLed);

  const grommetGeo = track(new RoundedBoxGeometry(0.04, 0.42, 0.16, smallBevelSegs, 0.015));
  [0.58, -0.1, -0.74].forEach((yPos) => {
    const g = new THREE.Mesh(grommetGeo, combMat);
    g.position.set(0.045, yPos, 1.12);
    moboGroup.add(g);
  });

  const atxCurves = [-0.075, -0.045, -0.015, 0.015, 0.045, 0.075].map((yOff) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, 0.42 + yOff, 0.88),
      new THREE.Vector3(0.24, 0.42 + yOff, 1.06),
      new THREE.Vector3(0.22, 0.42 + yOff, 1.18),
      new THREE.Vector3(0.02, 0.42 + yOff, 1.24),
    ]);
    moboGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(c, isLow ? 12 : 20, 0.011, 6, false)), moboMats.panel.material));
    return c;
  });
  const combGeo = track(new RoundedBoxGeometry(0.026, 0.19, 0.036, 1, 0.006));
  [0.35, 0.65].forEach((t) => {
    const comb = new THREE.Mesh(combGeo, moboMats.brushed.material);
    comb.position.copy(atxCurves[2].getPointAt(t));
    moboGroup.add(comb);
  });

  // 8-pin CPU EPS power cable routing into upper-left corner
  const epsCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 1.28, -0.78),
    new THREE.Vector3(0.14, 1.48, -0.82),
    new THREE.Vector3(0.02, 1.56, -0.96),
  ]);
  moboGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(epsCurve, 12, 0.02, 6, false)), combMat));

  // VRM choke inductor row beside solid capacitors
  const chokeGeo = track(new RoundedBoxGeometry(0.095, 0.09, 0.09, 1, 0.012));
  for (let i = 0; i < 6; i++) {
    const choke = new THREE.Mesh(chokeGeo, combMat);
    choke.position.set(0.088, 0.05 + i * 0.15, -0.44);
    moboGroup.add(choke);
  }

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

  const pulseGeo = track(new THREE.SphereGeometry(0.022, 8, 8));
  const dataPulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; speed: number; phase: number }> = [];
  busCurves.forEach((curve, i) => {
    for (let j = 0; j < 2; j++) {
      const mesh = new THREE.Mesh(pulseGeo, moboMats.led);
      moboGroup.add(mesh);
      dataPulses.push({ mesh, curve, speed: 0.22 + i * 0.05, phase: j * 0.5 + i * 0.18 });
    }
  });

  // CPU, VRM & AIO Pump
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
  const infRingGeo = track(new THREE.TorusGeometry(0.165, 0.012, 10, isLow ? 20 : 36));
  infRingGeo.rotateY(Math.PI / 2);
  const infRing = new THREE.Mesh(infRingGeo, cpuMats.led);
  infRing.position.x = 0.138;
  const infInnerGeo = track(new THREE.TorusGeometry(0.09, 0.007, 8, isLow ? 16 : 24));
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

  const radBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32 })
  );
  const radFrame = makeRounded(1.12, 0.22, 2.32, 0.028, radBodyMat, cpuMats.wire);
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

  // DDR5 & Dual M.2
  const ramBodyGeo = track(new RoundedBoxGeometry(0.36, 1.04, 0.05, smallBevelSegs, 0.01));
  const ramBarGeo = track(new RoundedBoxGeometry(0.026, 0.98, 0.032, 1, 0.006));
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
  const m2Led = makeRounded(0.018, 0.024, 0.72, 0.005, ramMats.led);
  m2Led.position.set(0.072, 0.025, 0);
  const m2Secondary = makeRounded(0.1, 0.17, 0.72, 0.018, ramMats.frame.material, ramMats.wire);
  m2Secondary.position.set(0, -0.58, 0.08);
  nvmeGroup.add(m2Led, m2Secondary);

  // Flagship Triple-Fan GPU
  const gpuGroup = new THREE.Group();
  root.add(gpuGroup);
  const backplate = makeRounded(1.06, 0.032, 2.42, 0.01, gpuMats.brushed.material, gpuMats.wire);
  backplate.position.set(0, 0.19, 0);
  const gpuPcb = makeRounded(0.98, 0.028, 2.28, 0.008, gpuMats.pcb.material);
  gpuPcb.position.set(0, 0.145, 0);
  gpuGroup.add(backplate, gpuPcb);

  // Backplate flow-through vent slats & 4 corner mounting screws
  const bpVentGeo = track(new THREE.BoxGeometry(0.76, 0.014, 0.055));
  for (let i = 0; i < 6; i++) {
    const v = new THREE.Mesh(bpVentGeo, combMat);
    v.position.set(0.04, 0.205, 0.68 + i * 0.085);
    gpuGroup.add(v);
  }
  const bpScrewGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 8));
  [
    [-0.44, 0.208, -1.08],
    [0.44, 0.208, -1.08],
    [-0.44, 0.208, 1.08],
    [0.44, 0.208, 1.08],
  ].forEach(([sx, sy, sz]) => {
    const sc = new THREE.Mesh(bpScrewGeo, gpuMats.brushed.material);
    sc.position.set(sx, sy, sz);
    gpuGroup.add(sc);
  });

  // Machined GPU anti-sag support pillar resting down on the PSU shroud
  const sagBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.085, 0.04, 14)), gpuMats.brushed.material);
  sagBase.position.set(0.38, -0.82, 0.94);
  const sagPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.032, 0.66, 12)), combMat);
  sagPost.position.set(0.38, -0.49, 0.94);
  const sagCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.044, 0.044, 0.05, 12)), gpuMats.brushed.material);
  sagCollar.position.set(0.38, -0.2, 0.94);
  gpuGroup.add(sagBase, sagPost, sagCollar);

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
  const gpuTrimBar = makeRounded(0.022, 0.028, 2.18, 0.006, gpuMats.led);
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
  // Multi-strand sleeved 12VHPWR GPU power bundle + 2 machined cable combs
  const pwrCurves = [-0.055, -0.033, -0.011, 0.011, 0.033, 0.055].map((zOff) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.52, 0.06, 0.36 + zOff),
      new THREE.Vector3(0.75, 0.02, 0.38 + zOff),
      new THREE.Vector3(0.77, -0.62, 0.34 + zOff),
      new THREE.Vector3(0.45, -1.04, 0.32 + zOff),
    ]);
    gpuGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(c, isLow ? 12 : 20, 0.009, 6, false)), combMat));
    return c;
  });
  const gpuCombGeo = track(new RoundedBoxGeometry(0.032, 0.036, 0.16, 1, 0.006));
  [0.34, 0.68].forEach((t) => {
    const gComb = new THREE.Mesh(gpuCombGeo, gpuMats.brushed.material);
    gComb.position.copy(pwrCurves[2].getPointAt(t));
    gpuGroup.add(gComb);
  });

  // Case Fans
  const frontFans: Array<{ group: THREE.Group; rotor: THREE.Group }> = [];
  [1.04, 0.14, -0.76].forEach((yPos) => {
    const fan = makeFan120(0.84, true, frontFanHaloMat);
    fan.group.position.set(0, yPos, 1.54);
    chassisGroup.add(fan.group);
    frontFans.push(fan);
  });
  const topFan1 = makeFan120(0.86, false, topFanHaloMat);
  topFan1.group.rotation.x = Math.PI / 2;
  topFan1.group.position.set(0, 1.44, -0.46);
  const topFan2 = makeFan120(0.86, false, topFanHaloMat);
  topFan2.group.rotation.x = Math.PI / 2;
  topFan2.group.position.set(0, 1.44, 0.56);
  cpuAssemblyGroup.add(topFan1.group, topFan2.group);

  const rearFan = makeFan120(0.82, false, rearFanHaloMat);
  rearFan.group.position.set(0, 0.65, -1.58);
  chassisGroup.add(rearFan.group);

  // Tempered Glass Side Panel (fades completely to invisible when opened — zero monitor overlap)
  const glassGroup = new THREE.Group();
  root.add(glassGroup);
  glassGroup.add(makeRounded(0.04, 3.46, 3.24, 0.015, glassMat));
  const trimTop = makeRounded(0.05, 0.06, 3.28, 0.01, glassTrimMat);
  trimTop.position.set(0, 1.72, 0);
  const trimBot = makeRounded(0.05, 0.06, 3.28, 0.01, glassTrimMat);
  trimBot.position.set(0, -1.72, 0);
  const trimFront = makeRounded(0.05, 3.48, 0.06, 0.01, glassTrimMat);
  trimFront.position.set(0, 0, 1.62);
  const trimBack = makeRounded(0.05, 3.48, 0.06, 0.01, glassTrimMat);
  trimBack.position.set(0, 0, -1.62);
  glassGroup.add(trimTop, trimBot, trimFront, trimBack);

  // ── 1B. Outer Account-Routing Nodes & Converging Fiber Streams into Middle of PC (Steps 01 -> 02) ──
  const routingGroup = new THREE.Group();
  root.add(routingGroup);
  const rNodeBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x1d2432, metalness: 0.6, roughness: 0.48 }));
  const rNodeAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.28,
      toneMapped: false,
    })
  );
  const rFacultyLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.28,
      toneMapped: false,
    })
  );
  const rStudentLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.28,
      toneMapped: false,
    })
  );

  // Central routing prism inside the middle of the PC
  const corePrism = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.18, 0)), rNodeAccentMat);
  corePrism.position.set(0, -0.28, 0);
  routingGroup.add(corePrism);

  const routingStreams: Array<{
    curve: THREE.CatmullRomCurve3;
    lineMat: THREE.LineBasicMaterial;
    role: "student" | "faculty";
  }> = [];
  const rKbGeo = track(new RoundedBoxGeometry(0.36, 0.026, 0.26, 1, 0.006));
  const rScrGeo = track(new RoundedBoxGeometry(0.34, 0.22, 0.02, 1, 0.005));
  const rScreenPlaneGeo = track(new THREE.PlaneGeometry(0.28, 0.16));
  const pcCoreTarget = new THREE.Vector3(0, -0.28, 0);

  const routingNodes: Array<{ x: number; z: number; role: "student" | "faculty" }> = [
    // Left / front-left Student arc (Emerald packets)
    { x: -3.25, z: 2.35, role: "student" },
    { x: -2.05, z: 3.35, role: "student" },
    { x: -4.15, z: 0.85, role: "student" },
    { x: -0.95, z: 4.1, role: "student" },
    // Right / front-right Faculty arc (Cobalt packets)
    { x: 3.15, z: 2.25, role: "faculty" },
    { x: 1.95, z: 3.45, role: "faculty" },
    { x: 4.2, z: 0.75, role: "faculty" },
    { x: 1.15, z: 4.2, role: "faculty" },
  ];

  routingNodes.forEach((n) => {
    const dev = new THREE.Group();
    dev.position.set(n.x, -1.86, n.z);
    dev.lookAt(0, -1.86, 0);
    const kb = new THREE.Mesh(rKbGeo, rNodeBodyMat);
    // Hinged lid pivot keeps the screen panel 100% flush with zero floating box bleed
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.015, -0.12);
    lidPivot.rotation.x = -0.24;
    const scr = new THREE.Mesh(rScrGeo, rNodeBodyMat);
    scr.position.set(0, 0.11, 0);
    const screenFace = new THREE.Mesh(
      rScreenPlaneGeo,
      n.role === "faculty" ? rFacultyLedMat : rStudentLedMat
    );
    screenFace.position.set(0, 0.11, 0.012);
    lidPivot.add(scr, screenFace);
    dev.add(kb, lidPivot);
    routingGroup.add(dev);

    const start = new THREE.Vector3(n.x, -1.72, n.z);
    const mid = new THREE.Vector3(n.x * 0.45, -0.98, n.z * 0.48);
    const curve = new THREE.CatmullRomCurve3([start, mid, pcCoreTarget]);
    const lineMat = track(new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.25 }));
    routingGroup.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(28))), lineMat));
    routingStreams.push({ curve, lineMat, role: n.role });
  });

  // 16 satin signal packets streaming inward from the outer account nodes -> middle of PC
  const rPacketGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
  const routingPackets: Array<{ mesh: THREE.Mesh; streamIdx: number; speed: number; phase: number }> = [];
  routingStreams.forEach((s, idx) => {
    const mat = s.role === "faculty" ? rFacultyLedMat : rStudentLedMat;
    for (let j = 0; j < 2; j++) {
      const m = new THREE.Mesh(rPacketGeo, mat);
      routingGroup.add(m);
      routingPackets.push({ mesh: m, streamIdx: idx, speed: 0.34 + (idx % 3) * 0.06, phase: j * 0.5 + idx * 0.11 });
    }
  });

  // ── 2. Companion Dark Matte-Glass OMR Scanner Wing (Steps 05–06) ──
  const scannerUnit = createOmrScannerUnit(quality, 0.78);
  scannerUnit.group.position.set(-3.65, -1.78, 0.45);
  scannerUnit.group.rotation.y = 0.16;
  root.add(scannerUnit.group);

  // ── 3. Companion 16:9 3D Monitor with Dark-Mode Story CanvasTexture (Steps 07, 08, 10, 12) ──
  const monitorCanvas = createMonitorCanvas(quality);
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(3.85, -1.86, 0.45);
  monitorGroup.rotation.y = -0.2;
  root.add(monitorGroup);

  const monStandMat = track(
    new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32 })
  );
  const monAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.28,
      toneMapped: false,
    })
  );

  const standBase = makeRounded(1.12, 0.07, 0.68, 0.016, monStandMat, chassisMats.wire);
  standBase.position.y = 0.035;
  const standNeck = makeRounded(0.14, 1.02, 0.1, 0.018, monStandMat);
  standNeck.position.set(0, 0.52, -0.12);
  monitorGroup.add(standBase, standNeck);

  // Screen center sits at local y = 1.28 -> world y = -0.58
  const screenHolder = new THREE.Group();
  screenHolder.position.set(0, 1.28, 0);
  monitorGroup.add(screenHolder);

  const monFrame = makeRounded(2.38, 1.4, 0.08, 0.022, monStandMat);
  const monScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(2.24, 1.26)), monitorCanvas.material);
  monScreen.position.z = 0.044;
  // Thin bottom status chin strip that illuminates subtly with active story accent
  const monChinLed = makeRounded(1.6, 0.012, 0.018, 0.003, monAccentMat);
  monChinLed.position.set(0, -0.665, 0.044);
  screenHolder.add(monFrame, monScreen, monChinLed);

  let pulseTime = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      pulseTime += reducedMotion ? 0 : dt;
      const accentHex = activeChapter.accentColor;

      // Per-part monochrome-to-focus highlight factors (ALL 0 on 01 / OVERVIEW!)
      const routingLeadIn = smoothstep(0.03, 0.09, p) * (1 - smoothstep(0.16, 0.21, p));
      const routingH = Math.max(computeZoneHighlight("intro", p, ["routing-sso"]), routingLeadIn);
      const psuH = computeZoneHighlight("intro", p, ["psu"]);
      const moboH = computeZoneHighlight("intro", p, ["mobo"]);
      const cpuH = computeZoneHighlight("intro", p, ["cpu"]);
      const radH = computeZoneHighlight("intro", p, ["radiator"]);
      const ramH = computeZoneHighlight("intro", p, ["ram"]);
      const gpuRoutingH = computeZoneHighlight("intro", p, ["routing-sso"]);
      const gpuLobbyH = computeZoneHighlight("intro", p, ["gpu-lobby"]);
      const gpuH = Math.max(gpuRoutingH, gpuLobbyH);
      const gpuAccentHex =
        gpuRoutingH >= gpuLobbyH ? HARDWARE_ACCENTS.cobalt.num : HARDWARE_ACCENTS.coral.num;
      const fanH = computeZoneHighlight("intro", p, ["fans-keys"]);
      const scannerH = computeZoneHighlight("intro", p, ["scanner", "scanner-override"]);
      const overrideH = computeZoneHighlight("intro", p, ["scanner-override"]);
      const monitorH = computeZoneHighlight("intro", p, [
        "gpu-lobby",
        "monitor-guard",
        "fans-keys",
        "monitor-sort",
      ]);

      // Keep all PBR hardware revealed smoothly from the start so 01 / OVERVIEW reads cleanly as stealth charcoal
      const baseRev = 0.98;
      setRevealGroup(chassisMats.handles, baseRev, accentHex);
      setRevealGroup(moboMats.handles, baseRev, accentHex);
      setRevealGroup(cpuMats.handles, baseRev, accentHex);
      setRevealGroup(ramMats.handles, baseRev, accentHex);
      setRevealGroup(gpuMats.handles, baseRev, accentHex);
      setRevealGroup(fanMats.handles, baseRev, accentHex);
      setRevealGroup(scannerUnit.revealHandles, smoothstep(0.26, 0.36, p), accentHex);

      // Focus-only satin color tint on each focused hardware unit's actual 3D body (outer PC case stays monochrome!)
      tmpColor.setHex(HARDWARE_ACCENTS.cobalt.num);
      psuBodyMat.emissive.copy(blackColor).lerp(tmpColor, psuH);
      psuBodyMat.emissiveIntensity = psuH * 0.22;

      tmpColor.setHex(HARDWARE_ACCENTS.cobalt.num);
      radBodyMat.emissive.copy(blackColor).lerp(tmpColor, radH);
      radBodyMat.emissiveIntensity = radH * 0.24;

      applyUnitBodyTint(moboMats.handles, HARDWARE_ACCENTS.emerald.num, moboH);
      applyUnitBodyTint(cpuMats.handles, HARDWARE_ACCENTS.emerald.num, cpuH);
      applyUnitBodyTint(ramMats.handles, HARDWARE_ACCENTS.amber.num, ramH);
      applyUnitBodyTint(gpuMats.handles, gpuAccentHex, gpuH);
      applyUnitBodyTint(fanMats.handles, HARDWARE_ACCENTS.emerald.num, fanH);

      // Focus-only satin LED strips (~0.88–0.95 — clearly colored, still under 1.28 bloom threshold!)
      const subtleBreath = 0.96 + Math.sin(pulseTime * 2.2) * 0.04;
      applyFocusLed(chassisMats.led, HARDWARE_ACCENTS.cobalt.num, psuH, 0.86 * subtleBreath);
      applyFocusLed(moboMats.led, HARDWARE_ACCENTS.emerald.num, moboH, 0.94 * subtleBreath);
      applyFocusLed(cpuMats.led, HARDWARE_ACCENTS.emerald.num, cpuH, 0.94 * subtleBreath);
      applyFocusLed(ramMats.led, HARDWARE_ACCENTS.amber.num, ramH, 0.9 * subtleBreath);
      applyFocusLed(gpuMats.led, gpuAccentHex, gpuH, 0.94 * subtleBreath);

      applyFocusLed(frontFanHaloMat, HARDWARE_ACCENTS.emerald.num, fanH, 0.9 * subtleBreath);
      applyFocusLed(rearFanHaloMat, HARDWARE_ACCENTS.emerald.num, fanH, 0.88 * subtleBreath);
      applyFocusLed(topFanHaloMat, HARDWARE_ACCENTS.cobalt.num, radH, 0.9 * subtleBreath);

      // Animate outer Account-Routing nodes & converging packets streaming into middle of PC
      routingGroup.visible = p > 0.02 && p < 0.23;
      if (routingGroup.visible) {
        applyFocusLed(rFacultyLedMat, HARDWARE_ACCENTS.cobalt.num, routingH, 0.68 * subtleBreath);
        applyFocusLed(rStudentLedMat, HARDWARE_ACCENTS.emerald.num, routingH, 0.66 * subtleBreath);
        applyFocusLed(rNodeAccentMat, HARDWARE_ACCENTS.cobalt.num, routingH, 0.7 * subtleBreath);
        if (!reducedMotion) {
          corePrism.rotation.y += dt * 0.9;
          corePrism.rotation.x += dt * 0.4;
        }
        routingStreams.forEach((st) => {
          tmpColor.setHex(st.role === "faculty" ? HARDWARE_ACCENTS.cobalt.num : HARDWARE_ACCENTS.emerald.num);
          st.lineMat.color.setHex(0x334155).lerp(tmpColor, routingH);
          st.lineMat.opacity = 0.14 + routingH * 0.48;
        });
        routingPackets.forEach((pk) => {
          const st = routingStreams[pk.streamIdx];
          st.curve.getPointAt((pulseTime * pk.speed + pk.phase) % 1, pk.mesh.position);
        });
      }

      // Tint motherboard trace line & glass edge subtly only when active
      tmpColor.setHex(HARDWARE_ACCENTS.emerald.num);
      traceMat.color.setHex(0x2a364a).lerp(tmpColor, moboH);
      traceMat.opacity = 0.3 + moboH * 0.5;

      // All internal PC components stay seated neatly inside the tower on 01 / OVERVIEW
      moboGroup.position.set(-0.77 + moboH * 0.06, 0.2, -0.18);
      cpuAssemblyGroup.position.set(0, radH * 0.05, 0);
      pumpBlock.position.set(-0.42 + cpuH * 0.08, 0.48, -0.18);
      ramSticks.forEach((stick, i) => {
        stick.position.set(-0.52 + ramH * 0.08, 0.56, 0.42 + i * 0.13);
      });
      nvmeGroup.position.set(-0.62 + ramH * 0.06, 0.06, 0.16);
      gpuGroup.position.set(-0.14 + gpuH * 0.1, -0.26, -0.02);

      // Slide/fade tempered glass AND metal trim completely invisible while open (zero monitor clipping!)
      const glassOpen = smoothstep(0.05, 0.11, p);
      const glassVis = 1 - glassOpen;
      glassGroup.position.set(0.95 + glassOpen * 0.43, 0, 0);
      glassGroup.rotation.y = 0;
      glassMat.opacity = glassVis * glassBaseOpacity;
      glassTrimMat.opacity = glassVis;
      glassGroup.visible = glassOpen < 0.96;

      // Companion OMR Scanner Wing (appears cleanly for steps 05–06)
      scannerUnit.group.visible = p > 0.24;
      const scanStoryP = computeChapterStoryProgress(p, activeChapter);
      const scanProg =
        activeChapter.activeZone === "scanner"
          ? scanStoryP
          : activeChapter.activeZone === "scanner-override"
          ? 0.52 + scanStoryP * 0.48
          : 0;
      scannerUnit.update(
        scanProg,
        scannerH,
        overrideH,
        overrideH > 0.3 ? HARDWARE_ACCENTS.coral.num : HARDWARE_ACCENTS.amber.num,
        reducedMotion,
        dt
      );

      // Companion 3D Monitor (appears cleanly from step 07 onward with real dark-mode story UI)
      monitorGroup.visible = p > 0.42;
      const storyP = computeChapterStoryProgress(p, activeChapter);
      let monMode: MonitorScreenMode = "standby";
      let monAccentHex: number = HARDWARE_ACCENTS.cobalt.num;
      let monOverride = false;
      if (activeChapter.activeZone === "gpu-lobby") {
        monMode = "lobby";
        monAccentHex = HARDWARE_ACCENTS.cobalt.num;
      } else if (activeChapter.activeZone === "monitor-guard") {
        monMode = "focus-guard";
        monAccentHex = storyP >= 0.62 ? HARDWARE_ACCENTS.coral.num : storyP >= 0.32 ? HARDWARE_ACCENTS.amber.num : HARDWARE_ACCENTS.emerald.num;
      } else if (activeChapter.activeZone === "fans-keys") {
        monMode = "answer-keys";
        monAccentHex = HARDWARE_ACCENTS.emerald.num;
      } else if (activeChapter.activeZone === "monitor-sort") {
        monMode = "gradebook-sort";
        monAccentHex = HARDWARE_ACCENTS.emerald.num;
      } else if (scannerH > 0.12) {
        monMode = "omr";
        monOverride = overrideH > 0.3;
        monAccentHex = monOverride ? HARDWARE_ACCENTS.amber.num : HARDWARE_ACCENTS.emerald.num;
      }
      monitorCanvas.update(monMode, storyP, monOverride);
      applyFocusLed(monAccentMat, monAccentHex, monitorH, 0.88 * subtleBreath);
      tmpColor.setHex(monAccentHex);
      monStandMat.emissive.copy(blackColor).lerp(tmpColor, monitorH);
      monStandMat.emissiveIntensity = monitorH * 0.16;

      // Subtle steady fan rotation (slightly faster only on active fan/gpu chapters)
      if (!reducedMotion) {
        const baseSpin = dt * 1.4;
        const fd = baseSpin * (1 + fanH * 2.2);
        frontFans.forEach((f) => (f.rotor.rotation.z -= fd));
        rearFan.rotor.rotation.z -= fd * 0.9;
        topFan1.rotor.rotation.z -= baseSpin * (1 + radH * 1.8);
        topFan2.rotor.rotation.z -= baseSpin * (1 + radH * 1.8);
        gpuFans.forEach((f) => (f.rotor.rotation.z -= baseSpin * (1 + gpuH * 2.8)));
      }

      dataPulses.forEach((dp) => {
        dp.mesh.visible = moboH > 0.08;
        const t = (pulseTime * dp.speed + dp.phase) % 1;
        dp.curve.getPointAt(t, dp.mesh.position);
      });

      return Math.max(routingH, psuH, moboH, cpuH, radH, ramH, gpuH, fanH, scannerH, monitorH);
    },
    dispose: () => {
      scannerUnit.dispose();
      monitorCanvas.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
