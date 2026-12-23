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

function createExcelSheetTexture(isLow: boolean): THREE.CanvasTexture {
  const scale = isLow ? 0.5 : 1;
  const w = 256;
  const h = 320;
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(w * scale);
  canvas.height = Math.floor(h * scale);
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = "#0F1623";
    ctx.fillRect(0, 0, w, h);

    // Header bar
    ctx.fillStyle = "#0B241B";
    ctx.fillRect(0, 0, w, 38);
    ctx.strokeStyle = "#10B981";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.lineTo(w, 38);
    ctx.stroke();

    ctx.fillStyle = "#6EE7B7";
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText("A–Z EXPORT .XLSX", 14, 24);

    // Synthetic anonymized placeholder rows
    const rows = [
      ["Alba, J.", "47/50", "94%"],
      ["Cruz, M.", "42/50", "84%"],
      ["Flores, K.", "39/50", "78%"],
      ["Navarro, R.", "45/50", "90%"],
      ["Reyes, T.", "34/50", "68%"],
      ["Torres, V.", "48/50", "96%"],
    ];

    ctx.font = '500 11px "JetBrains Mono", monospace';
    rows.forEach((r, idx) => {
      const y = 66 + idx * 38;
      ctx.fillStyle = idx % 2 === 0 ? "#131C2B" : "#101826";
      ctx.fillRect(10, y - 16, w - 20, 30);
      ctx.fillStyle = "#10B981";
      ctx.fillRect(10, y - 16, 3, 30);
      ctx.fillStyle = "#CBD5E1";
      ctx.fillText(r[0], 22, y + 3);
      ctx.fillStyle = "#94A3B8";
      ctx.fillText(r[1], 146, y + 3);
      ctx.fillStyle = "#6EE7B7";
      ctx.fillText(r[2], 208, y + 3);
    });

    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isLow ? 1 : 4;
  return tex;
}

/**
 * View 01 Artifact (/network) — Enterprise 42U Server Cabinet & Grounded Campus Network Topology.
 *   - Every desk, lab table, switch pedestal, server rack, and .xlsx pipeline rack sits flush on FLOOR_Y (-0.50).
 *   - Every laptop & monitor uses a hinged lid pivot + flush FrontSide PlaneGeometry screen (zero box bleed).
 *   - Multi-hop signal packets visualize real campus routing:
 *       West Lab Tables (6 laptops) -> Classroom PoE Switch -> 42U Core Switch / Auth Blade
 *       North Faculty Desks (2)     -> Faculty Gateway      -> 42U Core Switch
 *       Study Circle Peer Broadcast -> Laptop #1 -> Switch  -> Classmate Laptops
 *       NVMe DB Storage Array       -> Dual Fiber Conduits  -> Grounded 5-Tier .xlsx Pipeline Rack
 */
export function createNetworkArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const FLOOR_Y = -0.5;

  const baseMat = createRevealMaterial({ color: 0x15181e, metalness: 0.15, roughness: 0.75, yBounds: [-0.8, 2.0] });
  const frameMat = createRevealMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32, yBounds: [-0.8, 2.0] });
  const brushedMat = createRevealMaterial({ color: 0x3c4350, metalness: 0.85, roughness: 0.25, yBounds: [-0.8, 2.0] });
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
        roughness: 0.26,
        side: THREE.FrontSide,
        toneMapped: false,
      })
    );

  const applyFocus = (mat: THREE.MeshStandardMaterial, hex: number, h: number, maxIntensity = 0.92) => {
    tmpColor.setHex(hex);
    mat.color.copy(offBase).lerp(tmpColor, h);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * maxIntensity;
  };
  const applyBodyTint = (mat: THREE.MeshStandardMaterial, hex: number, h: number, strength = 0.22) => {
    tmpColor.setHex(hex);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * strength;
  };

  // Dedicated body materials per zone so ONLY the active zone colors
  const rackFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32 }));
  const rackBrushedMat = track(new THREE.MeshStandardMaterial({ color: 0x3c4350, metalness: 0.82, roughness: 0.28 }));
  const darkRecessMat = track(new THREE.MeshStandardMaterial({ color: 0x0e131b, metalness: 0.2, roughness: 0.78 }));
  const sideGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x182233,
      metalness: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    })
  );

  const studentBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.7, roughness: 0.36 }));
  const facultyBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.7, roughness: 0.36 }));
  const labTableMat = track(new THREE.MeshStandardMaterial({ color: 0x1a1f29, metalness: 0.35, roughness: 0.62 }));
  const excelSlabMat = track(new THREE.MeshStandardMaterial({ color: 0x232730, metalness: 0.72, roughness: 0.34 }));
  const excelRailMat = track(new THREE.MeshStandardMaterial({ color: 0x3c4350, metalness: 0.82, roughness: 0.28 }));

  const cobaltLed = makeLed();
  const amberLed = makeLed();
  const coralLed = makeLed();
  const emeraldLed = makeLed();

  const makeRounded = (w: number, h: number, d: number, r: number, mat: THREE.Material) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, r));
    return new THREE.Mesh(geo, mat);
  };

  // Shared laptop geometry & factory (hinged lidPivot + flush FrontSide screen — ZERO box bleed)
  const laptopBaseGeo = track(new RoundedBoxGeometry(0.4, 0.022, 0.28, 1, 0.005));
  const laptopKeyGeo = track(new THREE.BoxGeometry(0.32, 0.006, 0.13));
  const laptopPadGeo = track(new THREE.BoxGeometry(0.11, 0.005, 0.065));
  const laptopLidGeo = track(new RoundedBoxGeometry(0.39, 0.23, 0.016, 1, 0.004));
  const laptopScreenGeo = track(new THREE.PlaneGeometry(0.33, 0.185));

  const makeLaptopUnit = (screenMat: THREE.MeshStandardMaterial) => {
    const dev = new THREE.Group();
    const base = new THREE.Mesh(laptopBaseGeo, studentBodyMat);
    base.position.y = 0.011;
    const keys = new THREE.Mesh(laptopKeyGeo, darkRecessMat);
    keys.position.set(0, 0.022, -0.02);
    const pad = new THREE.Mesh(laptopPadGeo, darkRecessMat);
    pad.position.set(0, 0.022, 0.088);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.02, -0.125);
    lidPivot.rotation.x = -0.24;

    const lid = new THREE.Mesh(laptopLidGeo, studentBodyMat);
    lid.position.set(0, 0.115, 0);
    const screen = new THREE.Mesh(laptopScreenGeo, screenMat);
    screen.position.set(0, 0.115, 0.0095); // Flush on inner face, FrontSide only

    lidPivot.add(lid, screen);
    dev.add(base, keys, pad, lidPivot);
    return dev;
  };

  const root = new THREE.Group();

  // ── 0. Expanded Raised Data-Center Plinth & Floor Cable Raceways ──
  const plinth = makeRounded(5.8, 0.16, 4.8, 0.035, baseMat.material);
  plinth.position.y = FLOOR_Y - 0.08;
  root.add(plinth);

  const subGrid = new THREE.GridHelper(5.4, 18, 0x263245, 0x151d2b);
  subGrid.position.y = FLOOR_Y + 0.002;
  track(subGrid.geometry);
  if (Array.isArray(subGrid.material)) subGrid.material.forEach(track);
  else track(subGrid.material);
  root.add(subGrid);

  // Recessed floor cable raceway strips connecting all 4 zones cleanly
  const raceWest = makeRounded(1.22, 0.016, 0.18, 0.004, brushedMat.material);
  raceWest.position.set(-0.62, FLOOR_Y + 0.008, 0.15);
  const raceNorth = makeRounded(0.18, 0.016, 1.52, 0.004, brushedMat.material);
  raceNorth.position.set(0, FLOOR_Y + 0.008, -0.76);
  const raceEast = makeRounded(1.98, 0.016, 0.22, 0.004, brushedMat.material);
  raceEast.position.set(1.02, FLOOR_Y + 0.008, 0.15);
  root.add(raceWest, raceNorth, raceEast);

  // ── 1. Center: 42U Enterprise Open-Frame Server Cabinet (grounded on FLOOR_Y) ──
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0, FLOOR_Y, 0);
  root.add(rackGroup);

  const rackBase = makeRounded(1.26, 0.1, 1.38, 0.02, rackBrushedMat);
  rackBase.position.y = 0.05;
  const rackRoof = makeRounded(1.26, 0.1, 1.38, 0.02, rackBrushedMat);
  rackRoof.position.y = 2.07;
  rackGroup.add(rackBase, rackRoof);

  // Top exhaust fan discs on cabinet roof
  const roofFanGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 18));
  [-0.28, 0.28].forEach((fz) => {
    const rf = new THREE.Mesh(roofFanGeo, darkRecessMat);
    rf.position.set(0, 2.125, fz);
    rackGroup.add(rf);
  });

  // 4 Vertical Corner Rack Posts
  const postGeo = track(new RoundedBoxGeometry(0.065, 2.02, 0.065, 1, 0.01));
  [
    [-0.58, 1.06, -0.64],
    [0.58, 1.06, -0.64],
    [-0.58, 1.06, 0.64],
    [0.58, 1.06, 0.64],
  ].forEach(([px, py, pz]) => {
    const post = new THREE.Mesh(postGeo, rackFrameMat);
    post.position.set(px, py, pz);
    rackGroup.add(post);
  });

  // Smoked translucent side glass panels + rear mesh door
  const sideGlassGeo = track(new THREE.PlaneGeometry(1.22, 1.92));
  [-0.6, 0.6].forEach((sx) => {
    const sg = new THREE.Mesh(sideGlassGeo, sideGlassMat);
    sg.position.set(sx, 1.06, 0);
    sg.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
    rackGroup.add(sg);
  });
  const rearDoor = makeRounded(1.12, 1.92, 0.04, 0.01, darkRecessMat);
  rearDoor.position.set(0, 1.06, -0.64);
  rackGroup.add(rearDoor);

  // Vertical front cable-management ducts
  const ductGeo = track(new RoundedBoxGeometry(0.07, 1.88, 0.09, 1, 0.01));
  [-0.49, 0.49].forEach((dx) => {
    const duct = new THREE.Mesh(ductGeo, darkRecessMat);
    duct.position.set(dx, 1.06, 0.54);
    rackGroup.add(duct);
  });

  // 5 Distinct Internal Rack Units (bottom -> top)
  const bladeBodyGeo = track(new RoundedBoxGeometry(0.92, 0.25, 1.04, 1, 0.012));

  // (a) 2U Bottom UPS Power Unit
  const upsBlade = new THREE.Mesh(bladeBodyGeo, rackFrameMat);
  upsBlade.position.set(0, 0.24, -0.02);
  const upsVent = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.12, 0.015)), darkRecessMat);
  upsVent.position.set(-0.08, 0.24, 0.505);
  rackGroup.add(upsBlade, upsVent);

  // (b) 2U 8-Bay NVMe Database Storage Array (Emerald link pips)
  const dbBlade = new THREE.Mesh(bladeBodyGeo, rackFrameMat);
  dbBlade.position.set(0, 0.58, -0.02);
  rackGroup.add(dbBlade);
  const caddyGeo = track(new RoundedBoxGeometry(0.18, 0.085, 0.024, 1, 0.004));
  const pipGeo = track(new THREE.BoxGeometry(0.036, 0.014, 0.012));
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const cx = -0.31 + col * 0.205;
      const cy = 0.53 + row * 0.105;
      const caddy = new THREE.Mesh(caddyGeo, rackBrushedMat);
      caddy.position.set(cx, cy, 0.505);
      const pip = new THREE.Mesh(pipGeo, emeraldLed);
      pip.position.set(cx + 0.06, cy, 0.52);
      rackGroup.add(caddy, pip);
    }
  }

  // (c) 2U Evalo Grading & OMR Compute Server
  const computeBlade = new THREE.Mesh(bladeBodyGeo, rackFrameMat);
  computeBlade.position.set(0, 0.94, -0.02);
  const cGrilleGeo = track(new THREE.BoxGeometry(0.03, 0.15, 0.018));
  for (let i = 0; i < 10; i++) {
    const slat = new THREE.Mesh(cGrilleGeo, darkRecessMat);
    slat.position.set(-0.34 + i * 0.075, 0.94, 0.505);
    rackGroup.add(slat);
  }
  rackGroup.add(computeBlade);

  // (d) 2U Microsoft Entra ID Auth & SSO Blade (Cobalt status bar)
  const authBlade = new THREE.Mesh(bladeBodyGeo, rackBrushedMat);
  authBlade.position.set(0, 1.3, -0.02);
  const authStrip = makeRounded(0.76, 0.028, 0.022, 0.005, cobaltLed);
  authStrip.position.set(0, 1.3, 0.505);
  rackGroup.add(authBlade, authStrip);

  // (e) Top 1U 24-Port Core Fiber Switch & Patch Panel
  const switchBody = makeRounded(0.92, 0.18, 1.0, 0.01, rackFrameMat);
  switchBody.position.set(0, 1.64, -0.02);
  rackGroup.add(switchBody);
  const portGeo = track(new THREE.BoxGeometry(0.044, 0.036, 0.016));
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 10; col++) {
      const port = new THREE.Mesh(portGeo, darkRecessMat);
      port.position.set(-0.34 + col * 0.075, 1.61 + row * 0.056, 0.485);
      rackGroup.add(port);
    }
  }
  // 4 vertical braided patch cables curving cleanly from switch ports into side cable ducts
  [-0.32, -0.18, 0.18, 0.32].forEach((px, i) => {
    const targetX = px < 0 ? -0.49 : 0.49;
    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 1.62, 0.49),
      new THREE.Vector3((px + targetX) * 0.5, 1.56, 0.58),
      new THREE.Vector3(targetX, 1.32 - (i % 2) * 0.18, 0.56),
      new THREE.Vector3(targetX, 0.92, 0.54),
    ]);
    rackGroup.add(
      new THREE.Mesh(
        track(new THREE.TubeGeometry(pCurve, isLow ? 10 : 16, 0.012, 6, false)),
        darkRecessMat
      )
    );
  });

  // ── 2. North: Faculty Gateway Pedestal & 2 Grounded 4-Leg Dual-Monitor Desks ──
  const facGateway = new THREE.Group();
  facGateway.position.set(0, FLOOR_Y, -1.52);
  root.add(facGateway);
  const gwBody = makeRounded(0.52, 0.32, 0.32, 0.016, facultyBodyMat);
  gwBody.position.y = 0.16;
  const gwLed = makeRounded(0.36, 0.02, 0.02, 0.004, coralLed);
  gwLed.position.set(0, 0.24, 0.162);
  facGateway.add(gwBody, gwLed);

  const deskTopGeo = track(new RoundedBoxGeometry(0.96, 0.04, 0.5, 1, 0.008));
  const fLegGeo = track(new THREE.BoxGeometry(0.04, 0.36, 0.04));
  const fBaseGeo = track(new RoundedBoxGeometry(0.22, 0.02, 0.16, 1, 0.004));
  const fPoleGeo = track(new THREE.CylinderGeometry(0.02, 0.024, 0.24, 10));
  const fBarGeo = track(new THREE.BoxGeometry(0.42, 0.024, 0.028));
  const fMonGeo = track(new RoundedBoxGeometry(0.38, 0.24, 0.022, 1, 0.005));
  const fScreenGeo = track(new THREE.PlaneGeometry(0.34, 0.195));
  const fKbGeo = track(new THREE.BoxGeometry(0.38, 0.012, 0.13));

  const facultyAnchors: THREE.Vector3[] = [];
  [-1.08, 1.08].forEach((fx) => {
    const fc = new THREE.Group();
    fc.position.set(fx, FLOOR_Y, -1.72);
    // 4 solid legs grounded strictly on FLOOR_Y (local y = 0)
    [
      [-0.42, -0.19],
      [0.42, -0.19],
      [-0.42, 0.19],
      [0.42, 0.19],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(fLegGeo, labTableMat);
      leg.position.set(lx, 0.18, lz);
      fc.add(leg);
    });
    const tabletop = new THREE.Mesh(deskTopGeo, facultyBodyMat);
    tabletop.position.y = 0.36;
    const kb = new THREE.Mesh(fKbGeo, darkRecessMat);
    kb.position.set(0, 0.386, 0.1);
    const vesaBase = new THREE.Mesh(fBaseGeo, rackBrushedMat);
    vesaBase.position.set(0, 0.39, -0.12);
    const vesaPole = new THREE.Mesh(fPoleGeo, rackBrushedMat);
    vesaPole.position.set(0, 0.51, -0.12);
    const vesaBar = new THREE.Mesh(fBarGeo, rackBrushedMat);
    vesaBar.position.set(0, 0.58, -0.1);
    fc.add(tabletop, kb, vesaBase, vesaPole, vesaBar);

    [-0.21, 0.21].forEach((ox) => {
      const monPivot = new THREE.Group();
      monPivot.position.set(ox, 0.58, -0.07);
      monPivot.rotation.y = ox < 0 ? 0.14 : -0.14;
      const monShell = new THREE.Mesh(fMonGeo, facultyBodyMat);
      const monScr = new THREE.Mesh(fScreenGeo, coralLed);
      monScr.position.z = 0.0125; // Flush on front face, FrontSide only
      monPivot.add(monShell, monScr);
      fc.add(monPivot);
    });

    root.add(fc);
    facultyAnchors.push(new THREE.Vector3(fx, FLOOR_Y + 0.38, -1.58));
  });

  // ── 3. West: Classroom PoE Edge Switch & 2 Grounded 4-Leg Lab Tables (6 Student Laptops) ──
  const clsSwitch = new THREE.Group();
  clsSwitch.position.set(-1.22, FLOOR_Y, 0.15);
  root.add(clsSwitch);
  const swPed = makeRounded(0.36, 0.28, 0.56, 0.016, studentBodyMat);
  swPed.position.y = 0.14;
  const swLed = makeRounded(0.02, 0.022, 0.42, 0.004, amberLed);
  swLed.position.set(0.182, 0.2, 0);
  const apMast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 10)), rackBrushedMat);
  apMast.position.set(0, 0.42, 0);
  const apDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.12, 0.036, 16)), studentBodyMat);
  apDisc.position.set(0, 0.57, 0);
  const apRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.09, 0.009, 8, 24)), amberLed);
  apRing.rotation.x = Math.PI / 2;
  apRing.position.set(0, 0.59, 0);
  clsSwitch.add(swPed, swLed, apMast, apDisc, apRing);

  const labTopGeo = track(new RoundedBoxGeometry(0.62, 0.04, 1.38, 1, 0.008));
  const labLegGeo = track(new THREE.BoxGeometry(0.036, 0.34, 0.036));
  const labTrayGeo = track(new THREE.BoxGeometry(0.28, 0.03, 1.06));
  const studentAnchors: THREE.Vector3[] = [];

  [-0.68, 0.96].forEach((tz) => {
    const tbl = new THREE.Group();
    tbl.position.set(-2.05, FLOOR_Y, tz);
    // 4 solid legs grounded strictly on FLOOR_Y (local y = 0)
    [
      [-0.25, -0.6],
      [0.25, -0.6],
      [-0.25, 0.6],
      [0.25, 0.6],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(labLegGeo, labTableMat);
      leg.position.set(lx, 0.17, lz);
      tbl.add(leg);
    });
    const top = new THREE.Mesh(labTopGeo, labTableMat);
    top.position.y = 0.34;
    const tray = new THREE.Mesh(labTrayGeo, darkRecessMat);
    tray.position.y = 0.24;
    tbl.add(top, tray);

    // 3 Student Laptops seated flush on tabletop top surface (local y = 0.36)
    [-0.44, 0, 0.44].forEach((lz) => {
      const laptop = makeLaptopUnit(amberLed);
      laptop.position.set(0.02, 0.36, lz);
      laptop.rotation.y = Math.PI / 2; // Facing +X toward PoE switch & core rack
      tbl.add(laptop);
      studentAnchors.push(new THREE.Vector3(-2.05 + 0.14, FLOOR_Y + 0.45, tz + lz));
    });

    root.add(tbl);
  });

  // ── 4. East: Grounded 5-Tier .xlsx Gradebook Pipeline Rack ──
  const excelGroup = new THREE.Group();
  excelGroup.position.set(2.05, FLOOR_Y, 0.15);
  root.add(excelGroup);

  const excelBase = makeRounded(1.12, 0.16, 1.36, 0.02, excelSlabMat);
  excelBase.position.y = 0.08;
  const excelTopCap = makeRounded(1.12, 0.05, 1.36, 0.012, excelRailMat);
  excelTopCap.position.y = 1.56;
  excelGroup.add(excelBase, excelTopCap);

  // 4 Vertical brushed-titanium guide pillars supporting all 5 worksheet stages (ZERO floating!)
  const pillarGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 1.48, 12));
  [
    [-0.46, -0.58],
    [0.46, -0.58],
    [-0.46, 0.58],
    [0.46, 0.58],
  ].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(pillarGeo, excelRailMat);
    pil.position.set(px, 0.82, pz);
    excelGroup.add(pil);
  });

  const excelSheetTex = track(createExcelSheetTexture(isLow));
  const excelSheetMat = track(
    new THREE.MeshBasicMaterial({
      map: excelSheetTex,
      color: 0x9fb0c4,
      toneMapped: false,
    })
  );

  const slabGeo = track(new RoundedBoxGeometry(0.96, 0.048, 1.18, bevelSegs, 0.008));
  const slabs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const slab = new THREE.Mesh(slabGeo, i >= 3 ? emeraldLed : excelSlabMat);
    slab.position.y = 0.28 + i * 0.22;
    if (i === 4) {
      // Sorted A–Z spreadsheet preview mounted cleanly on top of the 5th worksheet tier
      const sheetPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(0.84, 1.04)), excelSheetMat);
      sheetPlane.rotation.x = -Math.PI / 2;
      sheetPlane.position.y = 0.026;
      slab.add(sheetPlane);
    }
    excelGroup.add(slab);
    slabs.push(slab);
  }

  // ── 5. Structured Multi-Hop Conduits & Signal Packets ──
  const conduits: Array<{
    curve: THREE.CatmullRomCurve3;
    led: THREE.MeshStandardMaterial;
    lineMat: THREE.LineBasicMaterial;
    kind: "student-hop" | "peer-broadcast" | "uplink-west" | "faculty-hop" | "uplink-north" | "excel";
  }> = [];

  const registerConduit = (
    from: THREE.Vector3,
    to: THREE.Vector3,
    led: THREE.MeshStandardMaterial,
    kind: "student-hop" | "peer-broadcast" | "uplink-west" | "faculty-hop" | "uplink-north" | "excel",
    arcHeight = 0.22
  ) => {
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    mid.y += arcHeight;
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    const lineMat = track(new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.28 }));
    conduits.push({ curve, led, lineMat, kind });
    root.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(22))), lineMat));
  };

  const clsSwitchAnchor = new THREE.Vector3(-1.22, FLOOR_Y + 0.28, 0.15);
  const facGatewayAnchor = new THREE.Vector3(0, FLOOR_Y + 0.28, -1.52);
  const coreSwitchAnchor = new THREE.Vector3(0, FLOOR_Y + 1.56, 0.42);
  const coreAuthAnchor = new THREE.Vector3(0, FLOOR_Y + 1.28, 0.42);
  const coreDbAnchor = new THREE.Vector3(0.45, FLOOR_Y + 0.58, 0.15);

  // Student laptops -> Classroom PoE Switch
  studentAnchors.forEach((sa) => registerConduit(sa, clsSwitchAnchor, amberLed, "student-hop", 0.2));
  // Study Circle peer-broadcast arcs (Laptop -> AP Disc -> Classmates)
  const apTop = new THREE.Vector3(-1.22, FLOOR_Y + 0.59, 0.15);
  studentAnchors.slice(1).forEach((sa) => registerConduit(apTop, sa, amberLed, "peer-broadcast", 0.28));
  // Classroom Switch -> 42U Core Switch
  registerConduit(clsSwitchAnchor, coreSwitchAnchor, cobaltLed, "uplink-west", 0.34);

  // Faculty dual-monitor desks -> Faculty Gateway -> 42U Core Auth Blade
  facultyAnchors.forEach((fa) => registerConduit(fa, facGatewayAnchor, coralLed, "faculty-hop", 0.18));
  registerConduit(facGatewayAnchor, coreAuthAnchor, cobaltLed, "uplink-north", 0.3);

  // Dual redundant fiber conduits: NVMe DB Array -> East 5-Tier .xlsx Pipeline Rack
  registerConduit(coreDbAnchor, new THREE.Vector3(1.52, FLOOR_Y + 0.45, -0.05), emeraldLed, "excel", 0.2);
  registerConduit(coreDbAnchor, new THREE.Vector3(1.52, FLOOR_Y + 0.72, 0.35), emeraldLed, "excel", 0.26);

  const pulseGeo = track(new THREE.SphereGeometry(0.028, 8, 8));
  const pulses = conduits.map((c, i) => {
    const mesh = new THREE.Mesh(pulseGeo, c.led);
    root.add(mesh);
    return { mesh, ...c, speed: 0.34 + (i % 3) * 0.08, phase: (i * 0.17) % 1 };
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

      const studEff = Math.max(studentsH, coreH * 0.72);
      const facEff = Math.max(facultyH, coreH * 0.65);

      applyFocus(cobaltLed, HARDWARE_ACCENTS.cobalt.num, coreH, 0.92);
      applyFocus(amberLed, HARDWARE_ACCENTS.amber.num, studEff, 0.92);
      applyFocus(coralLed, HARDWARE_ACCENTS.coral.num, facEff, 0.92);
      applyFocus(emeraldLed, HARDWARE_ACCENTS.emerald.num, excelH, 0.92);

      // Focus-only satin body tinting (monochrome 0 on 01 / CAMPUS GRID)
      applyBodyTint(rackFrameMat, HARDWARE_ACCENTS.cobalt.num, coreH, 0.22);
      applyBodyTint(rackBrushedMat, HARDWARE_ACCENTS.cobalt.num, coreH, 0.26);
      applyBodyTint(studentBodyMat, HARDWARE_ACCENTS.amber.num, studEff, 0.24);
      applyBodyTint(facultyBodyMat, HARDWARE_ACCENTS.coral.num, facEff, 0.24);
      applyBodyTint(excelSlabMat, HARDWARE_ACCENTS.emerald.num, excelH, 0.24);
      applyBodyTint(excelRailMat, HARDWARE_ACCENTS.emerald.num, excelH, 0.2);

      // Animate 5 worksheet tiers smoothly along the 4 fixed guide pillars
      const stackExpand = smoothstep(0.62, 0.92, p);
      slabs.forEach((slab, i) => {
        slab.position.y = 0.26 + i * (0.19 + stackExpand * 0.08);
      });

      pulses.forEach((item) => {
        let h = 0;
        let hex: number = HARDWARE_ACCENTS.cobalt.num;
        if (item.kind === "student-hop") {
          h = studEff;
          hex = HARDWARE_ACCENTS.amber.num;
        } else if (item.kind === "peer-broadcast") {
          h = studentsH;
          hex = HARDWARE_ACCENTS.amber.num;
        } else if (item.kind === "uplink-west" || item.kind === "uplink-north") {
          h = coreH;
          hex = HARDWARE_ACCENTS.cobalt.num;
        } else if (item.kind === "faculty-hop") {
          h = facEff;
          hex = HARDWARE_ACCENTS.coral.num;
        } else if (item.kind === "excel") {
          h = excelH;
          hex = HARDWARE_ACCENTS.emerald.num;
        }
        tmpColor.setHex(hex);
        item.lineMat.color.setHex(0x334155).lerp(tmpColor, h);
        item.lineMat.opacity = 0.16 + h * 0.52;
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
