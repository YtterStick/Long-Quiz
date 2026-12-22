import * as THREE from "three";
import type { QualityTier } from "../exhibitionManifest";

export type MonitorScreenMode =
  | "standby"
  | "omr"
  | "lobby"
  | "focus-guard"
  | "answer-keys"
  | "gradebook-sort";

export interface MonitorCanvasHandle {
  texture: THREE.CanvasTexture;
  material: THREE.MeshBasicMaterial;
  update: (
    mode: MonitorScreenMode,
    subProgress: number,
    overrideFlag?: boolean
  ) => void;
  dispose: () => void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const MONO = '"JetBrains Mono", "Cascadia Mono", ui-monospace, monospace';
const SANS = '"Inter", "Plus Jakarta Sans", system-ui, sans-serif';

interface RosterEntry {
  name: string;
  id: string;
  score: string;
  pct: string;
  status: string;
  statusColor: string;
  rawIdx: number;
  sortedIdx: number;
}

// Synthetic placeholder records only — zero real student names or IDs
const DEMO_ROSTER: RosterEntry[] = [
  { name: "Alba, J.", id: "0200-1001", score: "47 / 50", pct: "94%", status: "GRADED", statusColor: "#10B981", rawIdx: 3, sortedIdx: 0 },
  { name: "Cruz, M.", id: "0200-1002", score: "42 / 50", pct: "84%", status: "SUBMITTED", statusColor: "#3B82F6", rawIdx: 1, sortedIdx: 1 },
  { name: "Flores, K.", id: "0200-1003", score: "39 / 50", pct: "78%", status: "ACTIVE", statusColor: "#F59E0B", rawIdx: 5, sortedIdx: 2 },
  { name: "Navarro, R.", id: "0200-1004", score: "45 / 50", pct: "90%", status: "GRADED", statusColor: "#10B981", rawIdx: 4, sortedIdx: 3 },
  { name: "Reyes, T.", id: "0200-1005", score: "34 / 50", pct: "68%", status: "FLAGGED", statusColor: "#EF4444", rawIdx: 2, sortedIdx: 4 },
  { name: "Torres, V.", id: "0200-1006", score: "48 / 50", pct: "96%", status: "GRADED", statusColor: "#10B981", rawIdx: 0, sortedIdx: 5 },
];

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

function drawChrome(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string,
  badgeText: string,
  badgeColor: string
) {
  // Controlled dark matte UI surface (never exceeds bloom threshold)
  ctx.fillStyle = "#080C13";
  ctx.fillRect(0, 0, w, h);

  // Subtle background grid hairlines
  ctx.strokeStyle = "rgba(148, 163, 184, 0.05)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Top Header Bar
  ctx.fillStyle = "#0D131F";
  ctx.fillRect(0, 0, w, 62);
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 62);
  ctx.lineTo(w, 62);
  ctx.stroke();

  // Brand dot + Title
  ctx.fillStyle = badgeColor;
  ctx.fillRect(28, 22, 10, 18);
  ctx.fillStyle = "#CBD5E1";
  ctx.font = `600 18px ${MONO}`;
  ctx.textBaseline = "middle";
  ctx.fillText(title, 50, 32);

  // Status Pill
  ctx.font = `600 14px ${MONO}`;
  const tw = ctx.measureText(badgeText).width;
  const bw = tw + 26;
  const bx = w - bw - 28;
  drawRoundRect(ctx, bx, 16, bw, 30, 4);
  ctx.fillStyle = `${badgeColor}20`;
  ctx.fill();
  ctx.strokeStyle = `${badgeColor}99`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = badgeColor;
  ctx.fillText(badgeText, bx + 13, 32);

  // Outer bezel hairline
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
}

/**
 * High-contrast dark-mode procedural CanvasTexture powering the 3D Evalo Monitor.
 * Replaces flat pastel placeholder rectangles with real story-driven UI frames:
 *   - standby:       dark matte idle display
 *   - omr:           4-corner fiducial lock + ticking bubble readout + override alert
 *   - lobby:         faculty proctor console (BSIT-301 · Long Quiz 02)
 *   - focus-guard:   Live Exam -> ALT+TAB Task Switcher -> FOCUS EXIT DETECTED lock
 *   - answer-keys:   post-exam breakdown incl. unanswered item with official key
 *   - gradebook-sort: smooth A–Z surname row sorting animation for .xlsx export
 */
export function createMonitorCanvas(quality: QualityTier): MonitorCanvasHandle {
  const isLow = quality === "low";
  const scale = isLow ? 0.5 : 1;
  const lw = 1024;
  const lh = 576;

  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(lw * scale);
  canvas.height = Math.floor(lh * scale);
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = isLow ? 1 : 4;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: 0x94a3b8, // Satin low-glare dimming so dark-mode screen reads crisp with zero glare
    toneMapped: false,
  });

  let lastKey = "";

  const drawStandby = () => {
    if (!ctx) return;
    ctx.fillStyle = "#080C13";
    ctx.fillRect(0, 0, lw, lh);
    ctx.strokeStyle = "rgba(100,116,139,0.12)";
    ctx.lineWidth = 1.5;
    // Center reticle crosshair
    ctx.beginPath();
    ctx.moveTo(lw / 2 - 48, lh / 2);
    ctx.lineTo(lw / 2 + 48, lh / 2);
    ctx.moveTo(lw / 2, lh / 2 - 48);
    ctx.lineTo(lw / 2, lh / 2 + 48);
    ctx.stroke();

    ctx.strokeRect(24, 24, lw - 48, lh - 48);
    ctx.fillStyle = "#475569";
    ctx.font = `500 18px ${MONO}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EVALO // DISPLAY STANDBY", lw / 2, lh / 2 + 78);
    ctx.textAlign = "left";
  };

  const drawOmr = (sub: number, overrideFlag: boolean) => {
    if (!ctx) return;
    const lockedCount = clamp(Math.floor(sub * 10), 0, 4);
    const itemsRead = overrideFlag ? 20 : clamp(Math.floor(sub * 22), 0, 20);
    const accent = overrideFlag ? "#F59E0B" : "#10B981";
    drawChrome(
      ctx,
      lw,
      lh,
      "EVALO // OMR VISION ENGINE",
      overrideFlag ? "OVERRIDE REVIEW" : lockedCount >= 4 ? "FIDUCIALS LOCKED" : "SCANNING...",
      accent
    );

    // 4 Corner Fiducial Lock Grid
    const fidLabels = ["TL", "TR", "BL", "BR"];
    fidLabels.forEach((lbl, idx) => {
      const fx = 36 + (idx % 2) * 210;
      const fy = 104 + Math.floor(idx / 2) * 116;
      const locked = overrideFlag || idx < lockedCount;
      drawRoundRect(ctx, fx, fy, 194, 96, 6);
      ctx.fillStyle = "#0F1623";
      ctx.fill();
      ctx.strokeStyle = locked ? "#10B981" : "#1E293B";
      ctx.lineWidth = locked ? 2 : 1.5;
      ctx.stroke();
      ctx.fillStyle = "#64748B";
      ctx.font = `600 14px ${MONO}`;
      ctx.fillText(`ANCHOR ${lbl}`, fx + 18, fy + 32);
      ctx.fillStyle = locked ? "#10B981" : "#475569";
      ctx.font = `700 22px ${MONO}`;
      ctx.fillText(locked ? "LOCKED" : "WAIT", fx + 18, fy + 66);
    });

    // Right Telemetry Readout Panel
    drawRoundRect(ctx, 476, 104, 512, 212, 6);
    ctx.fillStyle = "#0F1623";
    ctx.fill();
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#64748B";
    ctx.font = `600 14px ${MONO}`;
    ctx.fillText("BUBBLES VERIFIED", 506, 140);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = `700 68px ${MONO}`;
    ctx.fillText(`${String(itemsRead).padStart(2, "0")} / 20`, 506, 206);
    ctx.fillStyle = accent;
    ctx.font = `500 16px ${MONO}`;
    ctx.fillText(`READ TIME: ${(0.32 + sub * 1.06).toFixed(2)}s · DESKEW OK`, 506, 268);

    // Bottom Strip: Live Override Callout or Progress Bar
    drawRoundRect(ctx, 36, 356, 952, 178, 6);
    ctx.fillStyle = overrideFlag ? "#1A1309" : "#0F1623";
    ctx.fill();
    ctx.strokeStyle = overrideFlag ? "#F59E0B" : "#1E293B";
    ctx.lineWidth = overrideFlag ? 2 : 1.5;
    ctx.stroke();

    if (overrideFlag) {
      ctx.fillStyle = "#F59E0B";
      ctx.font = `700 16px ${MONO}`;
      ctx.fillText("ROW #05 · AMBIGUOUS DOUBLE-MARK DETECTED [B / C]", 64, 404);
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `600 26px ${SANS}`;
      ctx.fillText("Faculty Override Applied -> Choice [B] Selected", 64, 452);
      ctx.fillStyle = "#10B981";
      ctx.font = `600 16px ${MONO}`;
      ctx.fillText("RE-SCORED INSTANTLY: 19 / 20 · 95% · SYNCED TO GRADEBOOK", 64, 496);
    } else {
      ctx.fillStyle = "#94A3B8";
      ctx.font = `600 15px ${MONO}`;
      ctx.fillText("OPTICAL SCAN PROGRESS", 64, 404);
      drawRoundRect(ctx, 64, 434, 896, 24, 4);
      ctx.fillStyle = "#1E293B";
      ctx.fill();
      const fillW = Math.max(24, 896 * clamp(sub, 0, 1));
      drawRoundRect(ctx, 64, 434, fillW, 24, 4);
      ctx.fillStyle = "#F59E0B";
      ctx.fill();
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `500 15px ${MONO}`;
      ctx.fillText(`STUDENT ID MATCH: 0200-1004 · SECTION BSIT-301`, 64, 492);
    }
  };

  const drawLobby = (sub: number) => {
    if (!ctx) return;
    drawChrome(ctx, lw, lh, "BSIT-301 · LONG QUIZ 02", "LOBBY LOCKED", "#3B82F6");

    // 4 Compact Telemetry Counters
    const metrics = [
      { label: "PRESENT", value: "38", color: "#E2E8F0" },
      { label: "ACTIVE", value: String(Math.max(4, Math.round(14 - sub * 8))).padStart(2, "0"), color: "#F59E0B" },
      { label: "SUBMITTED", value: String(Math.min(34, Math.round(24 + sub * 8))).padStart(2, "0"), color: "#10B981" },
      { label: "ABSENT", value: "02", color: "#EF4444" },
    ];
    metrics.forEach((m, idx) => {
      const mx = 28 + idx * 246;
      drawRoundRect(ctx, mx, 84, 230, 82, 5);
      ctx.fillStyle = "#0F1623";
      ctx.fill();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#64748B";
      ctx.font = `600 13px ${MONO}`;
      ctx.fillText(m.label, mx + 18, 108);
      ctx.fillStyle = m.color;
      ctx.font = `700 32px ${MONO}`;
      ctx.fillText(m.value, mx + 18, 144);
    });

    // Progress Bar
    ctx.fillStyle = "#64748B";
    ctx.font = `500 13px ${MONO}`;
    ctx.fillText("LIVE COMPLETION", 28, 190);
    drawRoundRect(ctx, 180, 183, 816, 14, 3);
    ctx.fillStyle = "#1E293B";
    ctx.fill();
    drawRoundRect(ctx, 180, 183, 816 * (0.58 + sub * 0.24), 14, 3);
    ctx.fillStyle = "#10B981";
    ctx.fill();

    // 6 Dark-Slate Student Status Cards (no pastel blocks!)
    DEMO_ROSTER.forEach((st, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cx = 28 + col * 328;
      const cy = 224 + row * 158;
      drawRoundRect(ctx, cx, cy, 312, 138, 6);
      ctx.fillStyle = "#0F1623";
      ctx.fill();
      ctx.strokeStyle = st.status === "FLAGGED" ? "#EF444488" : "#1E293B";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Left accent bar
      ctx.fillStyle = st.statusColor;
      ctx.fillRect(cx, cy + 16, 4, 106);

      ctx.fillStyle = "#E2E8F0";
      ctx.font = `700 22px ${SANS}`;
      ctx.fillText(st.name, cx + 22, cy + 40);
      ctx.fillStyle = "#64748B";
      ctx.font = `500 14px ${MONO}`;
      ctx.fillText(`ID: ${st.id}`, cx + 22, cy + 68);

      ctx.fillStyle = st.statusColor;
      ctx.font = `600 13px ${MONO}`;
      ctx.fillText(`● ${st.status}`, cx + 22, cy + 106);
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `600 16px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(st.pct, cx + 292, cy + 106);
      ctx.textAlign = "left";
    });
  };

  const drawFocusGuard = (sub: number) => {
    if (!ctx) return;
    // Stage A (0.00–0.32): Live Student Fullscreen Exam
    // Stage B (0.32–0.62): Simulated ALT + TAB Task Switcher Attempt
    // Stage C (0.62–1.00): Red FOCUS EXIT DETECTED // AUTO-SUBMITTING Lock State
    if (sub < 0.62) {
      const inAltTab = sub >= 0.32;
      drawChrome(
        ctx,
        lw,
        lh,
        "EVALO // PROCTORED EXAM",
        inAltTab ? "WINDOW BLUR DETECTED" : "FULLSCREEN: LOCKED",
        inAltTab ? "#F59E0B" : "#10B981"
      );

      // Exam Card Background
      drawRoundRect(ctx, 42, 92, 940, 444, 6);
      ctx.fillStyle = "#0F1623";
      ctx.fill();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#3B82F6";
      ctx.font = `600 15px ${MONO}`;
      ctx.fillText("QUESTION 14 OF 30  ·  DATABASE SYSTEMS", 78, 134);
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `600 17px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillText("TIME LEFT  21:44", 944, 134);
      ctx.textAlign = "left";

      ctx.fillStyle = "#E2E8F0";
      ctx.font = `700 28px ${SANS}`;
      ctx.fillText("Which normal form eliminates transitive", 78, 192);
      ctx.fillText("functional dependencies on the primary key?", 78, 228);

      const opts = [
        "A.  First Normal Form (1NF)",
        "B.  Third Normal Form (3NF)",
        "C.  Second Normal Form (2NF)",
        "D.  Unnormalized Form (UNF)",
      ];
      opts.forEach((opt, i) => {
        const oy = 268 + i * 60;
        const selected = i === 1;
        drawRoundRect(ctx, 78, oy, 868, 48, 5);
        ctx.fillStyle = selected ? "#132238" : "#0A101B";
        ctx.fill();
        ctx.strokeStyle = selected ? "#3B82F6" : "#1E293B";
        ctx.lineWidth = selected ? 2 : 1.5;
        ctx.stroke();
        ctx.fillStyle = selected ? "#E2E8F0" : "#94A3B8";
        ctx.font = `500 19px ${SANS}`;
        ctx.fillText(opt, 102, oy + 26);
      });

      // Simulated OS ALT + TAB Task Switcher Overlay
      if (inAltTab) {
        const t = clamp((sub - 0.32) / 0.3, 0, 1);
        ctx.fillStyle = "rgba(4, 7, 13, 0.78)";
        ctx.fillRect(0, 62, lw, lh - 62);

        drawRoundRect(ctx, 132, 174, 760, 248, 10);
        ctx.fillStyle = "#111827";
        ctx.fill();
        ctx.strokeStyle = "#F59E0B";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Keycaps
        ctx.fillStyle = "#F59E0B";
        ctx.font = `700 16px ${MONO}`;
        ctx.textAlign = "center";
        ctx.fillText("SIMULATED ATTEMPT:  [ ALT ]  +  [ TAB ]", lw / 2, 212);
        ctx.textAlign = "left";

        const windows = [
          { title: "Evalo Exam", sub: "LOCKED SESSION", color: "#3B82F6" },
          { title: "Web Search", sub: "BLOCKED TAB", color: "#EF4444" },
          { title: "Notes.pdf", sub: "LOCAL FILE", color: "#64748B" },
        ];
        const activeWin = t > 0.38 ? 1 : 0;
        windows.forEach((win, i) => {
          const wx = 166 + i * 238;
          const wy = 248;
          drawRoundRect(ctx, wx, wy, 216, 132, 6);
          ctx.fillStyle = "#080C13";
          ctx.fill();
          ctx.strokeStyle = i === activeWin ? "#F59E0B" : "#1E293B";
          ctx.lineWidth = i === activeWin ? 3 : 1.5;
          ctx.stroke();

          ctx.fillStyle = win.color;
          ctx.fillRect(wx + 16, wy + 18, 184, 8);
          ctx.fillStyle = "#E2E8F0";
          ctx.font = `700 18px ${SANS}`;
          ctx.fillText(win.title, wx + 18, wy + 68);
          ctx.fillStyle = i === 1 ? "#EF4444" : "#64748B";
          ctx.font = `600 12px ${MONO}`;
          ctx.fillText(win.sub, wx + 18, wy + 98);
        });
      }
      return;
    }

    // Stage C (0.62–1.00): Restrained Red Focus-Exit Lock Screen
    const lockP = clamp((sub - 0.62) / 0.34, 0, 1);
    drawChrome(ctx, lw, lh, "EVALO // FOCUS GUARD", "SESSION LOCKED", "#EF4444");

    drawRoundRect(ctx, 74, 114, 876, 396, 8);
    ctx.fillStyle = "#14090D";
    ctx.fill();
    ctx.strokeStyle = "#EF4444";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#EF4444";
    ctx.font = `700 17px ${MONO}`;
    ctx.fillText("STRIKE 02 / 02  ·  ALT + TAB & FULLSCREEN EXIT LOGGED", lw / 2, 182);

    ctx.fillStyle = "#F1F5F9";
    ctx.font = `700 40px ${SANS}`;
    ctx.fillText("FOCUS EXIT DETECTED", lw / 2, 250);
    ctx.fillStyle = "#FCA5A5";
    ctx.font = `600 22px ${MONO}`;
    ctx.fillText("// AUTO-SUBMITTING EXAM", lw / 2, 298);

    // Auto-submit progress bar
    drawRoundRect(ctx, 182, 356, 660, 22, 4);
    ctx.fillStyle = "#2A1219";
    ctx.fill();
    drawRoundRect(ctx, 182, 356, Math.max(20, 660 * lockP), 22, 4);
    ctx.fillStyle = "#EF4444";
    ctx.fill();

    ctx.fillStyle = "#CBD5E1";
    ctx.font = `600 16px ${MONO}`;
    ctx.fillText(
      lockP >= 0.96
        ? "100% SEALED & SUBMITTED TO PROCTOR LOG"
        : `SEALING ATTEMPT... ${Math.round(lockP * 100)}%`,
      lw / 2,
      416
    );
    ctx.fillStyle = "#64748B";
    ctx.font = `500 13px ${MONO}`;
    ctx.fillText("TIMESTAMP LOGGED  ·  SERVER-SIDE SCORE READ-ONLY", lw / 2, 462);
    ctx.textAlign = "left";
  };

  const drawAnswerKeys = () => {
    if (!ctx) return;
    drawChrome(ctx, lw, lh, "POST-EXAM BREAKDOWN", "READ-ONLY · 46/50", "#10B981");

    const rows = [
      { q: "Q12", stem: "Primary key uniquely identifies every row.", ans: "YOUR ANSWER: [B]", key: "KEY: [B] CORRECT", color: "#10B981" },
      { q: "Q19", stem: "Foreign key constraint references parent table.", ans: "YOUR ANSWER: [A]", key: "KEY: [D] MISSED", color: "#EF4444" },
      { q: "Q27", stem: "Third Normal Form removes transitive dependency.", ans: "UNANSWERED / BLANK [—]", key: "OFFICIAL KEY: [C]", color: "#F59E0B" },
    ];
    rows.forEach((r, i) => {
      const ry = 104 + i * 144;
      drawRoundRect(ctx, 36, ry, 952, 122, 6);
      ctx.fillStyle = "#0F1623";
      ctx.fill();
      ctx.strokeStyle = `${r.color}77`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = r.color;
      ctx.fillRect(36, ry + 14, 5, 94);

      ctx.fillStyle = "#CBD5E1";
      ctx.font = `700 20px ${MONO}`;
      ctx.fillText(r.q, 64, ry + 40);
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `600 21px ${SANS}`;
      ctx.fillText(r.stem, 128, ry + 40);

      ctx.fillStyle = "#94A3B8";
      ctx.font = `500 15px ${MONO}`;
      ctx.fillText(r.ans, 64, ry + 86);
      ctx.fillStyle = r.color;
      ctx.font = `700 16px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(r.key, 956, ry + 86);
      ctx.textAlign = "left";
    });
  };

  const drawGradebookSort = (sub: number) => {
    if (!ctx) return;
    const sortT = easeInOutCubic(clamp((sub - 0.14) / 0.64, 0, 1));
    const badge =
      sortT < 0.08
        ? "RAW SUBMISSIONS"
        : sortT < 0.94
        ? "SORTING A–Z..."
        : "A–Z .XLSX READY";
    const badgeColor = sortT < 0.94 ? "#F59E0B" : "#10B981";
    drawChrome(ctx, lw, lh, "BSIT-301_LongQuiz02.xlsx", badge, badgeColor);

    // Table header
    ctx.fillStyle = "#0D131F";
    ctx.fillRect(36, 86, 952, 42);
    ctx.fillStyle = "#64748B";
    ctx.font = `600 13px ${MONO}`;
    ctx.fillText("SURNAME, INIT.", 62, 108);
    ctx.fillText("STUDENT ID", 340, 108);
    ctx.fillText("SCORE", 560, 108);
    ctx.fillText("PERCENT", 700, 108);
    ctx.fillText("REMARK", 840, 108);

    // Interpolated row Y positions from arrival order -> A–Z surname order
    const rowH = 62;
    const startY = 142;
    DEMO_ROSTER.forEach((st) => {
      const yIdx = st.rawIdx + (st.sortedIdx - st.rawIdx) * sortT;
      const y = startY + yIdx * rowH;

      drawRoundRect(ctx, 36, y, 952, 52, 4);
      ctx.fillStyle = "#0F1623";
      ctx.fill();
      ctx.strokeStyle = sortT > 0.94 ? "#10B98144" : "#1E293B";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = sortT > 0.94 ? "#10B981" : "#64748B";
      ctx.fillRect(36, y + 10, 4, 32);

      ctx.fillStyle = "#E2E8F0";
      ctx.font = `600 18px ${SANS}`;
      ctx.fillText(st.name, 62, y + 27);
      ctx.fillStyle = "#94A3B8";
      ctx.font = `500 15px ${MONO}`;
      ctx.fillText(st.id, 340, y + 27);
      ctx.fillStyle = "#CBD5E1";
      ctx.fillText(st.score, 560, y + 27);
      ctx.fillText(st.pct, 700, y + 27);
      ctx.fillStyle = st.statusColor;
      ctx.font = `600 14px ${MONO}`;
      ctx.fillText(st.status, 840, y + 27);
    });
  };

  const render = (mode: MonitorScreenMode, subProgress: number, overrideFlag = false) => {
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    switch (mode) {
      case "omr":
        drawOmr(subProgress, overrideFlag);
        break;
      case "lobby":
        drawLobby(subProgress);
        break;
      case "focus-guard":
        drawFocusGuard(subProgress);
        break;
      case "answer-keys":
        drawAnswerKeys();
        break;
      case "gradebook-sort":
        drawGradebookSort(subProgress);
        break;
      case "standby":
      default:
        drawStandby();
        break;
    }

    ctx.restore();
    texture.needsUpdate = true;
  };

  render("standby", 0, false);

  return {
    texture,
    material,
    update: (mode, subProgress, overrideFlag = false) => {
      const sp = clamp(subProgress, 0, 1);
      const bucket = Math.round(sp * 90);
      const key = `${mode}:${bucket}:${overrideFlag ? 1 : 0}`;
      if (key === lastKey) return;
      lastKey = key;
      render(mode, sp, overrideFlag);
    },
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}
