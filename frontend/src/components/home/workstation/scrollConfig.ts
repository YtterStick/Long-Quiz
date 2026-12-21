/**
 * Central scroll-choreography & camera keyframe configuration for Evalo's 3D showcase.
 * All user-facing copy explains Evalo's classroom platform while the 3D scene provides
 * continuous architectural motion across 8 scrollable chapters (0 -> 1).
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
  highlights: string[];
  specs: Array<[string, string]>;
}

/**
 * Normalized scroll windows for the 8 Evalo chapters across the 920vh stage.
 */
export const STAGE_WINDOWS: Record<StageId, [number, number]> = {
  stage01: [0.0, 0.12], // Overview: heroic 3/4 establishing shot
  stage02: [0.12, 0.24], // Microsoft SSO: dolly in as side glass opens & fades
  stage03: [0.24, 0.37], // Automated Grading: push inside toward glowing upper core
  stage04: [0.37, 0.5], // OMR Scanner: low orbital sweep around lower extended assembly
  stage05: [0.5, 0.63], // Live Proctoring: dramatic front-side 3/4 view across spinning intake rotors
  stage06: [0.63, 0.75], // Answer-Key Review: close macro pan across illuminated memory & storage bus
  stage07: [0.75, 0.88], // 3D Study Studio: elevated overhead sweep of full exploded interior
  stage08: [0.88, 1.0], // Sorted Gradebooks: graceful reassembly & wide architectural pullback
};

/**
 * Control points for the CatmullRomCurve3 camera position path (normalized progress 0 -> 1).
 * Tweak any [x, y, z] tuple to adjust the 3D trajectory smoothly.
 */
export const CAMERA_PATH_POINTS: Array<[number, number, number]> = [
  [5.4, 0.75, 5.6], // 0.00 — Stage 01: Heroic low-angle 3/4 establishing shot
  [4.35, 1.05, 4.65], // 0.14 — Stage 02: Dolly in as side glass opens
  [3.35, 0.95, 3.1], // 0.25 — Stage 02->03 transition beside open frame
  [2.5, 0.82, 0.95], // 0.34 — Stage 03: Deep inside looking at glowing core
  [3.05, -0.45, 2.35], // 0.45 — Stage 04: Low orbital sweep under extended lower unit
  [2.65, 0.35, 4.85], // 0.57 — Stage 05: Front-3/4 angle showcasing illuminated front rotors
  [3.55, 0.62, 2.95], // 0.69 — Stage 06: Macro pan across fanned-out illuminated rows
  [4.15, 2.55, 3.35], // 0.82 — Stage 07: High elevated architectural sweep over full interior
  [4.9, 1.3, 4.9], // 0.94 — Stage 08: Reassembling pullback
  [5.25, 0.95, 5.45], // 1.00 — Stage 08 end: Balanced wide frame before Vision/Mission
];

/**
 * Independent CatmullRomCurve3 lookAt target path so the camera frames each angle smoothly.
 */
export const CAMERA_LOOKAT_POINTS: Array<[number, number, number]> = [
  [0.0, -0.1, 0.0], // 0.00 — Center frame
  [0.05, 0.05, 0.0], // 0.14 — Open interior center
  [-0.15, 0.32, -0.1], // 0.25 — Upper interior
  [-0.28, 0.5, -0.15], // 0.34 — Glowing core focus
  [0.45, -0.38, 0.08], // 0.45 — Extended lower unit focus
  [0.0, 0.05, 1.15], // 0.57 — Front intake face & light strips
  [0.32, 0.34, 0.46], // 0.69 — Illuminated memory & storage rows
  [0.1, 0.2, 0.15], // 0.82 — Full exploded layout from above
  [0.0, 0.0, 0.0], // 0.94 — Center reassembly
  [0.0, -0.05, 0.0], // 1.00 — Clean resting composition
];

/**
 * Static angled keyframes used when prefers-reduced-motion is enabled or on jump-to-stage clicks.
 */
export const REDUCED_MOTION_KEYFRAMES: Record<
  StageId,
  { pos: [number, number, number]; target: [number, number, number]; progress: number }
> = {
  stage01: { pos: [5.4, 0.75, 5.6], target: [0.0, -0.1, 0.0], progress: 0.0 },
  stage02: { pos: [3.95, 1.0, 4.0], target: [0.0, 0.1, 0.0], progress: 0.18 },
  stage03: { pos: [2.5, 0.82, 0.95], target: [-0.28, 0.5, -0.15], progress: 0.31 },
  stage04: { pos: [3.05, -0.45, 2.35], target: [0.45, -0.38, 0.08], progress: 0.44 },
  stage05: { pos: [2.65, 0.35, 4.85], target: [0.0, 0.05, 1.15], progress: 0.57 },
  stage06: { pos: [3.55, 0.62, 2.95], target: [0.32, 0.34, 0.46], progress: 0.69 },
  stage07: { pos: [4.15, 2.55, 3.35], target: [0.1, 0.2, 0.15], progress: 0.82 },
  stage08: { pos: [5.1, 1.05, 5.2], target: [0.0, -0.05, 0.0], progress: 0.95 },
};

/**
 * 8 Scroll-Synchronized Evalo Chapters — pure platform explanation with zero PC hardware jargon.
 */
export const SCROLL_CHAPTERS: ScrollChapter[] = [
  {
    id: "stage01",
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
    code: "02",
    stageLabel: "MICROSOFT SSO",
    range: STAGE_WINDOWS.stage02,
    align: "left",
    eyebrow: "02 — Institutional Access",
    title: "One Sign-In. Automatic Role Routing.",
    body: "Students and teachers sign in using their official STI Microsoft 365 accounts. Evalo recognizes account structure automatically and opens the exact workspace each person needs.",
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
    code: "03",
    stageLabel: "AUTO GRADING",
    range: STAGE_WINDOWS.stage03,
    align: "right",
    eyebrow: "03 — Verified Evaluation",
    title: "Tamper-Proof Server-Side Scoring.",
    body: "Every paper sheet and online attempt is evaluated strictly on the server against the teacher's official key. Student score views stay locked and read-only to protect academic integrity.",
    highlights: [
      "Randomized question and choice ordering per student",
      "Single-attempt protection with optional teacher retake grants",
    ],
    specs: [
      ["INTEGRITY", "Read-Only Grades"],
      ["CREATION", "Manual, Paste, or PDF"],
    ],
  },
  {
    id: "stage04",
    code: "04",
    stageLabel: "OMR SCANNER",
    range: STAGE_WINDOWS.stage04,
    align: "left",
    eyebrow: "04 — Paper-To-Digital Grading",
    title: "OMR Bubble-Sheet Scanner.",
    body: "Grade printed long quizzes in seconds using a laptop webcam, phone camera, or uploaded photos. Automatic alignment reads shaded choices and matches Student IDs to your section roster.",
    highlights: [
      "Instant manual bubble override when a student erases lightly",
      "Scores sync straight into the official section gradebook",
    ],
    specs: [
      ["SPEED", "< 2s Per Sheet"],
      ["CAPTURE", "Camera or Upload"],
    ],
  },
  {
    id: "stage05",
    code: "05",
    stageLabel: "LIVE LOBBIES",
    range: STAGE_WINDOWS.stage05,
    align: "right",
    eyebrow: "05 — Synchronized Testing",
    title: "Proctored Online Exam Lobbies.",
    body: "Run timed quizzes across an entire section with real-time presence tracking. Lock the lobby against latecomers and monitor focus integrity from one live instructor console.",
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
    code: "06",
    stageLabel: "KEY REVIEW",
    range: STAGE_WINDOWS.stage06,
    align: "left",
    eyebrow: "06 — Transparent Feedback",
    title: "Every Missed & Unanswered Item Shown.",
    body: "Once a teacher publishes results, students never have to guess what went wrong. Every question — including blank or unanswered items — displays alongside their choice and the official key.",
    highlights: [
      "Clear visual breakdown of correct, incorrect, and missed items",
      "Private per-student view with zero classmate score leaks",
    ],
    specs: [
      ["COVERAGE", "Answered + Blank"],
      ["PRIVACY", "Strictly Personal"],
    ],
  },
  {
    id: "stage07",
    code: "07",
    stageLabel: "STUDY STUDIO",
    range: STAGE_WINDOWS.stage07,
    align: "right",
    eyebrow: "07 — Active Learning",
    title: "PDF Handouts Into 3D Flashcards.",
    body: "Students upload lecture PDFs directly into Evalo's Reviewer Studio to build structured pointers, flip-ready 3D flashcards, and self-paced practice quizzes — then share decks across their Study Circle.",
    highlights: [
      "Multi-select classmate sharing sends one reviewer to everyone at once",
      "Practice missed quiz concepts before midterms and finals",
    ],
    specs: [
      ["FORMATS", "Pointers, Cards, Quiz"],
      ["SHARING", "Multi-Select Circle"],
    ],
  },
  {
    id: "stage08",
    code: "08",
    stageLabel: "GRADEBOOKS",
    range: STAGE_WINDOWS.stage08,
    align: "left",
    eyebrow: "08 — Faculty Productivity",
    title: "Alphabetical Excel Exports In One Click.",
    body: "Manage multiple sections without wrestling spreadsheets. Export clean, alphabetically sorted Excel workbooks complete with Student IDs, attendance status, scores, percentages, and remarks.",
    highlights: [
      "A–Z surname sorting across every exported class sheet",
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
