/**
 * Data-driven PC-building sequence manifest for Evalo's macro 3D landing showcase.
 *
 * Drives BOTH the Three.js assembly rig (camera path, lookAt targets, subsystem seating
 * offsets, white-to-color reveal thresholds, fan spin-up) AND the StageHud UI overlay.
 * Edit any entry here to retune framing, seating distance, or stage timing.
 */

export type QualityTier = "high" | "low";

export interface PartOffsets {
  /** Normalized seating offset [0 = seated, 1 = staged outside frame] per subsystem */
  chassis: number;
  motherboard: number;
  cpuCooler: number;
  ramNvme: number;
  gpu: number;
  glass: number;
  /** Fan RPM multiplier [0 = stationary during build, 1 = full spin-up] */
  fanSpin: number;
}

export interface BuildStage {
  /** 1-based stage number (1..8) */
  step: number;
  /** 0-based index (0..7) for discrete gotoStep0..gotoStep7 hooks */
  index: number;
  /** Formatted code ("01".."08") */
  code: string;
  /** URL hash anchor ("step-01".."step-08") */
  anchor: string;
  /** Short label shown on the left hairline index rail */
  railLabel: string;
  /** Main Evalo chapter title */
  title: string;
  /** Compact monospace technical spec line driven directly from the manifest */
  specLine: string;
  /** Concise Evalo platform narrative (no cluttered walls of text) */
  body: string;
  /** Short bullet points explaining Evalo's workflow */
  highlights: string[];
  /** Non-overlapping normalized scroll range [start, end] within 0..1 */
  scrollRange: [number, number];
  /** Screen alignment keeping the macro 3D focal point clear */
  align: "center" | "left" | "right";
  /** Tight macro camera position [x, y, z] */
  cameraPos: [number, number, number];
  /** Independent camera lookAt target [x, y, z] */
  lookAt: [number, number, number];
  /** Target subsystem seating offsets at this stage's peak */
  partOffsets: PartOffsets;
  /**
   * Normalized local threshold [0..1] within scrollRange where the white-to-color
   * shader sweep & synced UI clip-wipe lock into full color.
   */
  revealThreshold: number;
  /** Which primary subsystem receives the active reveal sweep during this stage */
  revealTarget: "chassis" | "motherboard" | "cpuCooler" | "ramNvme" | "gpu" | "fans" | "glass" | "complete";
}

export const BUILD_STAGES: BuildStage[] = [
  {
    step: 1,
    index: 0,
    code: "01",
    anchor: "step-01",
    railLabel: "OVERVIEW",
    title: "Evalo",
    specLine: "MICROSOFT 365 SSO · @FAIRVIEW.STI.EDU.PH",
    body: "Automated OMR bubble-sheet scanning, proctored online exam lobbies, verified answer-key review, and 3D study decks — built by an STI teacher for STI classrooms.",
    highlights: [],
    scrollRange: [0.0, 0.125],
    align: "center",
    // Close-up heroic macro on anodized frame & vertical alignment guides seating in
    cameraPos: [3.45, 0.55, 3.65],
    lookAt: [0.0, 0.05, 0.0],
    partOffsets: {
      chassis: 0.0,
      motherboard: 1.0,
      cpuCooler: 1.0,
      ramNvme: 1.0,
      gpu: 1.0,
      glass: 1.0,
      fanSpin: 0.0,
    },
    revealThreshold: 0.35,
    revealTarget: "chassis",
  },
  {
    step: 2,
    index: 1,
    code: "02",
    anchor: "step-02",
    railLabel: "MICROSOFT SSO",
    title: "One Sign-In. Automatic Role Routing.",
    specLine: "FACULTY: FIRST.LAST@ · STUDENT: LAST.ID@",
    body: "Sign in once with your institutional STI Microsoft 365 account. Evalo detects faculty and student accounts automatically and opens the right workspace without extra passwords.",
    highlights: [
      "Faculty accounts route straight to sections, exams, and OMR scanning",
      "Student accounts open quizzes, verified grades, and study decks",
    ],
    scrollRange: [0.125, 0.25],
    align: "left",
    // Tight close-up dolly into the motherboard tray, rear I/O armor & standoffs
    cameraPos: [2.25, 0.48, 2.05],
    lookAt: [-0.55, 0.22, -0.18],
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 1.0,
      ramNvme: 1.0,
      gpu: 1.0,
      glass: 1.0,
      fanSpin: 0.0,
    },
    revealThreshold: 0.42,
    revealTarget: "motherboard",
  },
  {
    step: 3,
    index: 2,
    code: "03",
    anchor: "step-03",
    railLabel: "AUTO GRADING",
    title: "Tamper-Proof Server-Side Scoring.",
    specLine: "READ-ONLY GRADES · RANDOMIZED ORDER",
    body: "Every paper scan and online quiz attempt is scored strictly server-side against the official key. Student score views remain locked and read-only to guarantee academic integrity.",
    highlights: [
      "Randomized question and choice ordering per student",
      "Single-attempt protection with optional faculty retake grants",
    ],
    scrollRange: [0.25, 0.375],
    align: "right",
    // Ultra-tight macro on CPU socket, 12-fin VRM heatsinks & liquid pump seating down
    cameraPos: [1.55, 0.72, 0.52],
    lookAt: [-0.52, 0.56, -0.18],
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 0.0,
      ramNvme: 1.0,
      gpu: 1.0,
      glass: 1.0,
      fanSpin: 0.1,
    },
    revealThreshold: 0.44,
    revealTarget: "cpuCooler",
  },
  {
    step: 4,
    index: 3,
    code: "04",
    anchor: "step-04",
    railLabel: "OMR SCANNER",
    title: "OMR Bubble-Sheet Scanner.",
    specLine: "< 2S PER SHEET · CAMERA OR UPLOAD",
    body: "Grade printed long quizzes in seconds via webcam, phone camera, or photo upload. Perspective alignment reads shaded marks and links Student IDs directly to your section roster.",
    highlights: [
      "One-click manual bubble override for faint marks or erasures",
      "Verified scores sync straight into the official section gradebook",
    ],
    scrollRange: [0.375, 0.5],
    align: "left",
    // Tight diagonal macro on 4 RAM sticks & armored NVMe snapping into slots
    cameraPos: [1.72, 0.54, 1.55],
    lookAt: [-0.42, 0.36, 0.48],
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 0.0,
      ramNvme: 0.0,
      gpu: 1.0,
      glass: 1.0,
      fanSpin: 0.2,
    },
    revealThreshold: 0.44,
    revealTarget: "ramNvme",
  },
  {
    step: 5,
    index: 4,
    code: "05",
    anchor: "step-05",
    railLabel: "LIVE LOBBIES",
    title: "Proctored Online Exam Lobbies.",
    specLine: "LOBBY LOCK · REAL-TIME FOCUS LOG",
    body: "Host timed section quizzes with synchronized live attendance. Lock the lobby against latecomers and track fullscreen exits or alt-tab switches from one live instructor console.",
    highlights: [
      "Live attendance split: Present, Active, Submitted, and Absent",
      "Automatic alt-tab and focus-loss strike telemetry per student",
    ],
    scrollRange: [0.5, 0.625],
    align: "right",
    // Dramatic close-up low macro as GPU shroud slides into primary PCIe slot
    cameraPos: [2.15, -0.34, 1.48],
    lookAt: [0.05, -0.26, 0.02],
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 0.0,
      ramNvme: 0.0,
      gpu: 0.0,
      glass: 1.0,
      fanSpin: 0.45,
    },
    revealThreshold: 0.45,
    revealTarget: "gpu",
  },
  {
    step: 6,
    index: 5,
    code: "06",
    anchor: "step-06",
    railLabel: "KEY REVIEW",
    title: "Every Missed & Unanswered Item Shown.",
    specLine: "ANSWERED + BLANK KEYS · PRIVATE VIEW",
    body: "Once results are published, students never have to guess what they missed. Every question — including blank items — displays alongside their shaded choice and the official key.",
    highlights: [
      "Clear breakdown of correct, incorrect, and unanswered items",
      "Strictly personal gradebook view with zero classmate leaks",
    ],
    scrollRange: [0.625, 0.75],
    align: "left",
    // Tight front/underside orbital macro on fan rotors spinning up + bus data pulses
    cameraPos: [2.05, -0.18, 2.88],
    lookAt: [0.0, -0.05, 0.92],
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 0.0,
      ramNvme: 0.0,
      gpu: 0.0,
      glass: 1.0,
      fanSpin: 1.0,
    },
    revealThreshold: 0.42,
    revealTarget: "fans",
  },
  {
    step: 7,
    index: 6,
    code: "07",
    anchor: "step-07",
    railLabel: "STUDY STUDIO",
    title: "PDF Handouts Into 3D Flashcards.",
    specLine: "POINTERS · 3D CARDS · MULTI-SELECT SHARE",
    body: "Upload lecture PDFs directly into Evalo's Reviewer Studio to build structured pointers, interactive 3D flip flashcards, and self-paced quizzes — then share across your Study Circle.",
    highlights: [
      "Multi-select classmate sharing sends one reviewer to everyone at once",
      "Practice missed quiz concepts ahead of midterms and finals",
    ],
    scrollRange: [0.75, 0.875],
    align: "right",
    // Clean 3/4 macro framing as tempered glass panel glides shut with crisp edge reflection
    cameraPos: [3.2, 0.52, 2.95],
    lookAt: [0.22, 0.05, 0.08],
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 0.0,
      ramNvme: 0.0,
      gpu: 0.0,
      glass: 0.0,
      fanSpin: 1.0,
    },
    revealThreshold: 0.45,
    revealTarget: "glass",
  },
  {
    step: 8,
    index: 7,
    code: "08",
    anchor: "step-08",
    railLabel: "GRADEBOOKS",
    title: "Alphabetical Excel Exports In One Click.",
    specLine: "A–Z SORTED .XLSX · BUILT BY STI FACULTY",
    body: "Manage every section without wrestling spreadsheets. Export clean, alphabetically sorted Excel workbooks complete with Student IDs, attendance, scores, percentages, and remarks.",
    highlights: [
      "A–Z surname sorting across every exported class workbook",
      "Unified paper OMR and online quiz records per section",
    ],
    scrollRange: [0.875, 1.0],
    align: "left",
    // Clean completed-system macro establishing frame before handing off below
    cameraPos: [3.95, 0.82, 4.1],
    lookAt: [0.0, 0.0, 0.0],
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 0.0,
      ramNvme: 0.0,
      gpu: 0.0,
      glass: 0.0,
      fanSpin: 1.0,
    },
    revealThreshold: 0.3,
    revealTarget: "complete",
  },
];

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export function getActiveStageIndex(progress: number): number {
  const p = clamp(progress, 0, 1);
  for (let i = BUILD_STAGES.length - 1; i >= 0; i--) {
    if (p >= BUILD_STAGES[i].scrollRange[0]) return i;
  }
  return 0;
}

/**
 * Returns the exact scroll progress target for discrete gotoStep(index) jumps,
 * landing cleanly past the stage's revealThreshold so both 3D part and UI are locked in color.
 */
export function getStepTargetProgress(stepIndex: number): number {
  const idx = clamp(stepIndex, 0, BUILD_STAGES.length - 1);
  if (idx === 0) return 0;
  const stage = BUILD_STAGES[idx];
  const [start, end] = stage.scrollRange;
  return start + (end - start) * Math.max(0.52, stage.revealThreshold + 0.1);
}

/**
 * Computes normalized [0..1] reveal progress for a given stage's UI wipe and 3D shader sweep.
 */
export function computeStageLocalReveal(progress: number, stage: BuildStage): number {
  const [start, end] = stage.scrollRange;
  const local = clamp((progress - start) / Math.max(0.0001, end - start), 0, 1);
  return smoothstep(0.04, stage.revealThreshold + 0.14, local);
}

export interface SubsystemAssemblyState {
  /** Normalized seating progress [0 = staged away, 1 = fully seated] */
  seated: {
    chassis: number;
    motherboard: number;
    cpuCooler: number;
    ramNvme: number;
    gpu: number;
    glass: number;
  };
  /** White-to-color shader uReveal [0 = white architectural draft, 1 = full PBR color] */
  reveal: {
    chassis: number;
    motherboard: number;
    cpuCooler: number;
    ramNvme: number;
    gpu: number;
    fans: number;
    glass: number;
  };
  /** Fan RPM multiplier [0..1] */
  fanSpin: number;
}

/**
 * Derives continuous seating and white-to-color reveal values directly from BUILD_STAGES
 * so 3D parts seat into place right as their white-to-color scanline sweeps across them.
 */
export function evaluateAssemblyState(progress: number): SubsystemAssemblyState {
  const p = clamp(progress, 0, 1);

  const stageProgress = (idx: number, leadOffset = 0) => {
    const [start, end] = BUILD_STAGES[idx].scrollRange;
    const span = end - start;
    const thresh = BUILD_STAGES[idx].revealThreshold;
    return smoothstep(start - leadOffset, start + span * (thresh + 0.18), p);
  };

  const chassisSeat = smoothstep(0.0, 0.055, p);
  const chassisReveal = smoothstep(0.015, 0.105, p);

  const moboSeat = stageProgress(1, 0.025);
  const moboReveal = smoothstep(0.145, 0.23, p);

  const cpuSeat = stageProgress(2, 0.025);
  const cpuReveal = smoothstep(0.27, 0.355, p);

  const ramSeat = stageProgress(3, 0.025);
  const ramReveal = smoothstep(0.395, 0.48, p);

  const gpuSeat = stageProgress(4, 0.025);
  const gpuReveal = smoothstep(0.52, 0.605, p);

  const fansReveal = smoothstep(0.625, 0.725, p);
  const fanSpin = smoothstep(0.54, 0.72, p);

  const glassSeat = stageProgress(6, 0.025);
  const glassReveal = smoothstep(0.77, 0.855, p);

  return {
    seated: {
      chassis: chassisSeat,
      motherboard: moboSeat,
      cpuCooler: cpuSeat,
      ramNvme: ramSeat,
      gpu: gpuSeat,
      glass: glassSeat,
    },
    reveal: {
      chassis: chassisReveal,
      motherboard: moboReveal,
      cpuCooler: cpuReveal,
      ramNvme: ramReveal,
      gpu: gpuReveal,
      fans: fansReveal,
      glass: glassReveal,
    },
    fanSpin,
  };
}
