/**
 * Unified manifest driving all 4 views of the Evalo 3D web exhibition:
 *   - View 01 (`intro`,   `/`)       — Core Workstation / Server Node (8 chapters)
 *   - View 02 (`system`,  `/system`) — Optical OMR Scanner Rig & Proctored Terminal (4 chapters)
 *   - View 03 (`network`, `/network`)— 3D Campus Microsoft 365 Topology Grid (4 chapters)
 *   - View 04 (`purpose`, `/about`)  — Orthographic Blueprint Plate, Developer & Support (4 chapters)
 */

export type ArtifactViewId = "intro" | "system" | "network" | "purpose";
export type QualityTier = "high" | "low";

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
    scrollHeightClass: "h-[920vh]",
  },
  system: {
    id: "system",
    code: "01",
    artifactName: "OMR SCANNER & EXAM TERMINAL",
    route: "/system",
    label: "The System",
    scrollHeightClass: "h-[480vh]",
  },
  network: {
    id: "network",
    code: "02",
    artifactName: "CAMPUS TOPOLOGY GRID",
    route: "/network",
    label: "The Network",
    scrollHeightClass: "h-[480vh]",
  },
  purpose: {
    id: "purpose",
    code: "03",
    artifactName: "ORTHOGRAPHIC BLUEPRINT PLATE",
    route: "/about",
    label: "Purpose & Developer",
    scrollHeightClass: "h-[420vh]",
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
    subtitle: "Return to the 01 / 08 Hardware Assembly Showcase",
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
      scrollRange: [0.0, 0.125],
      align: "center",
      cameraPos: [4.65, 0.85, 5.45],
      lookAt: [0.0, -0.18, 0.0],
      focusCenter: [0.0, 0.0, 0.0],
      focusSize: [2.04, 3.88, 3.64],
      beamLandingY: -1.85,
      revealThreshold: 0.35,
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
      cameraPos: [4.35, 0.72, 4.45],
      lookAt: [-0.62, -0.45, 0.12],
      focusCenter: [0.0, -1.38, 0.0],
      focusSize: [1.86, 0.84, 3.32],
      beamLandingY: -0.96,
      revealThreshold: 0.42,
      inspectHeading: "Automatic Role Routing",
      inspectBody:
        "Evalo anchors every session to verified Microsoft Entra ID identity — automatically distinguishing faculty from students with zero manual role switching.",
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
          detail: "Prevents conflicting logins across browser tabs so exam attempts stay bound to the right account.",
        },
      ],
    },
    {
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
      revealThreshold: 0.44,
      inspectHeading: "Tamper-Proof Evaluation Backbone",
      inspectBody:
        "All submitted answers route through a deterministic server-side grading core. Displayed grades cannot be altered in client UI controls.",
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
      revealThreshold: 0.44,
      inspectHeading: "Precision Optical Mark Recognition",
      inspectBody:
        "Designed for high-volume STI long quizzes, Evalo aligns printed answer sheets from live cameras or uploaded photos and lets instructors verify edge cases in one click.",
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
          detail: "Links recognized Student IDs directly to enrolled class sections without manual typing.",
        },
      ],
    },
    {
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
      revealThreshold: 0.45,
      inspectHeading: "Real-Time Proctored Exam Lobbies",
      inspectBody:
        "Track who is present, active, submitted, or absent while Evalo logs alt-tab switches and fullscreen exits live for the instructor.",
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
          detail: "Captures tab switches and fullscreen exits per student with filterable warning counts.",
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
      revealThreshold: 0.42,
      inspectHeading: "Missed & Unanswered Item Breakdown",
      inspectBody:
        "Once faculty publish results, students review their shaded choice beside the official key — including blank items they skipped or ran out of time on.",
      inspectCards: [
        {
          code: "06A",
          title: "Blank Items Included",
          metric: "Zero Blind Spots",
          detail: "Unanswered questions remain visible with their official key so students know what they missed.",
        },
        {
          code: "06B",
          title: "Strictly Private",
          metric: "Per-Student Only",
          detail: "Each student sees only their own verified breakdown, answers, and score.",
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
      revealThreshold: 0.45,
      inspectHeading: "Interactive Reviewer Studio",
      inspectBody:
        "Students upload course handouts directly into Evalo to generate structured notes, 3D flip flashcards, and self-paced practice quizzes — then send decks to multiple classmates at once.",
      inspectCards: [
        {
          code: "07A",
          title: "PDF-To-Reviewer",
          metric: "Instant Decks",
          detail: "Extract key concepts from uploaded lecture handouts into study pointers, flashcards, and quizzes.",
        },
        {
          code: "07B",
          title: "Multi-Select Sharing",
          metric: "Study Circle",
          detail: "Select multiple friends at once and share a single reviewer deck across your study group.",
        },
        {
          code: "07C",
          title: "3D Flashcard Flip",
          metric: "Active Recall",
          detail: "Responsive 3D card interactions make pre-exam drills faster on mobile or desktop.",
        },
      ],
    },
    {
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
      revealThreshold: 0.3,
      inspectHeading: "Clean Institutional Excel Workbooks",
      inspectBody:
        "Every paper OMR scan and online quiz feeds into one unified class record. Export ready-to-submit .xlsx files sorted alphabetically by surname.",
      inspectCards: [
        {
          code: "08A",
          title: "A–Z Surname Sorting",
          metric: "Auto Ordered",
          detail: "Guarantees exported gradebooks follow standard alphabetical class sheet ordering every time.",
        },
        {
          code: "08B",
          title: "Attendance & Remarks",
          metric: "Complete Sheet",
          detail: "Includes Graded/Absent status, Student ID, score, percentage, and timestamps.",
        },
        {
          code: "08C",
          title: "Multi-Section Control",
          metric: "Bulk Workflows",
          detail: "Filter, reassign, or export across all active class sections from one faculty directory.",
        },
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
      scrollRange: [0.0, 0.25],
      align: "left",
      cameraPos: [4.2, 2.35, 4.9],
      lookAt: [-0.35, -0.15, 0.15],
      focusCenter: [-1.05, -0.35, 0.35],
      focusSize: [2.5, 0.72, 3.2],
      beamLandingY: 0.02,
      revealThreshold: 0.32,
      inspectHeading: "Dual Paper & Digital Capture Rig",
      inspectBody:
        "Evalo unites physical bubble-sheet scanning with real-time digital exam supervision so teachers never have to maintain two separate grading systems.",
      inspectCards: [
        {
          code: "S01A",
          title: "Corner Fiducials",
          metric: "Auto Deskew",
          detail: "Four registration squares anchor every sheet regardless of camera tilt or phone distance.",
        },
        {
          code: "S01B",
          title: "Multi-Source Input",
          metric: "Cam / Photo / Batch",
          detail: "Scan live via laptop webcam, snap with a phone, or drop batch images directly into the browser.",
        },
        {
          code: "S01C",
          title: "Unified Exam Key",
          metric: "Single Source",
          detail: "The exact same answer key grades both printed OMR bubble sheets and live online quiz attempts.",
        },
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
        "As the gantry passes across the 50-item sheet, shaded marks resolve against the key with instant one-click overrides.",
      specLine: "4×10 DEMO MATRIX · < 2S READ · MANUAL OVERRIDE",
      scrollRange: [0.25, 0.5],
      align: "right",
      cameraPos: [2.55, 2.5, 3.8],
      lookAt: [-0.65, -0.35, 0.25],
      focusCenter: [-1.05, -0.22, 0.35],
      focusSize: [2.1, 0.52, 2.65],
      beamLandingY: 0.06,
      revealThreshold: 0.4,
      inspectHeading: "Optical Mark Processing Pipeline",
      inspectBody:
        "Each scanned frame passes through grayscale normalization, adaptive thresholding, and bubble density scoring before syncing straight into the section roster.",
      inspectCards: [
        {
          code: "S02A",
          title: "Adaptive Contrast",
          metric: "Shadow Tolerant",
          detail: "Handles uneven classroom fluorescent lighting and faint pencil marks cleanly.",
        },
        {
          code: "S02B",
          title: "Override Inspector",
          metric: "Side-by-Side",
          detail: "Flagged ambiguous rows appear immediately so instructors can correct any mark in one click.",
        },
        {
          code: "S02C",
          title: "Blank Item Retention",
          metric: "Key Preserved",
          detail: "Unanswered items stay visible with the correct key during student post-exam review.",
        },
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
        "An elevated live terminal tracks enrolled attendance, lobby lock state, and submission velocity in real time.",
      specLine: "PRESENT / ACTIVE / SUBMITTED · LOBBY LOCK GATE",
      scrollRange: [0.5, 0.75],
      align: "left",
      cameraPos: [3.75, 1.35, 4.15],
      lookAt: [0.85, 0.55, -0.55],
      focusCenter: [1.35, 0.62, -0.75],
      focusSize: [2.45, 1.52, 0.52],
      beamLandingY: 1.38,
      revealThreshold: 0.38,
      inspectHeading: "Real-Time Exam Lobby Control",
      inspectBody:
        "Teachers watch live section participation without refreshing the page. Lock the lobby after grace period ends to stop latecomers from entering mid-quiz.",
      inspectCards: [
        {
          code: "S03A",
          title: "Lobby Lock Gate",
          metric: "1-Click Toggle",
          detail: "Blocks new join attempts instantly while letting active students continue smoothly.",
        },
        {
          code: "S03B",
          title: "Live Completion Bar",
          metric: "Class Progress",
          detail: "Shows Present, Active, Submitted, and auto-marked Absent counts at a glance.",
        },
        {
          code: "S03C",
          title: "Retake Authorization",
          metric: "Supervised Reset",
          detail: "Grant individual retakes only when approved by faculty — default stays locked to 1 attempt.",
        },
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
        "Fullscreen monitoring, alt-tab strike counters, and direct server-side score verification protect every exam.",
      specLine: "ALT-TAB STRIKES · EXIT LOG · READ-ONLY SCORES",
      scrollRange: [0.75, 1.0],
      align: "right",
      cameraPos: [4.65, 1.85, 5.1],
      lookAt: [-0.15, 0.05, 0.0],
      focusCenter: [0.1, 0.12, -0.1],
      focusSize: [4.6, 2.35, 3.4],
      beamLandingY: 1.32,
      revealThreshold: 0.34,
      inspectHeading: "Verified Classroom Integrity",
      inspectBody:
        "Every focus switch and fullscreen exit writes directly to the exam audit trail alongside server-computed scores so final grades remain defensible.",
      inspectCards: [
        {
          code: "S04A",
          title: "Focus Violation Log",
          metric: "Real-Time Alerts",
          detail: "Records exact alt-tab switch counts and fullscreen exits per student with quick filtering.",
        },
        {
          code: "S04B",
          title: "Anti-Tamper Scores",
          metric: "Backend Verified",
          detail: "Final scores and percentages are computed server-side and exposed read-only to students.",
        },
        {
          code: "S04C",
          title: "Instant Record Sync",
          metric: "Zero Re-Typing",
          detail: "Verified online and OMR results flow straight into the A–Z Excel gradebook export.",
        },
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
        "An architectural topology linking student devices, faculty consoles, Microsoft 365 SSO, and Excel exports.",
      specLine: "6 STUDENT NODES · 2 FACULTY CONSOLES · 1 SSO CORE",
      scrollRange: [0.0, 0.25],
      align: "left",
      cameraPos: [4.95, 2.95, 5.15],
      lookAt: [-0.25, 0.05, 0.0],
      focusCenter: [0.0, 0.25, 0.0],
      focusSize: [4.0, 1.4, 4.0],
      beamLandingY: 0.96,
      revealThreshold: 0.3,
      inspectHeading: "One Connected Campus Mesh",
      inspectBody:
        "Every classroom participant connects through the same verified institutional graph — eliminating fragmented links, duplicate rosters, and unverified guest accounts.",
      inspectCards: [
        {
          code: "N01A",
          title: "Zero Guest Accounts",
          metric: "Campus Scoped",
          detail: "Every node represents a verified STI account authenticated through Microsoft Entra ID.",
        },
        {
          code: "N01B",
          title: "Low-Latency Signals",
          metric: "Live Sync",
          detail: "Lobby events, submissions, and gradebook updates propagate smoothly across active sessions.",
        },
        {
          code: "N01C",
          title: "Section Isolation",
          metric: "Scoped Access",
          detail: "Students see only their enrolled exams and personal results; faculty manage assigned sections.",
        },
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
        "The central SSO core inspects each @fairview.sti.edu.ph login and directs Faculty and Student traffic automatically.",
      specLine: "FIRST.LAST@ -> FACULTY · LAST.ID@ -> STUDENT",
      scrollRange: [0.25, 0.5],
      align: "right",
      cameraPos: [3.2, 1.65, 3.85],
      lookAt: [0.2, 0.45, 0.0],
      focusCenter: [0.0, 0.65, 0.0],
      focusSize: [1.1, 1.75, 1.1],
      beamLandingY: 1.52,
      revealThreshold: 0.38,
      inspectHeading: "Microsoft Entra ID Routing Core",
      inspectBody:
        "No manual registration forms or password resets. Pattern matching on institutional STI email formats extracts Student IDs and routes users to the right portal automatically.",
      inspectCards: [
        {
          code: "N02A",
          title: "Faculty Pattern",
          metric: "first.last@",
          detail: "Grants instructor access to sections, exam creation, OMR scanner, and live proctoring.",
        },
        {
          code: "N02B",
          title: "Student Pattern",
          metric: "last.id@",
          detail: "Extracts the 6-digit ID, links the official name, and opens quizzes and Reviewer Studio.",
        },
        {
          code: "N02C",
          title: "Single-Tab Guard",
          metric: "Session Bound",
          detail: "Prevents multiple conflicting student accounts from sharing the same browser session.",
        },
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
        "Student devices share PDF-generated 3D flashcard decks across multiple classmates simultaneously in a single send.",
      specLine: "WEST ARC DEVICES · MULTI-FRIEND SEND · PDF DECKS",
      scrollRange: [0.5, 0.75],
      align: "left",
      cameraPos: [3.85, 1.55, 4.35],
      lookAt: [-1.15, 0.15, 0.25],
      focusCenter: [-1.55, 0.28, 0.0],
      focusSize: [1.4, 0.9, 2.9],
      beamLandingY: 0.74,
      revealThreshold: 0.38,
      inspectHeading: "Collaborative Study Circle",
      inspectBody:
        "Instead of sending reviewers one friend at a time, students select their entire study group at once and distribute structured pointers and 3D flashcards cleanly.",
      inspectCards: [
        {
          code: "N03A",
          title: "Multi-Friend Select",
          metric: "Batch Send",
          detail: "Pick multiple Study Circle classmates and deliver one deck to everyone simultaneously.",
        },
        {
          code: "N03B",
          title: "Handout Extraction",
          metric: "PDF -> Cards",
          detail: "Convert lecture PDFs into structured pointers, flip flashcards, and self-test quizzes.",
        },
        {
          code: "N03C",
          title: "Missed-Item Drills",
          metric: "Targeted Study",
          detail: "Launch Reviewer Studio straight from graded exam breakdowns to practice weak topics.",
        },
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
        "Verified paper and online records fan out into elevated, alphabetically sorted .xlsx class workbooks.",
      specLine: "EAST STACK · A–Z SURNAME SORT · .XLSX EXPORT",
      scrollRange: [0.75, 1.0],
      align: "right",
      cameraPos: [3.95, 1.75, 4.15],
      lookAt: [1.05, 0.45, 0.0],
      focusCenter: [1.65, 0.55, 0.0],
      focusSize: [1.4, 1.45, 1.6],
      beamLandingY: 1.28,
      revealThreshold: 0.36,
      inspectHeading: "Ready-To-Submit Gradebooks",
      inspectBody:
        "Five layered worksheet stages represent roster matching, attendance tagging, percentage computation, remarks generation, and A–Z surname sorting into clean .xlsx exports.",
      inspectCards: [
        {
          code: "N04A",
          title: "A–Z Surname Order",
          metric: "Auto Sorted",
          detail: "Guarantees exported Excel rows match official alphabetical class sheet sequencing.",
        },
        {
          code: "N04B",
          title: "CSV & XLSX Import",
          metric: "Bulk Rosters",
          detail: "Upload existing section lists in seconds and reassign sections with interactive dropdowns.",
        },
        {
          code: "N04C",
          title: "Complete Metadata",
          metric: "Audit Ready",
          detail: "Includes Student ID, status, score, max score, percentage, remarks, and timestamps.",
        },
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
      scrollRange: [0.0, 0.25],
      align: "left",
      cameraPos: [4.25, 2.75, 4.65],
      lookAt: [-0.35, -0.05, 0.0],
      focusCenter: [0.0, 0.05, 0.0],
      focusSize: [3.8, 0.9, 2.8],
      beamLandingY: 0.5,
      revealThreshold: 0.3,
      inspectHeading: "Built From Inside The Classroom",
      inspectBody:
        "Evalo was designed by an STI instructor solving real classroom bottlenecks: checking stacks of bubble sheets, keeping online quizzes fair, and helping students learn from every missed item.",
      inspectCards: [
        {
          code: "P01A",
          title: "Vision",
          metric: "Transparency",
          detail: "A classroom where every student understands every missed item and teachers focus on mentoring.",
        },
        {
          code: "P01B",
          title: "Mission",
          metric: "Unified Tooling",
          detail: "Combine OMR scanning, proctored online lobbies, and 3D study reviewers under one Microsoft SSO.",
        },
        {
          code: "P01C",
          title: "Zero Student Leaks",
          metric: "Privacy First",
          detail: "All showcase demos use anonymized placeholders — zero real student names or IDs appear publicly.",
        },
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
        "Server-side scoring, single-session protection, and strict role boundaries keep every assessment trustworthy.",
      specLine: "READ-ONLY SCORES · ENTRA OAUTH 2.0 · RBAC",
      scrollRange: [0.25, 0.5],
      align: "right",
      cameraPos: [3.45, 2.25, 3.65],
      lookAt: [0.35, 0.05, 0.0],
      focusCenter: [0.0, 0.12, 0.0],
      focusSize: [3.6, 0.55, 2.55],
      beamLandingY: 0.4,
      revealThreshold: 0.38,
      inspectHeading: "Institutional Security Posture",
      inspectBody:
        "Evalo enforces security headers, strict role-based access control, server-computed grading, and institutional OAuth tokens rather than weak local passwords.",
      inspectCards: [
        {
          code: "P02A",
          title: "Read-Only Grade Views",
          metric: "No Client Edits",
          detail: "Editing browser DOM controls never alters official scores stored or verified on the backend.",
        },
        {
          code: "P02B",
          title: "Single-Tab Sessions",
          metric: "Conflict Guard",
          detail: "Blocks signing into conflicting accounts simultaneously across multiple browser tabs.",
        },
        {
          code: "P02C",
          title: "Role-Scoped APIs",
          metric: "RBAC Enforced",
          detail: "Faculty, student, and institutional administrator boundaries are strictly verified per request.",
        },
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
      scrollRange: [0.5, 0.75],
      align: "left",
      cameraPos: [3.65, 2.55, 4.1],
      lookAt: [-0.35, 0.0, 0.0],
      focusCenter: [0.0, 0.1, 0.0],
      focusSize: [3.9, 0.65, 2.75],
      beamLandingY: 0.44,
      revealThreshold: 0.36,
      inspectHeading: "Cross-Device Hardware Discipline",
      inspectBody:
        "Heavy post-processing and high-segment geometry scale down automatically on mobile or integrated-GPU lab PCs so every student gets responsive performance.",
      inspectCards: [
        {
          code: "P03A",
          title: "Automatic LOD Tier",
          metric: "High / Low GPU",
          detail: "Detects coarse pointers, low cores, and software renderers to drop expensive bloom passes cleanly.",
        },
        {
          code: "P03B",
          title: "Reduced Motion",
          metric: "A11y Ready",
          detail: "Honors prefers-reduced-motion by snapping cleanly to static angled architectural keyframes.",
        },
        {
          code: "P03C",
          title: "Excel Portability",
          metric: ".xlsx / .csv",
          detail: "Smooth import/export compatibility with standard Microsoft Excel classroom workbooks.",
        },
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
        "Built and maintained by an STI educator. Scroll below to visit the developer portfolio or log a support request.",
      specLine: "PORTFOLIO-TNU.PAGES.DEV · INSTITUTIONAL SUPPORT",
      scrollRange: [0.75, 1.0],
      align: "right",
      cameraPos: [4.55, 2.35, 4.85],
      lookAt: [0.3, 0.0, 0.0],
      focusCenter: [0.0, 0.2, 0.0],
      focusSize: [3.8, 1.1, 2.8],
      beamLandingY: 0.75,
      revealThreshold: 0.32,
      inspectHeading: "Creator Portfolio & Campus Support",
      inspectBody:
        "Explore the developer's full portfolio and engineering projects, or submit an institutional support note for onboarding, roster imports, or OMR calibration.",
      inspectCards: [
        {
          code: "P04A",
          title: "Developer Portfolio",
          metric: "External Link",
          detail: "View more web and interactive 3D engineering work at portfolio-tnu.pages.dev.",
        },
        {
          code: "P04B",
          title: "Faculty Onboarding",
          metric: "Microsoft 365",
          detail: "Assistance setting up sections, Microsoft Entra SSO routing, and OMR bubble templates.",
        },
        {
          code: "P04C",
          title: "Direct Support Intake",
          metric: "In-Page Form",
          detail: "Log a structured support ticket below for fast copy/dispatch to the developer.",
        },
      ],
    },
  ],
};

/**
 * Resolves the active 3D exhibition artifact from the current pathname.
 * Returns null for authenticated dashboards and OAuth callbacks so they run
 * with zero WebGL canvas overhead.
 */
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
  return start + (end - start) * Math.max(0.5, ch.revealThreshold + 0.1);
}

export function computeChapterLocalReveal(progress: number, chapter: ViewChapter): number {
  const [start, end] = chapter.scrollRange;
  const local = clamp((progress - start) / Math.max(0.0001, end - start), 0, 1);
  return smoothstep(0.04, chapter.revealThreshold + 0.14, local);
}
