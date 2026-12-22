import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HARDWARE_ACCENTS, type QualityTier } from "../exhibitionManifest";
import { createRevealMaterial, type RevealMaterialHandle } from "../RevealMaterial";

export interface OmrScannerUnitHandle {
  group: THREE.Group;
  revealHandles: RevealMaterialHandle[];
  update: (
    scanProgress: number,
    highlightFactor: number,
    overrideHighlight: number,
    accentHex: number,
    reducedMotion: boolean,
    dt: number
  ) => void;
  dispose: () => void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function createDarkOmrSheetTexture(isLow: boolean): THREE.CanvasTexture {
  const scale = isLow ? 0.5 : 1;
  const w = 512;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(w * scale);
  canvas.height = Math.floor(h * scale);
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    // Dark matte slate sheet — never a blown-out white rectangle
    ctx.fillStyle = "#141C29";
    ctx.fillRect(0, 0, w, h);

    // Subtle hairline border
    ctx.strokeStyle = "#2A364B";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Header label + ID barcode block
    ctx.fillStyle = "#64748B";
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText("EVALO OMR SHEET", 46, 56);
    ctx.fillStyle = "#475569";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText("ID: 0200-1004", 358, 56);

    // Registration lines
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(46, 128);
    ctx.lineTo(w - 46, 128);
    ctx.stroke();

    // Column headers A B C D
    ctx.fillStyle = "#64748B";
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ["A", "B", "C", "D"].forEach((lbl, idx) => {
      ctx.fillText(lbl, 118 + idx * 88, 162);
    });

    // Subtle row dividers 01..10
    ctx.font = '500 14px "JetBrains Mono", monospace';
    for (let row = 0; row < 10; row++) {
      const y = 204 + row * 48;
      ctx.fillStyle = "#475569";
      ctx.fillText(String(row + 1).padStart(2, "0"), 54, y + 5);
      ctx.strokeStyle = "rgba(51,65,85,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(86, y + 24);
      ctx.lineTo(w - 46, y + 24);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isLow ? 1 : 4;
  return tex;
}

/**
 * Shared dark matte-glass Optical OMR Scanner Rig used in both View 01 and View 02.
 * Starts monochrome dark charcoal (zero neon glow) and illuminates ONLY the fiducial
 * corner anchors, thin scan bar, and verified bubble discs when highlightFactor > 0.
 */
export function createOmrScannerUnit(
  quality: QualityTier,
  scale = 1
): OmrScannerUnitHandle {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const bedFrame = createRevealMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32, yBounds: [-1.0, 1.8] });
  const matteGlass = createRevealMaterial({ color: 0x15181e, metalness: 0.15, roughness: 0.75, yBounds: [-1.0, 1.8] });
  const brushed = createRevealMaterial({ color: 0x3c4350, metalness: 0.72, roughness: 0.42, yBounds: [-1.0, 1.8] });
  const revealHandles: RevealMaterialHandle[] = [bedFrame, matteGlass, brushed];
  revealHandles.forEach((h) => track(h.material));

  const sheetTex = track(createDarkOmrSheetTexture(isLow));
  const sheetMat = track(
    new THREE.MeshStandardMaterial({
      map: sheetTex,
      roughness: 0.78,
      metalness: 0.08,
    })
  );

  const offBaseColor = new THREE.Color(0x222c3c);
  const blackColor = new THREE.Color(0x000000);
  const tmpColor = new THREE.Color();
  const ovColor = new THREE.Color();

  // Dynamic focus-only emissive materials (start at 0 glow!)
  const scanBarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x222c3c,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.24,
      toneMapped: false,
    })
  );
  const scanPlaneMat = track(
    new THREE.MeshBasicMaterial({
      color: HARDWARE_ACCENTS.amber.num,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  const bubbleOffMat = track(
    new THREE.MeshStandardMaterial({ color: 0x243044, roughness: 0.68, metalness: 0.18 })
  );
  const bubbleVerifiedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x243044,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.28,
      toneMapped: false,
    })
  );
  const bubbleOverrideMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x243044,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.28,
      toneMapped: false,
    })
  );

  const makeRounded = (w: number, h: number, d: number, r: number, mat: THREE.Material) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, r));
    return new THREE.Mesh(geo, mat);
  };

  const group = new THREE.Group();
  group.scale.setScalar(scale);

  // Dark anodized chassis + dark matte glass platen
  group.add(makeRounded(2.4, 0.18, 3.1, 0.03, bedFrame.material));
  const platen = makeRounded(2.12, 0.036, 2.82, 0.012, matteGlass.material);
  platen.position.y = 0.095;
  group.add(platen);

  // Side rails
  const railGeo = track(new RoundedBoxGeometry(0.055, 0.075, 2.75, 1, 0.012));
  [-1.08, 1.08].forEach((x) => {
    const rail = new THREE.Mesh(railGeo, brushed.material);
    rail.position.set(x, 0.135, 0);
    group.add(rail);
  });

  // Dark slate bubble sheet
  const sheet = new THREE.Mesh(track(new THREE.PlaneGeometry(1.75, 2.42)), sheetMat);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = 0.125;
  group.add(sheet);

  // 4 Corner Fiducial Anchors (TL, TR, BL, BR)
  const fidGeoX = track(new THREE.BoxGeometry(0.16, 0.014, 0.036));
  const fidGeoZ = track(new THREE.BoxGeometry(0.036, 0.014, 0.16));
  const fidMats: THREE.MeshStandardMaterial[] = [];
  const corners: Array<[number, number]> = [
    [-0.76, -1.08],
    [0.76, -1.08],
    [-0.76, 1.08],
    [0.76, 1.08],
  ];
  corners.forEach(([cx, cz]) => {
    const sx = cx < 0 ? 1 : -1;
    const sz = cz < 0 ? 1 : -1;
    const fm = track(
      new THREE.MeshStandardMaterial({
        color: 0x222c3c,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        roughness: 0.3,
        toneMapped: false,
      })
    );
    fidMats.push(fm);
    const barX = new THREE.Mesh(fidGeoX, fm);
    barX.position.set(cx + sx * 0.06, 0.138, cz);
    const barZ = new THREE.Mesh(fidGeoZ, fm);
    barZ.position.set(cx, 0.138, cz + sz * 0.06);
    group.add(barX, barZ);
  });

  // 6 Student ID barcode ticks
  const idGeo = track(new THREE.BoxGeometry(0.1, 0.01, 0.055));
  for (let i = 0; i < 6; i++) {
    const idBar = new THREE.Mesh(idGeo, brushed.material);
    idBar.position.set(-0.46 + i * 0.18, 0.134, -0.88);
    group.add(idBar);
  }

  // 4x10 Bubble matrix discs
  const bubbleGeo = track(new THREE.CylinderGeometry(0.052, 0.052, 0.014, isLow ? 10 : 18));
  const bubblePattern = [1, 2, 0, 3, 2, 1, 3, 0, 2, 1];
  const shadedBubbles: Array<{ mesh: THREE.Mesh; zPos: number; isOverrideDemo: boolean }> = [];
  for (let row = 0; row < 10; row++) {
    const zPos = -0.52 + row * 0.162;
    const keyCol = bubblePattern[row];
    for (let col = 0; col < 4; col++) {
      const disc = new THREE.Mesh(bubbleGeo, bubbleOffMat);
      disc.position.set(-0.42 + col * 0.3, 0.136, zPos);
      group.add(disc);
      if (col === keyCol) {
        shadedBubbles.push({ mesh: disc, zPos, isOverrideDemo: row === 4 });
      }
    }
  }

  // Thin Optical Scan Gantry
  const gantry = new THREE.Group();
  group.add(gantry);
  const armGeo = track(new RoundedBoxGeometry(0.08, 0.42, 0.12, 1, 0.014));
  [-1.08, 1.08].forEach((x) => {
    const arm = new THREE.Mesh(armGeo, bedFrame.material);
    arm.position.set(x, 0.34, 0);
    gantry.add(arm);
  });
  const bridge = makeRounded(2.26, 0.1, 0.18, 0.018, bedFrame.material);
  bridge.position.y = 0.54;
  // Thin precision optical laser bar
  const scanBar = makeRounded(1.92, 0.014, 0.022, 0.004, scanBarMat);
  scanBar.position.y = 0.482;
  const scanPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(1.88, 0.34)), scanPlaneMat);
  scanPlane.position.y = 0.31;
  const scanLight = new THREE.PointLight(HARDWARE_ACCENTS.amber.num, 0, 2.8, 1.8);
  scanLight.position.set(0, 0.42, 0);
  gantry.add(bridge, scanBar, scanPlane, scanLight);

  let elapsed = 0;

  return {
    group,
    revealHandles,
    update: (scanProgress, highlightFactor, overrideHighlight, accentHex, reducedMotion, dt) => {
      elapsed += reducedMotion ? 0 : dt;
      const h = clamp(highlightFactor, 0, 1);
      const ov = clamp(overrideHighlight, 0, 1);
      const sp = clamp(scanProgress, 0, 1);

      // Move thin optical scan bar smoothly across the bubble sheet
      const idleBreath = reducedMotion || h < 0.05 ? 0 : Math.sin(elapsed * 1.1) * 0.02;
      const gantryZ = -0.95 + clamp(sp + idleBreath, 0, 1) * 1.9;
      gantry.position.z = gantryZ;

      // Scan bar color & intensity (satin low-glare, ZERO glow when unfocused)
      tmpColor.setHex(accentHex);
      // Gently tint the scanner chassis & rails with the active color when focused
      bedFrame.material.emissive.copy(tmpColor);
      bedFrame.material.emissiveIntensity = h * 0.22;
      brushed.material.emissive.copy(tmpColor);
      brushed.material.emissiveIntensity = h * 0.24;
      matteGlass.material.emissive.copy(tmpColor);
      matteGlass.material.emissiveIntensity = h * 0.12;

      scanBarMat.color.copy(offBaseColor).lerp(tmpColor, h);
      scanBarMat.emissive.copy(blackColor).lerp(tmpColor, h);
      scanBarMat.emissiveIntensity = h * 0.92;
      scanPlaneMat.color.copy(tmpColor);
      scanPlaneMat.opacity = h * 0.14;
      scanLight.color.copy(tmpColor);
      scanLight.intensity = h * 0.65;

      // Sequential 4-corner fiducial lock-on
      fidMats.forEach((fm, idx) => {
        const thresh = 0.04 + idx * 0.04;
        const locked = sp >= thresh ? clamp((sp - thresh) / 0.06, 0, 1) : 0;
        const fh = h * locked;
        const lockHex = ov > 0.3 ? HARDWARE_ACCENTS.amber.num : HARDWARE_ACCENTS.emerald.num;
        tmpColor.setHex(lockHex);
        fm.color.copy(offBaseColor).lerp(tmpColor, fh);
        fm.emissive.copy(blackColor).lerp(tmpColor, fh);
        fm.emissiveIntensity = fh * 0.88;
      });

      // Bubble discs stay monochrome off unless passed by scan bar AND focused
      const emeraldColor = tmpColor.setHex(HARDWARE_ACCENTS.emerald.num);
      bubbleVerifiedMat.color.copy(offBaseColor).lerp(emeraldColor, h);
      bubbleVerifiedMat.emissive.copy(blackColor).lerp(emeraldColor, h);
      bubbleVerifiedMat.emissiveIntensity = h * 0.85;

      ovColor.setHex(ov > 0.25 ? HARDWARE_ACCENTS.coral.num : HARDWARE_ACCENTS.amber.num);
      bubbleOverrideMat.color.copy(offBaseColor).lerp(ovColor, h);
      bubbleOverrideMat.emissive.copy(blackColor).lerp(ovColor, h);
      bubbleOverrideMat.emissiveIntensity = h * (ov > 0.25 ? 0.94 : 0.82);

      shadedBubbles.forEach(({ mesh, zPos, isOverrideDemo }) => {
        if (h > 0.08 && zPos <= gantryZ + 0.06) {
          mesh.material = isOverrideDemo ? bubbleOverrideMat : bubbleVerifiedMat;
        } else {
          mesh.material = bubbleOffMat;
        }
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
