"use client";

import { toast } from "@/components/ui/ToastProvider";
import React, { useEffect, useRef, useState, useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { student as studentApi, getWebSocketUrl } from "@/lib/api";
import { Pagination } from "@/components/ui/Pagination";
import {
  GraduationCap,
  FileCheck,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Award,
  Eye,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Lock,
  Globe,
  FileText,
  Lightbulb,
  Send,
  PenTool,
  Loader2,
  X,
  ArrowRight,
  AlertCircle,
  Check,
  Maximize,
  ShieldAlert,
  ShieldCheck,
  Clock,
  Monitor,
  Play,
  Timer,
  Shuffle,
  Shirt,
  UserCog,
  Users,
  LayoutDashboard,
  Sparkles,
  ListOrdered,
  Copy,
  Upload,
} from "lucide-react";
import { PasswordChangeModal } from "@/components/PasswordChangeModal";
import {
  Skeleton,
  SkeletonTable,
  SkeletonStudentStats,
  SkeletonDashboardPage,
  SkeletonStudentExamGrid,
  SkeletonGradeCards,
  SkeletonReviewerList,
} from "@/components/ui/Skeleton";
import { ConfirmModal } from "@/components/ConfirmModal";
import { StudentHandoutReviewer } from "@/components/StudentHandoutReviewer";
import { StudentFriendsCircle } from "@/components/StudentFriendsCircle";
import { WelcomeHero } from "@/components/WelcomeHero";
import { StudentAvatar } from "@/components/avatar/StudentAvatar";
import { CharacterCreatorModal } from "@/components/avatar/CharacterCreatorModal";
import {
  StudentAvatarConfig,
  parseAvatarConfig,
  DEFAULT_AVATAR_CONFIG,
} from "@/types/avatar";
import { AntiTamperScore } from "@/components/AntiTamperScore";

interface QuestionItem {
  id?: string;
  question_number: number;
  question_text: string;
  option_a?: string | null;
  option_b?: string | null;
  option_c?: string | null;
  option_d?: string | null;
  explanation?: string | null;
}

interface GradeItem {
  exam_id?: string;
  exam_title: string;
  section_name?: string | null;
  subject?: string | null;
  total_score: number;
  max_score: number;
  percentage: number;
  scanned_image_url: string | null;
  is_published: boolean;
  is_public?: boolean;
  is_grades_released?: boolean;
  scanned_at: string;
  answers: Array<{
    id: string;
    question_number: number;
    shaded_option: string | null;
    is_correct: boolean;
  }>;
  answer_keys: Array<{
    id: string;
    question_number: number;
    correct_option: string;
  }>;
  questions?: QuestionItem[];
  release_mode?: "FULL" | "SCORES_ONLY";
}

interface PublicReviewerItem {
  id: string;
  title: string;
  total_questions: number;
  is_public: boolean;
  created_at: string;
  answer_keys: Array<{ id: string; question_number: number; correct_option: string }>;
  questions: QuestionItem[];
}

interface AvailableExamItem {
  id: string;
  title: string;
  total_questions: number;
  is_public: boolean;
  is_online_active?: boolean;
  is_grades_released?: boolean;
  shuffle_questions?: boolean;
  shuffle_options?: boolean;
  has_time_limit?: boolean;
  time_limit_minutes?: number;
  created_at: string;
  teacher_name: string;
  section_name?: string | null;
  subject?: string | null;
  question_count: number;
  has_submitted: boolean;
  submission_id?: string | null;
  total_score?: number | null;
  max_score?: number | null;
  percentage?: number | null;
  submitted_at?: string | null;
}

interface ExamTakingQuestion {
  question_number: number;
  question_text: string;
  option_a?: string | null;
  option_b?: string | null;
  option_c?: string | null;
  option_d?: string | null;
}

interface ExamTakingDetail {
  id: string;
  title: string;
  total_questions: number;
  is_public: boolean;
  is_online_active?: boolean;
  is_grades_released?: boolean;
  shuffle_questions?: boolean;
  shuffle_options?: boolean;
  has_time_limit?: boolean;
  time_limit_minutes?: number;
  time_remaining_seconds?: number | null;
  created_at: string;
  teacher_name: string;
  has_submitted: boolean;
  submission_id?: string | null;
  total_score?: number | null;
  max_score?: number | null;
  percentage?: number | null;
  questions: ExamTakingQuestion[];
}

interface StudentInfo {
  student_number: number;
  full_student_id?: string;
  static_prefix?: string;
  section_id?: string | null;
  section_name?: string | null;
  enrolled_courses?: Array<{
    section_id: string;
    section_name: string;
    subject: string;
    teacher_name: string;
  }>;
  first_name: string;
  last_name: string;
  total_exams: number;
  average_percentage: number;
  avatar_config?: string | null;
  bio?: string | null;
  is_profile_setup?: boolean;
}

export default function StudentDashboard() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"dashboard" | "available" | "grades" | "reviewers" | "friends">("dashboard");
  const [info, setInfo] = useState<StudentInfo | null>(null);
  const [avatarConfig, setAvatarConfig] = useState<StudentAvatarConfig>(DEFAULT_AVATAR_CONFIG);
  const [closetModalOpen, setClosetModalOpen] = useState(false);
  const [isFirstTimeSetup, setIsFirstTimeSetup] = useState(false);
  const [grades, setGrades] = useState<GradeItem[]>([]);
  const [availableExams, setAvailableExams] = useState<AvailableExamItem[]>([]);
  const [publicReviewers, setPublicReviewers] = useState<PublicReviewerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingReviewers, setLoadingReviewers] = useState(false);
  const [reviewerSectionMode, setReviewerSectionMode] = useState<"ai_handout" | "public_exams">("ai_handout");
  const [copiedHeroId, setCopiedHeroId] = useState(false);
  const [friendCount, setFriendCount] = useState<number>(0);

  // Pagination States
  const [examsPage, setExamsPage] = useState(1);
  const [examsPageSize, setExamsPageSize] = useState(6);
  const [gradesPage, setGradesPage] = useState(1);
  const [gradesPageSize, setGradesPageSize] = useState(8);
  const [reviewersPage, setReviewersPage] = useState(1);
  const [reviewersPageSize, setReviewersPageSize] = useState(6);

  const paginatedAvailableExams = useMemo(() => {
    const start = (examsPage - 1) * examsPageSize;
    return availableExams.slice(start, start + examsPageSize);
  }, [availableExams, examsPage, examsPageSize]);

  const paginatedGrades = useMemo(() => {
    const start = (gradesPage - 1) * gradesPageSize;
    return grades.slice(start, start + gradesPageSize);
  }, [grades, gradesPage, gradesPageSize]);

  const paginatedPublicReviewers = useMemo(() => {
    const start = (reviewersPage - 1) * reviewersPageSize;
    return publicReviewers.slice(start, start + reviewersPageSize);
  }, [publicReviewers, reviewersPage, reviewersPageSize]);

  // Online Exam Taking & Proctoring State
  const [mobileBlockedOpen, setMobileBlockedOpen] = useState(false);
  const [examLobbyOpen, setExamLobbyOpen] = useState(false);
  const [lobbyExamId, setLobbyExamId] = useState<string | null>(null);
  const [lobbyExamInfo, setLobbyExamInfo] = useState<{
    title: string;
    total_questions: number;
    teacher_name: string;
  } | null>(null);
  const [isWaitingInLobby, setIsWaitingInLobby] = useState(false);
  const [isExamInProgress, setIsExamInProgress] = useState(false);
  const [antiCheatStrikes, setAntiCheatStrikes] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  // Refs keep the anti-cheat engine free of stale closures / double-firing
  const strikesRef = useRef(0);
  const lastStrikeTimeRef = useRef(0);
  const awayRef = useRef(false);
  const autoSubmittingRef = useRef(false);
  const alertTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lobbyWsRef = useRef<WebSocket | null>(null);
  const startingExamRef = useRef(false);
  const [antiCheatAlert, setAntiCheatAlert] = useState<{
    message: string;
    type: "blur" | "fullscreen";
  } | null>(null);
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);
  const [isWindowAway, setIsWindowAway] = useState(false);
  const examContainerRef = useRef<HTMLDivElement>(null);

  // Prevent background page from scrolling or moving while taking an exam or in lobby
  useEffect(() => {
    if (isExamInProgress || isWaitingInLobby) {
      const prevBodyOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
      };
    }
  }, [isExamInProgress, isWaitingInLobby]);

  // Continuously track document fullscreen status
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Prevent document.designMode = "on" (used to edit webpage text in DevTools console)
    const enforceNoDesignMode = () => {
      try {
        if (document.designMode === "on") {
          document.designMode = "off";
        }
      } catch {
        // ignore
      }
    };
    enforceNoDesignMode();
    const interval = setInterval(enforceNoDesignMode, 1500);

    // 2. Block Inspect Element keyboard shortcuts (F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "F12" ||
        ((e.ctrlKey || e.metaKey) &&
          e.shiftKey &&
          (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j" || e.key === "C" || e.key === "c")) ||
        ((e.ctrlKey || e.metaKey) && (e.key === "U" || e.key === "u"))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      clearInterval(interval);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, []);

  // Continuously track document fullscreen status
  useEffect(() => {
    const handleFsChange = () => {
      const fs = Boolean(typeof document !== "undefined" && document.fullscreenElement);
      setIsFullscreenActive(fs);
    };
    handleFsChange();
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  const [activeTakingExam, setActiveTakingExam] = useState<ExamTakingDetail | null>(null);
  const [takingAnswers, setTakingAnswers] = useState<Record<number, string>>({});
  const activeTakingExamRef = useRef<ExamTakingDetail | null>(null);
  const takingAnswersRef = useRef<Record<number, string>>({});
  const isExamInProgressRef = useRef(false);

  useEffect(() => {
    activeTakingExamRef.current = activeTakingExam;
  }, [activeTakingExam]);

  useEffect(() => {
    takingAnswersRef.current = takingAnswers;
  }, [takingAnswers]);

  useEffect(() => {
    isExamInProgressRef.current = isExamInProgress;
  }, [isExamInProgress]);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [loadingTakingExam, setLoadingTakingExam] = useState(false);
  const [submittingOnlineExam, setSubmittingOnlineExam] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  // Question Navigator (1 - 50 sidebar progress & quick jump)
  const [highlightedQuestionNumber, setHighlightedQuestionNumber] = useState<number | null>(null);
  const [questionFilter, setQuestionFilter] = useState<"all" | "unanswered" | "answered">("all");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const scrollToQuestion = (questionNumber: number) => {
    const el = document.getElementById(`exam-question-${questionNumber}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedQuestionNumber(questionNumber);
      setTimeout(() => {
        setHighlightedQuestionNumber((prev) => (prev === questionNumber ? null : prev));
      }, 1800);
    }
    setMobileNavOpen(false);
  };

  const handleJumpToNextUnanswered = () => {
    if (!activeTakingExam) return;
    const unanswered = activeTakingExam.questions.find((q) => !takingAnswers[q.question_number]);
    if (unanswered) {
      scrollToQuestion(unanswered.question_number);
    }
  };

  // Celebration / Submission Result Modal
  const [submissionSuccessResult, setSubmissionSuccessResult] = useState<{
    submission_id: string;
    exam_id: string;
    exam_title: string;
    total_score?: number | null;
    max_score?: number | null;
    percentage?: number | null;
    is_grades_released?: boolean;
  } | null>(null);

  // Forced Password Change Guard State
  const [mustResetPassword, setMustResetPassword] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  // Expanded feedback states
  const [expandedExamIndex, setExpandedExamIndex] = useState<number | null>(null);
  const [feedbackViewMode, setFeedbackViewMode] = useState<Record<number, "reviewer" | "grid">>({});
  const [expandedReviewerIndex, setExpandedReviewerIndex] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!authLoading && mounted) {
      if (!user || user.role !== "STUDENT") {
        router.push("/");
      }
    }
  }, [user, authLoading, mounted, router]);

  const refreshAllStudentData = async () => {
    try {
      const [infoData, availableData] = await Promise.all([
        studentApi.getDashboard(),
        studentApi.listAvailableExams(),
      ]);
      setInfo(infoData);
      setAvailableExams(availableData);

      // Background fetch of past exam grades & friend count so dashboard renders instantly
      studentApi.getGrades().then((gradesData) => {
        setGrades(gradesData);
      }).catch((err) => {
        console.warn("Background grades fetch error:", err);
      });
      studentApi.getFriends().then((friendsData) => {
        setFriendCount(friendsData.friends?.length ?? 0);
      }).catch(() => {
        // Ignore if offline
      });

      // Handle avatar loading
      if (infoData.avatar_config) {
        const parsed = parseAvatarConfig(infoData.avatar_config);
        setAvatarConfig(parsed);
        if (typeof window !== "undefined" && user?.id) {
          localStorage.setItem(`evalo_student_avatar_${user.id}`, JSON.stringify(parsed));
          window.dispatchEvent(new Event("evalo_avatar_updated"));
        }
      } else if (typeof window !== "undefined" && user?.id) {
        const cached = localStorage.getItem(`evalo_student_avatar_${user.id}`);
        if (cached) {
          setAvatarConfig(parseAvatarConfig(cached));
        }
      }

      // Check starting account setup requirement
      if (!infoData.is_profile_setup) {
        const dismissed = typeof window !== "undefined" ? sessionStorage.getItem(`evalo_avatar_dismissed_${user?.id}`) : null;
        if (!dismissed) {
          setIsFirstTimeSetup(true);
          setClosetModalOpen(true);
        }
      }
    } catch (err) {
      console.error("Failed to load student data:", err);
    }
  };

  const handleSaveAvatar = async (newConfig: StudentAvatarConfig) => {
    setAvatarConfig(newConfig);
    if (typeof window !== "undefined" && user?.id) {
      localStorage.setItem(`evalo_student_avatar_${user.id}`, JSON.stringify(newConfig));
      window.dispatchEvent(new Event("evalo_avatar_updated"));
    }
    try {
      await studentApi.updateProfile({
        avatar_config: JSON.stringify(newConfig),
        bio: newConfig.bio,
      });
      setInfo((prev) =>
        prev
          ? {
              ...prev,
              avatar_config: JSON.stringify(newConfig),
              bio: newConfig.bio,
              is_profile_setup: true,
            }
          : prev
      );
      setIsFirstTimeSetup(false);
    } catch (err) {
      console.error("Failed to update student profile avatar:", err);
    }
  };

  useEffect(() => {
    if (user && user.role === "STUDENT" && !user.must_change_password) {
      setLoading(true);
      refreshAllStudentData().finally(() => setLoading(false));
    }
  }, [user]);

  const loadPublicReviewers = async () => {
    if (publicReviewers.length > 0) return;
    setLoadingReviewers(true);
    try {
      const data = await studentApi.getPublicReviewers();
      setPublicReviewers(data);
    } catch (err) {
      console.error("Failed to load public reviewers:", err);
    } finally {
      setLoadingReviewers(false);
    }
  };

  const studentDashHydratedRef = useRef(false);
  const examSessionRestoredRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem("evalo_student_dashboard_state");
        const parsed = raw ? JSON.parse(raw) : {};
        const params = new URLSearchParams(window.location.search);
        // Only activate a sub-tab if explicitly requested in URL ?tab=...
        const tabParam = params.get("tab");

        if (
          tabParam === "available" ||
          tabParam === "grades" ||
          tabParam === "reviewers" ||
          tabParam === "friends"
        ) {
          setActiveTab(tabParam);
          window.dispatchEvent(new CustomEvent("studentTabChange", { detail: tabParam }));
          const url = new URL(window.location.href);
          url.searchParams.set("tab", tabParam);
          window.history.replaceState({}, "", url.toString());
          if (tabParam === "reviewers") {
            loadPublicReviewers();
          }
        } else {
          // Default: Always stay on the main Student Dashboard overview
          setActiveTab("dashboard");
          window.dispatchEvent(new CustomEvent("studentTabChange", { detail: "dashboard" }));
          const url = new URL(window.location.href);
          url.searchParams.delete("tab");
          window.history.replaceState({}, "", url.toString());
        }

        if (parsed.reviewerSectionMode === "ai_handout" || parsed.reviewerSectionMode === "public_exams") {
          setReviewerSectionMode(parsed.reviewerSectionMode);
          if (parsed.reviewerSectionMode === "public_exams") {
            loadPublicReviewers();
          }
        }
        if (typeof parsed.expandedExamIndex === "number" || parsed.expandedExamIndex === null) {
          setExpandedExamIndex(parsed.expandedExamIndex);
        }
        if (typeof parsed.expandedReviewerIndex === "number" || parsed.expandedReviewerIndex === null) {
          setExpandedReviewerIndex(parsed.expandedReviewerIndex);
        }
        if (typeof parsed.examsPage === "number" && parsed.examsPage > 0) setExamsPage(parsed.examsPage);
        if (typeof parsed.gradesPage === "number" && parsed.gradesPage > 0) setGradesPage(parsed.gradesPage);
        if (typeof parsed.reviewersPage === "number" && parsed.reviewersPage > 0) setReviewersPage(parsed.reviewersPage);
      } catch {
        // Ignore
      }
      studentDashHydratedRef.current = true;
    }

    const handleTabChange = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail === "available" || detail === "grades" || detail === "reviewers" || detail === "friends" || detail === "dashboard") {
        setActiveTab(detail);
        if (detail === "reviewers") {
          loadPublicReviewers();
        }
      }
    };
    window.addEventListener("studentTabChange", handleTabChange);
    return () => window.removeEventListener("studentTabChange", handleTabChange);
  }, [router]);

  // Persist student dashboard tab, pagination, and expanded state across refreshes
  useEffect(() => {
    if (!studentDashHydratedRef.current || typeof window === "undefined") return;
    try {
      sessionStorage.setItem(
        "evalo_student_dashboard_state",
        JSON.stringify({
          activeTab,
          reviewerSectionMode,
          expandedExamIndex,
          expandedReviewerIndex,
          examsPage,
          gradesPage,
          reviewersPage,
        })
      );
    } catch {
      // Ignore
    }
  }, [
    activeTab,
    reviewerSectionMode,
    expandedExamIndex,
    expandedReviewerIndex,
    examsPage,
    gradesPage,
    reviewersPage,
  ]);

  // Restore active exam or lobby session if the student refreshes mid-lobby or mid-exam
  useEffect(() => {
    if (!user || user.role !== "STUDENT" || user.must_change_password || examSessionRestoredRef.current) return;
    examSessionRestoredRef.current = true;

    const rawExam = typeof window !== "undefined" ? sessionStorage.getItem("evalo_student_active_exam") : null;
    if (!rawExam) return;

    (async () => {
      try {
        const saved = JSON.parse(rawExam);
        if (!saved?.examId) return;

        if (saved.mode === "taking") {
          const detail = await studentApi.getExamForTaking(saved.examId);
          setLobbyExamId(saved.examId);
          setActiveTakingExam(detail);
          if (saved.answers && typeof saved.answers === "object") {
            setTakingAnswers(saved.answers);
          }
          if (detail.has_time_limit) {
            const initialSecs =
              detail.time_remaining_seconds !== null && detail.time_remaining_seconds !== undefined
                ? detail.time_remaining_seconds
                : detail.time_limit_minutes
                ? detail.time_limit_minutes * 60
                : 3600;
            setTimeRemaining(initialSecs);
          } else {
            setTimeRemaining(null);
          }
          setIsWaitingInLobby(false);
          setExamLobbyOpen(false);
          setIsExamInProgress(true);
        } else if (saved.mode === "lobby") {
          const res = await studentApi.pingLobby(saved.examId, {
            is_fullscreen: Boolean(document.fullscreenElement),
            is_focused: document.hasFocus(),
          });
          if (res.status === "WAITING") {
            setLobbyExamId(saved.examId);
            setLobbyExamInfo({
              title: res.title,
              total_questions: res.total_questions,
              teacher_name: res.teacher_name,
            });
            setExamLobbyOpen(true);
            setIsWaitingInLobby(Boolean(saved.isWaiting));
          } else if (res.status === "STARTED") {
            const detail = await studentApi.getExamForTaking(saved.examId);
            setLobbyExamId(saved.examId);
            setActiveTakingExam(detail);
            if (detail.has_time_limit) {
              const initialSecs =
                detail.time_remaining_seconds !== null && detail.time_remaining_seconds !== undefined
                  ? detail.time_remaining_seconds
                  : detail.time_limit_minutes
                  ? detail.time_limit_minutes * 60
                  : 3600;
              setTimeRemaining(initialSecs);
            }
            setIsWaitingInLobby(false);
            setExamLobbyOpen(false);
            setIsExamInProgress(true);
          } else {
            sessionStorage.removeItem("evalo_student_active_exam");
          }
        }
      } catch {
        sessionStorage.removeItem("evalo_student_active_exam");
      }
    })();
  }, [user]);

  // Continuously sync active exam / lobby progress to sessionStorage
  useEffect(() => {
    if (!examSessionRestoredRef.current || typeof window === "undefined") return;
    try {
      if (isExamInProgress && activeTakingExam) {
        sessionStorage.setItem(
          "evalo_student_active_exam",
          JSON.stringify({
            mode: "taking",
            examId: activeTakingExam.id,
            answers: takingAnswers,
          })
        );
      } else if ((examLobbyOpen || isWaitingInLobby) && lobbyExamId) {
        sessionStorage.setItem(
          "evalo_student_active_exam",
          JSON.stringify({
            mode: "lobby",
            examId: lobbyExamId,
            isWaiting: isWaitingInLobby,
            info: lobbyExamInfo,
          })
        );
      } else {
        sessionStorage.removeItem("evalo_student_active_exam");
      }
    } catch {
      // Ignore
    }
  }, [isExamInProgress, activeTakingExam, takingAnswers, examLobbyOpen, isWaitingInLobby, lobbyExamId, lobbyExamInfo]);

  const handleTabSelect = (tab: "dashboard" | "available" | "grades" | "reviewers" | "friends") => {
    setActiveTab(tab);
    if (tab === "reviewers") {
      loadPublicReviewers();
    }
    if (tab === "grades" && grades.length === 0) {
      studentApi.getGrades().then(setGrades).catch(() => {});
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("studentTabChange", { detail: tab }));
      const url = new URL(window.location.href);
      if (tab === "dashboard") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", tab);
      }
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleOpenTakeExam = async (examId: string) => {
    // 1. Device Gate: Desktop / Laptop only (not mobile phone)
    const isMobile =
      typeof window !== "undefined" &&
      (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        window.innerWidth < 1024);

    if (isMobile) {
      setMobileBlockedOpen(true);
      return;
    }

    setLoadingTakingExam(true);
    setSubmitError(null);
    setTakingAnswers({});
    try {
      // Ping lobby first to check status
      const res = await studentApi.pingLobby(examId, { is_fullscreen: false, is_focused: true });
      if (res.status === "SUBMITTED") {
        toast.error("You have already submitted this exam. Each exam can only be taken once.");
        return;
      }
      if (res.status === "CLOSED") {
        toast.error("This online exam is currently closed by your instructor.");
        return;
      }

      setLobbyExamId(examId);
      setLobbyExamInfo({
        title: res.title,
        total_questions: res.total_questions,
        teacher_name: res.teacher_name,
      });
      setIsWaitingInLobby(false);
      setExamLobbyOpen(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to enter exam lobby");
    } finally {
      setLoadingTakingExam(false);
    }
  };

  const handleReEnterFullscreen = async () => {
    try {
      if (typeof document !== "undefined" && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setIsFullscreenActive(true);
      }
      if (typeof navigator !== "undefined" && "keyboard" in navigator && typeof (navigator as any).keyboard?.lock === "function") {
        try {
          await (navigator as any).keyboard.lock();
        } catch {
          try {
            await (navigator as any).keyboard.lock([
              "Tab", "AltLeft", "AltRight", "Escape", "MetaLeft", "MetaRight",
              "F4", "F11", "Delete", "Backspace", "ControlLeft", "ControlRight",
              "F1", "F2", "F3", "F5", "F6", "F7", "F8", "F9", "F10", "F12"
            ]);
          } catch {}
        }
      }
    } catch (e) {
      console.warn("Fullscreen request error:", e);
    }
    setIsWindowAway(false);
    awayRef.current = false;
    if (alertTimerRef.current) {
      clearTimeout(alertTimerRef.current);
      alertTimerRef.current = null;
    }
    setAntiCheatAlert(null);
  };

  const handleJoinLobbyFullscreen = async () => {
    setIsFullscreenActive(true);
    setIsWindowAway(false);
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (e) {
      console.warn("Fullscreen request error:", e);
    }

    // Engage W3C Keyboard Lock API in fullscreen (captures F11, Alt+Tab, Escape, Meta keys in Chrome/Edge)
    if (typeof navigator !== "undefined" && "keyboard" in navigator && typeof (navigator as any).keyboard?.lock === "function") {
      try {
        await (navigator as any).keyboard.lock();
      } catch {
        try {
          await (navigator as any).keyboard.lock([
            "Tab", "AltLeft", "AltRight", "Escape", "MetaLeft", "MetaRight",
            "F4", "F11", "Delete", "Backspace", "ControlLeft", "ControlRight",
            "F1", "F2", "F3", "F5", "F6", "F7", "F8", "F9", "F10", "F12"
          ]);
        } catch {}
      }
    }

    setIsWaitingInLobby(true);
    setAntiCheatStrikes(0);
    setTabSwitchCount(0);
    strikesRef.current = 0;
    lastStrikeTimeRef.current = 0;
    awayRef.current = false;
    autoSubmittingRef.current = false;
    setAntiCheatAlert(null);
  };

  const handleLeaveLobby = async () => {
    if (typeof navigator !== "undefined" && "keyboard" in navigator && typeof (navigator as any).keyboard?.unlock === "function") {
      try {
        (navigator as any).keyboard.unlock();
      } catch {}
    }
    if (typeof document !== "undefined" && document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen().catch(() => {});
    }
    setIsWaitingInLobby(false);
    setIsExamInProgress(false);
    setIsFullscreenActive(false);
    setIsWindowAway(false);
    awayRef.current = false;
    setExamLobbyOpen(false);
    setLobbyExamId(null);
    setLobbyExamInfo(null);
    setTimeRemaining(null);
  };

  const sendStudentWsState = (payload: {
    is_fullscreen: boolean;
    is_focused: boolean;
    violation?: boolean;
    violation_type?: "TAB" | "FULLSCREEN";
  }) => {
    const ws = lobbyWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "STATE", ...payload }));
      return true;
    }
    return false;
  };

  // Real-Time WebSocket Engine for Lobby & Active Exam (with automatic silent fallback)
  useEffect(() => {
    const isSessionActive = isWaitingInLobby || isExamInProgress;
    if (!isSessionActive || !lobbyExamId) {
      if (lobbyWsRef.current) {
        try {
          lobbyWsRef.current.close();
        } catch {}
        lobbyWsRef.current = null;
      }
      startingExamRef.current = false;
      return;
    }

    let isSubscribed = true;
    let reconnectTimer: NodeJS.Timeout | null = null;
    let keepAliveTimer: NodeJS.Timeout | null = null;
    let fallbackPollTimer: NodeJS.Timeout | null = null;

    const handleStatusPayload = async (status: string) => {
      if (!isSubscribed) return;
      if (status === "STARTED" && isWaitingInLobby && !startingExamRef.current) {
        startingExamRef.current = true;
        try {
          const detail = await studentApi.getExamForTaking(lobbyExamId);
          if (!isSubscribed) return;
          setActiveTakingExam(detail);
          if (detail.has_time_limit) {
            const initialSecs =
              detail.time_remaining_seconds !== null && detail.time_remaining_seconds !== undefined
                ? detail.time_remaining_seconds
                : detail.time_limit_minutes
                ? detail.time_limit_minutes * 60
                : 3600;
            setTimeRemaining(initialSecs);
          } else {
            setTimeRemaining(null);
          }
          setIsWaitingInLobby(false);
          setExamLobbyOpen(false);
          setIsExamInProgress(true);
          setAntiCheatStrikes(0);
          strikesRef.current = 0;
          lastStrikeTimeRef.current = 0;
          awayRef.current = false;
          setIsWindowAway(false);
          autoSubmittingRef.current = false;
          setAntiCheatAlert(null);
        } catch (err) {
          startingExamRef.current = false;
          console.error("Failed to load exam on start signal:", err);
        }
      } else if (status === "CLOSED") {
        // If student was actively taking the exam when the teacher closed/ended it, auto-submit their answers first!
        if (isExamInProgressRef.current && activeTakingExamRef.current && !autoSubmittingRef.current) {
          autoSubmittingRef.current = true;
          await doSubmitExam(true);
          toast.error("The online exam session was ended by your instructor. Your current answers have been automatically submitted and recorded.");
          return;
        }
        if (typeof document !== "undefined" && document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen().catch(() => {});
        }
        setIsWaitingInLobby(false);
        setIsExamInProgress(false);
        setExamLobbyOpen(false);
        setLobbyExamId(null);
        setLobbyExamInfo(null);
        setActiveTakingExam(null);
        setTimeRemaining(null);
        toast.error("The online exam session was closed by your instructor.");
      }
    };

    const startFallbackPolling = () => {
      if (fallbackPollTimer || !isSubscribed) return;
      fallbackPollTimer = setInterval(async () => {
        if (!isSubscribed) return;
        if (lobbyWsRef.current && lobbyWsRef.current.readyState === WebSocket.OPEN) return;
        try {
          const res = await studentApi.pingLobby(lobbyExamId, {
            is_fullscreen: Boolean(document.fullscreenElement),
            is_focused: !document.hidden && document.hasFocus(),
          });
          await handleStatusPayload(res.status);
        } catch {}
      }, 8000);
    };

    const stopFallbackPolling = () => {
      if (fallbackPollTimer) {
        clearInterval(fallbackPollTimer);
        fallbackPollTimer = null;
      }
    };

    const connectWs = () => {
      if (!isSubscribed) return;
      try {
        const ws = new WebSocket(getWebSocketUrl(`/api/ws/student/exams/${lobbyExamId}/lobby`));
        lobbyWsRef.current = ws;

        ws.onopen = () => {
          if (!isSubscribed) {
            ws.close();
            return;
          }
          stopFallbackPolling();
          ws.send(
            JSON.stringify({
              type: "STATE",
              is_fullscreen: Boolean(document.fullscreenElement),
              is_focused: !document.hidden && document.hasFocus(),
            })
          );
          if (keepAliveTimer) clearInterval(keepAliveTimer);
          keepAliveTimer = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  type: "PING",
                  is_fullscreen: Boolean(document.fullscreenElement),
                  is_focused: !document.hidden && document.hasFocus(),
                })
              );
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          if (!isSubscribed) return;
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "STATUS" && msg.status) {
              handleStatusPayload(msg.status);
            } else if (msg.type === "ERROR" && msg.detail) {
              toast.error(msg.detail);
              handleLeaveLobby();
            }
          } catch {}
        };

        ws.onclose = () => {
          if (keepAliveTimer) {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
          }
          if (!isSubscribed) return;
          startFallbackPolling();
          reconnectTimer = setTimeout(connectWs, 3000);
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        startFallbackPolling();
        reconnectTimer = setTimeout(connectWs, 3000);
      }
    };

    connectWs();

    return () => {
      isSubscribed = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (keepAliveTimer) clearInterval(keepAliveTimer);
      stopFallbackPolling();
      if (lobbyWsRef.current) {
        try {
          lobbyWsRef.current.close();
        } catch {}
        lobbyWsRef.current = null;
      }
    };
  }, [isWaitingInLobby, isExamInProgress, lobbyExamId]);

  const handleSelectOption = (questionNumber: number, optionKey: string) => {
    setTakingAnswers((prev) => {
      const next = {
        ...prev,
        [questionNumber]: optionKey,
      };
      takingAnswersRef.current = next;
      return next;
    });
  };

  const doSubmitExam = async (autoSubmitted = false) => {
    const currentExam = activeTakingExamRef.current || activeTakingExam;
    if (!currentExam) return;
    setSubmittingOnlineExam(true);
    setSubmitError(null);

    const latestAnswers = takingAnswersRef.current || takingAnswers;
    const answersPayload = Object.entries(latestAnswers).map(([qNum, opt]) => ({
      question_number: Number(qNum),
      selected_option: opt,
    }));

    try {
      const res = await studentApi.submitExamOnline(currentExam.id, {
        answers: answersPayload,
        auto_submitted: autoSubmitted,
      });

      if (typeof navigator !== "undefined" && "keyboard" in navigator && typeof (navigator as any).keyboard?.unlock === "function") {
        try {
          (navigator as any).keyboard.unlock();
        } catch {}
      }
      if (typeof document !== "undefined" && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen().catch(() => {});
      }

      setConfirmSubmitOpen(false);
      setIsExamInProgress(false);
      isExamInProgressRef.current = false;
      setIsFullscreenActive(false);
      setIsWindowAway(false);
      awayRef.current = false;
      setTimeRemaining(null);
      setAntiCheatAlert(null);
      setActiveTakingExam(null);
      activeTakingExamRef.current = null;
      setSubmissionSuccessResult({
        submission_id: res.submission_id,
        exam_id: res.exam_id,
        exam_title: res.exam_title,
        total_score: res.total_score ?? null,
        max_score: res.max_score ?? null,
        percentage: res.percentage ?? null,
        is_grades_released: res.is_grades_released ?? false,
      });

      await refreshAllStudentData();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Failed to submit exam");
    } finally {
      setSubmittingOnlineExam(false);
    }
  };

  const handleConfirmSubmit = async () => {
    await doSubmitExam();
  };

  const handleAutoSubmit = async (reason: string) => {
    if (autoSubmittingRef.current) return;
    autoSubmittingRef.current = true;
    const currentExam = activeTakingExamRef.current || activeTakingExam;
    if (currentExam) {
      // Submit first BEFORE blocking with notification so the student's record is immediately saved!
      await doSubmitExam(true);
      if (reason.toLowerCase().includes("time")) {
        toast.error(`Exam Time Expired: ${reason}. Your quiz has been automatically submitted and recorded.`);
      } else {
        toast.error(`Security Violation: ${reason}. Your exam has been automatically submitted and recorded.`);
      }
    } else if (isWaitingInLobby && lobbyExamId) {
      // Violation in lobby
      handleLeaveLobby();
      toast.error(`Security Violation: ${reason}. Exiting exam lobby.`);
    }
  };

  // Live Exam Countdown Timer
  useEffect(() => {
    if (!isExamInProgress || timeRemaining === null) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          setTimeout(() => {
            handleAutoSubmit("Exam time limit reached");
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isExamInProgress, timeRemaining === null]);

  const formatTimeRemaining = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Anti-Cheat Engine: monitors fullscreen exits and tab switching / Alt-Tab (Active during both Lobby & Exam)
  useEffect(() => {
    const isGuarded = isExamInProgress || isWaitingInLobby;
    if (!isGuarded) return;

    const MAX_STRIKES = 3;

    const triggerSecurityWarning = (message: string, type: "blur" | "fullscreen" = "blur") => {
      if (alertTimerRef.current) {
        clearTimeout(alertTimerRef.current);
        alertTimerRef.current = null;
      }
      setAntiCheatAlert({ message, type });
      // If user is currently in fullscreen, automatically remove warning toast after 3.5s so it never gets buggy
      if (typeof document !== "undefined" && document.fullscreenElement) {
        alertTimerRef.current = setTimeout(() => {
          setAntiCheatAlert(null);
        }, 3500);
      }
    };

    const registerStrike = (reason: string) => {
      const now = Date.now();
      // Debounce: ignore multiple strike triggers from the same event/episode within 3.5 seconds
      if (now - lastStrikeTimeRef.current < 3500) {
        return;
      }
      lastStrikeTimeRef.current = now;

      strikesRef.current += 1;
      const count = strikesRef.current;
      setAntiCheatStrikes(count);
      if (count >= MAX_STRIKES) {
        handleAutoSubmit(reason);
      }
    };

    const report = (type: "TAB" | "FULLSCREEN") => {
      if (!lobbyExamId) return;
      const payload = {
        is_fullscreen: Boolean(document.fullscreenElement),
        is_focused: type === "TAB" ? false : !document.hidden,
        violation: true,
        violation_type: type,
      };
      if (!sendStudentWsState(payload)) {
        studentApi.pingLobby(lobbyExamId, payload).catch(() => {});
      }
    };

    const onFullscreenChange = () => {
      const fs = Boolean(typeof document !== "undefined" && document.fullscreenElement);
      setIsFullscreenActive(fs);
      if (!fs) {
        setIsWindowAway(true);
        if (alertTimerRef.current) {
          clearTimeout(alertTimerRef.current);
          alertTimerRef.current = null;
        }
        if (typeof navigator !== "undefined" && "keyboard" in navigator && typeof (navigator as any).keyboard?.unlock === "function") {
          try {
            (navigator as any).keyboard.unlock();
          } catch {}
        }
        report("FULLSCREEN");
        registerStrike(`Maximum security violations reached (${MAX_STRIKES} strikes)`);
      } else {
        // Clear alert and timer on fullscreen re-entry
        if (alertTimerRef.current) {
          clearTimeout(alertTimerRef.current);
          alertTimerRef.current = null;
        }
        setAntiCheatAlert(null);
        sendStudentWsState({
          is_fullscreen: true,
          is_focused: !document.hidden && document.hasFocus(),
        });
        // Re-lock keyboard on fullscreen re-entry
        if (typeof navigator !== "undefined" && "keyboard" in navigator && typeof (navigator as any).keyboard?.lock === "function") {
          (navigator as any).keyboard.lock().catch(() => {
            (navigator as any).keyboard.lock([
              "Tab", "AltLeft", "AltRight", "Escape", "MetaLeft", "MetaRight",
              "F4", "F11", "Delete", "Backspace", "ControlLeft", "ControlRight",
              "F1", "F2", "F3", "F5", "F6", "F7", "F8", "F9", "F10", "F12"
            ]).catch(() => {});
          });
        }
      }
    };

    // A single Alt-Tab, Win-Tab, or Ctrl+Alt+Del can fire both `blur` and `visibilitychange`; count it once per away-episode.
    const onFocusLost = (customReason?: string) => {
      if (awayRef.current) return;
      awayRef.current = true;
      setIsWindowAway(true);
      setTabSwitchCount((c) => c + 1);
      report("TAB");

      // Aggressively attempt to bring focus back to the window
      try {
        window.focus();
        setTimeout(() => {
          try { window.focus(); } catch {}
        }, 50);
      } catch {}

      triggerSecurityWarning(
        customReason || "Focus Lost! Navigating away, switching windows, or pressing system shortcuts (e.g. Windows+Tab, Alt-Tab, Ctrl+Alt+Del) is strictly prohibited and locked the exam.",
        "blur"
      );
      registerStrike(`Maximum tab switch / focus loss violations reached (${MAX_STRIKES} strikes)`);
    };

    const handleWindowBlur = () => {
      onFocusLost();
    };

    const onFocusRegained = () => {
      if (!document.hidden && document.hasFocus()) {
        sendStudentWsState({
          is_fullscreen: Boolean(document.fullscreenElement),
          is_focused: true,
        });
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) onFocusLost("Tab or window was hidden!");
      else onFocusRegained();
    };

    // Keyboard capture: intercepts and neutralizes Alt+Tab, Alt alone, F11, Function keys, Ctrl+Alt, etc.
    const onKeyDownCapture = (e: KeyboardEvent) => {
      const isAlt = e.altKey || e.key === "Alt" || e.code?.startsWith("Alt");
      const isTab = e.key === "Tab" || e.code === "Tab";
      const isMeta = e.metaKey || e.key === "Meta" || e.key === "OS" || e.code?.startsWith("Meta");
      const isCtrl = e.ctrlKey || e.key === "Control";

      // 0. Focus Trap: Plain Tab or Shift+Tab wraps cleanly inside the active exam modal and never escapes!
      const isPlainTab = isTab && !isAlt && !isCtrl && !isMeta;
      if (isPlainTab && isExamInProgress && examContainerRef.current) {
        const focusable = Array.from(
          examContainerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null && !el.closest(".opacity-0"));

        if (focusable.length > 0) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];

          if (e.shiftKey) {
            if (document.activeElement === first || !examContainerRef.current.contains(document.activeElement)) {
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();
              last.focus();
              return false;
            }
          } else {
            if (document.activeElement === last || !examContainerRef.current.contains(document.activeElement)) {
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();
              first.focus();
              return false;
            }
          }
        } else {
          e.preventDefault();
          return false;
        }
      }

      // 1. Block F11 and all Function keys (F1 - F12)
      const isFnKey =
        e.key === "F11" ||
        e.code === "F11" ||
        e.keyCode === 122 ||
        (e.key && /^F([1-9]|1[0-2])$/i.test(e.key)) ||
        (e.code && /^F([1-9]|1[0-2])$/i.test(e.code));
      if (isFnKey) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("F11 and Function keys are locked and blocked during the examination.");
        registerStrike("Attempted to use F11 / Function key to escape fullscreen");
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
        return false;
      }

      // 2. Block Ctrl + Alt combined (covers start of Ctrl+Alt+Del sequence)
      if (isCtrl && isAlt) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("Ctrl+Alt combinations and system escape attempts are strictly blocked!");
        registerStrike("Attempted Ctrl+Alt system escape sequence");
        return false;
      }

      // 3. Block Delete / Backspace / Insert when combined with Ctrl or Alt
      const isDeleteKey =
        e.key === "Delete" ||
        e.code === "Delete" ||
        e.keyCode === 46 ||
        e.key === "Backspace" ||
        e.code === "Backspace" ||
        e.keyCode === 8 ||
        e.key === "Insert" ||
        e.code === "Insert" ||
        e.keyCode === 45;
      if ((isCtrl || isAlt) && isDeleteKey) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("System escape shortcut (Ctrl/Alt + Del) is strictly blocked!");
        registerStrike("Attempted system escape combination (Ctrl/Alt + Del)");
        return false;
      }

      // 4. Block Task Manager shortcut (Ctrl+Shift+Escape)
      if (isCtrl && e.shiftKey && (e.key === "Escape" || e.code === "Escape" || e.keyCode === 27)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("Task Manager shortcut (Ctrl+Shift+Esc) is strictly blocked!");
        registerStrike("Attempted to open Task Manager (Ctrl+Shift+Esc)");
        return false;
      }

      // 5. Block Alt+Escape (direct window cycle)
      if (isAlt && (e.key === "Escape" || e.code === "Escape" || e.keyCode === 27)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("Alt+Escape window switching is strictly blocked!");
        registerStrike("Attempted Alt+Escape window switch");
        return false;
      }

      // 6. Block Alt+Space (system window menu with Minimize/Close)
      if (isAlt && (e.key === " " || e.code === "Space" || e.keyCode === 32)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("Window menu shortcut (Alt+Space) is strictly blocked!");
        registerStrike("Attempted Alt+Space system menu");
        return false;
      }

      // 7. Block Ctrl+Escape (Windows Start menu)
      if (isCtrl && (e.key === "Escape" || e.code === "Escape" || e.keyCode === 27)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("Start menu shortcut (Ctrl+Esc) is strictly blocked!");
        registerStrike("Attempted Ctrl+Esc Start Menu");
        return false;
      }

      // 8. Block Alt+Tab or Alt held with Tab
      if ((isAlt && isTab) || (e.altKey && isTab) || (isAlt && e.key === "Tab")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        awayRef.current = true;
        const reason = "Alt-Tab was intercepted and blocked!";
        triggerSecurityWarning(reason);
        setTabSwitchCount((c) => c + 1);
        registerStrike(reason);
        report("TAB");
        return false;
      }

      // 9. Block Alt+F4 (Window close attempt)
      if ((isAlt || e.altKey) && (e.key === "F4" || e.code === "F4" || e.keyCode === 115)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("Alt+F4 is strictly prohibited and blocked during the exam!");
        registerStrike("Attempted to close exam window with Alt+F4");
        return false;
      }

      // 10. Block Escape key from cancelling fullscreen
      if (e.key === "Escape" || e.code === "Escape" || e.keyCode === 27) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        triggerSecurityWarning("Escape key is locked and blocked during the exam.");
        registerStrike("Attempted to exit fullscreen with Escape key");
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
        return false;
      }

      // 11. Block Alt key alone or combined with navigation (Alt+Left/Right)
      if (isAlt && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.code === "ArrowLeft" || e.code === "ArrowRight")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      }
      if (isAlt) {
        e.preventDefault();
        e.stopPropagation();
      }

      // 12. Block Windows + Tab (Task View), Windows key alone, and any Meta shortcuts
      if (isMeta) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        awayRef.current = true;
        const reason = isTab
          ? "Windows + Tab (Task View) is strictly prohibited and blocked during the exam!"
          : "Windows / Command key is strictly prohibited and blocked during the exam!";
        triggerSecurityWarning(reason);
        setTabSwitchCount((c) => c + 1);
        registerStrike(reason);
        report("TAB");
        return false;
      }

      // 13. Block browser tab navigation / closing / opening
      if (
        isCtrl &&
        (isTab ||
          e.key === "w" || e.key === "W" ||
          e.key === "t" || e.key === "T" ||
          e.key === "n" || e.key === "N" ||
          e.key === "r" || e.key === "R" ||
          e.key === "q" || e.key === "Q" ||
          e.key === "u" || e.key === "U")
      ) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        return false;
      }

      // 14. Block Developer Tools (F12, Ctrl+Shift+I/J/C)
      if (
        e.key === "F12" ||
        (isCtrl && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j" || e.key === "C" || e.key === "c"))
      ) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsWindowAway(true);
        return false;
      }
    };

    const onKeyUpCapture = (e: KeyboardEvent) => {
      const isAlt = e.altKey || e.key === "Alt" || e.code?.startsWith("Alt");
      const isTab = e.key === "Tab" || e.code === "Tab";
      const isFnKey =
        e.key === "F11" ||
        e.code === "F11" ||
        e.keyCode === 122 ||
        (e.key && /^F([1-9]|1[0-2])$/i.test(e.key)) ||
        (e.code && /^F([1-9]|1[0-2])$/i.test(e.code));
      if ((isAlt && isTab) || (e.altKey && isTab) || isFnKey) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    // Prevent right-click context menu and copy/paste/cut during exam
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const onClipboard = (e: ClipboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "An examination is currently active. Are you sure you want to exit?";
      return e.returnValue;
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", onFocusRegained);
    window.addEventListener("keydown", onKeyDownCapture, { capture: true });
    window.addEventListener("keyup", onKeyUpCapture, { capture: true });
    document.addEventListener("contextmenu", onContextMenu, { capture: true });
    document.addEventListener("copy", onClipboard, { capture: true });
    document.addEventListener("cut", onClipboard, { capture: true });
    document.addEventListener("paste", onClipboard, { capture: true });
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", onFocusRegained);
      window.removeEventListener("keydown", onKeyDownCapture, { capture: true });
      window.removeEventListener("keyup", onKeyUpCapture, { capture: true });
      document.removeEventListener("contextmenu", onContextMenu, { capture: true });
      document.removeEventListener("copy", onClipboard, { capture: true });
      document.removeEventListener("cut", onClipboard, { capture: true });
      document.removeEventListener("paste", onClipboard, { capture: true });
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (alertTimerRef.current) {
        clearTimeout(alertTimerRef.current);
      }
    };
  }, [isExamInProgress, isWaitingInLobby, activeTakingExam, lobbyExamId, takingAnswers]);


  const showPasswordReset = mustResetPassword || Boolean(user?.must_change_password);

  if (!mounted || authLoading || !user || user.role !== "STUDENT" || (loading && !info)) {
    return <SkeletonDashboardPage role="student" />;
  }

  if (showPasswordReset) {
    return (
      <div className="min-h-screen text-text-primary flex items-center justify-center">
        <PasswordChangeModal
          isOpen={true}
          forced={true}
          onClose={() => setMustResetPassword(false)}
        />
      </div>
    );
  }

  const isGuardedActive = isExamInProgress || isWaitingInLobby;

  return (
    <div className={`min-h-screen text-text-primary ${isGuardedActive ? "overflow-hidden" : ""}`}>
      {!isGuardedActive && (
        <Navbar
          onOpenPasswordModal={() => setPasswordModalOpen(true)}
          onOpenCloset={() => setClosetModalOpen(true)}
        />
      )}

      <main
        aria-hidden={isGuardedActive}
        className={`mx-auto max-w-7xl px-3 sm:px-6 py-5 sm:py-8 pb-24 sm:pb-12 space-y-6 ${
          isGuardedActive ? "pointer-events-none select-none opacity-0 hidden" : ""
        }`}
      >
        {/* Compact Student Header (Overview Tab Only) */}
        {activeTab === "dashboard" && (() => {
          const enrolledList =
            info?.enrolled_courses && info.enrolled_courses.length > 0
              ? info.enrolled_courses
              : info?.section_name
              ? [{ section_id: info.section_id || "primary", section_name: info.section_name, subject: "", teacher_name: "" }]
              : [];
          const heroStudentId =
            info?.full_student_id ||
            (info?.student_number ? `02000${String(info.student_number).padStart(6, "0")}` : null);
          const studentFullName = user?.first_name
            ? `${user.first_name} ${user.last_name || ""}`.trim()
            : "Student";

          return (
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-5">
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#111111] dark:text-[#FAFAFA]">
                  Welcome back, {studentFullName}
                </h1>
                <div className="flex items-center gap-2 flex-wrap font-mono text-xs text-neutral-500 tabular-nums">
                  {heroStudentId && (
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof navigator !== "undefined" && navigator.clipboard) {
                          navigator.clipboard.writeText(heroStudentId);
                        }
                        setCopiedHeroId(true);
                        setTimeout(() => setCopiedHeroId(false), 1500);
                      }}
                      className="inline-flex items-center gap-1.5 hover:text-[#111111] dark:hover:text-[#FAFAFA] transition-colors cursor-pointer"
                      title="Click to copy Student ID"
                    >
                      <span>ID: {heroStudentId}</span>
                      {copiedHeroId ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3 opacity-60" />
                      )}
                    </button>
                  )}
                  {heroStudentId && enrolledList.length > 0 && (
                    <span className="text-neutral-300 dark:text-neutral-700">·</span>
                  )}
                  {enrolledList.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 flex-wrap">
                      {enrolledList.map((course) => (
                        <span
                          key={course.section_id || course.section_name}
                          title={course.subject || course.section_name}
                          className="rounded border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-600 dark:text-neutral-300"
                        >
                          {course.section_name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => router.push("/student/reviewer")}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] dark:bg-[#FAFAFA] px-4 py-2 text-xs font-semibold text-white dark:text-[#111111] hover:bg-[#262626] dark:hover:bg-[#E4E4E7] transition-colors cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>Open Reviewer Studio</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </header>
          );
        })()}

        {/* TAB: Dashboard Overview */}
        {activeTab === "dashboard" && (() => {
          const validGradedExams = grades.filter(
            (g) => g.total_score > 0 || Boolean(g.scanned_image_url)
          );
          const averageScoreValue =
            validGradedExams.length > 0
              ? Math.round(
                  validGradedExams.reduce(
                    (sum, g) =>
                      sum + (g.percentage ?? (g.max_score > 0 ? (g.total_score / g.max_score) * 100 : 0)),
                    0
                  ) / validGradedExams.length
                )
              : info?.average_percentage != null && info.average_percentage > 0
              ? Math.round(info.average_percentage)
              : null;
          const averageScoreDisplay = averageScoreValue !== null ? `${averageScoreValue}%` : "—";

          return (
          <div className="space-y-6">
            {/* KPI Strip (Architectural Grid) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => handleTabSelect("available")}
                className="p-4 sm:p-5 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#18181B] transition-colors cursor-pointer space-y-2"
              >
                <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-neutral-500">
                  Available Exams
                </span>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#111111] dark:text-[#FAFAFA]">
                    {availableExams.length}
                  </span>
                  <span className="text-xs font-medium text-neutral-500 inline-flex items-center gap-1 whitespace-nowrap">
                    Take now <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTabSelect("grades")}
                className="p-4 sm:p-5 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#18181B] transition-colors cursor-pointer space-y-2"
              >
                <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-neutral-500">
                  Average Score
                </span>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#111111] dark:text-[#FAFAFA]">
                    {averageScoreDisplay}
                  </span>
                  <span className="text-xs font-medium text-neutral-500 inline-flex items-center gap-1 whitespace-nowrap">
                    Grades <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTabSelect("grades")}
                className="p-4 sm:p-5 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#18181B] transition-colors cursor-pointer space-y-2"
              >
                <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-neutral-500">
                  Graded Exams
                </span>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#111111] dark:text-[#FAFAFA]">
                    {grades.length}
                  </span>
                  <span className="text-xs font-medium text-neutral-500 inline-flex items-center gap-1 whitespace-nowrap">
                    History <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTabSelect("friends")}
                className="p-4 sm:p-5 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#18181B] transition-colors cursor-pointer space-y-2"
              >
                <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-neutral-500">
                  Study Circle
                </span>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#111111] dark:text-[#FAFAFA]">
                    {friendCount}
                  </span>
                  <span className="text-xs font-medium text-neutral-500 inline-flex items-center gap-1 whitespace-nowrap">
                    Circle <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </button>
            </div>

            {/* Section 1: Available Exams Quick Overview */}
            {!loading && availableExams.length === 0 ? (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <PenTool className="h-4 w-4 text-neutral-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111] dark:text-[#FAFAFA]">
                      No Online Exams Currently Open
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate">
                      Questionnaires opened by your instructors for your section will appear here immediately.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleTabSelect("available")}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-[#FAFAFA] transition-colors shrink-0 self-end sm:self-auto cursor-pointer font-mono tabular-nums"
                >
                  <span>View All (0)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#111111] dark:text-[#FAFAFA] flex items-center gap-2">
                      <PenTool className="h-4 w-4 text-neutral-500" />
                      Available Online Exams
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Live exams ready for your section. Take them on desktop with instant automatic grading.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabSelect("available")}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-[#FAFAFA] transition-colors shrink-0 cursor-pointer font-mono tabular-nums"
                  >
                    <span>View All ({availableExams.length})</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {loading ? (
                  <SkeletonStudentExamGrid count={2} />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {availableExams.slice(0, 2).map((exam) => (
                      <div
                        key={exam.id}
                        className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#18181B] p-4 flex flex-col justify-between space-y-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            {exam.section_name ? (
                              <span className="rounded border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-500 truncate max-w-[65%]">
                                {exam.section_name}{exam.subject ? ` · ${exam.subject}` : ""}
                              </span>
                            ) : <span />}
                            <span className="text-[11px] font-mono tabular-nums text-neutral-500 shrink-0">
                              {exam.total_questions} Questions
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-[#111111] dark:text-[#FAFAFA] leading-snug">
                            {exam.title}
                          </h3>
                          <p className="text-xs text-neutral-500 mt-1">
                            Teacher: <span className="font-medium text-[#111111] dark:text-[#FAFAFA]">{exam.teacher_name || "Instructor"}</span>
                          </p>
                        </div>

                        <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
                          <span className="text-[11px] text-neutral-500 font-mono">
                            {exam.has_submitted ? "Completed" : "Open for your section"}
                          </span>
                          {exam.has_submitted ? (
                            <button
                              type="button"
                              onClick={() => handleTabSelect("grades")}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-[#111111] dark:text-[#FAFAFA] text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                            >
                              <Award className="h-3.5 w-3.5 text-neutral-500" />
                              <span>View Score</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenTakeExam(exam.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#111111] dark:bg-[#FAFAFA] text-white dark:text-[#111111] text-xs font-semibold hover:bg-[#262626] dark:hover:bg-[#E4E4E7] transition-colors cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>Take Exam</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Section 2: Recent Graded Exam Results */}
            <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#111111] dark:text-[#FAFAFA] flex items-center gap-2">
                    <Award className="h-4 w-4 text-neutral-500" />
                    Recent Graded Results
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Bubble sheet and online exam evaluations with verified scoring.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleTabSelect("grades")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-[#FAFAFA] transition-colors shrink-0 cursor-pointer whitespace-nowrap font-mono tabular-nums"
                >
                  <span>{`View All (${grades.length})`}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>

              {loading ? (
                <SkeletonGradeCards count={2} />
              ) : grades.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-neutral-300 dark:border-neutral-700 rounded-lg p-4 space-y-1">
                  <p className="text-xs font-semibold text-[#111111] dark:text-[#FAFAFA]">No Graded Submissions Yet</p>
                  <p className="text-[11px] text-neutral-500">
                    Once your exam results or paper bubble sheets are graded by your instructor, your scores will appear here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {grades.slice(0, 2).map((grade, gIdx) => {
                    const pct = grade.percentage ?? (grade.max_score > 0 ? (grade.total_score / grade.max_score) * 100 : 0);
                    const roundedPct = Math.round(pct);
                    const isPassed = pct >= 75;
                    const isZeroOrPending = grade.total_score === 0 || roundedPct === 0;
                    const hasMissedItems = !isZeroOrPending && grade.total_score < grade.max_score;

                    return (
                      <div
                        key={grade.exam_id || gIdx}
                        className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#18181B] p-4 flex flex-col justify-between space-y-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="inline-flex items-center gap-1.5 rounded border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
                              <span
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                  isPassed ? "bg-emerald-500" : isZeroOrPending ? "bg-neutral-400" : "bg-rose-500"
                                }`}
                              />
                              {isPassed ? "Passed" : isZeroOrPending ? "No Score / Pending" : "Needs Improvement"}
                            </span>

                            <div className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#111111] dark:text-[#FAFAFA] shrink-0">
                              {isZeroOrPending ? (
                                <span className="text-neutral-500">— / {grade.max_score}</span>
                              ) : (
                                <>
                                  <AntiTamperScore
                                    score={grade.total_score}
                                    maxScore={grade.max_score}
                                    variant="inline"
                                    studentId={user?.id || info?.full_student_id}
                                    examId={grade.exam_id}
                                  />
                                  <span className="text-neutral-400">·</span>
                                  <span className="text-neutral-500">{roundedPct}%</span>
                                </>
                              )}
                            </div>
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-[#111111] dark:text-[#FAFAFA] leading-snug">
                            {grade.exam_title}
                          </h3>
                          {grade.section_name && (
                            <p className="font-mono text-[11px] text-neutral-500 mt-1">
                              {grade.section_name}{grade.subject ? ` · ${grade.subject}` : ""}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleTabSelect("grades")}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-xs font-medium text-[#111111] dark:text-[#FAFAFA] hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-neutral-500" />
                            <span>View Breakdown</span>
                          </button>
                          {hasMissedItems && (
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/student/reviewer${grade.exam_title ? `?topic=${encodeURIComponent(grade.exam_title)}` : ""}`
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-xs font-medium text-[#111111] dark:text-[#FAFAFA] hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                            >
                              <BookOpen className="h-3.5 w-3.5 text-neutral-500" />
                              <span>Practice Missed Items</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Section 3: Dual Spotlight Hub (Reviewer & Study Circle) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Reviewer Spotlight Card */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#18181B] text-neutral-500">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      Study Engine
                    </span>
                    <h3 className="font-display text-base font-bold text-[#111111] dark:text-[#FAFAFA] mt-0.5">
                      Flashcards &amp; Practice Reviewer
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    Upload your course handouts or PDF notes to generate pointers, key terms, flashcards, and practice quiz decks.
                  </p>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={() => router.push("/student/reviewer")}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3.5 rounded-md bg-[#111111] dark:bg-[#FAFAFA] text-white dark:text-[#111111] hover:bg-[#262626] dark:hover:bg-[#E4E4E7] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0" />
                    <span>Open Reviewer Studio</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/student/reviewer?upload=true")}
                    className="inline-flex items-center justify-center gap-2 py-2 px-3.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] hover:bg-neutral-100 dark:hover:bg-neutral-900 text-[#111111] dark:text-[#FAFAFA] text-xs font-medium transition-colors cursor-pointer shrink-0"
                  >
                    <Upload className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
                    <span>Upload Handout</span>
                  </button>
                </div>
              </div>

              {/* Study Circle Spotlight Card */}
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#18181B] text-neutral-500">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      Classmate Circle
                    </span>
                    <h3 className="font-display text-base font-bold text-[#111111] dark:text-[#FAFAFA] mt-0.5">
                      Friends &amp; Study Circle
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    Add classmates by student number, share reviewer decks, and study together for upcoming exams.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleTabSelect("friends")}
                    className="inline-flex items-center justify-center gap-2 w-full py-2 px-3.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] hover:bg-neutral-100 dark:hover:bg-neutral-900 text-[#111111] dark:text-[#FAFAFA] text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5 text-neutral-500" />
                    <span>View Study Circle</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
          );
        })()}

        {/* TAB 0: Available Online Exams */}
        {activeTab === "available" && (
          <div className="glass-card rounded-lg p-5 sm:p-7 border border-border-default shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
              <div>
                <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
                  <PenTool className="h-5 w-5 text-steel-light" />
                  Available Online Exams
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Published questionnaires with multiple-choice questions released by your teachers. Take them online and receive immediate grading.
                </p>
              </div>

              <div className="flex items-center gap-2 bg-surface-base border border-border-default px-3 py-1.5 rounded-xl text-[11px] text-text-secondary self-start sm:self-auto">
                <Globe className="h-3.5 w-3.5 text-sage" />
                <span>Live Student Questionnaire System</span>
              </div>
            </div>

            {loading ? (
              <SkeletonStudentExamGrid count={4} />
            ) : availableExams.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-lg bg-surface-subtle border border-border-default text-text-faint">
                  <BookOpen className="h-8 w-8" />
                </div>
                <h3 className="text-base font-bold text-text-primary">No Online Exams Released Yet</h3>
                <p className="text-xs text-text-muted max-w-md mx-auto">
                  When your teachers publish question prompts and multiple-choice choices, they will appear here ready for you to answer.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {paginatedAvailableExams.map((exam) => (
                  <div
                    key={exam.id}
                    className="glass-card glass-card-hover rounded-lg p-4 sm:p-5 border border-border-default flex flex-col justify-between space-y-4 hover:border-steel/40 transition-all shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        {exam.section_name ? (
                          <span className="rounded border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#18181B] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-500 truncate">
                            {exam.section_name}{exam.subject ? ` · ${exam.subject}` : ""}
                          </span>
                        ) : <span />}
                        {exam.has_submitted ? (
                          exam.is_grades_released && exam.percentage !== null ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sage-ghost px-2.5 py-0.5 text-[10px] font-bold text-sage border border-sage-border">
                              <CheckCircle2 className="h-3 w-3" />
                              Graded ({exam.percentage}%)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-500 border border-amber-500/20">
                              <Lock className="h-3 w-3" />
                              Submitted • Pending Grade Release
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-tan-ghost px-2.5 py-0.5 text-[10px] font-bold text-tan border border-tan-border">
                            <FileCheck className="h-3 w-3" />
                            Online Exam Active
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-text-primary">{exam.title}</h3>
                      <p className="text-xs text-text-muted mt-0.5">
                        Teacher: <span className="font-semibold text-text-secondary">{exam.teacher_name || "Instructor"}</span>
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-text-muted">
                        <span className="font-semibold text-text-secondary">{exam.total_questions} Questions</span>
                        <span>•</span>
                        <span className="text-steel font-medium font-mono">{exam.question_count} Prompts</span>
                        {exam.has_submitted && exam.is_grades_released && exam.percentage !== null && (
                          <>
                            <span>•</span>
                            <div className="inline-flex items-center gap-1">
                              <span className="text-[11px] font-bold text-sage">Score:</span>
                              <AntiTamperScore
                                score={exam.total_score ?? 0}
                                maxScore={exam.max_score ?? 0}
                                percentage={exam.percentage}
                                variant="inline"
                                color="sage"
                                studentId={user?.id || info?.full_student_id}
                                examId={exam.id}
                              />
                            </div>
                          </>
                        )}
                      </div>

                      {/* Online Quiz Configuration Badges */}
                      {(exam.has_time_limit || exam.shuffle_questions || exam.shuffle_options) && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          {exam.has_time_limit && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-steel/15 px-2 py-0.5 text-[10px] font-bold text-steel-light border border-steel/30">
                              <Timer className="h-3 w-3" />
                              {exam.time_limit_minutes || 60}m Timer
                            </span>
                          )}
                          {exam.shuffle_questions && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-tan-ghost px-2 py-0.5 text-[10px] font-bold text-tan border border-tan-border">
                              <Shuffle className="h-3 w-3" />
                              Rumbled Questions
                            </span>
                          )}
                          {exam.shuffle_options && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sage-ghost px-2 py-0.5 text-[10px] font-bold text-sage border border-sage-border">
                              <Shuffle className="h-3 w-3" />
                              Scrambled Keys
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-border-default/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      <span className="text-[11px] text-text-muted">
                        {exam.has_submitted
                          ? exam.is_grades_released
                            ? "Grades & reviewer released"
                            : "Submitted. Scores released by teacher later."
                          : "Desktop full-screen proctored questionnaire"}
                      </span>

                      {exam.has_submitted ? (
                        exam.is_grades_released && exam.percentage !== null ? (
                          <button
                            type="button"
                            onClick={() => {
                              handleTabSelect("grades");
                              const gIdx = grades.findIndex((g) => g.exam_id === exam.id);
                              if (gIdx !== -1) setExpandedExamIndex(gIdx);
                            }}
                            className="flex items-center justify-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold text-text-primary hover:bg-surface-muted transition-colors cursor-pointer w-full sm:w-auto"
                          >
                            <Eye className="h-3.5 w-3.5 text-steel-light" />
                            View Grade & Reviewer
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-500 py-1">
                            <Lock className="h-3.5 w-3.5" />
                            <span>Awaiting Teacher Grade Release</span>
                          </div>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenTakeExam(exam.id)}
                          disabled={loadingTakingExam}
                          className="flex items-center justify-center gap-1.5 rounded-xl gradient-bg-primary px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-steel/20 hover:opacity-95 transition-all cursor-pointer w-full sm:w-auto"
                        >
                          {loadingTakingExam ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <PenTool className="h-3.5 w-3.5" />
                          )}
                          Enter Exam Lobby
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                </div>
                <Pagination
                  currentPage={examsPage}
                  totalPages={Math.ceil(availableExams.length / examsPageSize)}
                  totalItems={availableExams.length}
                  pageSize={examsPageSize}
                  onPageChange={setExamsPage}
                  onPageSizeChange={setExamsPageSize}
                  pageSizeOptions={[6, 12]}
                  itemLabel="online exams"
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 1: My Graded Exams */}
        {activeTab === "grades" && (
          <div className="glass-card rounded-lg p-4 sm:p-6 border border-border-default">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-text-primary">
                  My Exam Grades & Answer Key Reviewers
                </h2>
                <p className="text-xs text-text-muted">
                  Only exams marked Public by your teacher are displayed here.
                </p>
              </div>

              {/* Privacy Notice Banner */}
              <div className="flex items-center gap-2 bg-surface-base border border-border-default px-3 py-1.5 rounded-xl text-[11px] text-text-secondary self-start sm:self-auto">
                <Lock className="h-3.5 w-3.5 text-tan" />
                <span>Strictly Private: Only you can view your score and answers</span>
              </div>
            </div>

            {loading ? (
              <SkeletonGradeCards count={3} />
            ) : grades.length === 0 ? (
              <div className="py-12 text-center text-text-faint text-sm">
                No public exam grades available yet. When your teacher makes an exam public, your personal score, answers, and the reviewer key will appear here.
              </div>
            ) : (
              <div className="space-y-4">
                {paginatedGrades.map((grade, idx) => {
                  const globalIdx = (gradesPage - 1) * gradesPageSize + idx;
                  const isExpanded = expandedExamIndex === idx;
                  const keyMap: Record<number, string> = {};
                  grade.answer_keys.forEach((k) => {
                    keyMap[k.question_number] = k.correct_option;
                  });

                  const questionMap: Record<number, QuestionItem> = {};
                  if (grade.questions) {
                    grade.questions.forEach((q) => {
                      questionMap[q.question_number] = q;
                    });
                  }

                  const answerByQNum: Record<number, (typeof grade.answers)[number]> = {};
                  grade.answers.forEach((a) => {
                    answerByQNum[a.question_number] = a;
                  });

                  const allQNums = new Set<number>();
                  grade.questions?.forEach((q) => allQNums.add(q.question_number));
                  grade.answer_keys.forEach((k) => allQNums.add(k.question_number));
                  grade.answers.forEach((a) => allQNums.add(a.question_number));
                  if (grade.max_score && allQNums.size < grade.max_score) {
                    for (let qn = 1; qn <= grade.max_score; qn++) {
                      allQNums.add(qn);
                    }
                  }

                  const completeAnswers = Array.from(allQNums)
                    .sort((a, b) => a - b)
                    .map(
                      (qNum) =>
                        answerByQNum[qNum] || {
                          id: `unanswered-${grade.exam_id}-${qNum}`,
                          question_number: qNum,
                          shaded_option: null,
                          is_correct: false,
                        }
                    );

                  const correctCount = completeAnswers.filter((a) => a.is_correct).length;
                  const unansweredCount = completeAnswers.filter(
                    (a) => !a.is_correct && !a.shaded_option
                  ).length;
                  const wrongCount = completeAnswers.length - correctCount - unansweredCount;

                  const hasQuestions = grade.questions && grade.questions.some((q) => q.question_text?.trim());
                  const currentMode = feedbackViewMode[idx] || (hasQuestions ? "reviewer" : "grid");

                  return (
                    <div
                      key={idx}
                      className="rounded-lg border border-border-default bg-surface-base/80 p-4 sm:p-5 transition-all"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base sm:text-lg font-bold text-text-primary">
                              {grade.exam_title}
                            </h3>
                            {grade.section_name && (
                              <span className="rounded border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                                {grade.section_name}{grade.subject ? ` · ${grade.subject}` : ""}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-text-muted mt-0.5">
                            Scanned on {new Date(grade.scanned_at).toLocaleDateString()}
                          </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 pt-2.5 sm:pt-0 border-t sm:border-0 border-border-default/40">
                          <div className="text-left sm:text-right flex flex-col items-start sm:items-end">
                            <AntiTamperScore
                              score={grade.total_score}
                              maxScore={grade.max_score}
                              percentage={grade.percentage}
                              variant="card"
                              color="default"
                              showVerificationSeal={true}
                              studentId={user?.id || info?.full_student_id}
                              examId={grade.exam_id}
                            />
                          </div>

                          {grade.release_mode === "SCORES_ONLY" ? (
                            <span className="flex items-center gap-1.5 rounded-xl bg-surface-overlay border border-border-default px-3 py-2 text-[11px] font-semibold text-text-muted">
                              <Lock className="h-3.5 w-3.5 text-tan" />
                              Score only • Answer key not released
                            </span>
                          ) : (
                          <button
                            onClick={() => setExpandedExamIndex(isExpanded ? null : idx)}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-surface-overlay border border-border-emphasis px-3.5 py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-subtle transition-colors cursor-pointer"
                          >
                            <Eye className="h-4 w-4 text-tan" />
                            {isExpanded ? "Hide Reviewer" : "View Answers"}
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                          )}
                        </div>
                      </div>

                      {/* Detailed Feedback & Reviewer Expansion */}
                      {isExpanded && grade.release_mode !== "SCORES_ONLY" && (
                        <div className="mt-6 pt-5 border-t border-border-default space-y-5">
                          {/* Top Controls: View Mode Segmented Bar & Sheet Link */}
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div className="flex items-center bg-surface-overlay border border-border-default p-1 rounded-xl w-full sm:w-auto">
                              <button
                                onClick={() => setFeedbackViewMode({ ...feedbackViewMode, [idx]: "reviewer" })}
                                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                  currentMode === "reviewer"
                                    ? "bg-[#111111] text-white dark:bg-[#FAFAFA] dark:text-[#111111] shadow-xs"
                                    : "text-text-muted hover:text-text-primary"
                                }`}
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                Study Reviewer Mode
                              </button>
                              <button
                                onClick={() => setFeedbackViewMode({ ...feedbackViewMode, [idx]: "grid" })}
                                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                  currentMode === "grid"
                                    ? "bg-[#111111] text-white dark:bg-[#FAFAFA] dark:text-[#111111] shadow-xs"
                                    : "text-text-muted hover:text-text-primary"
                                }`}
                              >
                                <FileText className="h-3.5 w-3.5" />
                                OMR Bubble Grid
                              </button>
                            </div>

                            {/* Google Drive Embedded Image Link */}
                            {grade.scanned_image_url && (
                              <a
                                href={grade.scanned_image_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 rounded-xl bg-surface-overlay border border-border-default px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-subtle hover:text-text-primary transition-colors"
                              >
                                <ExternalLink className="h-3.5 w-3.5 text-tan" />
                                View Original Scanned Paper Sheet
                              </a>
                            )}
                          </div>

                          {/* Confidentiality Reminder Banner */}
                          <div className="rounded-xl bg-surface-overlay p-3 border border-border-default flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 text-text-secondary">
                              <Lock className="h-4 w-4 text-sage shrink-0" />
                              <span className="inline-flex items-center flex-wrap gap-1">
                                <strong>Confidential Review:</strong> Showing your verified score (
                                <AntiTamperScore
                                  score={grade.total_score}
                                  maxScore={grade.max_score}
                                  variant="inline"
                                  color="tan"
                                  className="align-middle inline-block mx-0.5"
                                  studentId={user?.id || info?.full_student_id}
                                  examId={grade.exam_id}
                                />
                                ), your shaded choices, and the teacher&apos;s correct answer keys.
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-text-muted shrink-0">
                              {correctCount} Correct • {wrongCount} Incorrect
                              {unansweredCount > 0 ? ` • ${unansweredCount} Unanswered` : ""}
                            </span>
                          </div>

                          {/* MODE 1: STUDY REVIEWER MODE */}
                          {currentMode === "reviewer" && (
                            <div className="space-y-4">
                              {completeAnswers.map((ans) => {
                                const qObj = questionMap[ans.question_number];
                                const correctOpt = keyMap[ans.question_number];
                                const promptText = qObj?.question_text?.trim() || `Question #${ans.question_number}`;
                                const isUnanswered = !ans.is_correct && !ans.shaded_option;

                                return (
                                  <div
                                    key={ans.question_number}
                                    className={`rounded-lg p-4 border transition-all ${
                                      ans.is_correct
                                        ? "bg-surface-overlay border-border-default"
                                        : isUnanswered
                                        ? "bg-tan-ghost/10 border-tan-border/50"
                                        : "bg-burgundy-ghost/20 border-burgundy-border/50"
                                    }`}
                                  >
                                    {/* Question Header & Status */}
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-xs font-bold text-text-muted">
                                          Q{ans.question_number}.
                                        </span>
                                        <h4 className="text-sm font-semibold text-text-primary">
                                          {promptText}
                                        </h4>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        {ans.is_correct ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-sage-ghost border border-sage-border px-2.5 py-0.5 text-[11px] font-bold text-sage">
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Correct (+1)
                                          </span>
                                        ) : isUnanswered ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-tan-ghost border border-tan-border px-2.5 py-0.5 text-[11px] font-bold text-tan">
                                            <Clock className="h-3.5 w-3.5" />
                                            Unanswered (0)
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-burgundy-ghost border border-burgundy-border px-2.5 py-0.5 text-[11px] font-bold text-burgundy-light">
                                            <XCircle className="h-3.5 w-3.5" />
                                            Incorrect (0)
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Choices A - D */}
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 mt-3">
                                      {(["A", "B", "C", "D"] as const).map((opt) => {
                                        const optText = qObj ? (qObj[`option_${opt.toLowerCase()}` as keyof QuestionItem] as string) : "";
                                        const isCorrect = correctOpt === opt;
                                        const isShadedByStudent = ans.shaded_option === opt;

                                        let cardStyle = "bg-surface-base border-border-default text-text-secondary";
                                        if (isCorrect) {
                                          cardStyle = "bg-sage-ghost/50 border-sage-border text-text-primary font-semibold";
                                        } else if (isShadedByStudent && !isCorrect) {
                                          cardStyle = "bg-burgundy-ghost border-burgundy-border text-text-primary";
                                        }

                                        return (
                                          <div
                                            key={opt}
                                            className={`flex items-center justify-between rounded-xl border p-2.5 text-xs transition-all ${cardStyle}`}
                                          >
                                            <div className="flex items-center gap-2">
                                              <span
                                                className={`flex h-5 w-5 items-center justify-center rounded-md font-mono text-[10px] font-bold ${
                                                  isCorrect
                                                    ? "bg-sage text-white"
                                                    : isShadedByStudent
                                                    ? "bg-burgundy text-white"
                                                    : "bg-surface-muted text-text-muted"
                                                }`}
                                              >
                                                {opt}
                                              </span>
                                              <span>{optText || `Option ${opt}`}</span>
                                            </div>

                                            <div className="flex items-center gap-1 text-[10px]">
                                              {isShadedByStudent && (
                                                <span className={`px-2 py-0.5 rounded-md font-bold ${
                                                  isCorrect
                                                    ? "bg-sage-ghost text-sage"
                                                    : "bg-burgundy-ghost text-burgundy-light"
                                                }`}>
                                                  Your Shaded Choice
                                                </span>
                                              )}
                                              {isCorrect && (
                                                <span className="px-2 py-0.5 rounded-md font-bold bg-sage-ghost text-sage">
                                                  <CheckCircle2 className="inline h-3 w-3 mr-1" />
                                                  Correct Answer
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>

                                    {/* Explanation note if provided */}
                                    {qObj?.explanation && (
                                      <div className="mt-3 flex items-start gap-2 rounded-xl bg-tan-ghost border border-tan-border p-3 text-xs text-tan-light">
                                        <Lightbulb className="h-4 w-4 shrink-0 mt-0.5 text-tan" />
                                        <div>
                                          <strong className="font-semibold">Reviewer Explanation: </strong>
                                          <span>{qObj.explanation}</span>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* MODE 2: OMR SHEET BUBBLE GRID */}
                          {currentMode === "grid" && (
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 font-mono text-xs">
                              {completeAnswers.map((ans) => {
                                const correctOpt = keyMap[ans.question_number];
                                return (
                                  <div
                                    key={ans.question_number}
                                    className={`rounded-xl p-2.5 border ${
                                      ans.is_correct
                                        ? "bg-sage-ghost border-sage-border text-text-primary"
                                        : "bg-burgundy-ghost border-burgundy-border text-text-primary"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-text-muted">Q{ans.question_number}</span>
                                      {ans.is_correct ? (
                                        <CheckCircle2 className="h-4 w-4 text-sage" />
                                      ) : (
                                        <XCircle className="h-4 w-4 text-burgundy-light" />
                                      )}
                                    </div>
                                    <div className="mt-1 text-[11px]">
                                      <p className="text-text-secondary">
                                        Your Shaded:{" "}
                                        <span
                                          className={
                                            ans.shaded_option ? "font-bold text-tan" : "text-cream"
                                          }
                                        >
                                          {ans.shaded_option || "BLANK"}
                                        </span>
                                      </p>
                                      {!ans.is_correct && (
                                        <p className="text-sage font-semibold">
                                          Correct: {correctOpt || "N/A"}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                <Pagination
                  currentPage={gradesPage}
                  totalPages={Math.ceil(grades.length / gradesPageSize)}
                  totalItems={grades.length}
                  pageSize={gradesPageSize}
                  onPageChange={setGradesPage}
                  onPageSizeChange={setGradesPageSize}
                  pageSizeOptions={[8, 16]}
                  itemLabel="graded exams"
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Study Reviewers (AI Handout Generator + Public Exams) */}
        {activeTab === "reviewers" && (
          <div className="space-y-6">
            {/* Section Sub-switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card rounded-lg p-4 border border-border-default">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-steel/15 text-steel-light border border-steel/30">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-text-primary">
                    Study Reviewers & Flashcard Engine
                  </h2>
                  <p className="text-xs text-text-muted">
                    Generate pointers, 3D flip flashcards & card quizzes from your STI handouts or explore teacher public reviewers.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-1.5 p-1 bg-surface-subtle border border-border-default rounded-xl w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setReviewerSectionMode("ai_handout")}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer min-h-10 ${
                    reviewerSectionMode === "ai_handout"
                      ? "bg-[#111111] text-white dark:bg-[#FAFAFA] dark:text-[#111111] shadow-sm shadow-steel/20"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 text-steel-light shrink-0" />
                  <span className="truncate">AI Handout</span>
                  <span className="text-[10px] bg-white/20 text-white px-1.5 py-0.2 rounded font-mono shrink-0">NEW</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReviewerSectionMode("public_exams")}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer min-h-10 ${
                    reviewerSectionMode === "public_exams"
                      ? "bg-[#111111] text-white dark:bg-[#FAFAFA] dark:text-[#111111] shadow-sm shadow-steel/20"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Teacher Decks</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono shrink-0 ${
                    reviewerSectionMode === "public_exams" ? "bg-white/20 text-white" : "bg-surface-muted text-text-muted"
                  }`}>
                    {publicReviewers.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Sub-view: AI Handout Reviewer */}
            {reviewerSectionMode === "ai_handout" && (
              <StudentHandoutReviewer />
            )}

            {/* Sub-view: Teacher Public Questionnaires */}
            {reviewerSectionMode === "public_exams" && (
              <div className="glass-card rounded-lg p-4 sm:p-6 border border-border-default">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-tan" />
                      Teacher Public Questionnaires
                    </h2>
                    <p className="text-xs text-text-muted">
                      Browse public questionnaires and official answer keys published by your teachers.
                    </p>
                  </div>
                </div>

            {loadingReviewers ? (
              <SkeletonReviewerList count={3} />
            ) : publicReviewers.length === 0 ? (
              <div className="py-12 text-center text-text-faint text-sm">
                No public reviewers available right now. When teachers make exams public, they will be listed here.
              </div>
            ) : (
              <div className="space-y-4">
                {paginatedPublicReviewers.map((rev, revIdx) => {
                  const isExpanded = expandedReviewerIndex === (reviewersPage - 1) * reviewersPageSize + revIdx;
                  const keyMap: Record<number, string> = {};
                  rev.answer_keys.forEach((k) => {
                    keyMap[k.question_number] = k.correct_option;
                  });

                  return (
                    <div
                      key={rev.id}
                      className="rounded-lg border border-border-default bg-surface-base/80 p-4 sm:p-5 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <span className="rounded-full bg-tan-ghost px-2.5 py-0.5 text-[10px] font-bold text-tan border border-tan-border">
                            Public Reviewer
                          </span>
                          <h3 className="text-base sm:text-lg font-bold text-text-primary mt-1.5">
                            {rev.title}
                          </h3>
                          <div className="flex items-center gap-3 text-xs text-text-muted mt-1">
                            <span>{rev.total_questions} Questions</span>
                            <span>•</span>
                            <span>{rev.questions.filter((q) => q.question_text?.trim()).length} Prompts Configured</span>
                          </div>
                        </div>

                        <button
                          onClick={() => setExpandedReviewerIndex(isExpanded ? null : revIdx)}
                          className="flex items-center justify-center gap-1.5 rounded-xl gradient-bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-steel/20 w-full sm:w-auto cursor-pointer"
                        >
                          <BookOpen className="h-4 w-4" />
                          {isExpanded ? "Hide Reviewer" : "Open Study Reviewer"}
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                      </div>

                      {/* Expanded Public Reviewer Content */}
                      {isExpanded && (
                        <div className="mt-6 pt-5 border-t border-border-default space-y-4">
                          {rev.questions.map((q) => {
                            const correctKey = keyMap[q.question_number] || "A";

                            return (
                              <div
                                key={q.question_number}
                                className="rounded-lg p-4 border border-border-default bg-surface-overlay space-y-3"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-text-muted">
                                      Q{q.question_number}.
                                    </span>
                                    <h4 className="text-sm font-semibold text-text-primary">
                                      {q.question_text || `Question #${q.question_number}`}
                                    </h4>
                                  </div>

                                  <span className="rounded-full bg-sage-ghost border border-sage-border px-2.5 py-0.5 text-[11px] font-bold text-sage">
                                    Answer Key: {correctKey}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {(["A", "B", "C", "D"] as const).map((opt) => {
                                    const optText = q[`option_${opt.toLowerCase()}` as keyof QuestionItem] as string;
                                    const isCorrect = correctKey === opt;

                                    return (
                                      <div
                                        key={opt}
                                        className={`flex items-center justify-between rounded-xl border p-2.5 text-xs ${
                                          isCorrect
                                            ? "bg-sage-ghost border-sage-border text-text-primary font-semibold"
                                            : "bg-surface-base border-border-default text-text-secondary"
                                        }`}
                                      >
                                        <div className="flex items-center gap-2">
                                          <span
                                            className={`flex h-5 w-5 items-center justify-center rounded-md font-mono text-[10px] font-bold ${
                                              isCorrect
                                                ? "bg-sage text-white"
                                                : "bg-surface-muted text-text-muted"
                                            }`}
                                          >
                                            {opt}
                                          </span>
                                          <span>{optText || `Option ${opt}`}</span>
                                        </div>

                                        {isCorrect && (
                                          <span className="text-[10px] text-sage font-bold">
                                            <CheckCircle2 className="inline h-3 w-3 mr-1" />
                                            Correct Key
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>

                                {q.explanation && (
                                  <div className="flex items-start gap-2 rounded-xl bg-tan-ghost border border-tan-border p-3 text-xs text-tan-light">
                                    <Lightbulb className="h-4 w-4 shrink-0 mt-0.5 text-tan" />
                                    <div>
                                      <strong className="font-semibold">Reviewer Explanation: </strong>
                                      <span>{q.explanation}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    )}

        {/* TAB 3: Friends & Study Circle */}
        {activeTab === "friends" && (
          <StudentFriendsCircle />
        )}
      </main>

      <PasswordChangeModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        onOpenCloset={() => setClosetModalOpen(true)}
      />

      {/* 1. Modal: Mobile Phone Blocked Gate */}
      {mobileBlockedOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-lg border border-border-default bg-surface-overlay p-6 shadow-lg text-center space-y-4 animate-in fade-in zoom-in-95">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-steel-ghost text-steel border border-steel-border">
              <Lock className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-text-primary">
              Desktop Examination Only
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              Per academic regulations, online long quizzes must be completed on a <strong>desktop or laptop computer</strong> in full-screen mode. Mobile phones and small touchscreens are not permitted for this assessment.
            </p>
            <p className="text-[11px] text-text-muted">
              Please log in to your student account using a desktop web browser (Chrome, Edge, or Safari) to take this exam.
            </p>
            <button
              type="button"
              onClick={() => setMobileBlockedOpen(false)}
              className="w-full rounded-xl gradient-bg-primary text-white font-bold py-2.5 text-xs shadow-md cursor-pointer hover:opacity-95"
            >
              Understood
            </button>
          </div>
        </div>
      )}

      {/* 2. Modal: Exam Lobby (Desktop Fullscreen & Anti-Cheat Preparation) */}
      {examLobbyOpen && lobbyExamInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base dark:bg-black p-4 select-none overflow-hidden">
          <div className="w-full max-w-xl rounded-lg border border-border-default bg-surface-overlay p-6 sm:p-8 shadow-lg space-y-5 animate-in fade-in zoom-in-95">
            {!isWaitingInLobby ? (
              /* Step 1: Pre-Lobby Honor Code & Fullscreen Entry */
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded-full bg-steel/15 px-2.5 py-0.5 text-[10px] font-bold text-steel-light border border-steel/30">
                      Examination Lobby
                    </span>
                    <h2 className="text-xl font-bold text-text-primary mt-1">
                      {lobbyExamInfo.title}
                    </h2>
                    <p className="text-xs text-text-muted mt-0.5">
                      Instructor: {lobbyExamInfo.teacher_name} • {lobbyExamInfo.total_questions} Questions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveLobby}
                    className="rounded-xl bg-surface-subtle p-2 text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Honor Code & Security Protocols */}
                <div className="rounded-lg bg-surface-base border border-border-default p-4 space-y-3 text-xs">
                  <h4 className="font-bold text-text-primary flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-tan" />
                    Examination Protocols & Integrity Guidelines
                  </h4>
                  <ul className="space-y-2.5 text-text-secondary text-[11px] leading-relaxed">
                    <li className="flex items-start gap-2">
                      <span className="text-steel font-bold shrink-0">1.</span>
                      <span><strong>Class Simultaneous Start:</strong> Clicking below enters the live lobby in full screen. You will wait until your instructor releases the exam for the entire class.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-steel font-bold shrink-0">2.</span>
                      <span><strong>Full Screen Mode Required:</strong> You must remain in full screen. Leaving full-screen mode is recorded as a violation.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-steel font-bold shrink-0">3.</span>
                      <span><strong>Alt-Tab & Window Switch Forbidden:</strong> Leaving the exam window or switching tabs is strictly forbidden (3 strikes auto-submits).</span>
                    </li>
                  </ul>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleLeaveLobby}
                    className="flex-1 rounded-xl border border-border-emphasis bg-surface-subtle py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
                  >
                    Cancel & Return
                  </button>
                  <button
                    type="button"
                    onClick={handleJoinLobbyFullscreen}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl gradient-bg-primary py-2.5 text-xs font-bold text-white shadow-lg shadow-steel/20 hover:opacity-95 cursor-pointer"
                  >
                    <Maximize className="h-4 w-4" />
                    Enter Fullscreen & Join Lobby
                  </button>
                </div>
              </>
            ) : (
              /* Step 2: Active Fullscreen Waiting Lobby */
              <div className="text-center py-4 space-y-6">
                {/* Pulsing Radar Ring Animation */}
                <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage/20 opacity-75" />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-lg bg-sage-ghost text-sage border border-sage-border shadow-lg">
                    <Clock className="h-8 w-8 animate-pulse" />
                  </div>
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-ghost px-3 py-1 text-xs font-bold text-sage border border-sage-border">
                    <span className="inline-block h-2 w-2 rounded-full bg-sage animate-ping" />
                    Checked Into Class Lobby
                  </span>
                  <h2 className="text-2xl font-bold text-text-primary mt-2">
                    {lobbyExamInfo.title}
                  </h2>
                  <p className="text-xs text-text-muted mt-1">
                    Instructor: {lobbyExamInfo.teacher_name} • {lobbyExamInfo.total_questions} Questions
                  </p>
                </div>

                {/* Live Integrity Badges */}
                <div className="grid grid-cols-2 gap-3 max-w-md mx-auto text-xs">
                  <div className="rounded-xl border border-sage-border bg-sage-ghost/30 p-3 text-left">
                    <span className="text-[10px] text-text-muted block">Screen Mode</span>
                    <strong className="text-sage flex items-center gap-1 mt-0.5 text-xs">
                      <Maximize className="h-3.5 w-3.5" /> Fullscreen Locked
                    </strong>
                  </div>
                  <div className="rounded-xl border border-sage-border bg-sage-ghost/30 p-3 text-left">
                    <span className="text-[10px] text-text-muted block">Anti-Cheat</span>
                    <strong className="text-sage flex items-center gap-1 mt-0.5 text-xs">
                      <ShieldCheck className="h-3.5 w-3.5" /> Proctored Active
                    </strong>
                  </div>
                </div>

                {/* Waiting Banner */}
                <div className="rounded-lg border border-steel-border bg-steel-ghost p-4 max-w-md mx-auto text-xs text-left space-y-1.5">
                  <div className="font-bold text-text-primary flex items-center gap-2.5">
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-steel opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-steel"></span>
                    </span>
                    Waiting for Instructor to start the exam...
                  </div>
                  <div className="w-full bg-surface-muted/60 h-1.5 rounded-full overflow-hidden my-1">
                    <div className="bg-steel/80 h-full w-1/3 animate-pulse rounded-full" />
                  </div>
                  <p className="text-[11px] text-text-muted leading-relaxed">
                    Your instructor is reviewing the live lobby roster. As soon as the teacher clicks <strong>Start Exam</strong>, this window will automatically load your test questions.
                  </p>
                  <p className="text-[10px] text-burgundy-light font-semibold pt-1 flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>Do not exit fullscreen or switch tabs. Any focus loss is recorded as a violation strike.</span>
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleLeaveLobby}
                    className="rounded-xl border border-border-emphasis bg-surface-subtle px-5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-muted transition-colors cursor-pointer"
                  >
                    Leave Lobby & Exit Fullscreen
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}


      {/* 3. Modal: Active Proctored Online Exam */}
      {isExamInProgress && activeTakingExam && (
        <div
          ref={examContainerRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base dark:bg-black p-0 sm:p-3 select-none overflow-hidden"
        >
          <div className={`w-full max-w-6xl h-full sm:h-[96vh] flex flex-col sm:rounded-lg border-0 sm:border border-border-default bg-surface-overlay shadow-lg overflow-hidden transition-all duration-200 ${(!isFullscreenActive || isWindowAway) ? "filter blur-2xl opacity-10 pointer-events-none select-none" : ""}`}>
            {/* Modal Header with Fullscreen Indicator */}
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-border-default bg-surface-base shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-steel/15 px-2.5 py-0.5 text-[10px] font-bold text-steel-light border border-steel/30">
                    <Maximize className="h-3 w-3" />
                    Proctored Fullscreen Exam
                  </span>
                  {(activeTakingExam.shuffle_questions || activeTakingExam.shuffle_options) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-tan-ghost px-2.5 py-0.5 text-[10px] font-bold text-tan border border-tan-border">
                      <Shuffle className="h-3 w-3" />
                      Randomized Layout
                    </span>
                  )}
                  <span className="text-xs text-text-muted">By {activeTakingExam.teacher_name}</span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-text-primary mt-0.5">
                  {activeTakingExam.title}
                </h2>
              </div>

              {/* Header Right: Live Countdown Timer & Progress Tracker */}
              <div className="flex items-center gap-2.5 sm:gap-4">
                {/* Mobile Navigator Drawer Toggle */}
                <button
                  type="button"
                  onClick={() => setMobileNavOpen((prev) => !prev)}
                  className="md:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-steel/40 bg-steel/15 text-steel-light text-xs font-bold transition-all cursor-pointer"
                  title="Toggle Question Navigator"
                >
                  <ListOrdered className="h-4 w-4" />
                  <span>1-{activeTakingExam.questions.length}</span>
                </button>
                {/* Live Countdown Timer Widget */}
                {timeRemaining !== null && (
                  <div
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
                      timeRemaining <= 60
                        ? "bg-burgundy-ghost text-burgundy-light border-burgundy-border animate-pulse shadow-sm shadow-burgundy/20"
                        : timeRemaining <= 300
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
                        : "bg-surface-subtle text-text-primary border-border-default"
                    }`}
                  >
                    <Timer
                      className={`h-4 w-4 ${
                        timeRemaining <= 60
                          ? "animate-spin text-burgundy-light"
                          : timeRemaining <= 300
                          ? "text-amber-400"
                          : "text-steel-light"
                      }`}
                    />
                    <div className="flex flex-col text-left leading-none font-mono">
                      <span className="text-[9px] uppercase tracking-wider text-text-muted font-sans font-bold">
                        {timeRemaining <= 60 ? "Ending Soon" : "Time Left"}
                      </span>
                      <span className="text-sm font-bold tracking-tight mt-0.5">
                        {formatTimeRemaining(timeRemaining)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Question Progress Tracker */}
                <div className="text-right">
                  <span className="font-mono text-xs font-bold text-tan">
                    {Object.keys(takingAnswers).length} of {activeTakingExam.questions.length} Answered
                  </span>
                  <div className="w-28 sm:w-32 h-1.5 rounded-full bg-surface-subtle mt-1 overflow-hidden">
                    <div
                      className="h-full bg-steel transition-all duration-300"
                      style={{
                        width: `${(Object.keys(takingAnswers).length / (activeTakingExam.questions.length || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content Area: Left Question Navigator (1 - 50) + Right Questions Body */}
            <div className="flex flex-1 overflow-hidden relative">
              {/* Left Sidebar: Vertical Progress Stepper (1 - 50) */}
              <aside
                className={`border-r border-border-default bg-surface-subtle/50 flex flex-col shrink-0 transition-all duration-200 ${
                  mobileNavOpen
                    ? "absolute inset-y-0 left-0 z-30 w-72 bg-surface-overlay shadow-lg flex"
                    : "hidden md:flex md:w-56 lg:w-60"
                }`}
              >
                {/* Sidebar Header */}
                <div className="p-3.5 border-b border-border-default/80 flex items-center justify-between bg-surface-base/80 shrink-0">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
                      <ListOrdered className="h-3.5 w-3.5 text-steel-light" />
                      <span>Exam Progress</span>
                    </h3>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      <span className="font-semibold text-text-primary font-mono">{Object.keys(takingAnswers).length}</span> of {activeTakingExam.questions.length} answered
                    </p>
                  </div>
                  {mobileNavOpen && (
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(false)}
                      className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted md:hidden cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Overall Linear Completion Bar */}
                <div className="px-3.5 py-2.5 border-b border-border-default/60 bg-surface-base/40 shrink-0">
                  <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                    <span className="text-text-muted">Completion</span>
                    <span className="text-steel font-mono">
                      {Math.round((Object.keys(takingAnswers).length / (activeTakingExam.questions.length || 1)) * 100)}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-subtle border border-border-default/50 overflow-hidden">
                    <div
                      className="h-full bg-steel transition-all duration-300 rounded-full"
                      style={{
                        width: `${(Object.keys(takingAnswers).length / (activeTakingExam.questions.length || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Quick Filter Pills */}
                <div className="p-2 border-b border-border-default/60 flex items-center gap-1 bg-surface-base/40 text-[10px] shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuestionFilter("all")}
                    className={`flex-1 py-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                      questionFilter === "all"
                        ? "bg-[#111111] text-white dark:bg-[#FAFAFA] dark:text-[#111111] shadow-xs"
                        : "text-text-muted hover:text-text-primary hover:bg-surface-subtle"
                    }`}
                  >
                    All ({activeTakingExam.questions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionFilter("unanswered")}
                    className={`flex-1 py-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                      questionFilter === "unanswered"
                        ? "bg-amber-500 text-white shadow-xs"
                        : "text-amber-500 dark:text-amber-400 hover:bg-amber-500/10"
                    }`}
                  >
                    Missing ({activeTakingExam.questions.length - Object.keys(takingAnswers).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionFilter("answered")}
                    className={`flex-1 py-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                      questionFilter === "answered"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                    }`}
                  >
                    Done ({Object.keys(takingAnswers).length})
                  </button>
                </div>

                {/* Jump to Next Unanswered Button */}
                {Object.keys(takingAnswers).length < activeTakingExam.questions.length && (
                  <div className="p-2 border-b border-border-default/40 bg-amber-500/5 shrink-0">
                    <button
                      type="button"
                      onClick={handleJumpToNextUnanswered}
                      className="w-full py-1.5 px-2 rounded-xl text-[11px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-500 dark:text-amber-300 hover:bg-amber-500/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <span>Jump to Next Unanswered</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {/* Vertical Progress Stepper Track (1 - 50) */}
                <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-0.5">
                  {activeTakingExam.questions.map((q, idx) => {
                    const isAnswered = Boolean(takingAnswers[q.question_number]);
                    const isTargeted = highlightedQuestionNumber === q.question_number;
                    const isLast = idx === activeTakingExam.questions.length - 1;

                    if (questionFilter === "unanswered" && isAnswered) return null;
                    if (questionFilter === "answered" && !isAnswered) return null;

                    return (
                      <div key={q.question_number} className="relative flex items-stretch group">
                        {/* Connecting Vertical Stepper Line */}
                        {!isLast && (
                          <div
                            className={`absolute left-3.5 top-7 bottom-0 w-0.5 -ml-[1px] transition-colors ${
                              isAnswered ? "bg-steel/40" : "bg-border-default/70"
                            }`}
                          />
                        )}

                        {/* Step Button */}
                        <button
                          type="button"
                          onClick={() => scrollToQuestion(q.question_number)}
                          title={`Question ${q.question_number}: ${isAnswered ? "Answered (Protected)" : "Unanswered"}`}
                          className={`flex items-center gap-3 w-full py-1.5 px-1.5 rounded-xl text-left transition-all cursor-pointer relative z-10 ${
                            isTargeted
                              ? "bg-steel/15 text-text-primary ring-1 ring-steel/50"
                              : "hover:bg-surface-base/80 text-text-secondary"
                          }`}
                        >
                          {/* Circular Step Node (Shows Checkmark if answered, or question number if unanswered) */}
                          <div
                            className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                              isTargeted
                                ? "bg-[#111111] text-white dark:bg-[#FAFAFA] dark:text-[#111111] shadow-md ring-2 ring-steel/40 ring-offset-1"
                                : isAnswered
                                ? "bg-steel/20 border-2 border-steel text-steel-light shadow-xs"
                                : "bg-surface-base border-2 border-border-default text-text-muted group-hover:border-steel/60 group-hover:text-text-primary"
                            }`}
                          >
                            {isAnswered ? (
                              <Check className="h-3.5 w-3.5 text-steel stroke-[3]" />
                            ) : (
                              <span className="font-mono text-[11px]">{q.question_number}</span>
                            )}
                          </div>

                          {/* Step Label (NO choices A/B/C/D shown to protect exam privacy) */}
                          <div className="flex flex-col min-w-0">
                            <span
                              className={`text-xs font-semibold leading-tight truncate ${
                                isTargeted
                                  ? "text-steel font-bold"
                                  : isAnswered
                                  ? "text-text-primary"
                                  : "text-text-muted"
                              }`}
                            >
                              Question {q.question_number}
                            </span>
                            <span
                              className={`text-[10px] leading-tight ${
                                isAnswered ? "text-steel-light font-medium" : "text-text-faint"
                              }`}
                            >
                              {isAnswered ? "Answered" : "Unanswered"}
                            </span>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </aside>

              {/* Questions Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scroll-smooth">
                {submitError && (
                  <div className="flex items-center gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {activeTakingExam.questions.length === 0 ? (
                  <div className="py-12 text-center text-xs text-text-muted">
                    No questions found in this exam.
                  </div>
                ) : (
                  activeTakingExam.questions.map((q) => {
                    const selectedOption = takingAnswers[q.question_number];
                    const isTargeted = highlightedQuestionNumber === q.question_number;
                    const optionsList: Array<{ key: string; text?: string | null }> = [
                      { key: "A", text: q.option_a },
                      { key: "B", text: q.option_b },
                      { key: "C", text: q.option_c },
                      { key: "D", text: q.option_d },
                    ];

                    return (
                      <div
                        key={q.question_number}
                        id={`exam-question-${q.question_number}`}
                        className={`rounded-lg border transition-all duration-300 p-5 space-y-4 shadow-sm ${
                          isTargeted
                            ? "border-steel ring-2 ring-steel/60 bg-steel/5 shadow-md shadow-steel/10"
                            : "border-border-default bg-surface-base"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-text-muted">
                            Question #{q.question_number}
                          </span>
                          {selectedOption ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-steel/15 px-2.5 py-0.5 text-[10px] font-bold text-steel-light border border-steel/30">
                              <Check className="h-3 w-3" />
                              Answered
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-medium text-amber-500 dark:text-amber-300 border border-amber-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              Unanswered
                            </span>
                          )}
                        </div>

                        {/* Question Text Prompt */}
                        <p className="text-sm font-semibold text-text-primary leading-relaxed">
                          {q.question_text || `Question ${q.question_number}`}
                        </p>

                        {/* Multiple Choice Options Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          {optionsList.map(({ key, text }) => {
                            const isSelected = selectedOption === key;

                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => handleSelectOption(q.question_number, key)}
                                className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer select-none ${
                                  isSelected
                                    ? "border-steel bg-steel/20 text-text-primary ring-1 ring-steel shadow-md"
                                    : "border-border-emphasis/60 bg-surface-subtle/70 hover:bg-surface-muted hover:border-steel/50 text-text-secondary"
                                }`}
                              >
                                <div
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono font-bold text-xs transition-colors ${
                                    isSelected
                                      ? "bg-[#111111] text-white dark:bg-[#FAFAFA] dark:text-[#111111] shadow-sm"
                                      : "bg-surface-base border border-border-emphasis text-text-muted"
                                  }`}
                                >
                                  {key}
                                </div>
                                <span className="text-xs font-medium leading-snug flex-1">
                                  {text || `Option ${key}`}
                                </span>
                                {isSelected && (
                                  <Check className="h-4 w-4 shrink-0 text-steel-light" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Modal Sticky Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-4 border-t border-border-default shrink-0 bg-surface-base">
              <div className="text-xs text-text-muted flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-text-primary font-mono">
                  {Object.keys(takingAnswers).length} / {activeTakingExam.questions.length}
                </span>
                <span>questions answered</span>
                {Object.keys(takingAnswers).length < activeTakingExam.questions.length && (
                  <>
                    <span className="text-amber-500 font-medium">
                      ({activeTakingExam.questions.length - Object.keys(takingAnswers).length} remaining)
                    </span>
                    <button
                      type="button"
                      onClick={handleJumpToNextUnanswered}
                      className="text-xs font-bold text-steel-light hover:underline cursor-pointer ml-1"
                    >
                      Jump to next unanswered →
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={submittingOnlineExam || activeTakingExam.questions.length === 0}
                  onClick={() => {
                    if (Object.keys(takingAnswers).length < activeTakingExam.questions.length) {
                      setConfirmSubmitOpen(true);
                    } else {
                      handleConfirmSubmit();
                    }
                  }}
                  className="flex items-center gap-2 rounded-xl gradient-bg-primary px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-steel/20 hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                >
                  {submittingOnlineExam ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Submit Answers
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Mandatory Fullscreen & Security Lock Screen */}
      {/* If exam is in progress or student is in lobby, and browser is NOT in fullscreen or window/focus was lost, HARD BLOCK THE ENTIRE UI */}
      {(isExamInProgress || isWaitingInLobby) && (!isFullscreenActive || isWindowAway) && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-surface-base dark:bg-black p-4 select-none animate-in fade-in">
          <div className="w-full max-w-md rounded-lg border border-burgundy-border bg-surface-overlay p-6 shadow-lg text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-burgundy-ghost text-burgundy-light border border-burgundy-border">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-burgundy-light">
              {!isFullscreenActive
                ? "Full-Screen Mode Required"
                : antiCheatStrikes === 1
                ? "Warning: Security Violation (Strike 1 of 3)"
                : antiCheatStrikes === 2
                ? "FINAL WARNING: Security Violation (Strike 2 of 3)"
                : "Exam Locked — Security Violation"}
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              {!isFullscreenActive
                ? "You cannot view, interact with, or take this examination outside of proctored full-screen mode. Exiting full-screen is strictly prohibited."
                : "Window focus lost or prohibited shortcut detected (such as Ctrl+Alt+Del, Alt-Tab, or F11). Examination interaction is paused."}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-burgundy-ghost/50 border border-burgundy-border p-3 text-xs font-mono font-bold text-burgundy-light">
                Strikes: {antiCheatStrikes} / 3
              </div>
              <div className="rounded-xl bg-burgundy-ghost/50 border border-burgundy-border p-3 text-xs font-mono font-bold text-burgundy-light">
                Alt-Tabs / Escapes: {tabSwitchCount}
              </div>
            </div>
            <p className="text-[11px] text-text-muted">
              {antiCheatStrikes < 2
                ? "You have strikes remaining. Please resume your examination. Reaching 3 strikes will automatically submit your quiz."
                : antiCheatStrikes === 2
                ? "This is your LAST warning! One more violation will immediately submit your examination."
                : "Maximum strikes reached. Examination is being submitted."}
            </p>
            <button
              type="button"
              onClick={handleReEnterFullscreen}
              className="w-full rounded-xl bg-burgundy-light text-white font-bold py-3 text-xs shadow-md cursor-pointer hover:opacity-95 transition-all active:scale-98"
            >
              Re-Enter Fullscreen & Resume Exam
            </button>
          </div>
        </div>
      )}

      {/* 5. In-Exam Security Warning Toast (Only active when in fullscreen and not in lock overlay) */}
      {antiCheatAlert && isFullscreenActive && !isWindowAway && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-60 w-[92%] max-w-lg select-none pointer-events-auto animate-in slide-in-from-top-4 fade-in duration-200">
          <div className="rounded-lg border-2 border-burgundy-light bg-surface-overlay/95 backdrop-blur-xl p-4 shadow-lg shadow-burgundy/20 flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-burgundy-ghost text-burgundy-light border border-burgundy-border">
              <ShieldAlert className="h-5 w-5 animate-pulse" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-burgundy-light">
                  Proctoring Violation Warning
                </h3>
                <span className="text-[10px] font-mono font-bold text-burgundy-light bg-burgundy-ghost px-2 py-0.5 rounded-full border border-burgundy-border">
                  Strikes: {antiCheatStrikes} / 3
                </span>
              </div>
              <p className="text-xs font-semibold text-text-primary mt-1">
                {antiCheatAlert.message}
              </p>
              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-border-default/60 text-[10px] text-text-muted">
                <span>Alt-Tab, ESC, and Alt+F4 are locked and prohibited.</span>
                <span className="italic text-text-faint">Auto-dismissing...</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (alertTimerRef.current) {
                  clearTimeout(alertTimerRef.current);
                  alertTimerRef.current = null;
                }
                setAntiCheatAlert(null);
              }}
              className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
              title="Dismiss warning"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal when submitting incomplete exam */}
      <ConfirmModal
        isOpen={confirmSubmitOpen}
        loading={submittingOnlineExam}
        title="Submit Incomplete Exam?"
        message={`You have answered ${Object.keys(takingAnswers).length} out of ${activeTakingExam?.questions.length || 0} questions. Any unanswered questions will receive 0 points. Are you sure you want to submit now?`}
        confirmText="Yes, Submit Now"
        cancelText="Review Questions"
        variant="warning"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      {/* 5. Modal: Post-Submission Confirmation (Scores Private Until Released) */}
      {submissionSuccessResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-lg border border-border-default bg-surface-overlay p-6 shadow-lg text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-sage-ghost text-sage border border-sage-border">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-text-primary">
                Exam Submitted!
              </h2>
              <p className="text-xs text-text-muted mt-1 font-medium">
                {submissionSuccessResult.exam_title}
              </p>
            </div>

            {submissionSuccessResult.is_grades_released && submissionSuccessResult.percentage !== null ? (
              <div className="rounded-lg bg-surface-base border border-border-default p-4 space-y-1">
                <span className="text-[10px] uppercase font-bold text-text-muted tracking-wider">
                  Your Online Score
                </span>
                <div className="flex flex-col items-center justify-center py-2">
                  <AntiTamperScore
                    score={submissionSuccessResult.total_score ?? 0}
                    maxScore={submissionSuccessResult.max_score ?? 0}
                    percentage={submissionSuccessResult.percentage}
                    variant="hero"
                    color="sage"
                    showVerificationSeal={true}
                    studentId={user?.id || info?.full_student_id}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-surface-base border border-border-default p-4 space-y-2 text-left">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
                  <Lock className="h-4 w-4" />
                  <span>Scores & Reviewer Pending Release</span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  Your answers have been securely recorded. Per your teacher's instructions, your personal score, shaded answers, and question reviewer will be made visible once your teacher releases the grades.
                </p>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const wasReleased = submissionSuccessResult.is_grades_released;
                  setSubmissionSuccessResult(null);
                  if (wasReleased) {
                    setActiveTab("grades");
                  } else {
                    setActiveTab("available");
                  }
                }}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl gradient-bg-primary py-2.5 text-xs font-bold text-white shadow-md shadow-steel/20 cursor-pointer"
              >
                Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Character Creator & Closet Wardrobe Studio Modal */}
      <CharacterCreatorModal
        isOpen={closetModalOpen}
        onClose={() => {
          setClosetModalOpen(false);
          if (user?.id) {
            sessionStorage.setItem(`evalo_avatar_dismissed_${user.id}`, "true");
          }
        }}
        initialConfig={avatarConfig}
        studentName={
          info?.first_name
            ? `${info.first_name} ${info.last_name || ""}`.trim()
            : user?.first_name
            ? `${user.first_name} ${user.last_name || ""}`.trim()
            : "Student"
        }
        studentId={info?.full_student_id || (info?.student_number ? String(info.student_number) : undefined)}
        sectionName={info?.section_name || undefined}
        role="STUDENT"
        isFirstTime={isFirstTimeSetup}
        onSave={handleSaveAvatar}
      />
    </div>
  );
}
