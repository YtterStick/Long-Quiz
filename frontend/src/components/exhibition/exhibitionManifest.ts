/**
 * Unified manifest driving all 4 views of the Evalo 3D web exhibition:
 *   - View 01 (`intro`,   `/`)        — Core Workstation / Server Node (12 paced chapters, 1680vh)
 *   - View 02 (`system`,  `/system`)  — Optical OMR Scanner Rig & Proctored Terminal (4 chapters, 720vh)
 *   - View 03 (`network`, `/network`) — 3D Campus Microsoft 365 Topology Grid (4 chapters, 720vh)
 *   - View 04 (`purpose`, `/about`)   — Orthographic Blueprint Plate, Developer & Support (4 chapters, 720vh)
 *
 * Semantic hardware accents (NO purple or cyan gradients):
 *   - Cobalt  (#3B82F6): Identity, Microsoft 365 SSO, Power & System Architecture
 *   - Emerald (#10B981): Verified Auto-Grading, Motherboard/CPU Core, Answer Keys & Sorted .xlsx
 *   - Amber   (#F59E0B): Optical OMR Vision, DDR5/M.2 Memory Bus & 3D Flashcard Studio
 *   - Coral   (#EF4444): Live Proctored Lobbies, GPU Subsystem & Focus/Alt-Tab Violation Guard
 */

export type ArtifactViewId = "intro" | "system" | "network" | "purpose";
export type QualityTier = "high" | "low";

export const HARDWARE_ACCENTS = {
  cobalt: { hex: "#3B82F6", num: 0x3b82f6 },
  emerald: { hex: "#10B981", num: 0x10b981 },
  amber: { hex: "#F59E0B", num: 0xf59e0b },
  coral: { hex: "#EF4444", num: 0xef4444 },
} as const;

export interface InspectCard {
  code: string;
  title: string;
  metric: string;
  detail: string;
}

export interface ViewChapter {
  index: number;
  code: string;
  anchor: string;
  railLabel: string;
  eyebrow: string;
  title: string;
  tagline: string;
  specLine: string;
  /** Semantic hardware accent color matching the active 3D subsystem lights */
  accentHex: string;
  accentColor: number;
  /** Subsystem key that surges to full emissive illumination during this chapter */
  activeZone: string;
  /** Compact live status readout pill displayed in the floating chapter HUD */
  statusMetric: string;
  /** Two concise feature telemetry badges synced to chapter reveal */
  chips: [string, string];
  scrollRange: [number, number];
  align: "center" | "left" | "right";
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  focusCenter: [number, number, number];
  focusSize: [number, number, number];
  beamLandingY: number;
  revealThreshold: number;
  inspectHeading: string;
  inspectBody: string;
  inspectCards: [InspectCard, InspectCard, InspectCard];
}

export interface ViewMeta {
  id: ArtifactViewId;
  code: string;
  artifactName: string;
  route: string;
  label: string;
  scrollHeightClass: string;
}

export interface KeepExploringLink {
  indexCode: string;
  label: string;
  subtitle: string;
  href: string;
  targetView: ArtifactViewId;
}

export const VIEW_META: Record<ArtifactViewId, ViewMeta> = {
  intro: {
    id: "intro",
    code: "00",
    artifactName: "CORE WORKSTATION NODE",
    route: "/",
    label: "Core Workstation",
    scrollHeightClass: "h-[1680vh]",
  },
  system: {
    id: "system",
    code: "01",
    artifactName: "OMR SCANNER & EXAM TERMINAL",
    route: "/system",
    label: "The System",
    scrollHeightClass: "h-[720vh]",
  },
  network: {
    id: "network",
    code: "02",
    artifactName: "CAMPUS TOPOLOGY GRID",
    route: "/network",
    label: "The Network",
    scrollHeightClass: "h-[720vh]",
  },
  purpose: {
    id: "purpose",
    code: "03",
    artifactName: "ORTHOGRAPHIC BLUEPRINT PLATE",
    route: "/about",
    label: "Purpose & Developer",
    scrollHeightClass: "h-[720vh]",
  },
};

export const KEEP_EXPLORING_LINKS: Record<ArtifactViewId, KeepExploringLink> = {
  intro: {
    indexCode: "01",
    label: "The System",
    subtitle: "Optical OMR Scanner Rig & Live Proctored Exam Terminal",
    href: "/system",
    targetView: "system",
  },
  system: {
    indexCode: "02",
    label: "The Network",
    subtitle: "3D Campus Microsoft 365 Topology & A–Z Gradebook Pipeline",
    href: "/network",
    targetView: "network",
  },
  network: {
    indexCode: "03",
    label: "Purpose & Developer",
    subtitle: "Vision, Security Guardrails, Creator Portfolio & Support",
    href: "/about",
    targetView: "purpose",
  },
  purpose: {
    indexCode: "00",
    label: "Core Workstation",
    subtitle: "Return to the 01 / 12 Hardware Assembly Showcase",
    href: "/",
    targetView: "intro",
  },
};

export const VIEW_CHAPTERS: Record<ArtifactViewId, ViewChapter[]> = {
  intro: [
    {
      index: 0,
      code: "01",
      anchor: "step-01",
      railLabel: "OVERVIEW",
      eyebrow: "Assessment Built For STI",
      title: "Evalo",
      tagline:
        "Automated OMR bubble-sheet scanning, proctored online exam lobbies, verified answer-key review, and 3D study decks — built by an STI teacher for STI classrooms.",
      specLine: "MICROSOFT 365 SSO · @FAIRVIEW.STI.EDU.PH",
      accentHex: HARDWARE_ACCENTS.cobalt.hex,
      accentColor: HARDWARE_ACCENTS.cobalt.num,
      activeZone: "none",
      statusMetric: "SYSTEM // READY",
      chips: ["Microsoft 365 SSO", "Paper & Online Parity"],
      scrollRange: [0.0, 0.0833],
      align: "center",
      cameraPos: [6.65, 1.38, 8.05],
      lookAt: [0.0, 0.06, 0.0],
      focusCenter: [0.0, 0.0, 0.0],
      focusSize: [2.04, 3.88, 3.64],
      beamLandingY: -1.85,
      revealThreshold: 0.35,
      inspectHeading: "Unified Classroom Assessment",
      inspectBody:
        "Evalo replaces disconnected spreadsheets, manual paper checking, and ad-hoc quiz links with one institutional assessment platform built specifically for STI faculty and students.",
      inspectCards: [
        { code: "01A", title: "Microsoft 365 SSO", metric: "@fairview.sti.edu.ph", detail: "Zero extra passwords. Faculty and students sign in once with their official campus identity." },
        { code: "01B", title: "Paper & Online Parity", metric: "OMR + Live Web", detail: "Grade printed bubble sheets or host synchronized proctored exams inside the same class record." },
        { code: "01C", title: "Built By Faculty", metric: "STI Classroom", detail: "Engineered from real teaching workflows to cut encoding time and make missed items transparent." },
      ],
    },
    {
      index: 1,
      code: "02",
      anchor: "step-02",
      railLabel: "SIGN-IN",
      eyebrow: "02 · Institutional Access",
      title: "Campus Sign-In",
      tagline:
        "One STI Microsoft 365 login powers the whole platform, routing faculty and students straight into the exact portal they need.",
      specLine: "FACULTY: FIRST.LAST@ · STUDENT: LAST.ID@",
      accentHex: HARDWARE_ACCENTS.cobalt.hex,
      accentColor: HARDWARE_ACCENTS.cobalt.num,
      activeZone: "psu",
      statusMetric: "SSO // ACTIVE",
      chips: ["Auto Role Detection", "Single-Tab Lock"],
      scrollRange: [0.0833, 0.1667],
      align: "left",
      cameraPos: [4.65, 0.35, 5.05],
      lookAt: [-0.35, -1.18, 0.15],
      focusCenter: [0.0, -1.38, 0.0],
      focusSize: [1.86, 0.84, 3.32],
      beamLandingY: -0.96,
      revealThreshold: 0.38,
      inspectHeading: "Automatic Role Routing",
      inspectBody:
        "Evalo anchors every session to verified Microsoft Entra ID identity — automatically distinguishing faculty from students with zero manual role switching.",
      inspectCards: [
        { code: "02A", title: "Faculty Auto-Detection", metric: "first.last@", detail: "Routes instructors straight to section rosters, exam builder, live proctoring, and OMR scanner tools." },
        { code: "02B", title: "Student Auto-Detection", metric: "last.id@", detail: "Links each student ID directly to enrolled sections, read-only grades, and personal review decks." },
        { code: "02C", title: "Single-Session Guard", metric: "Anti-Duplicate", detail: "Prevents conflicting logins across browser tabs so exam attempts always stay bound to the right account." },
      ],
    },
    {
      index: 2,
      code: "03",
      anchor: "step-03",
      railLabel: "GRADING CORE",
      eyebrow: "03 · Evaluation Backbone",
      title: "Grading Core",
      tagline:
        "Every answer flows through deterministic server-side evaluation with Emerald-verified grading buses linking paper and online records.",
      specLine: "SERVER-SIDE KEYS · ZERO MANUAL ENCODING",
      accentHex: HARDWARE_ACCENTS.emerald.hex,
      accentColor: HARDWARE_ACCENTS.emerald.num,
      activeZone: "mobo",
      statusMetric: "ENGINE // VERIFIED",
      chips: ["Server-Side Scoring", "Shuffled Questions"],
      scrollRange: [0.1667, 0.25],
      align: "right",
      cameraPos: [4.35, 1.15, 3.95],
      lookAt: [0.25, 0.18, -0.12],
      focusCenter: [-0.72, 0.2, -0.18],
      focusSize: [0.34, 2.72, 2.42],
      beamLandingY: 1.56,
      revealThreshold: 0.38,
      inspectHeading: "Tamper-Proof Evaluation Backbone",
      inspectBody:
        "All submitted answers route through a deterministic server-side grading core so every percentage, status, and remark matches the teacher's official key.",
      inspectCards: [
        { code: "03A", title: "Server-Side Scoring", metric: "Backend Keys", detail: "Official answer keys stay isolated on the backend and are never exposed during live attempts." },
        { code: "03B", title: "Shuffled Delivery", metric: "Per-Student Seed", detail: "Randomizes question and choice order for every attempt to reduce seat-to-seat copying." },
        { code: "03C", title: "Unified Exam Builder", metric: "Manual / Paste / PDF", detail: "Create long quizzes manually, paste item banks quickly, or draft from lecture PDF handouts." },
      ],
    },
    {
      index: 3,
      code: "04",
      anchor: "step-04",
      railLabel: "ANTI-TAMPER",
      eyebrow: "04 · Score Protection",
      title: "Read-Only Integrity",
      tagline:
        "Student score displays are locked and strictly read-only. Browser UI edits cannot change official grades stored in the class record.",
      specLine: "IMMUTABLE SCORES · 1 ATTEMPT DEFAULT",
      accentHex: HARDWARE_ACCENTS.emerald.hex,
      accentColor: HARDWARE_ACCENTS.emerald.num,
      activeZone: "cpu",
      statusMetric: "KEY // LOCKED",
      chips: ["No DOM Score Edits", "Supervised Retakes"],
      scrollRange: [0.25, 0.3333],
      align: "left",
      cameraPos: [3.55, 0.92, 3.25],
      lookAt: [-0.55, 0.48, -0.15],
      focusCenter: [-0.52, 0.52, -0.18],
      focusSize: [0.72, 0.92, 0.92],
      beamLandingY: 1.0,
      revealThreshold: 0.38,
      inspectHeading: "Protected Academic Records",
      inspectBody:
        "Students never gain edit controls over their scores. Retakes stay locked by default unless explicitly authorized by the section instructor.",
      inspectCards: [
        { code: "04A", title: "Read-Only Results", metric: "Locked UI", detail: "Every score badge, breakdown, and percentage reflects verified backend records exclusively." },
        { code: "04B", title: "Single Attempt Rule", metric: "Default Guard", detail: "Automatically closes submission after completion to stop duplicate unapproved attempts." },
        { code: "04C", title: "Teacher Retake Grant", metric: "1-Click Reset", detail: "Faculty can approve individual supervised retakes with full timestamp visibility." },
      ],
    },
    {
      index: 4,
      code: "05",
      anchor: "step-05",
      railLabel: "OMR VISION",
      eyebrow: "05 · Optical Scanning",
      title: "OMR Vision",
      tagline:
        "Grade printed bubble sheets in seconds via laptop webcam, phone photo, or upload with perspective deskew alignment.",
      specLine: "< 2S PER SHEET · CAMERA OR UPLOAD",
      accentHex: HARDWARE_ACCENTS.amber.hex,
      accentColor: HARDWARE_ACCENTS.amber.num,
      activeZone: "scanner",
      statusMetric: "SCAN // < 2.0S",
      chips: ["Auto Perspective Align", "Student ID Matching"],
      scrollRange: [0.3333, 0.4167],
      align: "right",
      cameraPos: [-0.55, 0.48, 3.75],
      lookAt: [-2.12, -1.58, 0.26],
      focusCenter: [-2.55, -1.55, 0.25],
      focusSize: [1.86, 0.54, 2.36],
      beamLandingY: -1.28,
      revealThreshold: 0.38,
      inspectHeading: "Precision Optical Mark Recognition",
      inspectBody:
        "Designed for high-volume STI long quizzes, Evalo aligns printed answer sheets from live cameras or uploaded photos and matches Student IDs directly to your roster.",
      inspectCards: [
        { code: "05A", title: "Sub-2s Sheet Reads", metric: "< 2 sec / sheet", detail: "Perspective deskewing keeps bubble detection reliable even from angled phone photos." },
        { code: "05B", title: "Roster Matching", metric: "ID Linked", detail: "Recognizes Student IDs and routes scores straight to the right enrolled section." },
        { code: "05C", title: "Batch Drop Support", metric: "Fast Queue", detail: "Upload a full class folder of photos to clear paper grading batches rapidly." },
      ],
    },
    {
      index: 5,
      code: "06",
      anchor: "step-06",
      railLabel: "OVERRIDES",
      eyebrow: "06 · Faculty Control",
      title: "Manual Overrides",
      tagline:
        "Spot faint pencil erasures or stray marks side-by-side and override any individual bubble directly before exporting grades.",
      specLine: "AMBER FLAG REVIEW · INSTANT RE-SCORE",
      accentHex: HARDWARE_ACCENTS.amber.hex,
      accentColor: HARDWARE_ACCENTS.amber.num,
      activeZone: "scanner-override",
      statusMetric: "VERIFY // READY",
      chips: ["Side-by-Side Check", "Instant Re-Scoring"],
      scrollRange: [0.4167, 0.5],
      align: "right",
      cameraPos: [-1.05, 0.14, 3.05],
      lookAt: [-2.22, -1.62, 0.3],
      focusCenter: [-2.55, -1.58, 0.25],
      focusSize: [1.56, 0.44, 1.72],
      beamLandingY: -1.32,
      revealThreshold: 0.38,
      inspectHeading: "Human-In-The-Loop Accuracy",
      inspectBody:
        "Automation handles 98% of the checking load while giving teachers crisp, one-click control whenever a student lightly erases or shades two choices.",
      inspectCards: [
        { code: "06A", title: "Ambiguous Row Alerts", metric: "Auto Highlight", detail: "Flags blank or double-shaded bubbles cleanly so instructors inspect only what needs attention." },
        { code: "06B", title: "One-Click Toggle", metric: "Instant Sync", detail: "Click A/B/C/D to override any shaded bubble and recalculate the total score immediately." },
        { code: "06C", title: "Audit Snapshot", metric: "Bubble Grid", detail: "Students can review the exact verified bubble state once faculty publish the quiz." },
      ],
    },
    {
      index: 6,
      code: "07",
      anchor: "step-07",
      railLabel: "LIVE LOBBIES",
      eyebrow: "07 · Synchronized Testing",
      title: "Live Lobbies",
      tagline:
        "Host timed section quizzes with real-time presence tracking, instant lobby locking, and live submission counters.",
      specLine: "LOBBY LOCK · LIVE ATTENDANCE SPLIT",
      accentHex: HARDWARE_ACCENTS.coral.hex,
      accentColor: HARDWARE_ACCENTS.coral.num,
      activeZone: "gpu-lobby",
      statusMetric: "LOBBY // LIVE",
      chips: ["Latecomer Lock", "Real-Time Roster"],
      scrollRange: [0.5, 0.5833],
      align: "left",
      cameraPos: [3.95, -0.12, 4.25],
      lookAt: [1.38, -0.58, -0.15],
      focusCenter: [2.55, -0.58, -0.22],
      focusSize: [2.42, 1.48, 0.42],
      beamLandingY: 0.16,
      revealThreshold: 0.38,
      inspectHeading: "Real-Time Proctored Exam Lobbies",
      inspectBody:
        "Monitor Present, Active, Submitted, and auto-marked Absent students without refreshing. Lock the lobby mid-session to block late arrivals cleanly.",
      inspectCards: [
        { code: "07A", title: "Lobby Lock Gate", metric: "1-Click Toggle", detail: "Stops latecomers who were not inside the room from joining once testing begins." },
        { code: "07B", title: "Live Progress Bar", metric: "Class Telemetry", detail: "Watch exact completion counts climb across your entire section in real time." },
        { code: "07C", title: "Auto Absent Marking", metric: "Zero Guesswork", detail: "Unjoined roster entries remain cleanly marked absent for gradebook clarity." },
      ],
    },
    {
      index: 7,
      code: "08",
      anchor: "step-08",
      railLabel: "FOCUS GUARD",
      eyebrow: "08 · Proctoring Telemetry",
      title: "Focus Guard",
      tagline:
        "Automatic alt-tab switch detection and fullscreen exit counters log violations live in bright Signal Coral for instant review.",
      specLine: "ALT-TAB STRIKES · FULLSCREEN EXIT LOG",
      accentHex: HARDWARE_ACCENTS.coral.hex,
      accentColor: HARDWARE_ACCENTS.coral.num,
      activeZone: "monitor-guard",
      statusMetric: "PROCTOR // ARMED",
      chips: ["Alt-Tab Detection", "Filter Violations"],
      scrollRange: [0.5833, 0.6667],
      align: "left",
      cameraPos: [2.05, -0.46, 2.96],
      lookAt: [2.34, -0.66, -0.22],
      focusCenter: [2.55, -0.58, -0.22],
      focusSize: [2.38, 1.44, 0.28],
      beamLandingY: 0.14,
      revealThreshold: 0.38,
      inspectHeading: "Live Integrity Monitoring",
      inspectBody:
        "Keep online assessments fair across computer labs and personal laptops with automatic focus-loss alerts and one-click violation filtering.",
      inspectCards: [
        { code: "08A", title: "Tab-Switch Counter", metric: "Live Flags", detail: "Tracks exact alt-tab and window blur events per student throughout the attempt." },
        { code: "08B", title: "Fullscreen Exits", metric: "Exit Alerts", detail: "Logs every time a student leaves exam fullscreen mode alongside timestamps." },
        { code: "08C", title: "Filterable Notice Bar", metric: "Fast Triage", detail: "Filter the class roster down to flagged students in one click after closing the lobby." },
      ],
    },
    {
      index: 8,
      code: "09",
      anchor: "step-09",
      railLabel: "PURPOSE",
      eyebrow: "09 · Classroom Purpose",
      title: "Built For STI",
      tagline:
        "Created by an STI instructor so teachers spend less time encoding scores and every student understands every missed question.",
      specLine: "VISION & MISSION · @FAIRVIEW.STI.EDU.PH",
      accentHex: HARDWARE_ACCENTS.cobalt.hex,
      accentColor: HARDWARE_ACCENTS.cobalt.num,
      activeZone: "radiator",
      statusMetric: "FACULTY // BUILT",
      chips: ["Transparent Feedback", "Paperless-Ready"],
      scrollRange: [0.6667, 0.75],
      align: "right",
      cameraPos: [4.95, 1.85, 4.95],
      lookAt: [0.32, 0.92, 0.05],
      focusCenter: [0.0, 1.56, 0.05],
      focusSize: [1.22, 0.42, 2.42],
      beamLandingY: 1.78,
      revealThreshold: 0.36,
      inspectHeading: "Purpose, Vision & Mission",
      inspectBody:
        "Evalo bridges traditional classroom testing and modern interactive study tools — keeping academic integrity strict while making review genuinely rewarding for students.",
      inspectCards: [
        { code: "09A", title: "Vision", metric: "Clarity First", detail: "Every student learns from missed items while faculty focus energy on mentorship." },
        { code: "09B", title: "Mission", metric: "Unified Portal", detail: "Deliver OMR scanning, proctored online exams, and 3D study tools under one Microsoft SSO." },
        { code: "09C", title: "Zero Real Data Leaks", metric: "Privacy First", detail: "All public demos and showcases run strictly on anonymized placeholder records." },
      ],
    },
    {
      index: 9,
      code: "10",
      anchor: "step-10",
      railLabel: "ANSWER KEYS",
      eyebrow: "10 · Transparent Feedback",
      title: "Answer Keys",
      tagline:
        "Published results never hide mistakes — every correct, incorrect, and unanswered blank item displays beside the official key.",
      specLine: "ANSWERED + BLANK KEYS · PRIVATE VIEW",
      accentHex: HARDWARE_ACCENTS.emerald.hex,
      accentColor: HARDWARE_ACCENTS.emerald.num,
      activeZone: "fans-keys",
      statusMetric: "REVIEW // OPEN",
      chips: ["Blank Items Included", "Private Breakdown"],
      scrollRange: [0.75, 0.8333],
      align: "left",
      cameraPos: [4.05, 0.42, 5.05],
      lookAt: [0.68, -0.16, 0.45],
      focusCenter: [0.0, 0.14, 1.54],
      focusSize: [1.05, 2.75, 0.36],
      beamLandingY: 1.52,
      revealThreshold: 0.38,
      inspectHeading: "Missed & Unanswered Item Breakdown",
      inspectBody:
        "Once faculty publish results, students review their shaded choice beside the official key — including blank items they skipped or ran out of time on.",
      inspectCards: [
        { code: "10A", title: "Blank Items Included", metric: "Zero Blind Spots", detail: "Unanswered questions remain visible with their official key so students know what they missed." },
        { code: "10B", title: "Strictly Private", metric: "Per-Student Only", detail: "Each student sees only their own verified breakdown, answers, and score." },
        { code: "10C", title: "Dual Review Modes", metric: "List + Grid", detail: "Switch cleanly between question-by-question study mode and the scanned bubble-grid snapshot." },
      ],
    },
    {
      index: 10,
      code: "11",
      anchor: "step-11",
      railLabel: "STUDY STUDIO",
      eyebrow: "11 · Active Learning",
      title: "3D Study Decks",
      tagline:
        "Convert lecture PDFs into structured pointers, flip-ready 3D flashcards, and broadcast decks to multiple classmates at once.",
      specLine: "PDF -> CARDS · MULTI-SELECT SHARE",
      accentHex: HARDWARE_ACCENTS.amber.hex,
      accentColor: HARDWARE_ACCENTS.amber.num,
      activeZone: "ram",
      statusMetric: "STUDIO // ACTIVE",
      chips: ["PDF-to-Reviewer", "Multi-Friend Send"],
      scrollRange: [0.8333, 0.9167],
      align: "right",
      cameraPos: [3.68, 0.88, 3.38],
      lookAt: [0.18, 0.52, 0.48],
      focusCenter: [-0.52, 0.54, 0.58],
      focusSize: [0.58, 1.24, 0.72],
      beamLandingY: 1.16,
      revealThreshold: 0.36,
      inspectHeading: "Interactive Reviewer Studio",
      inspectBody:
        "Upload handouts straight into Reviewer Studio to generate pointers, 3D flashcards, and self-paced quizzes — then share to your entire Study Circle in one send.",
      inspectCards: [
        { code: "11A", title: "PDF-To-Reviewer", metric: "Instant Decks", detail: "Extract key concepts from uploaded lecture handouts into pointers, flashcards, and quizzes." },
        { code: "11B", title: "Multi-Select Sharing", metric: "Study Circle", detail: "Pick multiple classmates at once and deliver a single reviewer deck to everyone." },
        { code: "11C", title: "3D Flashcard Flip", metric: "Active Recall", detail: "Responsive 3D card interactions make pre-exam drills engaging on desktop and mobile." },
      ],
    },
    {
      index: 11,
      code: "12",
      anchor: "step-12",
      railLabel: "GRADEBOOKS",
      eyebrow: "12 · Faculty Productivity",
      title: "Sorted Exports",
      tagline:
        "Export clean, A–Z alphabetically sorted Excel class gradebooks complete with attendance, scores, percentages, and remarks.",
      specLine: "A–Z SORTED .XLSX · BUILT BY STI FACULTY",
      accentHex: HARDWARE_ACCENTS.emerald.hex,
      accentColor: HARDWARE_ACCENTS.emerald.num,
      activeZone: "monitor-sort",
      statusMetric: "EXPORT // READY",
      chips: ["A–Z Surname Order", "One-Click .xlsx"],
      scrollRange: [0.9167, 1.0],
      align: "left",
      cameraPos: [2.14, -0.44, 3.16],
      lookAt: [2.32, -0.66, -0.22],
      focusCenter: [2.55, -0.58, -0.22],
      focusSize: [2.38, 1.44, 0.28],
      beamLandingY: 0.14,
      revealThreshold: 0.3,
      inspectHeading: "Clean Institutional Excel Workbooks",
      inspectBody:
        "Every paper OMR scan and online quiz feeds into one unified class record. Export ready-to-submit .xlsx files sorted alphabetically by surname.",
      inspectCards: [
        { code: "12A", title: "A–Z Surname Sorting", metric: "Auto Ordered", detail: "Guarantees exported gradebooks follow standard alphabetical class sheet ordering every time." },
        { code: "12B", title: "Attendance & Remarks", metric: "Complete Sheet", detail: "Includes Graded/Absent status, Student ID, score, percentage, and timestamps." },
        { code: "12C", title: "Multi-Section Control", metric: "Bulk Workflows", detail: "Filter, reassign, or export across all active class sections from one faculty directory." },
      ],
    },
  ],

  system: [
    {
      index: 0,
      code: "01",
      anchor: "step-01",
      railLabel: "OPTICAL BED",
      eyebrow: "01 · The System",
      title: "Scanner Architecture",
      tagline:
        "A dedicated optical bubble-sheet bed with four-corner fiducial alignment pairs with Evalo's live exam terminal.",
      specLine: "OPTICAL BED · FIDUCIAL ANCHORS · UPLOAD OR LIVE CAM",
      accentHex: HARDWARE_ACCENTS.amber.hex,
      accentColor: HARDWARE_ACCENTS.amber.num,
      activeZone: "bed",
      statusMetric: "OPTICS // READY",
      chips: ["Auto Deskew Anchors", "Webcam or Photo"],
      scrollRange: [0.0, 0.25],
      align: "left",
      cameraPos: [4.95, 2.65, 5.75],
      lookAt: [-0.35, -0.2, 0.15],
      focusCenter: [-1.05, -0.35, 0.35],
      focusSize: [2.5, 0.72, 3.2],
      beamLandingY: 0.02,
      revealThreshold: 0.32,
      inspectHeading: "Dual Paper & Digital Capture Rig",
      inspectBody:
        "Evalo unites physical bubble-sheet scanning with real-time digital exam supervision so teachers never have to maintain two separate grading systems.",
      inspectCards: [
        { code: "S01A", title: "Corner Fiducials", metric: "Auto Deskew", detail: "Four registration squares anchor every sheet regardless of camera tilt or phone distance." },
        { code: "S01B", title: "Multi-Source Input", metric: "Cam / Photo / Batch", detail: "Scan live via laptop webcam, snap with a phone, or drop batch images directly into the browser." },
        { code: "S01C", title: "Unified Exam Key", metric: "Single Source", detail: "The exact same answer key grades both printed OMR bubble sheets and live online quiz attempts." },
      ],
    },
    {
      index: 1,
      code: "02",
      anchor: "step-02",
      railLabel: "LASER DESKEW",
      eyebrow: "02 · Optical Sweep",
      title: "Sub-2s Bubble Read",
      tagline:
        "As the glowing Amber gantry sweeps across the sheet, verified bubbles ignite Emerald and flagged rows glow Coral for review.",
      specLine: "4×10 DEMO MATRIX · < 2S READ · MANUAL OVERRIDE",
      accentHex: HARDWARE_ACCENTS.emerald.hex,
      accentColor: HARDWARE_ACCENTS.emerald.num,
      activeZone: "sheet",
      statusMetric: "READ // VERIFIED",
      chips: ["Adaptive Threshold", "1-Click Override"],
      scrollRange: [0.25, 0.5],
      align: "right",
      cameraPos: [2.85, 2.35, 4.15],
      lookAt: [-0.75, -0.42, 0.28],
      focusCenter: [-1.05, -0.22, 0.35],
      focusSize: [2.1, 0.52, 2.65],
      beamLandingY: 0.06,
      revealThreshold: 0.36,
      inspectHeading: "Optical Mark Processing Pipeline",
      inspectBody:
        "Each scanned frame passes through grayscale normalization, adaptive thresholding, and bubble density scoring before syncing straight into the section roster.",
      inspectCards: [
        { code: "S02A", title: "Adaptive Contrast", metric: "Shadow Tolerant", detail: "Handles uneven classroom fluorescent lighting and faint pencil marks cleanly." },
        { code: "S02B", title: "Override Inspector", metric: "Side-by-Side", detail: "Flagged ambiguous rows appear immediately so instructors can correct any mark in one click." },
        { code: "S02C", title: "Blank Item Retention", metric: "Key Preserved", detail: "Unanswered items stay visible with the correct key during student post-exam review." },
      ],
    },
    {
      index: 2,
      code: "03",
      anchor: "step-03",
      railLabel: "LIVE TERMINAL",
      eyebrow: "03 · Live Supervision",
      title: "Proctored Console",
      tagline:
        "An elevated live terminal tracks enrolled attendance in Cobalt, lobby lock state, and Emerald completion progress in real time.",
      specLine: "PRESENT / ACTIVE / SUBMITTED · LOBBY LOCK GATE",
      accentHex: HARDWARE_ACCENTS.cobalt.hex,
      accentColor: HARDWARE_ACCENTS.cobalt.num,
      activeZone: "terminal",
      statusMetric: "LOBBY // SYNCED",
      chips: ["Live Attendance Bar", "Latecomer Lock"],
      scrollRange: [0.5, 0.75],
      align: "left",
      cameraPos: [2.65, 0.78, 2.85],
      lookAt: [1.12, 0.54, -0.68],
      focusCenter: [1.35, 0.62, -0.75],
      focusSize: [2.45, 1.52, 0.52],
      beamLandingY: 1.38,
      revealThreshold: 0.36,
      inspectHeading: "Real-Time Exam Lobby Control",
      inspectBody:
        "Teachers watch live section participation without refreshing the page. Lock the lobby after grace period ends to stop latecomers from entering mid-quiz.",
      inspectCards: [
        { code: "S03A", title: "Lobby Lock Gate", metric: "1-Click Toggle", detail: "Blocks new join attempts instantly while letting active students continue smoothly." },
        { code: "S03B", title: "Live Completion Bar", metric: "Class Progress", detail: "Shows Present, Active, Submitted, and auto-marked Absent counts at a glance." },
        { code: "S03C", title: "Retake Authorization", metric: "Supervised Reset", detail: "Grant individual retakes only when approved by faculty — default stays locked to 1 attempt." },
      ],
    },
    {
      index: 3,
      code: "04",
      anchor: "step-04",
      railLabel: "FOCUS TELEMETRY",
      eyebrow: "04 · Integrity Telemetry",
      title: "Integrity Guardrails",
      tagline:
        "Fullscreen monitoring, Signal Coral alt-tab strike counters, and direct server-side score verification protect every exam.",
      specLine: "ALT-TAB STRIKES · EXIT LOG · READ-ONLY SCORES",
      accentHex: HARDWARE_ACCENTS.coral.hex,
      accentColor: HARDWARE_ACCENTS.coral.num,
      activeZone: "monitor-guard",
      statusMetric: "GUARD // ARMED",
      chips: ["Alt-Tab Alert Tile", "Backend Verified"],
      scrollRange: [0.75, 1.0],
      align: "left",
      cameraPos: [0.68, 0.68, 1.88],
      lookAt: [1.18, 0.56, -0.72],
      focusCenter: [1.35, 0.66, -0.75],
      focusSize: [2.45, 1.52, 0.42],
      beamLandingY: 1.42,
      revealThreshold: 0.34,
      inspectHeading: "Verified Classroom Integrity",
      inspectBody:
        "Every focus switch and fullscreen exit writes directly to the exam audit trail alongside server-computed scores so final grades remain defensible.",
      inspectCards: [
        { code: "S04A", title: "Focus Violation Log", metric: "Real-Time Alerts", detail: "Records exact alt-tab switch counts and fullscreen exits per student with quick filtering." },
        { code: "S04B", title: "Anti-Tamper Scores", metric: "Backend Verified", detail: "Final scores and percentages are computed server-side and exposed read-only to students." },
        { code: "S04C", title: "Instant Record Sync", metric: "Zero Re-Typing", detail: "Verified online and OMR results flow straight into the A–Z Excel gradebook export." },
      ],
    },
  ],

  network: [
    {
      index: 0,
      code: "01",
      anchor: "step-01",
      railLabel: "CAMPUS GRID",
      eyebrow: "01 · The Network",
      title: "Unified Topology",
      tagline:
        "A color-coded 3D campus topology connecting Amber student devices, Coral faculty consoles, Cobalt SSO, and Emerald exports.",
      specLine: "6 STUDENT NODES · 2 FACULTY CONSOLES · 1 SSO CORE",
      accentHex: HARDWARE_ACCENTS.cobalt.hex,
      accentColor: HARDWARE_ACCENTS.cobalt.num,
      activeZone: "none",
      statusMetric: "MESH // ONLINE",
      chips: ["Verified Campus Graph", "Section Scoped"],
      scrollRange: [0.0, 0.25],
      align: "left",
      cameraPos: [6.15, 3.65, 6.35],
      lookAt: [-0.25, 0.05, 0.0],
      focusCenter: [0.0, 0.25, 0.0],
      focusSize: [4.0, 1.4, 4.0],
      beamLandingY: 0.96,
      revealThreshold: 0.3,
      inspectHeading: "One Connected Campus Mesh",
      inspectBody:
        "Every classroom participant connects through the same verified institutional graph — eliminating fragmented links, duplicate rosters, and unverified guest accounts.",
      inspectCards: [
        { code: "N01A", title: "Zero Guest Accounts", metric: "Campus Scoped", detail: "Every node represents a verified STI account authenticated through Microsoft Entra ID." },
        { code: "N01B", title: "Low-Latency Signals", metric: "Live Sync", detail: "Lobby events, submissions, and gradebook updates propagate smoothly across active sessions." },
        { code: "N01C", title: "Section Isolation", metric: "Scoped Access", detail: "Students see only their enrolled exams and personal results; faculty manage assigned sections." },
      ],
    },
    {
      index: 1,
      code: "02",
      anchor: "step-02",
      railLabel: "ENTRA ID SSO",
      eyebrow: "02 · Identity Pillar",
      title: "Automatic Role Routing",
      tagline:
        "The Cobalt SSO core inspects each @fairview.sti.edu.ph login and directs Faculty and Student traffic automatically.",
      specLine: "FIRST.LAST@ -> FACULTY · LAST.ID@ -> STUDENT",
      accentHex: HARDWARE_ACCENTS.cobalt.hex,
      accentColor: HARDWARE_ACCENTS.cobalt.num,
      activeZone: "core",
      statusMetric: "SSO // ROUTING",
      chips: ["Pattern Detection", "ID Auto-Extract"],
      scrollRange: [0.25, 0.5],
      align: "right",
      cameraPos: [3.45, 1.75, 4.05],
      lookAt: [0.25, 0.45, 0.0],
      focusCenter: [0.0, 0.65, 0.0],
      focusSize: [1.1, 1.75, 1.1],
      beamLandingY: 1.52,
      revealThreshold: 0.36,
      inspectHeading: "Microsoft Entra ID Routing Core",
      inspectBody:
        "No manual registration forms or password resets. Pattern matching on institutional STI email formats extracts Student IDs and routes users to the right portal automatically.",
      inspectCards: [
        { code: "N02A", title: "Faculty Pattern", metric: "first.last@", detail: "Grants instructor access to sections, exam creation, OMR scanner, and live proctoring." },
        { code: "N02B", title: "Student Pattern", metric: "last.id@", detail: "Extracts the 6-digit ID, links the official name, and opens quizzes and Reviewer Studio." },
        { code: "N02C", title: "Single-Tab Guard", metric: "Session Bound", detail: "Prevents multiple conflicting student accounts from sharing the same browser session." },
      ],
    },
    {
      index: 2,
      code: "03",
      anchor: "step-03",
      railLabel: "STUDY CIRCLE",
      eyebrow: "03 · Peer Mesh",
      title: "Multi-Select Broadcast",
      tagline:
        "Amber student device nodes share PDF-generated 3D flashcard decks across multiple classmates simultaneously in a single send.",
      specLine: "WEST ARC DEVICES · MULTI-FRIEND SEND · PDF DECKS",
      accentHex: HARDWARE_ACCENTS.amber.hex,
      accentColor: HARDWARE_ACCENTS.amber.num,
      activeZone: "students",
      statusMetric: "CIRCLE // SHARED",
      chips: ["Batch Friend Send", "PDF -> 3D Cards"],
      scrollRange: [0.5, 0.75],
      align: "left",
      cameraPos: [3.95, 1.65, 4.45],
      lookAt: [-1.05, 0.15, 0.25],
      focusCenter: [-1.55, 0.28, 0.0],
      focusSize: [1.4, 0.9, 2.9],
      beamLandingY: 0.74,
      revealThreshold: 0.36,
      inspectHeading: "Collaborative Study Circle",
      inspectBody:
        "Instead of sending reviewers one friend at a time, students select their entire study group at once and distribute structured pointers and 3D flashcards cleanly.",
      inspectCards: [
        { code: "N03A", title: "Multi-Friend Select", metric: "Batch Send", detail: "Pick multiple Study Circle classmates and deliver one deck to everyone simultaneously." },
        { code: "N03B", title: "Handout Extraction", metric: "PDF -> Cards", detail: "Convert lecture PDFs into structured pointers, flip flashcards, and self-test quizzes." },
        { code: "N03C", title: "Missed-Item Drills", metric: "Targeted Study", detail: "Launch Reviewer Studio straight from graded exam breakdowns to practice weak topics." },
      ],
    },
    {
      index: 3,
      code: "04",
      anchor: "step-04",
      railLabel: "GRADEBOOK BUS",
      eyebrow: "04 · Export Pipeline",
      title: "A–Z Excel Pipeline",
      tagline:
        "Verified paper and online records fan out into the glowing Emerald 5-slab stack of alphabetically sorted .xlsx workbooks.",
      specLine: "EAST STACK · A–Z SURNAME SORT · .XLSX EXPORT",
      accentHex: HARDWARE_ACCENTS.emerald.hex,
      accentColor: HARDWARE_ACCENTS.emerald.num,
      activeZone: "excel",
      statusMetric: "XLSX // SORTED",
      chips: ["A–Z Surname Order", "CSV/XLSX Import"],
      scrollRange: [0.75, 1.0],
      align: "right",
      cameraPos: [4.15, 1.85, 4.35],
      lookAt: [0.95, 0.45, 0.0],
      focusCenter: [1.65, 0.55, 0.0],
      focusSize: [1.4, 1.45, 1.6],
      beamLandingY: 1.28,
      revealThreshold: 0.34,
      inspectHeading: "Ready-To-Submit Gradebooks",
      inspectBody:
        "Five layered worksheet stages represent roster matching, attendance tagging, percentage computation, remarks generation, and A–Z surname sorting into clean .xlsx exports.",
      inspectCards: [
        { code: "N04A", title: "A–Z Surname Order", metric: "Auto Sorted", detail: "Guarantees exported Excel rows match official alphabetical class sheet sequencing." },
        { code: "N04B", title: "CSV & XLSX Import", metric: "Bulk Rosters", detail: "Upload existing section lists in seconds and reassign sections with interactive dropdowns." },
        { code: "N04C", title: "Complete Metadata", metric: "Audit Ready", detail: "Includes Student ID, status, score, max score, percentage, remarks, and timestamps." },
      ],
    },
  ],

  purpose: [
    {
      index: 0,
      code: "01",
      anchor: "step-01",
      railLabel: "BLUEPRINT",
      eyebrow: "01 · Purpose",
      title: "Classroom Origin",
      tagline:
        "Developed by an STI teacher to eliminate manual encoding and give every student transparent exam feedback.",
      specLine: "VISION & MISSION · @FAIRVIEW.STI.EDU.PH",
      accentHex: HARDWARE_ACCENTS.cobalt.hex,
      accentColor: HARDWARE_ACCENTS.cobalt.num,
      activeZone: "outer",
      statusMetric: "ORIGIN // STI",
      chips: ["Transparency First", "Zero Real Data Leaks"],
      scrollRange: [0.0, 0.25],
      align: "left",
      cameraPos: [5.35, 3.35, 5.75],
      lookAt: [-0.35, -0.05, 0.0],
      focusCenter: [0.0, 0.05, 0.0],
      focusSize: [3.8, 0.9, 2.8],
      beamLandingY: 0.5,
      revealThreshold: 0.3,
      inspectHeading: "Built From Inside The Classroom",
      inspectBody:
        "Evalo was designed by an STI instructor solving real classroom bottlenecks: checking stacks of bubble sheets, keeping online quizzes fair, and helping students learn from every missed item.",
      inspectCards: [
        { code: "P01A", title: "Vision", metric: "Transparency", detail: "A classroom where every student understands every missed item and teachers focus on mentoring." },
        { code: "P01B", title: "Mission", metric: "Unified Tooling", detail: "Combine OMR scanning, proctored online lobbies, and 3D study reviewers under one Microsoft SSO." },
        { code: "P01C", title: "Zero Student Leaks", metric: "Privacy First", detail: "All showcase demos use anonymized placeholders — zero real student names or IDs appear publicly." },
      ],
    },
    {
      index: 1,
      code: "02",
      anchor: "step-02",
      railLabel: "GUARDRAILS",
      eyebrow: "02 · Security Guardrails",
      title: "Anti-Tamper Design",
      tagline:
        "Server-side scoring, single-session protection, and strict role boundaries illuminate the Emerald middle security ring.",
      specLine: "READ-ONLY SCORES · ENTRA OAUTH 2.0 · RBAC",
      accentHex: HARDWARE_ACCENTS.emerald.hex,
      accentColor: HARDWARE_ACCENTS.emerald.num,
      activeZone: "middle",
      statusMetric: "SEC // ENFORCED",
      chips: ["Read-Only Scores", "RBAC Verified"],
      scrollRange: [0.25, 0.5],
      align: "right",
      cameraPos: [3.65, 2.35, 3.85],
      lookAt: [0.35, 0.05, 0.0],
      focusCenter: [0.0, 0.12, 0.0],
      focusSize: [3.6, 0.55, 2.55],
      beamLandingY: 0.4,
      revealThreshold: 0.36,
      inspectHeading: "Institutional Security Posture",
      inspectBody:
        "Evalo enforces security headers, strict role-based access control, server-computed grading, and institutional OAuth tokens rather than weak local passwords.",
      inspectCards: [
        { code: "P02A", title: "Read-Only Grade Views", metric: "No Client Edits", detail: "Editing browser DOM controls never alters official scores stored or verified on the backend." },
        { code: "P02B", title: "Single-Tab Sessions", metric: "Conflict Guard", detail: "Blocks signing into conflicting accounts simultaneously across multiple browser tabs." },
        { code: "P02C", title: "Role-Scoped APIs", metric: "RBAC Enforced", detail: "Faculty, student, and institutional administrator boundaries are strictly verified per request." },
      ],
    },
    {
      index: 2,
      code: "03",
      anchor: "step-03",
      railLabel: "COMPATIBILITY",
      eyebrow: "03 · Campus Compatibility",
      title: "Lab & Mobile Ready",
      tagline:
        "Engineered for school desktop labs, student laptops, mobile phone cameras, and adaptive low-GPU LOD fallbacks.",
      specLine: "DESKTOP · MOBILE CAM · AUTO LOD FALLBACK",
      accentHex: HARDWARE_ACCENTS.amber.hex,
      accentColor: HARDWARE_ACCENTS.amber.num,
      activeZone: "core",
      statusMetric: "LOD // ADAPTIVE",
      chips: ["High / Low GPU Tier", "Reduced Motion"],
      scrollRange: [0.5, 0.75],
      align: "left",
      cameraPos: [3.85, 2.6, 4.2],
      lookAt: [-0.35, 0.0, 0.0],
      focusCenter: [0.0, 0.1, 0.0],
      focusSize: [3.9, 0.65, 2.75],
      beamLandingY: 0.44,
      revealThreshold: 0.34,
      inspectHeading: "Cross-Device Hardware Discipline",
      inspectBody:
        "Heavy post-processing and high-segment geometry scale down automatically on mobile or integrated-GPU lab PCs so every student gets responsive performance.",
      inspectCards: [
        { code: "P03A", title: "Automatic LOD Tier", metric: "High / Low GPU", detail: "Detects coarse pointers, low cores, and software renderers to drop expensive bloom passes cleanly." },
        { code: "P03B", title: "Reduced Motion", metric: "A11y Ready", detail: "Honors prefers-reduced-motion by snapping cleanly to static angled architectural keyframes." },
        { code: "P03C", title: "Excel Portability", metric: ".xlsx / .csv", detail: "Smooth import/export compatibility with standard Microsoft Excel classroom workbooks." },
      ],
    },
    {
      index: 3,
      code: "04",
      anchor: "step-04",
      railLabel: "DEVELOPER",
      eyebrow: "04 · Creator & Support",
      title: "Developer & Intake",
      tagline:
        "Built and maintained by an STI educator. Scroll below to visit the developer portfolio or log a campus support request.",
      specLine: "PORTFOLIO-TNU.PAGES.DEV · INSTITUTIONAL SUPPORT",
      accentHex: HARDWARE_ACCENTS.cobalt.hex,
      accentColor: HARDWARE_ACCENTS.cobalt.num,
      activeZone: "all",
      statusMetric: "PORTFOLIO // LIVE",
      chips: ["Direct Portfolio", "Onboarding Support"],
      scrollRange: [0.75, 1.0],
      align: "right",
      cameraPos: [4.65, 2.45, 4.95],
      lookAt: [0.3, 0.0, 0.0],
      focusCenter: [0.0, 0.2, 0.0],
      focusSize: [3.8, 1.1, 2.8],
      beamLandingY: 0.75,
      revealThreshold: 0.32,
      inspectHeading: "Creator Portfolio & Campus Support",
      inspectBody:
        "Explore the developer's full portfolio and engineering projects, or submit an institutional support note for onboarding, roster imports, or OMR calibration.",
      inspectCards: [
        { code: "P04A", title: "Developer Portfolio", metric: "External Link", detail: "View more web and interactive 3D engineering work at portfolio-tnu.pages.dev." },
        { code: "P04B", title: "Faculty Onboarding", metric: "Microsoft 365", detail: "Assistance setting up sections, Microsoft Entra SSO routing, and OMR bubble templates." },
        { code: "P04C", title: "Direct Support Intake", metric: "In-Page Form", detail: "Log a structured support ticket below for fast copy/dispatch to the developer." },
      ],
    },
  ],
};

export function resolveViewFromPath(pathname: string | null): ArtifactViewId | null {
  if (!pathname) return "intro";
  const clean = pathname.replace(/\/+$/, "") || "/";

  if (
    clean.startsWith("/teacher") ||
    clean.startsWith("/student") ||
    clean.startsWith("/auth") ||
    clean.startsWith("/admin/dashboard")
  ) {
    return null;
  }

  if (clean === "/") return "intro";
  if (clean === "/system") return "system";
  if (clean === "/network") return "network";
  if (clean === "/about") return "purpose";
  if (clean === "/login" || clean.startsWith("/admin/")) return "purpose";

  return "intro";
}

export function isAuthPath(pathname: string | null): boolean {
  if (!pathname) return false;
  const clean = pathname.replace(/\/+$/, "") || "/";
  return clean === "/login" || (clean.startsWith("/admin/") && !clean.startsWith("/admin/dashboard"));
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export function getActiveChapterIndex(viewId: ArtifactViewId, progress: number): number {
  const chapters = VIEW_CHAPTERS[viewId];
  const p = clamp(progress, 0, 1);
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (p >= chapters[i].scrollRange[0]) return i;
  }
  return 0;
}

export function getStepTargetProgress(viewId: ArtifactViewId, stepIndex: number): number {
  const chapters = VIEW_CHAPTERS[viewId];
  const idx = clamp(stepIndex, 0, chapters.length - 1);
  if (idx === 0) return 0;
  const ch = chapters[idx];
  const [start, end] = ch.scrollRange;
  return start + (end - start) * 0.52;
}

/**
 * Computes a smooth monochrome-to-focus highlight envelope (0 -> 1 -> 0) for any
 * subsystem whose activeZone appears in targetZones. Contiguous matching chapters
 * merge into one unbroken plateau so lights stay solid across back-to-back chapters.
 */
export function computeZoneHighlight(
  viewId: ArtifactViewId,
  progress: number,
  targetZones: readonly string[]
): number {
  const chapters = VIEW_CHAPTERS[viewId];
  const p = clamp(progress, 0, 1);

  const intervals: Array<[number, number]> = [];
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    if (targetZones.includes(ch.activeZone)) {
      const [s, e] = ch.scrollRange;
      const last = intervals[intervals.length - 1];
      if (last && Math.abs(last[1] - s) < 0.002) {
        last[1] = e;
      } else {
        intervals.push([s, e]);
      }
    }
  }

  let best = 0;
  for (let i = 0; i < intervals.length; i++) {
    const [s, e] = intervals[i];
    if (p < s - 0.001 || p > e + 0.001) continue;
    const span = Math.max(0.001, e - s);
    const fadeIn = s <= 0.001 ? 1 : smoothstep(s, s + span * 0.2, p);
    const fadeOut = e >= 0.999 ? 1 : 1 - smoothstep(e - span * 0.16, e, p);
    best = Math.max(best, fadeIn * fadeOut);
  }
  return clamp(best, 0, 1);
}

/**
 * Maps scroll progress across a chapter's settled zoom-in plateau [0 -> 1]
 * so story animations (ALT+TAB lock, OMR optical sweep, A-Z row sort) play cleanly.
 */
export function computeChapterStoryProgress(progress: number, chapter: ViewChapter): number {
  const [start, end] = chapter.scrollRange;
  const span = Math.max(0.001, end - start);
  return clamp((progress - (start + span * 0.14)) / Math.max(0.001, span * 0.74), 0, 1);
}

export function computeChapterLocalReveal(progress: number, chapter: ViewChapter): number {
  const [start, end] = chapter.scrollRange;
  const local = clamp((progress - start) / Math.max(0.0001, end - start), 0, 1);
  return smoothstep(0.04, chapter.revealThreshold + 0.14, local);
}
