/**
 * Central scroll-choreography & camera keyframe configuration for Evalo's 3D showcase.
 *
 * Choreography Bands (3D camera & hardware separation):
 *  - 0.00–0.18: Heroic establishing shot of the closed workstation
 *  - 0.18–0.35: Glass side panel slides & fades outward as the camera dollies in
 *  - 0.35–0.55: Push into the core assembly & liquid-cooled block
 *  - 0.55–0.75: Smooth orbital sweep to the primary subsystem & spinning fans
 *  - 0.75–1.00: Pull-back macro pan across memory & storage modules
 *
 * All visible copy explains Evalo cleanly (zero PC hardware names in UI text),
 * with strictly ONE active callout visible at any normalized scroll progress.
 */

export type StageId =
  | "stage01"
  | "stage02"
  | "stage03"
  | "stage04"
  | "stage05"
  | "stage06"
  | "stage07"
  | "stage08";

export type QualityTier = "high" | "low";

export interface ScrollChapter {
  id: StageId;
  index: number;
  anchor: string;
  code: string;
  stageLabel: string;
  /** Strict non-overlapping normalized scroll range [start, end] within 0..1 */
  range: [number, number];
  /** Screen edge alignment so the 3D focal point stays unobstructed */
  align: "center" | "left" | "right";
  eyebrow: string;
  title: string;
  body: string;
  highlights: string[];
  specs: Array<[string, string]>;
}

/**
 * 5 Hardware Choreography Bands (editable constants controlling 3D motion).
 */
export const CHOREOGRAPHY_BANDS = {
  establishing: [0.0, 0.18] as [number, number],
  glassStrip: [0.18, 0.35] as [number, number],
  corePush: [0.35, 0.55] as [number, number],
  fanOrbit: [0.55, 0.75] as [number, number],
  memoryMacro: [0.75, 1.0] as [number, number],
};

/**
 * 8 Non-Overlapping Evalo Story Chapters mapped cleanly across [0..1].
 */
export const STAGE_WINDOWS: Record<StageId, [number, number]> = {
  stage01: [0.0, 0.125],
  stage02: [0.125, 0.25],
  stage03: [0.25, 0.375],
  stage04: [0.375, 0.5],
  stage05: [0.5, 0.625],
  stage06: [0.625, 0.75],
  stage07: [0.75, 0.875],
  stage08: [0.875, 1.0],
};

/**
 * Editable CatmullRomCurve3 camera position path (normalized progress 0 -> 1).
 * Aligned with the 5 choreography bands:
 *  - 0.00–0.18: Heroic establishing shot
 *  - 0.18–0.35: Dolly inward as glass opens & fades
 *  - 0.35–0.55: Push deep into core assembly / liquid-cooled block
 *  - 0.55–0.75: Orbital sweep across primary subsystem & spinning fans
 *  - 0.75–1.00: Pull-back macro pan over illuminated memory/storage modules
 */
export const CAMERA_PATH_POINTS: Array<[number, number, number]> = [
  [5.45, 0.72, 5.65], // 0.00 — Heroic low-angle 3/4 closed establishing shot
  [4.95, 0.92, 5.15], // 0.14 — Subtle drift before glass strip
  [4.15, 1.05, 4.3], // 0.24 — Dolly inward while tempered glass slides & fades
  [3.15, 0.96, 2.75], // 0.35 — Past open frame edge entering interior
  [2.42, 0.82, 0.95], // 0.45 — Deep push into illuminated core & liquid-cooled block
  [2.75, 0.15, 1.75], // 0.55 — Transition down toward primary subsystem
  [3.08, -0.42, 2.48], // 0.64 — Orbital sweep beneath primary triple-fan subsystem
  [2.78, 0.28, 4.45], // 0.74 — Front-side orbital angle catching spinning intake fans
  [3.65, 0.68, 3.05], // 0.86 — Pull-back macro pan over illuminated memory & storage bus
  [4.85, 1.15, 4.85], // 1.00 — Architectural balanced wide rest frame
];

/**
 * Independent CatmullRomCurve3 lookAt target spline paired with CAMERA_PATH_POINTS.
 */
export const CAMERA_LOOKAT_POINTS: Array<[number, number, number]> = [
  [0.0, -0.1, 0.0], // 0.00 — Center of closed workstation
  [0.0, -0.04, 0.0], // 0.14 — Center focus
  [0.06, 0.08, 0.0], // 0.24 — Open interior center
  [-0.18, 0.34, -0.1], // 0.35 — Upper interior entry
  [-0.28, 0.5, -0.16], // 0.45 — Core assembly & cooling block
  [0.12, -0.05, -0.02], // 0.55 — Mid-interior sweep
  [0.45, -0.38, 0.08], // 0.64 — Primary subsystem & fans
  [0.05, 0.02, 0.95], // 0.74 — Front spinning fans & light strips
  [0.32, 0.34, 0.46], // 0.86 — Illuminated memory bus & storage module
  [0.0, 0.0, 0.0], // 1.00 — Centered rest frame
];

/**
 * Static angled keyframes used for prefers-reduced-motion and discrete gotoStep0..gotoStep7 jumps.
 */
export const REDUCED_MOTION_KEYFRAMES: Record<
  StageId,
  { pos: [number, number, number]; target: [number, number, number]; progress: number }
> = {
  stage01: { pos: [5.45, 0.72, 5.65], target: [0.0, -0.1, 0.0], progress: 0.0 },
  stage02: { pos: [4.65, 0.98, 4.85], target: [0.02, 0.02, 0.0], progress: 0.185 },
  stage03: { pos: [3.65, 1.02, 3.55], target: [-0.05, 0.2, -0.05], progress: 0.31 },
  stage04: { pos: [2.42, 0.82, 0.95], target: [-0.28, 0.5, -0.16], progress: 0.44 },
  stage05: { pos: [2.95, -0.25, 2.2], target: [0.35, -0.28, 0.06], progress: 0.565 },
  stage06: { pos: [2.85, 0.15, 3.95], target: [0.15, -0.08, 0.65], progress: 0.69 },
  stage07: { pos: [3.65, 0.68, 3.05], target: [0.32, 0.34, 0.46], progress: 0.815 },
  stage08: { pos: [4.85, 1.15, 4.85], target: [0.0, 0.0, 0.0], progress: 0.945 },
};

/**
 * 8 Scroll-Synchronized Evalo Chapters (pure Evalo platform storytelling, zero PC names).
 */
export const SCROLL_CHAPTERS: ScrollChapter[] = [
  {
    id: "stage01",
    index: 0,
    anchor: "step-01",
    code: "01",
    stageLabel: "OVERVIEW",
    range: STAGE_WINDOWS.stage01,
    align: "center",
    eyebrow: "Assessment is",
    title: "Evalo",
    body: "Automated OMR bubble-sheet scanning, proctored online exam lobbies, verified answer-key review, and interactive 3D study decks — built for STI classrooms.",
    highlights: [],
    specs: [
      ["SSO", "Microsoft 365"],
      ["CAMPUS", "@fairview.sti.edu.ph"],
    ],
  },
  {
    id: "stage02",
    index: 1,
    anchor: "step-02",
    code: "02",
    stageLabel: "MICROSOFT SSO",
    range: STAGE_WINDOWS.stage02,
    align: "left",
    eyebrow: "02 — Institutional Access",
    title: "One Sign-In. Automatic Role Routing.",
    body: "Faculty and students sign in with their official STI Microsoft 365 account. Evalo detects account structure automatically and opens the exact workspace each person needs.",
    highlights: [
      "Faculty accounts route straight to sections, exams, and OMR scanning",
      "Student accounts route directly to quizzes, grades, and study decks",
    ],
    specs: [
      ["FACULTY", "firstname.lastname@"],
      ["STUDENT", "lastname.id@"],
    ],
  },
  {
    id: "stage03",
    index: 2,
    anchor: "step-03",
    code: "03",
    stageLabel: "AUTO GRADING",
    range: STAGE_WINDOWS.stage03,
    align: "right",
    eyebrow: "03 — Verified Evaluation",
    title: "Tamper-Proof Server-Side Scoring.",
    body: "Every paper sheet and online attempt is scored strictly server-side against the teacher's official key. Student grade views stay locked and read-only to protect integrity.",
    highlights: [
      "Randomized question and choice ordering per student",
      "Single-attempt enforcement with optional faculty retake grants",
    ],
    specs: [
      ["INTEGRITY", "Read-Only Grades"],
      ["CREATION", "Manual, Paste, or PDF"],
    ],
  },
  {
    id: "stage04",
    index: 3,
    anchor: "step-04",
    code: "04",
    stageLabel: "OMR SCANNER",
    range: STAGE_WINDOWS.stage04,
    align: "left",
    eyebrow: "04 — Paper-To-Digital Grading",
    title: "OMR Bubble-Sheet Scanner.",
    body: "Grade printed long quizzes in seconds via laptop webcam, mobile photo, or batch upload. Perspective alignment reads shaded marks and links Student IDs to your section roster.",
    highlights: [
      "One-click manual bubble override for faint marks or erasures",
      "Verified scores sync directly into the official class gradebook",
    ],
    specs: [
      ["SPEED", "< 2s Per Sheet"],
      ["CAPTURE", "Camera or Upload"],
    ],
  },
  {
    id: "stage05",
    index: 4,
    anchor: "step-05",
    code: "05",
    stageLabel: "LIVE LOBBIES",
    range: STAGE_WINDOWS.stage05,
    align: "right",
    eyebrow: "05 — Synchronized Testing",
    title: "Proctored Online Exam Lobbies.",
    body: "Run timed quizzes across a section with live attendance tracking. Lock the lobby against latecomers and monitor focus integrity from one real-time faculty console.",
    highlights: [
      "Live attendance split: Present, Active, Submitted, and Absent",
      "Automatic alt-tab switch and fullscreen exit violation logs",
    ],
    specs: [
      ["PROCTORING", "Lock + Focus Log"],
      ["SYNC", "Real-Time Roster"],
    ],
  },
  {
    id: "stage06",
    index: 5,
    anchor: "step-06",
    code: "06",
    stageLabel: "KEY REVIEW",
    range: STAGE_WINDOWS.stage06,
    align: "left",
    eyebrow: "06 — Transparent Feedback",
    title: "Every Missed & Unanswered Item Shown.",
    body: "Once results are published, students never have to guess what went wrong. Every question — including blank or unanswered items — displays alongside their choice and the official key.",
    highlights: [
      "Clear breakdown of correct, incorrect, and unanswered items",
      "Strictly private student view with zero classmate score leaks",
    ],
    specs: [
      ["COVERAGE", "Answered + Blank"],
      ["PRIVACY", "Strictly Personal"],
    ],
  },
  {
    id: "stage07",
    index: 6,
    anchor: "step-07",
    code: "07",
    stageLabel: "STUDY STUDIO",
    range: STAGE_WINDOWS.stage07,
    align: "right",
    eyebrow: "07 — Active Learning",
    title: "PDF Handouts Into 3D Flashcards.",
    body: "Upload lecture PDFs directly into Evalo's Reviewer Studio to build structured pointers, flip-ready 3D flashcards, and self-paced quizzes — then share decks across your Study Circle.",
    highlights: [
      "Multi-select classmate sharing sends one reviewer to everyone at once",
      "Practice missed quiz concepts ahead of midterms and finals",
    ],
    specs: [
      ["FORMATS", "Pointers, Cards, Quiz"],
      ["SHARING", "Multi-Select Circle"],
    ],
  },
  {
    id: "stage08",
    index: 7,
    anchor: "step-08",
    code: "08",
    stageLabel: "GRADEBOOKS",
    range: STAGE_WINDOWS.stage08,
    align: "left",
    eyebrow: "08 — Faculty Productivity",
    title: "Alphabetical Excel Exports In One Click.",
    body: "Manage multiple sections without wrestling spreadsheets. Export clean, alphabetically sorted Excel workbooks with Student IDs, attendance, scores, percentages, and remarks.",
    highlights: [
      "A–Z surname sorting across every exported class workbook",
      "Unified paper OMR and online quiz records per section",
    ],
    specs: [
      ["EXPORT", "Sorted .xlsx Sheet"],
      ["BUILT BY", "STI Faculty"],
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

export function getChoreographyBandLabel(progress: number): string {
  const p = Math.max(0, Math.min(1, progress));
  if (p < CHOREOGRAPHY_BANDS.establishing[1]) return "0.00-0.18 ESTABLISHING";
  if (p < CHOREOGRAPHY_BANDS.glassStrip[1]) return "0.18-0.35 GLASS STRIP";
  if (p < CHOREOGRAPHY_BANDS.corePush[1]) return "0.35-0.55 CORE PUSH";
  if (p < CHOREOGRAPHY_BANDS.fanOrbit[1]) return "0.55-0.75 SUBSYSTEM ORBIT";
  return "0.75-1.00 MEMORY MACRO";
}
