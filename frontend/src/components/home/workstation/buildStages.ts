/**
 * Data-driven PC-building sequence manifest for Evalo's architectural 3D showcase.
 *
 * Drives the Three.js assembly rig (camera path, lookAt targets, subsystem seating
 * offsets, white-to-color reveal thresholds, glowing contour cage bounds, vertical
 * laser beam landing Y), the floating StageHud typography, and the full-screen
 * click-to-inspect drawer.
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

export interface InspectCard {
  code: string;
  title: string;
  metric: string;
  detail: string;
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
  /** Short eyebrow shown above floating architectural title */
  eyebrow: string;
  /** Main Evalo chapter title (concise, floating cleanly over the 3D scene) */
  title: string;
  /** Concise 1–2 sentence floating summary keeping the 3D viewport open */
  tagline: string;
  /** Compact monospace technical spec line driven directly from the manifest */
  specLine: string;
  /** Non-overlapping normalized scroll range [start, end] within 0..1 */
  scrollRange: [number, number];
  /** Screen alignment keeping the 3D focal point clear */
  align: "center" | "left" | "right";
  /** Cinematic camera position [x, y, z] */
  cameraPos: [number, number, number];
  /** Independent camera lookAt target [x, y, z] */
  lookAt: [number, number, number];
  /** 3D world center [x, y, z] of the glowing neon contour cage for this stage */
  focusCenter: [number, number, number];
  /** 3D dimensions [w, h, d] of the glowing neon contour cage wrapping the active subsystem */
  focusSize: [number, number, number];
  /** World Y height where the vertical white laser guide beams land and ignite contact lights */
  beamLandingY: number;
  /** Target subsystem seating offsets at this stage's peak */
  partOffsets: PartOffsets;
  /**
   * Normalized local threshold [0..1] within scrollRange where the white-to-color
   * shader sweep & synced UI clip-wipe lock into full color.
   */
  revealThreshold: number;
  /** Which primary subsystem receives the active reveal sweep during this stage */
  revealTarget:
    | "chassis"
    | "motherboard"
    | "cpuCooler"
    | "ramNvme"
    | "gpu"
    | "fans"
    | "glass"
    | "complete";
  /** Expanded editorial heading inside the click-to-inspect drawer */
  inspectHeading: string;
  /** Expanded editorial paragraph inside the click-to-inspect drawer */
  inspectBody: string;
  /** 3 architectural feature/spec cards rendered in the inspect drawer grid */
  inspectCards: [InspectCard, InspectCard, InspectCard];
}

export const BUILD_STAGES: BuildStage[] = [
  {
    step: 1,
    index: 0,
    code: "01",
    anchor: "step-01",
    railLabel: "OVERVIEW",
    eyebrow: "Assessment Built For STI",
    title: "Evalo",
    tagline:
      "Automated OMR bubble-sheet scanning, proctored online exam lobbies, verified answer-key review, and 3D study decks — built by an STI teacher for STI classrooms.",
    specLine: "MICROSOFT 365 SSO · @FAIRVIEW.STI.EDU.PH",
    scrollRange: [0.0, 0.125],
    align: "center",
    cameraPos: [4.85, 0.85, 5.55],
    lookAt: [0.0, -0.05, 0.0],
    focusCenter: [0.0, 0.0, 0.0],
    focusSize: [2.04, 3.88, 3.64],
    beamLandingY: -1.85,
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
    inspectHeading: "Unified Classroom Assessment",
    inspectBody:
      "Evalo replaces disconnected spreadsheets, manual paper checking, and ad-hoc quiz links with one institutional assessment platform built specifically for STI faculty and students.",
    inspectCards: [
      {
        code: "01A",
        title: "Microsoft 365 SSO",
        metric: "@fairview.sti.edu.ph",
        detail: "Zero extra passwords. Faculty and students sign in once with their official campus identity.",
      },
      {
        code: "01B",
        title: "Paper & Online Parity",
        metric: "OMR + Live Web",
        detail: "Grade printed bubble sheets or host synchronized proctored exams inside the same class record.",
      },
      {
        code: "01C",
        title: "Built By Faculty",
        metric: "STI Classroom",
        detail: "Engineered from real teaching workflows to cut encoding time and make missed items transparent.",
      },
    ],
  },
  {
    step: 2,
    index: 1,
    code: "02",
    anchor: "step-02",
    railLabel: "MICROSOFT SSO",
    eyebrow: "02 · Institutional Access",
    title: "Campus Sign-In",
    tagline:
      "One STI Microsoft 365 login routes faculty and students automatically to the exact workspace they need.",
    specLine: "FACULTY: FIRST.LAST@ · STUDENT: LAST.ID@",
    scrollRange: [0.125, 0.25],
    align: "left",
    cameraPos: [4.45, 0.65, 4.35],
    lookAt: [-0.45, -0.65, 0.15],
    focusCenter: [0.0, -1.38, 0.0],
    focusSize: [1.86, 0.84, 3.32],
    beamLandingY: -0.96,
    partOffsets: {
      chassis: 0.0,
      motherboard: 1.0,
      cpuCooler: 1.0,
      ramNvme: 1.0,
      gpu: 1.0,
      glass: 1.0,
      fanSpin: 0.0,
    },
    revealThreshold: 0.42,
    revealTarget: "motherboard",
    inspectHeading: "Automatic Role Routing",
    inspectBody:
      "Just like the power foundation grounds the entire workstation, Evalo anchors every session to verified Microsoft Entra ID identity — automatically distinguishing faculty from students with zero manual role switching.",
    inspectCards: [
      {
        code: "02A",
        title: "Faculty Auto-Detection",
        metric: "first.last@",
        detail: "Routes instructors straight to section rosters, exam builder, live proctoring, and OMR scanner tools.",
      },
      {
        code: "02B",
        title: "Student Auto-Detection",
        metric: "last.id@",
        detail: "Links each student ID directly to enrolled sections, read-only grades, and personal review decks.",
      },
      {
        code: "02C",
        title: "Single-Session Guard",
        metric: "Anti-Duplicate",
        detail: "Prevents conflicting logins across browser tabs so exam attempts always stay bound to the right student.",
      },
    ],
  },
  {
    step: 3,
    index: 2,
    code: "03",
    anchor: "step-03",
    railLabel: "AUTO GRADING",
    eyebrow: "03 · Grading Core",
    title: "Grading Core",
    tagline:
      "Every paper scan and online attempt is evaluated server-side against the official key with read-only student scores.",
    specLine: "READ-ONLY GRADES · RANDOMIZED ORDER",
    scrollRange: [0.25, 0.375],
    align: "right",
    cameraPos: [4.15, 1.55, 3.65],
    lookAt: [0.35, 0.25, -0.1],
    focusCenter: [-0.72, 0.2, -0.18],
    focusSize: [0.22, 2.72, 2.42],
    beamLandingY: 1.56,
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 1.0,
      ramNvme: 1.0,
      gpu: 1.0,
      glass: 1.0,
      fanSpin: 0.1,
    },
    revealThreshold: 0.44,
    revealTarget: "cpuCooler",
    inspectHeading: "Tamper-Proof Evaluation Backbone",
    inspectBody:
      "Like circuit traces connecting every component on a motherboard, Evalo routes all answers through a deterministic server-side grading core. Displayed grades cannot be altered in client UI controls.",
    inspectCards: [
      {
        code: "03A",
        title: "Server-Side Scoring",
        metric: "Zero UI Edits",
        detail: "Official keys stay protected on the backend. Student score readouts are strictly read-only.",
      },
      {
        code: "03B",
        title: "Shuffled Delivery",
        metric: "Per-Student Seed",
        detail: "Randomizes question and choice order for every attempt to reduce seat-to-seat copying.",
      },
      {
        code: "03C",
        title: "Retake Governance",
        metric: "1 Attempt Default",
        detail: "Locks submitted exams automatically while letting teachers grant supervised retakes when warranted.",
      },
    ],
  },
  {
    step: 4,
    index: 3,
    code: "04",
    anchor: "step-04",
    railLabel: "OMR SCANNER",
    eyebrow: "04 · OMR Scanner",
    title: "OMR Vision",
    tagline:
      "Scan printed bubble sheets in seconds via webcam, phone photo, or upload with instant manual bubble overrides.",
    specLine: "< 2S PER SHEET · CAMERA OR UPLOAD",
    scrollRange: [0.375, 0.5],
    align: "left",
    cameraPos: [3.55, 1.05, 2.85],
    lookAt: [-0.75, 0.52, -0.05],
    focusCenter: [-0.48, 0.56, -0.18],
    focusSize: [0.62, 0.96, 0.96],
    beamLandingY: 1.04,
    partOffsets: {
      chassis: 0.0,
      motherboard: 0.0,
      cpuCooler: 0.0,
      ramNvme: 1.0,
      gpu: 1.0,
      glass: 1.0,
      fanSpin: 0.2,
    },
    revealThreshold: 0.44,
    revealTarget: "ramNvme",
    inspectHeading: "Precision Optical Mark Recognition",
    inspectBody:
      "Designed for high-volume STI long quizzes, Evalo aligns printed answer sheets from live cameras or uploaded photos, reads shaded bubbles reliably, and lets instructors verify edge cases in one click.",
    inspectCards: [
      {
        code: "04A",
        title: "Sub-2s Sheet Reads",
        metric: "< 2 sec / sheet",
        detail: "Perspective deskewing and fiducial alignment keep scans accurate even from angled mobile photos.",
      },
      {
        code: "04B",
        title: "Manual Bubble Override",
        metric: "1-Click Verify",
        detail: "Inspect faint erasures or stray marks side-by-side and override individual bubbles cleanly.",
      },
      {
        code: "04C",
        title: "Direct Roster Matching",
        metric: "Student ID Sync",
        detail: "Links recognized Student IDs directly to enrolled class sections without manual spreadsheet typing.",
      },
    ],
  },
  {
    step: 5,
    index: 4,
    code: "05",
    anchor: "step-05",
    railLabel: "LIVE LOBBIES",
    eyebrow: "05 · Synchronized Testing",
    title: "Live Lobbies",
    tagline:
      "Host timed online quizzes with lobby locking, live attendance, and automatic focus-loss strike logs.",
    specLine: "LOBBY LOCK · REAL-TIME FOCUS LOG",
    scrollRange: [0.5, 0.625],
    align: "right",
    cameraPos: [3.85, -0.15, 3.45],
    lookAt: [0.45, -0.24, 0.05],
    focusCenter: [-0.12, -0.26, -0.02],
    focusSize: [1.12, 0.46, 2.46],
    beamLandingY: -0.03,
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
    inspectHeading: "Real-Time Proctored Exam Lobbies",
    inspectBody:
      "Run timed assessments with full classroom visibility. Track who is present, active, submitted, or absent while Evalo logs alt-tab switches and fullscreen exits live for the instructor.",
    inspectCards: [
      {
        code: "05A",
        title: "Lobby Lock Control",
        metric: "Latecomer Gate",
        detail: "Toggle lobby access mid-session to block late arrivals who were not present at exam start.",
      },
      {
        code: "05B",
        title: "Focus Violation Logs",
        metric: "Alt-Tab / Exit",
        detail: "Captures tab switches and fullscreen exits per student with instant filterable warning counts.",
      },
      {
        code: "05C",
        title: "Live Attendance Split",
        metric: "Present / Absent",
        detail: "Monitor completion progress across the entire section in real time with automatic absent marking.",
      },
    ],
  },
  {
    step: 6,
    index: 5,
    code: "06",
    anchor: "step-06",
    railLabel: "KEY REVIEW",
    eyebrow: "06 · Transparent Feedback",
    title: "Answer Keys",
    tagline:
      "Every published quiz displays correct, incorrect, and unanswered items side-by-side with the official key.",
    specLine: "ANSWERED + BLANK KEYS · PRIVATE VIEW",
    scrollRange: [0.625, 0.75],
    align: "left",
    cameraPos: [3.45, 0.82, 3.15],
    lookAt: [-0.65, 0.42, 0.42],
    focusCenter: [-0.52, 0.46, 0.56],
    focusSize: [0.54, 1.24, 0.68],
    beamLandingY: 1.08,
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
    inspectHeading: "Missed & Unanswered Item Breakdown",
    inspectBody:
      "Assessment should teach, not just record a number. Once faculty publish results, students review their shaded choice beside the official key — including blank items they skipped or ran out of time on.",
    inspectCards: [
      {
        code: "06A",
        title: "Blank Items Included",
        metric: "Zero Blind Spots",
        detail: "Unanswered questions remain fully visible with their official key so students know exactly what they missed.",
      },
      {
        code: "06B",
        title: "Strictly Private",
        metric: "Per-Student Only",
        detail: "Each student sees only their own verified breakdown, answers, and score — never a classmate's record.",
      },
      {
        code: "06C",
        title: "Dual Review Modes",
        metric: "List + Grid",
        detail: "Switch cleanly between question-by-question study mode and the scanned bubble-grid snapshot.",
      },
    ],
  },
  {
    step: 7,
    index: 6,
    code: "07",
    anchor: "step-07",
    railLabel: "STUDY STUDIO",
    eyebrow: "07 · Active Learning",
    title: "3D Study Decks",
    tagline:
      "Turn lecture PDFs into structured pointers, flip-ready 3D flashcards, and shareable Study Circle reviewers.",
    specLine: "POINTERS · 3D CARDS · MULTI-SELECT SHARE",
    scrollRange: [0.75, 0.875],
    align: "right",
    cameraPos: [3.95, 0.95, 4.55],
    lookAt: [0.55, 0.15, 0.65],
    focusCenter: [0.0, 0.08, 1.56],
    focusSize: [1.62, 2.95, 0.34],
    beamLandingY: -1.35,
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
    inspectHeading: "Interactive Reviewer Studio",
    inspectBody:
      "Students upload course handouts directly into Evalo to generate structured study notes, 3D flip flashcards, and self-paced practice quizzes — then broadcast reviewers to multiple classmates in one send.",
    inspectCards: [
      {
        code: "07A",
        title: "PDF-To-Reviewer",
        metric: "Instant Decks",
        detail: "Extract key concepts from uploaded lecture handouts into study pointers, flashcards, and practice tests.",
      },
      {
        code: "07B",
        title: "Multi-Select Sharing",
        metric: "Study Circle",
        detail: "Select multiple friends at once and share a single reviewer deck across the whole study group.",
      },
      {
        code: "07C",
        title: "3D Flashcard Flip",
        metric: "Active Recall",
        detail: "Responsive 3D card interactions make pre-exam drills faster and more engaging on mobile or desktop.",
      },
    ],
  },
  {
    step: 8,
    index: 7,
    code: "08",
    anchor: "step-08",
    railLabel: "GRADEBOOKS",
    eyebrow: "08 · Faculty Productivity",
    title: "Sorted Exports",
    tagline:
      "Export clean, A–Z alphabetically sorted Excel class gradebooks with attendance, scores, and remarks in one click.",
    specLine: "A–Z SORTED .XLSX · BUILT BY STI FACULTY",
    scrollRange: [0.875, 1.0],
    align: "left",
    cameraPos: [5.15, 1.05, 5.25],
    lookAt: [-0.55, 0.0, 0.0],
    focusCenter: [0.0, 0.02, 0.0],
    focusSize: [1.98, 3.84, 3.58],
    beamLandingY: 1.92,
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
    inspectHeading: "Clean Institutional Excel Workbooks",
    inspectBody:
      "Every paper OMR scan and online quiz feeds into one unified class record. Export ready-to-submit .xlsx files sorted alphabetically by surname with clear status, score, percentage, and remarks columns.",
    inspectCards: [
      {
        code: "08A",
        title: "A–Z Surname Sorting",
        metric: "Auto Ordered",
        detail: "Guarantees exported gradebooks follow standard alphabetical class sheet ordering every single time.",
      },
      {
        code: "08B",
        title: "Attendance & Remarks",
        metric: "Complete Sheet",
        detail: "Includes Graded/Absent status, Student ID, score, percentage, and timestamped submission records.",
      },
      {
        code: "08C",
        title: "Multi-Section Control",
        metric: "Bulk Workflows",
        detail: "Filter, reassign, or export across all active class sections cleanly from one faculty directory.",
      },
    ],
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
