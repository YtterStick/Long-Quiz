/**
 * Central scroll-choreography & camera keyframe configuration for the Evalo 3D Workstation.
 * Tweak camera positions, lookAt targets, or stage windows here to adjust the entire choreography.
 */

export type StageId = "stage01" | "stage02" | "stage03" | "stage04" | "stage05";

export interface ScrollChapter {
  id: StageId;
  code: string;
  stageLabel: string;
  /** Normalized scroll range [start, end] within the 0..1 pinned stage container */
  range: [number, number];
  /** Screen side alignment for the floating minimal edge overlay */
  align: "center" | "left" | "right";
  eyebrow: string;
  title: string;
  body: string;
  specs: Array<[string, string]>;
}

/**
 * Normalized scroll windows matching the 5 choreographed camera chapters.
 */
export const STAGE_WINDOWS: Record<StageId, [number, number]> = {
  stage01: [0.0, 0.18], // Exterior: heroic low-angle 3/4 establishing shot of closed workstation
  stage02: [0.18, 0.35], // Glass Strip: camera dollies in while tempered glass slides out & fades
  stage03: [0.35, 0.55], // CPU & AIO Loop: camera pushes past bezel into pump block & exposed silicon die
  stage04: [0.55, 0.75], // Triple-Fan GPU: smooth orbital sweep down to GPU shroud & spinning rotors
  stage05: [0.75, 1.0], // DDR5 & NVMe: pull-back macro pan across illuminated memory bus & NVMe heatsink
};

/**
 * Control points for the CatmullRomCurve3 camera position path (normalized progress 0 -> 1).
 * Adjust any [x, y, z] tuple to shift the camera trajectory smoothly.
 */
export const CAMERA_PATH_POINTS: Array<[number, number, number]> = [
  [5.4, 0.75, 5.6], // 0.00 — Stage 01: heroic low-angle 3/4 exterior establishing shot
  [4.3, 1.05, 4.7], // 0.18 — Stage 02 start: dolly inward as glass side panel begins releasing
  [3.35, 0.95, 3.25], // 0.35 — Stage 02->03: right beside open bezel, looking inside chassis
  [2.55, 0.85, 0.95], // 0.46 — Stage 03 peak: pushed past bezel into CPU die & AIO pump block
  [3.05, -0.35, 2.35], // 0.62 — Stage 04 peak: orbital sweep down to triple-fan GPU shroud
  [3.65, 0.55, 3.1], // 0.82 — Stage 05 mid: pull-back macro pan over DDR5 bus & NVMe heatsink
  [4.55, 1.15, 4.45], // 1.00 — Stage 05 end: clean isometric wide frame ready for post-stage chapters
];

/**
 * Independent CatmullRomCurve3 lookAt target path so the camera smoothly tracks each component.
 */
export const CAMERA_LOOKAT_POINTS: Array<[number, number, number]> = [
  [0.0, -0.1, 0.0], // 0.00 — Center of closed workstation
  [0.05, 0.05, 0.0], // 0.18 — Chassis interior center
  [-0.15, 0.35, -0.1], // 0.35 — Upper motherboard / CPU zone
  [-0.25, 0.5, -0.15], // 0.46 — Direct focus on CPU silicon die & AIO pump
  [0.45, -0.38, 0.08], // 0.62 — Triple-fan GPU shroud & heatpipes
  [0.35, 0.32, 0.48], // 0.82 — Illuminated DDR5 RAM bus & armored NVMe heatsink
  [-0.2, 0.05, 0.1], // 1.00 — Balanced framing of full exposed hardware
];

/**
 * Static angled keyframes used when prefers-reduced-motion is enabled or on tap-to-stage navigation.
 */
export const REDUCED_MOTION_KEYFRAMES: Record<
  StageId,
  { pos: [number, number, number]; target: [number, number, number]; progress: number }
> = {
  stage01: { pos: [5.4, 0.75, 5.6], target: [0.0, -0.1, 0.0], progress: 0.0 },
  stage02: { pos: [3.85, 1.0, 4.0], target: [0.0, 0.1, 0.0], progress: 0.27 },
  stage03: { pos: [2.55, 0.85, 0.95], target: [-0.25, 0.5, -0.15], progress: 0.46 },
  stage04: { pos: [3.05, -0.35, 2.35], target: [0.45, -0.38, 0.08], progress: 0.64 },
  stage05: { pos: [3.85, 0.7, 3.55], target: [0.25, 0.28, 0.42], progress: 0.88 },
};

/**
 * Minimal high-contrast overlay copy synchronized to each camera chapter.
 */
export const SCROLL_CHAPTERS: ScrollChapter[] = [
  {
    id: "stage01",
    code: "01",
    stageLabel: "EXTERIOR",
    range: STAGE_WINDOWS.stage01,
    align: "center",
    eyebrow: "Assessment is",
    title: "Evalo",
    body: "Developed by an STI teacher for STI faculty and students — OMR scanning, proctored lobbies, and verified answer-key review.",
    specs: [
      ["SSO", "Microsoft 365"],
      ["ROUTING", "@fairview.sti.edu.ph"],
    ],
  },
  {
    id: "stage02",
    code: "02",
    stageLabel: "GLASS STRIP",
    range: STAGE_WINDOWS.stage02,
    align: "left",
    eyebrow: "02 — Inside The Chassis",
    title: "Built Like A Workstation.",
    body: "Strip away disconnected spreadsheets and manual paper overlays. Every module runs inside one unified classroom architecture.",
    specs: [
      ["CHASSIS", "Unified LMS & OMR"],
      ["ACCESS", "Auto Role Detection"],
    ],
  },
  {
    id: "stage03",
    code: "03",
    stageLabel: "CPU & AIO LOOP",
    range: STAGE_WINDOWS.stage03,
    align: "right",
    eyebrow: "03 — CPU Core & Liquid Cooling",
    title: "Automated Grading Engine.",
    body: "Deterministic server-side scoring verifies every submission against the official key with strictly read-only student gradebooks.",
    specs: [
      ["INTEGRITY", "Anti-Tamper Scores"],
      ["DELIVERY", "Randomized Order"],
    ],
  },
  {
    id: "stage04",
    code: "04",
    stageLabel: "TRIPLE-FAN GPU",
    range: STAGE_WINDOWS.stage04,
    align: "left",
    eyebrow: "04 — GPU Vision Pipeline",
    title: "OMR Bubble-Sheet Scanner.",
    body: "Capture printed sheets via webcam or upload. Perspective alignment reads shaded marks in seconds with instant manual overrides.",
    specs: [
      ["SPEED", "< 2s Per Sheet"],
      ["INPUT", "Camera / File Upload"],
    ],
  },
  {
    id: "stage05",
    code: "05",
    stageLabel: "DDR5 & NVME",
    range: STAGE_WINDOWS.stage05,
    align: "right",
    eyebrow: "05 — Memory Bus & Storage",
    title: "Live Lobbies & 3D Review.",
    body: "Synchronized WebSocket proctoring, alphabetically sorted Excel exports, missed-item keys, and shareable PDF-to-3D flashcards.",
    specs: [
      ["PROCTORING", "Lock + Alt-Tab Log"],
      ["EXPORT", "Sorted .xlsx Gradebook"],
    ],
  },
];

export function getActiveStageIndex(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  for (let i = SCROLL_CHAPTERS.length - 1; i >= 0; i--) {
    if (p >= SCROLL_CHAPTERS[i].range[0]) return i;
  }
  return 0;
}
