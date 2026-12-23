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

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const MONO = '"JetBrains Mono", "Cascadia Mono", ui-monospace, monospace';
const SANS = '"Inter", "Plus Jakarta Sans", system-ui, sans-serif';

type StudioScreenMode = "overview" | "security" | "devices" | "creator";

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createFlashcardTexture(
  isLow: boolean,
  isAnswer: boolean,
  code: string,
  title: string,
  body: string
): THREE.CanvasTexture {
  const scale = isLow ? 0.5 : 1;
  const w = 512;
  const h = 320;
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(w * scale);
  canvas.height = Math.floor(h * scale);
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const accent = isAnswer ? "#10B981" : "#F59E0B";
    ctx.fillStyle = isAnswer ? "#0B1613" : "#141821";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = accent;
    ctx.font = `700 18px ${MONO}`;
    ctx.fillText(isAnswer ? `${code} · VERIFIED KEY` : `${code} · STUDY PROMPT`, 32, 54);

    ctx.strokeStyle = "rgba(148,163,184,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 74);
    ctx.lineTo(w - 32, 74);
    ctx.stroke();

    ctx.fillStyle = "#F1F5F9";
    ctx.font = `700 28px ${SANS}`;
    ctx.fillText(title, 32, 134);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = `500 20px ${SANS}`;
    const words = body.split(" ");
    let line = "";
    let y = 188;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 64) {
        ctx.fillText(line, 32, y);
        line = word;
        y += 30;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 32, y);

    ctx.fillStyle = accent;
    ctx.font = `600 14px ${MONO}`;
    ctx.fillText(
      isAnswer ? "SYNCED TO STUDY CIRCLE DECK" : "FLIP 180° FOR OFFICIAL KEY",
      32,
      276
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isLow ? 1 : 4;
  return tex;
}

/**
 * View 02 Artifact (/about) — Recognizable 3D Creator & Classroom Ecosystem Studio.
 *   - Center-Back: Ultrawide Creator Monitor (quantized-redraw CanvasTexture: Overview / Security / Devices / IDE)
 *                  + 65% Mechanical Keyboard with subtle ripple + Wireless Mouse on extended desk mat.
 *   - Center-Front: Hardware Entra OAuth Security Token Dock (seats & glows Emerald on 03 / GUARDRAILS).
 *   - Left Wing:   Study Tablet & 3 physical 3D Flashcards levitating & flipping 180° on 02 / ACTIVE STUDY.
 *   - Right Wing:  Articulated Smartphone OMR Camera Scan Stand above a mini bubble sheet on 04 / ANY DEVICE.
 */
export function createBlueprintArtifact(quality: QualityTier): ExhibitionArtifact {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const FLOOR_Y = -0.52;
  const DESK_TOP = 0.05;

  const baseMat = createRevealMaterial({ color: 0x15181e, metalness: 0.15, roughness: 0.75, yBounds: [-0.8, 1.8] });
  const frameMat = createRevealMaterial({ color: 0x232730, metalness: 0.75, roughness: 0.32, yBounds: [-0.8, 1.8] });
  const brushedMat = createRevealMaterial({ color: 0x3c4350, metalness: 0.85, roughness: 0.25, yBounds: [-0.8, 1.8] });
  const revealHandles: RevealMaterialHandle[] = [baseMat, frameMat, brushedMat];
  revealHandles.forEach((h) => track(h.material));

  const offBase = new THREE.Color(0x1a2230);
  const blackColor = new THREE.Color(0x000000);
  const tmpColor = new THREE.Color();

  const applyBodyTint = (mat: THREE.MeshStandardMaterial, hex: number, h: number, strength = 0.22) => {
    tmpColor.setHex(hex);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * strength;
  };
  const applyLed = (mat: THREE.MeshStandardMaterial, hex: number, h: number, maxIntensity = 0.9) => {
    tmpColor.setHex(hex);
    mat.color.copy(offBase).lerp(tmpColor, h);
    mat.emissive.copy(blackColor).lerp(tmpColor, h);
    mat.emissiveIntensity = h * maxIntensity;
  };

  const makeZoneBody = (color: number, metalness = 0.7, roughness = 0.36) =>
    track(new THREE.MeshStandardMaterial({ color, metalness, roughness }));
  const makeLedMat = () =>
    track(
      new THREE.MeshStandardMaterial({
        color: 0x1a2230,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        roughness: 0.26,
        toneMapped: false,
      })
    );

  const deskMat = makeZoneBody(0x15181e, 0.2, 0.72);
  const deskRailMat = makeZoneBody(0x232730, 0.75, 0.34);
  const darkPadMat = makeZoneBody(0x0e131b, 0.12, 0.85);
  const monitorBodyMat = makeZoneBody(0x232730, 0.75, 0.32);
  const keyboardBodyMat = makeZoneBody(0x232730, 0.72, 0.36);
  const keycapMat = makeZoneBody(0x323947, 0.35, 0.56);
  const tokenDockMat = makeZoneBody(0x232730, 0.74, 0.34);
  const tabletBodyMat = makeZoneBody(0x232730, 0.72, 0.34);
  const phoneBodyMat = makeZoneBody(0x232730, 0.75, 0.32);

  const creatorAccentLed = makeLedMat();
  const shieldLed = makeLedMat();
  const flashLed = makeLedMat();
  const mobileLed = makeLedMat();

  const makeRounded = (w: number, h: number, d: number, r: number, mat: THREE.Material) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, r));
    return new THREE.Mesh(geo, mat);
  };

  // ── Ultrawide Creator Monitor CanvasTexture (1024x416) ──
  const mScale = isLow ? 0.5 : 1;
  const mw = 1024;
  const mh = 416;
  const mCanvas = document.createElement("canvas");
  mCanvas.width = Math.floor(mw * mScale);
  mCanvas.height = Math.floor(mh * mScale);
  const mCtx = mCanvas.getContext("2d");
  const mTex = track(new THREE.CanvasTexture(mCanvas));
  mTex.colorSpace = THREE.SRGBColorSpace;
  mTex.anisotropy = isLow ? 1 : 4;
  const mScreenMat = track(
    new THREE.MeshBasicMaterial({ map: mTex, color: 0xa3b3c6, toneMapped: false })
  );
  let lastMonitorKey = "";

  const drawMonitorHeader = (title: string, badge: string, accent: string) => {
    if (!mCtx) return;
    mCtx.fillStyle = "#080C13";
    mCtx.fillRect(0, 0, mw, mh);
    mCtx.fillStyle = "#0D131F";
    mCtx.fillRect(0, 0, mw, 52);
    mCtx.strokeStyle = "#1E293B";
    mCtx.lineWidth = 2;
    mCtx.beginPath();
    mCtx.moveTo(0, 52);
    mCtx.lineTo(mw, 52);
    mCtx.stroke();
    mCtx.fillStyle = accent;
    mCtx.fillRect(24, 17, 9, 18);
    mCtx.fillStyle = "#CBD5E1";
    mCtx.font = `600 16px ${MONO}`;
    mCtx.fillText(title, 44, 31);
    mCtx.font = `600 13px ${MONO}`;
    const tw = mCtx.measureText(badge).width + 24;
    drawRoundRect(mCtx, mw - tw - 24, 13, tw, 26, 4);
    mCtx.fillStyle = `${accent}22`;
    mCtx.fill();
    mCtx.strokeStyle = accent;
    mCtx.lineWidth = 1.5;
    mCtx.stroke();
    mCtx.fillStyle = accent;
    mCtx.fillText(badge, mw - tw - 12, 31);
  };

  const renderMonitor = (mode: StudioScreenMode, sub: number) => {
    if (!mCtx) return;
    mCtx.save();
    mCtx.setTransform(mScale, 0, 0, mScale, 0, 0);

    if (mode === "overview") {
      drawMonitorHeader("EVALO // ABOUT & ARCHITECTURE", "STI FACULTY BUILT", "#3B82F6");
      const cards = [
        { k: "01", t: "OMR Vision", v: "< 2.0s / sheet", c: "#F59E0B" },
        { k: "02", t: "Entra ID SSO", v: "@fairview.sti.edu.ph", c: "#3B82F6" },
        { k: "03", t: "Sorted Export", v: "A–Z .xlsx", c: "#10B981" },
      ];
      cards.forEach((card, i) => {
        const cx = 36 + i * 324;
        drawRoundRect(mCtx, cx, 96, 304, 240, 6);
        mCtx.fillStyle = "#0F1623";
        mCtx.fill();
        mCtx.strokeStyle = "#1E293B";
        mCtx.lineWidth = 1.5;
        mCtx.stroke();
        mCtx.fillStyle = card.c;
        mCtx.fillRect(cx, 96, 304, 4);
        mCtx.font = `600 14px ${MONO}`;
        mCtx.fillText(`MODULE ${card.k}`, cx + 24, 146);
        mCtx.fillStyle = "#F1F5F9";
        mCtx.font = `700 28px ${SANS}`;
        mCtx.fillText(card.t, cx + 24, 200);
        mCtx.fillStyle = "#94A3B8";
        mCtx.font = `500 16px ${MONO}`;
        mCtx.fillText(card.v, cx + 24, 248);
      });
    } else if (mode === "security") {
      drawMonitorHeader("EVALO // INTEGRITY AUDIT", "ANTI-TAMPER ACTIVE", "#10B981");
      // Left: Blocked Client Edit
      drawRoundRect(mCtx, 36, 86, 462, 286, 6);
      mCtx.fillStyle = "#14090D";
      mCtx.fill();
      mCtx.strokeStyle = "#EF4444";
      mCtx.lineWidth = 2;
      mCtx.stroke();
      mCtx.fillStyle = "#EF4444";
      mCtx.font = `700 15px ${MONO}`;
      mCtx.fillText("CLIENT DOM EDIT ATTEMPT", 64, 130);
      mCtx.fillStyle = "#CBD5E1";
      mCtx.font = `600 32px ${MONO}`;
      mCtx.fillText("42 / 50 -> 50 / 50", 64, 206);
      drawRoundRect(mCtx, 64, 248, 220, 38, 4);
      mCtx.fillStyle = "#EF444428";
      mCtx.fill();
      mCtx.fillStyle = "#FCA5A5";
      mCtx.font = `700 16px ${MONO}`;
      mCtx.fillText("STATUS: REJECTED", 84, 273);
      mCtx.fillStyle = "#94A3B8";
      mCtx.font = `500 14px ${MONO}`;
      mCtx.fillText("UI displays read-only server values", 64, 328);

      // Right: Verified Backend Record
      drawRoundRect(mCtx, 526, 86, 462, 286, 6);
      mCtx.fillStyle = "#0B1613";
      mCtx.fill();
      mCtx.strokeStyle = "#10B981";
      mCtx.lineWidth = 2;
      mCtx.stroke();
      mCtx.fillStyle = "#10B981";
      mCtx.font = `700 15px ${MONO}`;
      mCtx.fillText("SERVER-SIDE OFFICIAL KEY", 554, 130);
      mCtx.fillStyle = "#F1F5F9";
      mCtx.font = `700 32px ${MONO}`;
      mCtx.fillText("42 / 50 · 84%", 554, 206);
      drawRoundRect(mCtx, 554, 248, 246, 38, 4);
      mCtx.fillStyle = "#10B98128";
      mCtx.fill();
      mCtx.fillStyle = "#6EE7B7";
      mCtx.font = `700 16px ${MONO}`;
      mCtx.fillText("STATUS: IMMUTABLE", 574, 273);
      mCtx.fillStyle = "#94A3B8";
      mCtx.font = `500 14px ${MONO}`;
      mCtx.fillText("Entra ID session & RBAC verified", 554, 328);
    } else if (mode === "devices") {
      drawMonitorHeader("CROSS-DEVICE TELEMETRY", "ADAPTIVE LOD ACTIVE", "#F59E0B");
      const items = [
        { name: "SCHOOL LAB PCs", stat: "60 FPS · HIGH TIER", pct: 0.96, c: "#3B82F6" },
        { name: "STUDENT LAPTOPS", stat: "AUTO SCALING", pct: 0.88, c: "#10B981" },
        { name: "MOBILE CAM OMR", stat: "1.3S DESKEW LOCK", pct: 0.94, c: "#F59E0B" },
        { name: "LOW-GPU FALLBACK", stat: "ZERO BLOOM LAG", pct: 0.82, c: "#CBD5E1" },
      ];
      items.forEach((it, i) => {
        const y = 96 + i * 74;
        mCtx.fillStyle = "#CBD5E1";
        mCtx.font = `600 15px ${MONO}`;
        mCtx.fillText(it.name, 42, y + 18);
        mCtx.fillStyle = it.c;
        mCtx.textAlign = "right";
        mCtx.fillText(it.stat, mw - 42, y + 18);
        mCtx.textAlign = "left";
        drawRoundRect(mCtx, 42, y + 32, mw - 84, 16, 4);
        mCtx.fillStyle = "#1E293B";
        mCtx.fill();
        drawRoundRect(mCtx, 42, y + 32, (mw - 84) * (it.pct * (0.55 + sub * 0.45)), 16, 4);
        mCtx.fillStyle = it.c;
        mCtx.fill();
      });
    } else {
      // "creator": Split-screen IDE + Live UI Preview
      drawMonitorHeader("CREATOR STUDIO // EVALO.TSX", "PORTFOLIO-TNU.PAGES.DEV", "#3B82F6");
      drawRoundRect(mCtx, 28, 76, 560, 310, 6);
      mCtx.fillStyle = "#0B101A";
      mCtx.fill();
      mCtx.strokeStyle = "#1E293B";
      mCtx.lineWidth = 1.5;
      mCtx.stroke();

      const lines = [
        "export async function routeInstitutionalAccount(token) {",
        "  const email = verifyEntraClaims(token);",
        "  if (isFacultyEmail(email)) return '/teacher/dashboard';",
        "  return '/student/dashboard';",
        "}",
        "",
        "export function deskewBubbleSheet(frame) {",
        "  const anchors = detectFourFiducials(frame);",
        "  return gradeMatrix(warpPerspective(frame, anchors));",
        "}",
        "",
        "export function exportSortedWorkbook(section) {",
        "  return buildXlsx(sortBySurnameAZ(section.records));",
        "}",
      ];
      const shownLines = Math.max(4, Math.floor(4 + sub * (lines.length - 4)));
      mCtx.font = `500 13.5px ${MONO}`;
      lines.slice(0, shownLines).forEach((ln, idx) => {
        mCtx.fillStyle = "#475569";
        mCtx.fillText(String(idx + 1).padStart(2, "0"), 44, 108 + idx * 20);
        mCtx.fillStyle = ln.startsWith("export")
          ? "#60A5FA"
          : ln.includes("return")
          ? "#6EE7B7"
          : "#CBD5E1";
        mCtx.fillText(ln, 76, 108 + idx * 20);
      });

      // Right Live UI Wireframe Assembly Panel
      drawRoundRect(mCtx, 610, 76, 386, 310, 6);
      mCtx.fillStyle = "#0F1623";
      mCtx.fill();
      mCtx.strokeStyle = "#3B82F688";
      mCtx.lineWidth = 1.5;
      mCtx.stroke();
      mCtx.fillStyle = "#3B82F6";
      mCtx.font = `700 13px ${MONO}`;
      mCtx.fillText("LIVE UI / 3D SYSTEM BUILD", 634, 108);

      const blocks = [
        { lbl: "Next.js 16 + App Router", c: "#3B82F6", y: 132 },
        { lbl: "Three.js WebGL2 Director", c: "#F59E0B", y: 196 },
        { lbl: "OpenCV OMR Engine", c: "#10B981", y: 260 },
        { lbl: "Microsoft Entra ID SSO", c: "#60A5FA", y: 324 },
      ];
      blocks.forEach((b, i) => {
        const slide = clamp(sub * 2.2 - i * 0.25, 0, 1);
        const bx = 634 + (1 - slide) * 24;
        mCtx.globalAlpha = 0.25 + slide * 0.75;
        drawRoundRect(mCtx, bx, b.y, 338, 44, 4);
        mCtx.fillStyle = "#080C13";
        mCtx.fill();
        mCtx.fillStyle = b.c;
        mCtx.fillRect(bx, b.y, 4, 44);
        mCtx.fillStyle = "#E2E8F0";
        mCtx.font = `600 14px ${MONO}`;
        mCtx.fillText(b.lbl, bx + 18, b.y + 27);
      });
      mCtx.globalAlpha = 1;
    }

    mCtx.restore();
    mTex.needsUpdate = true;
  };

  renderMonitor("overview", 0);

  // ── Smartphone Live Camera Viewfinder CanvasTexture (256x512) ──
  const pScale = isLow ? 0.5 : 1;
  const pCanvas = document.createElement("canvas");
  pCanvas.width = Math.floor(256 * pScale);
  pCanvas.height = Math.floor(512 * pScale);
  const pCtx = pCanvas.getContext("2d");
  const pTex = track(new THREE.CanvasTexture(pCanvas));
  pTex.colorSpace = THREE.SRGBColorSpace;
  const pScreenMat = track(
    new THREE.MeshBasicMaterial({ map: pTex, color: 0xa3b3c6, toneMapped: false })
  );
  let lastPhoneKey = "";

  const renderPhone = (sub: number, active: boolean) => {
    if (!pCtx) return;
    pCtx.save();
    pCtx.setTransform(pScale, 0, 0, pScale, 0, 0);
    pCtx.fillStyle = "#080C13";
    pCtx.fillRect(0, 0, 256, 512);
    const accent = active && sub > 0.55 ? "#10B981" : "#F59E0B";

    pCtx.fillStyle = "#64748B";
    pCtx.font = `700 13px ${MONO}`;
    pCtx.fillText("EVALO CAM OMR", 22, 42);

    // Viewfinder frame + 4 locking corner brackets
    pCtx.fillStyle = "#121A28";
    pCtx.fillRect(28, 72, 200, 310);
    pCtx.strokeStyle = accent;
    pCtx.lineWidth = 4;
    const b = 26;
    [
      [28, 72, 1, 1],
      [228, 72, -1, 1],
      [28, 382, 1, -1],
      [228, 382, -1, -1],
    ].forEach(([cx, cy, sx, sy]) => {
      pCtx.beginPath();
      pCtx.moveTo(cx, cy + sy * b);
      pCtx.lineTo(cx, cy);
      pCtx.lineTo(cx + sx * b, cy);
      pCtx.stroke();
    });

    // Mini shaded bubble preview
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        pCtx.beginPath();
        pCtx.arc(70 + c * 38, 128 + r * 42, 10, 0, Math.PI * 2);
        const shaded = c === (r + 1) % 4;
        pCtx.fillStyle = shaded ? (active && sub > 0.45 ? "#10B981" : "#F59E0B") : "#283548";
        pCtx.fill();
      }
    }

    pCtx.fillStyle = accent;
    pCtx.font = `700 14px ${MONO}`;
    pCtx.textAlign = "center";
    pCtx.fillText(
      active && sub > 0.55 ? "VERIFIED · 1.3s" : "ALIGNING SHEET...",
      128,
      432
    );
    pCtx.fillStyle = "#94A3B8";
    pCtx.font = `500 12px ${MONO}`;
    pCtx.fillText("ID: 0200-1004", 128, 464);
    pCtx.textAlign = "left";
    pCtx.restore();
    pTex.needsUpdate = true;
  };
  renderPhone(0, false);

  const root = new THREE.Group();

  // ── 0. Grounded Studio Desk Assembly ──
  const deskGroup = new THREE.Group();
  deskGroup.position.y = FLOOR_Y;
  root.add(deskGroup);

  const deskSlab = makeRounded(4.5, 0.1, 2.5, 0.025, deskMat);
  deskSlab.position.y = 0;
  const frontRail = makeRounded(4.42, 0.036, 0.036, 0.008, deskRailMat);
  frontRail.position.set(0, -0.04, 1.24);
  const legGeo = track(new THREE.BoxGeometry(0.08, 0.9, 0.08));
  [
    [-2.08, -0.5, -1.08],
    [2.08, -0.5, -1.08],
    [-2.08, -0.5, 1.08],
    [2.08, -0.5, 1.08],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, deskRailMat);
    leg.position.set(lx, ly, lz);
    deskGroup.add(leg);
  });
  // Extended dark desk mat under keyboard & mouse
  const matPad = makeRounded(1.92, 0.012, 0.86, 0.004, darkPadMat);
  matPad.position.set(0, DESK_TOP + 0.006, 0.28);
  deskGroup.add(deskSlab, frontRail, matPad);

  // ── 1. Center-Back: Ultrawide Creator Monitor + 65% Mechanical Keyboard & Mouse ──
  const monGroup = new THREE.Group();
  monGroup.position.set(0, DESK_TOP, -0.48);
  deskGroup.add(monGroup);

  const monBase = makeRounded(0.86, 0.032, 0.44, 0.01, monitorBodyMat);
  monBase.position.y = 0.016;
  const monPole = makeRounded(0.11, 0.78, 0.07, 0.014, brushedMat.material);
  monPole.position.set(0, 0.4, -0.08);
  const screenPivot = new THREE.Group();
  screenPivot.position.set(0, 0.84, 0.02);
  const monFrame = makeRounded(2.48, 1.08, 0.07, 0.02, monitorBodyMat);
  const monScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(2.36, 0.96)), mScreenMat);
  monScreen.position.z = 0.038;
  const monChin = makeRounded(1.2, 0.014, 0.018, 0.003, creatorAccentLed);
  monChin.position.set(0, -0.515, 0.038);
  screenPivot.add(monFrame, monScreen, monChin);
  monGroup.add(monBase, monPole, screenPivot);

  // 65% Mechanical Keyboard (4x12 sculpted keycaps with subtle ripple animation)
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.18, DESK_TOP + 0.012, 0.26);
  kbGroup.rotation.x = 0.06;
  deskGroup.add(kbGroup);
  kbGroup.add(makeRounded(1.06, 0.044, 0.38, 0.01, keyboardBodyMat));
  const keyGeo = track(new RoundedBoxGeometry(0.064, 0.026, 0.062, 1, 0.004));
  const keycaps: Array<{ mesh: THREE.Mesh; col: number; row: number }> = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      const k = new THREE.Mesh(keyGeo, keycapMat);
      k.position.set(-0.44 + col * 0.08, 0.032, -0.115 + row * 0.078);
      kbGroup.add(k);
      keycaps.push({ mesh: k, col, row });
    }
  }

  // Sculpted Wireless Mouse
  const mouseBody = makeRounded(0.16, 0.062, 0.26, 0.028, keyboardBodyMat);
  mouseBody.position.set(0.62, DESK_TOP + 0.042, 0.34);
  deskGroup.add(mouseBody);

  // ── 2. Center-Front: Hardware Entra OAuth Security Token Dock (Chapter 03) ──
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0.66, DESK_TOP, -0.02);
  deskGroup.add(shieldGroup);
  const dockBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.19, 0.06, 8)), tokenDockMat);
  dockBase.position.y = 0.03;
  const dockRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.15, 0.012, 8, 24)), shieldLed);
  dockRing.rotation.x = Math.PI / 2;
  dockRing.position.y = 0.062;
  const tokenKey = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 6)), shieldLed);
  tokenKey.position.y = 0.18;
  shieldGroup.add(dockBase, dockRing, tokenKey);

  // ── 3. Left Wing: Angled Study Tablet + 3 Levitating 180°-Flipping 3D Flashcards (Chapter 02) ──
  const studyGroup = new THREE.Group();
  studyGroup.position.set(-1.52, DESK_TOP, 0.35);
  studyGroup.rotation.y = 0.24;
  deskGroup.add(studyGroup);

  const tabBase = makeRounded(0.56, 0.03, 0.42, 0.008, brushedMat.material);
  tabBase.position.y = 0.015;
  const tabBody = makeRounded(0.84, 0.56, 0.03, 0.012, tabletBodyMat);
  tabBody.position.set(0, 0.28, -0.04);
  tabBody.rotation.x = -0.32;
  const tabBezel = makeRounded(0.76, 0.012, 0.018, 0.003, flashLed);
  tabBezel.position.set(0, 0.02, 0.16);
  studyGroup.add(tabBase, tabBody, tabBezel);

  const cardData = [
    { code: "Q01", qTitle: "3rd Normal Form", qBody: "Which dependency is eliminated when moving from 2NF to 3NF?", aTitle: "Transitive Dependency", aBody: "Non-key attributes depend only on the primary key." },
    { code: "Q02", qTitle: "OMR Fiducials", qBody: "Why are 4 corner squares printed on every Evalo bubble sheet?", aTitle: "Perspective Deskew", aBody: "Locks sheet orientation for sub-2s reads from angled phone shots." },
    { code: "Q03", qTitle: "STI Auto-Routing", qBody: "What distinguishes faculty vs student Entra ID accounts?", aTitle: "Email Prefix Format", aBody: "first.last@ routes to Faculty; last.id@ routes to Student." },
  ];

  const cardBodyGeo = track(new RoundedBoxGeometry(0.56, 0.35, 0.014, 1, 0.005));
  const cardFaceGeo = track(new THREE.PlaneGeometry(0.54, 0.33));
  const flashcards: Array<{ group: THREE.Group; baseX: number; baseZ: number; idx: number }> = [];

  cardData.forEach((cd, idx) => {
    const cg = new THREE.Group();
    const frontTex = track(createFlashcardTexture(isLow, false, cd.code, cd.qTitle, cd.qBody));
    const backTex = track(createFlashcardTexture(isLow, true, cd.code, cd.aTitle, cd.aBody));
    const frontMat = track(new THREE.MeshBasicMaterial({ map: frontTex, color: 0xadb9c9, toneMapped: false }));
    const backMat = track(new THREE.MeshBasicMaterial({ map: backTex, color: 0xadb9c9, toneMapped: false }));

    const body = new THREE.Mesh(cardBodyGeo, tabletBodyMat);
    const frontFace = new THREE.Mesh(cardFaceGeo, frontMat);
    frontFace.position.z = 0.0085;
    const backFace = new THREE.Mesh(cardFaceGeo, backMat);
    backFace.position.z = -0.0085;
    backFace.rotation.y = Math.PI;

    cg.add(body, frontFace, backFace);
    const baseX = (idx - 1) * 0.28;
    const baseZ = 0.14 + (idx === 1 ? 0.04 : 0);
    cg.position.set(baseX, 0.26, baseZ);
    studyGroup.add(cg);
    flashcards.push({ group: cg, baseX, baseZ, idx });
  });

  // ── 4. Right Wing: Articulated Smartphone OMR Camera Scan Stand (Chapter 04) ──
  const phoneRig = new THREE.Group();
  phoneRig.position.set(1.56, DESK_TOP, 0.38);
  phoneRig.rotation.y = -0.24;
  deskGroup.add(phoneRig);

  // Mini dark-slate bubble sheet resting flat on the desk
  const miniSheet = makeRounded(0.58, 0.012, 0.72, 0.004, darkPadMat);
  miniSheet.position.set(0, 0.006, 0.08);
  phoneRig.add(miniSheet);
  const fidPipGeo = track(new THREE.BoxGeometry(0.055, 0.014, 0.055));
  [
    [-0.22, -0.21],
    [0.22, -0.21],
    [-0.22, 0.37],
    [0.22, 0.37],
  ].forEach(([fx, fz]) => {
    const pip = new THREE.Mesh(fidPipGeo, mobileLed);
    pip.position.set(fx, 0.014, fz);
    phoneRig.add(pip);
  });

  // Weighted base + boom arm + articulated smartphone head
  const standBase = makeRounded(0.42, 0.04, 0.32, 0.01, brushedMat.material);
  standBase.position.set(0, 0.02, -0.4);
  const standArm = makeRounded(0.048, 0.68, 0.048, 0.01, brushedMat.material);
  standArm.position.set(0, 0.36, -0.38);
  const boomBar = makeRounded(0.044, 0.044, 0.5, 0.008, phoneBodyMat);
  boomBar.position.set(0, 0.66, -0.14);
  phoneRig.add(standBase, standArm, boomBar);

  const phoneHead = new THREE.Group();
  phoneHead.position.set(0, 0.52, 0.08);
  phoneRig.add(phoneHead);
  const phoneBody = makeRounded(0.32, 0.6, 0.026, 0.016, phoneBodyMat);
  phoneBody.rotation.x = -0.36;
  const phoneScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, 0.54)), pScreenMat);
  phoneScreen.position.z = 0.015;
  phoneBody.add(phoneScreen);
  const camBump = makeRounded(0.09, 0.09, 0.012, 0.008, darkPadMat);
  camBump.position.set(-0.08, 0.2, -0.018);
  phoneBody.add(camBump);
  phoneHead.add(phoneBody);

  // Subtle optical framing frustum under the smartphone camera
  const scanConeMat = track(
    new THREE.MeshBasicMaterial({
      color: HARDWARE_ACCENTS.amber.num,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const scanCone = new THREE.Mesh(track(new THREE.ConeGeometry(0.28, 0.42, 4, 1, true)), scanConeMat);
  scanCone.position.set(0, -0.24, 0.0);
  scanCone.rotation.y = Math.PI / 4;
  phoneHead.add(scanCone);

  let elapsed = 0;

  return {
    group: root,
    update: (progress, dt, reducedMotion, activeChapter) => {
      const p = clamp(progress, 0, 1);
      elapsed += reducedMotion ? 0 : dt;
      const reveal = Math.max(0.94, smoothstep(0.02, 0.2, p));
      setRevealGroup(revealHandles, reveal, activeChapter.accentColor);

      const flashH = computeZoneHighlight("purpose", p, ["flashcards"]);
      const shieldH = computeZoneHighlight("purpose", p, ["shield"]);
      const mobileH = computeZoneHighlight("purpose", p, ["mobile"]);
      const creatorH = computeZoneHighlight("purpose", p, ["creator"]);
      const storyP = computeChapterStoryProgress(p, activeChapter);

      // Focus-only satin body tinting (monochrome 0 on 01 / ABOUT EVALO)
      applyBodyTint(tabletBodyMat, HARDWARE_ACCENTS.amber.num, flashH, 0.22);
      applyBodyTint(tokenDockMat, HARDWARE_ACCENTS.emerald.num, shieldH, 0.24);
      applyBodyTint(phoneBodyMat, HARDWARE_ACCENTS.amber.num, mobileH, 0.24);
      applyBodyTint(monitorBodyMat, HARDWARE_ACCENTS.cobalt.num, Math.max(creatorH, shieldH * 0.4), 0.2);
      applyBodyTint(keyboardBodyMat, HARDWARE_ACCENTS.cobalt.num, creatorH, 0.22);

      applyLed(flashLed, HARDWARE_ACCENTS.amber.num, flashH, 0.88);
      applyLed(shieldLed, HARDWARE_ACCENTS.emerald.num, shieldH, 0.92);
      applyLed(mobileLed, mobileH > 0.2 && storyP > 0.55 ? HARDWARE_ACCENTS.emerald.num : HARDWARE_ACCENTS.amber.num, mobileH, 0.9);
      applyLed(
        creatorAccentLed,
        shieldH > creatorH ? HARDWARE_ACCENTS.emerald.num : mobileH > 0.2 ? HARDWARE_ACCENTS.amber.num : HARDWARE_ACCENTS.cobalt.num,
        Math.max(creatorH, shieldH, mobileH),
        0.86
      );

      // Ultrawide Creator Monitor quantized redraw
      let mMode: StudioScreenMode = "overview";
      if (activeChapter.activeZone === "shield") mMode = "security";
      else if (activeChapter.activeZone === "mobile") mMode = "devices";
      else if (activeChapter.activeZone === "creator") mMode = "creator";
      const mBucket = Math.round(storyP * 40);
      const mKey = `${mMode}:${mBucket}`;
      if (mKey !== lastMonitorKey) {
        lastMonitorKey = mKey;
        renderMonitor(mMode, storyP);
      }

      // Smartphone viewfinder quantized redraw & subtle sweep
      const pActive = activeChapter.activeZone === "mobile";
      const pBucket = Math.round(storyP * 30);
      const pKey = `${pActive ? 1 : 0}:${pBucket}`;
      if (pKey !== lastPhoneKey) {
        lastPhoneKey = pKey;
        renderPhone(storyP, pActive);
      }
      phoneHead.position.y = 0.52 + (pActive && !reducedMotion ? Math.sin(elapsed * 1.4) * 0.025 : 0);
      phoneHead.position.x = pActive && !reducedMotion ? (storyP - 0.5) * 0.14 : 0;
      scanConeMat.opacity = mobileH * 0.12;
      scanConeMat.color.setHex(storyP > 0.55 ? HARDWARE_ACCENTS.emerald.num : HARDWARE_ACCENTS.amber.num);

      // 3 Physical 3D Flashcards levitate & scrub a 180° flip on 02 / ACTIVE STUDY
      const flipGlobal = activeChapter.activeZone === "flashcards" ? storyP : 0;
      flashcards.forEach(({ group, baseX, baseZ, idx }) => {
        const cardLift = flashH * (0.16 + idx * 0.09);
        const fanX = baseX * (1 + flashH * 0.45);
        const flipLocal = clamp(flipGlobal * 1.45 - idx * 0.22, 0, 1);
        group.position.set(fanX, 0.24 + cardLift, baseZ + flashH * 0.08);
        group.rotation.y = smoothstep(0.1, 0.9, flipLocal) * Math.PI;
        group.rotation.x = -0.14 * (1 - flashH);
      });

      // Security Token seats into dock smoothly during 03 / GUARDRAILS
      tokenKey.position.y = 0.24 - shieldH * 0.09;
      if (!reducedMotion) tokenKey.rotation.y += dt * (shieldH > 0.2 ? 0.9 : 0.25);

      // Mechanical keyboard subtle ripple while Creator IDE scrubs
      keycaps.forEach(({ mesh, col, row }) => {
        const wave =
          creatorH > 0.1 && !reducedMotion
            ? Math.sin(elapsed * 7.5 + col * 0.6 + row * 0.9) * 0.004 * creatorH
            : 0;
        mesh.position.y = 0.032 + wave;
      });

      return Math.max(flashH, shieldH, mobileH, creatorH);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
