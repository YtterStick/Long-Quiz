"use client";

import { toast } from "@/components/ui/ToastProvider";
import React, { useEffect, useState, useRef, useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { teacher as teacherApi, API_BASE } from "@/lib/api";
import { Pagination } from "@/components/ui/Pagination";
import {
  FileSpreadsheet,
  Plus,
  Globe,
  Lock,
  Copy,
  Trash2,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Printer,
  FileDown,
  BookOpen,
  CheckCircle2,
  Save,
  X,
  KeyRound,
  School,
  Shuffle,
  Timer,
  Sparkles,
  Sliders,
  Upload,
  FileText,
  Check,
  ClipboardList,
} from "lucide-react";
import Link from "next/link";
import { PasswordChangeModal } from "@/components/PasswordChangeModal";
import {
  Skeleton,
  SkeletonExamGrid,
  SkeletonDashboardPage,
  SkeletonQuestionnaireList,
} from "@/components/ui/Skeleton";
import { ConfirmModal } from "@/components/ConfirmModal";
import { QuickImportModal } from "@/components/QuickImportModal";

interface AnswerKey {
  question_number: number;
  correct_option: string;
}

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

interface ExamItem {
  id: string;
  teacher_id: string;
  title: string;
  total_questions: number;
  is_public: boolean;
  is_online_active?: boolean;
  is_grades_released?: boolean;
  shuffle_questions?: boolean;
  shuffle_options?: boolean;
  has_time_limit?: boolean;
  time_limit_minutes?: number;
  is_owner?: boolean;
  created_at: string;
  answer_keys: Array<{ id?: string; question_number: number; correct_option: string }>;
  questions?: QuestionItem[];
}

export default function TeacherExamsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [includePublic, setIncludePublic] = useState(false);

  // Pagination State
  const [examPage, setExamPage] = useState(1);
  const [examPageSize, setExamPageSize] = useState(9);
  const examsHydratedRef = useRef(false);
  const pendingExamRestoreRef = useRef<{ editingExamId?: string | null; builderTab?: "keys" | "questions"; examPage?: number }>({});

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("evalo_teacher_exams_state");
      const parsed = raw ? JSON.parse(raw) : {};
      if (typeof parsed.includePublic === "boolean") {
        setIncludePublic(parsed.includePublic);
      }
      if (typeof parsed.examPageSize === "number" && parsed.examPageSize > 0) {
        setExamPageSize(parsed.examPageSize);
      }
      if (typeof parsed.examPage === "number" && parsed.examPage > 0) {
        setExamPage(parsed.examPage);
      }
      pendingExamRestoreRef.current = {
        editingExamId: parsed.editingExamId || null,
        builderTab: parsed.builderTab === "questions" ? "questions" : "keys",
        examPage: typeof parsed.examPage === "number" ? parsed.examPage : 1,
      };
    } catch {
      // Ignore
    }
  }, []);

  // Reset page when switching public/private filter (after initial hydration)
  useEffect(() => {
    if (!examsHydratedRef.current) return;
    setExamPage(1);
  }, [includePublic, examPageSize]);

  const paginatedExams = useMemo(() => {
    const start = (examPage - 1) * examPageSize;
    return exams.slice(start, start + examPageSize);
  }, [exams, examPage, examPageSize]);

  // Builder States
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [builderTab, setBuilderTab] = useState<"keys" | "questions">("keys");
  const [editingExam, setEditingExam] = useState<ExamItem | null>(null);
  const [examToDelete, setExamToDelete] = useState<ExamItem | null>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [totalQuestions, setTotalQuestions] = useState(50);
  const [isPublic, setIsPublic] = useState(false);
  const [isOnlineActive, setIsOnlineActive] = useState(false);
  const [isGradesReleased, setIsGradesReleased] = useState(false);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [hasTimeLimit, setHasTimeLimit] = useState(false);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(60);
  const [keys, setKeys] = useState<Record<number, string>>({});
  const [questionsData, setQuestionsData] = useState<Record<number, Partial<QuestionItem>>>({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [blankQuestions, setBlankQuestions] = useState(50);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Dedicated Questionnaire Modal state
  const [questionnaireExam, setQuestionnaireExam] = useState<ExamItem | null>(null);
  const [questionnaireList, setQuestionnaireList] = useState<QuestionItem[]>([]);
  const [questionnaireKeys, setQuestionnaireKeys] = useState<Record<number, string>>({});
  const [loadingQuestionnaire, setLoadingQuestionnaire] = useState(false);
  const [savingQuestionnaire, setSavingQuestionnaire] = useState(false);
  const [questionnaireSuccess, setQuestionnaireSuccess] = useState<string | null>(null);
  const [questionFilter, setQuestionFilter] = useState<"all" | "missing" | "completed">("all");

  // Discard confirmation & snapshot state for unsaved changes guard
  const initialQuestionnaireSnapshotRef = useRef<string>("");
  const initialBuilderSnapshotRef = useRef<string>("");
  const [showDiscardQuestionnaireConfirm, setShowDiscardQuestionnaireConfirm] = useState(false);
  const [showDiscardBuilderConfirm, setShowDiscardBuilderConfirm] = useState(false);

  // Toggling state trackers
  const [togglingVisibilityId, setTogglingVisibilityId] = useState<string | null>(null);
  const [togglingOnlineId, setTogglingOnlineId] = useState<string | null>(null);
  const [togglingGradesId, setTogglingGradesId] = useState<string | null>(null);

  // AI Handout Exam Generator States
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiInputMode, setAiInputMode] = useState<"file" | "text">("file");
  const [aiFile, setAiFile] = useState<File | null>(null);
  const [aiRawText, setAiRawText] = useState("");
  const [aiQuestionCount, setAiQuestionCount] = useState(10);
  const [aiCustomTitle, setAiCustomTitle] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);
  const [showPromptInspector, setShowPromptInspector] = useState(false);
  const [aiIncludeScenarios, setAiIncludeScenarios] = useState(true);
  const [aiCustomInstructions, setAiCustomInstructions] = useState("");
  const [showCustomPromptBox, setShowCustomPromptBox] = useState(false);
  const [aiQuota, setAiQuota] = useState<{
    limit: number;
    used: number;
    remaining: number;
    period_days: number;
    period_description: string;
    resets_in_days: number | null;
  } | null>(null);

  const fetchAiQuota = async () => {
    try {
      const data = await teacherApi.getAiExamQuota();
      setAiQuota(data);
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    fetchAiQuota();
  }, []);

  useEffect(() => {
    if (isAiModalOpen) {
      fetchAiQuota();
    }
  }, [isAiModalOpen]);

  const handleGenerateExamAi = async () => {
    setAiError(null);
    setAiGenerating(true);

    try {
      let result;
      if (aiInputMode === "file") {
        if (!aiFile) {
          throw new Error("Please select a PDF, TXT, or Markdown handout to upload.");
        }
        const formData = new FormData();
        formData.append("file", aiFile);
        formData.append("question_count", aiQuestionCount.toString());
        if (aiCustomTitle.trim()) {
          formData.append("title", aiCustomTitle.trim());
        }
        formData.append("include_scenarios", aiIncludeScenarios.toString());
        if (aiCustomInstructions.trim()) {
          formData.append("custom_instructions", aiCustomInstructions.trim());
        }
        result = await teacherApi.generateExamFromHandoutFile(formData);
      } else {
        if (!aiRawText.trim() || aiRawText.trim().length < 30) {
          throw new Error("Please enter at least a few sentences or lecture notes.");
        }
        result = await teacherApi.generateExamFromHandoutText({
          raw_text: aiRawText.trim(),
          question_count: aiQuestionCount,
          title: aiCustomTitle.trim() || undefined,
          include_scenarios: aiIncludeScenarios,
          custom_instructions: aiCustomInstructions.trim() || undefined,
        });
      }

      // Populate builder state with generated exam
      setEditingExam(null);
      setTitle(result.title || "Exam from Handout");
      setTotalQuestions(result.total_questions || aiQuestionCount);
      setIsPublic(false);
      setShuffleQuestions(false);
      setShuffleOptions(false);
      setHasTimeLimit(false);
      setTimeLimitMinutes(60);

      const generatedKeys: Record<number, string> = {};
      result.answer_keys.forEach((ak) => {
        generatedKeys[ak.question_number] = ak.correct_option;
      });

      const generatedQuestions: Record<number, Partial<QuestionItem>> = {};
      result.questions.forEach((q) => {
        generatedQuestions[q.question_number] = {
          question_number: q.question_number,
          question_text: q.question_text,
          option_a: q.option_a,
          option_b: q.option_b,
          option_c: q.option_c,
          option_d: q.option_d,
          explanation: q.explanation || "",
        };
      });

      setKeys(generatedKeys);
      setQuestionsData(generatedQuestions);
      setBuilderTab("questions");
      setIsAiModalOpen(false);
      setIsBuilderOpen(true);
      fetchAiQuota();
      if (result.is_ai_generated === false) {
        setAiSuccessMessage(
          `Notice: Generated ${result.total_questions} questions via offline parser. Gemini AI was not reachable (please verify GEMINI_API_KEY in Render environment variables).`
        );
      } else {
        setAiSuccessMessage(
          `Gemini AI successfully generated ${result.total_questions} course-aligned questions with answer keys! Review and save below.`
        );
      }
      setTimeout(() => setAiSuccessMessage(null), 8000);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : "Failed to generate exam from handout");
    } finally {
      setAiGenerating(false);
    }
  };

  // Quick Import / Paste Text State & Handlers
  const [isQuickImportOpen, setIsQuickImportOpen] = useState(false);
  const [quickImportContext, setQuickImportContext] = useState<"builder" | "questionnaire">("builder");

  const handleImportIntoBuilder = (data: {
    title: string;
    total: number;
    questions: Array<{
      question_number: number;
      question_text: string;
      option_a: string;
      option_b: string;
      option_c: string;
      option_d: string;
      explanation: string;
    }>;
    keys: Record<number, string>;
  }) => {
    if (data.title && (!title || title.trim() === "" || title === "Untitled Exam")) {
      setTitle(data.title);
    }
    const newTotal = Math.min(50, Math.max(1, data.total));
    setTotalQuestions(newTotal);

    const updatedKeys: Record<number, string> = { ...keys };
    for (let i = 1; i <= newTotal; i++) {
      if (data.keys[i]) {
        updatedKeys[i] = data.keys[i];
      } else if (!updatedKeys[i]) {
        updatedKeys[i] = "A";
      }
    }
    setKeys(updatedKeys);

    const updatedQuestions: Record<number, Partial<QuestionItem>> = { ...questionsData };
    data.questions.forEach((q) => {
      if (q.question_number <= newTotal) {
        updatedQuestions[q.question_number] = {
          question_number: q.question_number,
          question_text: q.question_text,
          option_a: q.option_a,
          option_b: q.option_b,
          option_c: q.option_c,
          option_d: q.option_d,
          explanation: q.explanation || "",
        };
      }
    });

    for (let i = 1; i <= newTotal; i++) {
      if (!updatedQuestions[i]) {
        updatedQuestions[i] = {
          question_number: i,
          question_text: "",
          option_a: "",
          option_b: "",
          option_c: "",
          option_d: "",
          explanation: "",
        };
      }
    }

    setQuestionsData(updatedQuestions);
    setBuilderTab("questions");
    setIsBuilderOpen(true);
    setAiSuccessMessage(`Successfully imported ${data.questions.length} questions and answer keys into builder!`);
    setTimeout(() => setAiSuccessMessage(null), 7000);
  };

  const handleImportIntoQuestionnaire = (data: {
    title: string;
    total: number;
    questions: Array<{
      question_number: number;
      question_text: string;
      option_a: string;
      option_b: string;
      option_c: string;
      option_d: string;
      explanation: string;
    }>;
    keys: Record<number, string>;
  }) => {
    if (!questionnaireExam) return;

    setQuestionnaireKeys((prev) => ({
      ...prev,
      ...data.keys,
    }));

    const qMap: Record<number, QuestionItem> = {};
    questionnaireList.forEach((q) => {
      qMap[q.question_number] = q;
    });

    data.questions.forEach((q) => {
      qMap[q.question_number] = {
        question_number: q.question_number,
        question_text: q.question_text,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        explanation: q.explanation,
      };
    });

    const updatedList: QuestionItem[] = [];
    for (let i = 1; i <= questionnaireExam.total_questions; i++) {
      if (qMap[i]) {
        updatedList.push(qMap[i]);
      } else {
        updatedList.push({
          question_number: i,
          question_text: "",
          option_a: "",
          option_b: "",
          option_c: "",
          option_d: "",
          explanation: "",
        });
      }
    }
    setQuestionnaireList(updatedList);
    setQuestionnaireSuccess(
      `Successfully imported ${data.questions.length} questions! Click 'Save Questionnaire' when ready.`
    );
    setTimeout(() => setQuestionnaireSuccess(null), 6000);
  };

  const openPreview = async () => {
    setPreviewLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${API_BASE}/api/teacher/blank-bubble-sheet?questions=${blankQuestions}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch {
      toast.error("Could not load bubble sheet. Is the backend running?");
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const downloadFromPreview = () => {
    if (!previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `blank_bubble_sheet_${blankQuestions}q.pdf`;
    a.click();
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "TEACHER")) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  const loadExams = async () => {
    setLoading(true);
    try {
      const data = await teacherApi.listExams(includePublic);
      setExams(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load exams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    if (user && user.role === "TEACHER") {
      teacherApi
        .listExams(includePublic)
        .then((data) => {
          if (ignore) return;
          setExams(data);
          if (!examsHydratedRef.current) {
            const restore = pendingExamRestoreRef.current;
            if (restore.examPage && restore.examPage > 1) {
              setExamPage(restore.examPage);
            }
            if (restore.editingExamId) {
              const matched = data.find((e) => e.id === restore.editingExamId);
              if (matched) {
                openEditBuilder(matched, restore.builderTab || "keys");
              }
            }
            examsHydratedRef.current = true;
          }
        })
        .catch((err: unknown) => {
          if (!ignore) setError(err instanceof Error ? err.message : "Failed to load exams");
          examsHydratedRef.current = true;
        })
        .finally(() => {
          if (!ignore) setLoading(false);
        });
    }
    return () => {
      ignore = true;
    };
  }, [user, includePublic]);

  useEffect(() => {
    if (!examsHydratedRef.current || typeof window === "undefined") return;
    try {
      sessionStorage.setItem(
        "evalo_teacher_exams_state",
        JSON.stringify({
          includePublic,
          examPage,
          examPageSize,
          editingExamId: isBuilderOpen && editingExam ? editingExam.id : null,
          builderTab,
        })
      );
    } catch {
      // Ignore
    }
  }, [includePublic, examPage, examPageSize, isBuilderOpen, editingExam, builderTab]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("ai") === "true") {
        setAiError(null);
        setIsAiModalOpen(true);
      }
    }
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const isDirty =
        (questionnaireExam && isQuestionnaireDirty()) ||
        (isBuilderOpen && isBuilderDirty());
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  });

  const openNewBuilder = () => {
    setEditingExam(null);
    setTitle("");
    setTotalQuestions(50);
    setIsPublic(false);
    setShuffleQuestions(false);
    setShuffleOptions(false);
    setHasTimeLimit(false);
    setTimeLimitMinutes(60);
    setBuilderTab("keys");

    // Default keys: Question 1-50 with 'A'
    const defaultKeys: Record<number, string> = {};
    const defaultQuestions: Record<number, Partial<QuestionItem>> = {};
    for (let i = 1; i <= 50; i++) {
      defaultKeys[i] = "A";
      defaultQuestions[i] = {
        question_number: i,
        question_text: "",
        option_a: "",
        option_b: "",
        option_c: "",
        option_d: "",
        explanation: "",
      };
    }
    setKeys(defaultKeys);
    setQuestionsData(defaultQuestions);
    initialBuilderSnapshotRef.current = JSON.stringify({
      title: "",
      totalQuestions: 50,
      isPublic: false,
      shuffleQuestions: false,
      shuffleOptions: false,
      hasTimeLimit: false,
      timeLimitMinutes: 60,
      keys: defaultKeys,
      questionsData: defaultQuestions,
    });
    setIsBuilderOpen(true);
  };

  const openEditBuilder = (exam: ExamItem, initialTab: "keys" | "questions" = "keys") => {
    setEditingExam(exam);
    setTitle(exam.title);
    setTotalQuestions(exam.total_questions);
    setIsPublic(exam.is_public);
    setShuffleQuestions(exam.shuffle_questions || false);
    setShuffleOptions(exam.shuffle_options || false);
    setHasTimeLimit(exam.has_time_limit || false);
    setTimeLimitMinutes(exam.time_limit_minutes || 60);
    setBuilderTab(initialTab);

    const existingKeys: Record<number, string> = {};
    exam.answer_keys.forEach((ak) => {
      existingKeys[ak.question_number] = ak.correct_option;
    });

    const existingQuestions: Record<number, Partial<QuestionItem>> = {};
    if (exam.questions) {
      exam.questions.forEach((q) => {
        existingQuestions[q.question_number] = { ...q };
      });
    }

    // Ensure keys and question structures exist for all total_questions
    for (let i = 1; i <= exam.total_questions; i++) {
      if (!existingKeys[i]) existingKeys[i] = "A";
      if (!existingQuestions[i]) {
        existingQuestions[i] = {
          question_number: i,
          question_text: "",
          option_a: "",
          option_b: "",
          option_c: "",
          option_d: "",
          explanation: "",
        };
      }
    }
    setKeys(existingKeys);
    setQuestionsData(existingQuestions);
    initialBuilderSnapshotRef.current = JSON.stringify({
      title: exam.title,
      totalQuestions: exam.total_questions,
      isPublic: exam.is_public,
      shuffleQuestions: exam.shuffle_questions || false,
      shuffleOptions: exam.shuffle_options || false,
      hasTimeLimit: exam.has_time_limit || false,
      timeLimitMinutes: exam.time_limit_minutes || 60,
      keys: existingKeys,
      questionsData: existingQuestions,
    });
    setIsBuilderOpen(true);
  };

  const isBuilderDirty = () => {
    if (!isBuilderOpen) return false;
    const currentSnapshot = JSON.stringify({
      title,
      totalQuestions,
      isPublic,
      shuffleQuestions,
      shuffleOptions,
      hasTimeLimit,
      timeLimitMinutes,
      keys,
      questionsData,
    });
    return currentSnapshot !== initialBuilderSnapshotRef.current;
  };

  const handleRequestCloseBuilder = () => {
    if (isBuilderDirty()) {
      setShowDiscardBuilderConfirm(true);
    } else {
      setIsBuilderOpen(false);
    }
  };

  const handleQuestionCountChange = (count: number) => {
    const validCount = Math.max(1, Math.min(50, count));
    setTotalQuestions(validCount);
    const updatedKeys = { ...keys };
    const updatedQuestions = { ...questionsData };
    for (let i = 1; i <= validCount; i++) {
      if (!updatedKeys[i]) updatedKeys[i] = "A";
      if (!updatedQuestions[i]) {
        updatedQuestions[i] = {
          question_number: i,
          question_text: "",
          option_a: "",
          option_b: "",
          option_c: "",
          option_d: "",
          explanation: "",
        };
      }
    }
    setKeys(updatedKeys);
    setQuestionsData(updatedQuestions);
  };

  const handleQuickFillAll = (opt: string) => {
    const updated: Record<number, string> = {};
    for (let i = 1; i <= totalQuestions; i++) {
      updated[i] = opt;
    }
    setKeys(updated);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const answer_keys: AnswerKey[] = [];
    const questions_payload: Array<{
      question_number: number;
      question_text: string;
      option_a?: string | null;
      option_b?: string | null;
      option_c?: string | null;
      option_d?: string | null;
      explanation?: string | null;
    }> = [];

    for (let i = 1; i <= totalQuestions; i++) {
      answer_keys.push({
        question_number: i,
        correct_option: keys[i] || "A",
      });

      const q = questionsData[i];
      if (q && (q.question_text?.trim() || q.option_a || q.explanation)) {
        questions_payload.push({
          question_number: i,
          question_text: q.question_text || `Question ${i}`,
          option_a: q.option_a || null,
          option_b: q.option_b || null,
          option_c: q.option_c || null,
          option_d: q.option_d || null,
          explanation: q.explanation || null,
        });
      }
    }

    try {
      if (editingExam) {
        await teacherApi.updateExam(editingExam.id, {
          title,
          total_questions: totalQuestions,
          is_public: isPublic,
          shuffle_questions: shuffleQuestions,
          shuffle_options: shuffleOptions,
          has_time_limit: hasTimeLimit,
          time_limit_minutes: timeLimitMinutes,
          answer_keys,
          questions: questions_payload,
        });
      } else {
        await teacherApi.createExam({
          title,
          total_questions: totalQuestions,
          is_public: isPublic,
          shuffle_questions: shuffleQuestions,
          shuffle_options: shuffleOptions,
          has_time_limit: hasTimeLimit,
          time_limit_minutes: timeLimitMinutes,
          answer_keys,
          questions: questions_payload,
        });
      }
      initialBuilderSnapshotRef.current = "";
      setIsBuilderOpen(false);
      await loadExams();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save exam");
    } finally {
      setSubmitting(false);
    }
  };

  const [deletingExam, setDeletingExam] = useState(false);
  const confirmDeleteExam = async () => {
    if (!examToDelete) return;
    setDeletingExam(true);
    try {
      await teacherApi.deleteExam(examToDelete.id);
      setExamToDelete(null);
      await loadExams();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete exam");
    } finally {
      setDeletingExam(false);
    }
  };

  const handleCloneExam = async (id: string) => {
    try {
      await teacherApi.cloneExam(id);
      await loadExams();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to clone exam");
    }
  };

  // Quick toggle Public / Private visibility
  const handleToggleVisibility = async (exam: ExamItem) => {
    setTogglingVisibilityId(exam.id);
    const newStatus = !exam.is_public;
    try {
      await teacherApi.toggleExamVisibility(exam.id, newStatus);
      setExams((prev) =>
        prev.map((e) =>
          e.id === exam.id
            ? { ...e, is_public: newStatus, is_grades_released: newStatus }
            : e
        )
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update visibility");
    } finally {
      setTogglingVisibilityId(null);
    }
  };

  // Toggle Online Web Quiz Mode
  const handleToggleOnline = async (exam: ExamItem) => {
    setTogglingOnlineId(exam.id);
    const nextStatus = !exam.is_online_active;
    try {
      const res = await teacherApi.toggleExamOnline(exam.id, nextStatus);
      setExams((prev) =>
        prev.map((e) =>
          e.id === exam.id ? { ...e, is_online_active: res.is_online_active } : e
        )
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle online quiz mode");
    } finally {
      setTogglingOnlineId(null);
    }
  };

  // Toggle Grade & Reviewer Release
  const handleToggleGradesRelease = async (exam: ExamItem) => {
    setTogglingGradesId(exam.id);
    const nextStatus = !exam.is_grades_released;
    try {
      const res = await teacherApi.toggleExamGradesRelease(exam.id, nextStatus);
      setExams((prev) =>
        prev.map((e) =>
          e.id === exam.id
            ? {
                ...e,
                is_grades_released: res.is_grades_released,
                is_public: res.is_public,
              }
            : e
        )
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle grade release");
    } finally {
      setTogglingGradesId(null);
    }
  };

  // Open Dedicated Questionnaire Modal
  const openQuestionnaireModal = async (exam: ExamItem) => {
    setQuestionnaireExam(exam);
    setLoadingQuestionnaire(true);
    setQuestionnaireSuccess(null);
    setQuestionFilter("all");

    // Initialize answer keys state for the questionnaire modal
    const initialKeys: Record<number, string> = {};
    if (exam.answer_keys) {
      exam.answer_keys.forEach((ak) => {
        initialKeys[ak.question_number] = ak.correct_option;
      });
    }
    for (let i = 1; i <= exam.total_questions; i++) {
      if (!initialKeys[i]) initialKeys[i] = "A";
    }
    setQuestionnaireKeys(initialKeys);

    try {
      const fetchedQuestions = await teacherApi.getQuestionnaire(exam.id);
      const questionMap: Record<number, QuestionItem> = {};
      fetchedQuestions.forEach((q) => {
        questionMap[q.question_number] = q;
      });

      const fullList: QuestionItem[] = [];
      for (let i = 1; i <= exam.total_questions; i++) {
        if (questionMap[i]) {
          fullList.push(questionMap[i]);
        } else {
          fullList.push({
            question_number: i,
            question_text: "",
            option_a: "",
            option_b: "",
            option_c: "",
            option_d: "",
            explanation: "",
          });
        }
      }
      setQuestionnaireList(fullList);
      initialQuestionnaireSnapshotRef.current = JSON.stringify({
        questions: fullList,
        keys: initialKeys,
      });
    } catch {
      // Fallback to empty template
      const fullList: QuestionItem[] = [];
      for (let i = 1; i <= exam.total_questions; i++) {
        fullList.push({
          question_number: i,
          question_text: "",
          option_a: "",
          option_b: "",
          option_c: "",
          option_d: "",
          explanation: "",
        });
      }
      setQuestionnaireList(fullList);
      initialQuestionnaireSnapshotRef.current = JSON.stringify({
        questions: fullList,
        keys: initialKeys,
      });
    } finally {
      setLoadingQuestionnaire(false);
    }
  };

  const isQuestionnaireDirty = () => {
    if (!questionnaireExam) return false;
    const currentSnapshot = JSON.stringify({
      questions: questionnaireList,
      keys: questionnaireKeys,
    });
    return currentSnapshot !== initialQuestionnaireSnapshotRef.current;
  };

  const handleRequestCloseQuestionnaire = () => {
    if (isQuestionnaireDirty()) {
      setShowDiscardQuestionnaireConfirm(true);
    } else {
      setQuestionnaireExam(null);
    }
  };

  const handleSaveQuestionnaire = async () => {
    if (!questionnaireExam) return;
    setSavingQuestionnaire(true);
    setQuestionnaireSuccess(null);

    const questionsPayload = questionnaireList
      .filter((q) => q.question_text?.trim() || q.option_a || q.explanation)
      .map((q) => ({
        question_number: q.question_number,
        question_text: q.question_text?.trim() || `Question ${q.question_number}`,
        option_a: q.option_a || null,
        option_b: q.option_b || null,
        option_c: q.option_c || null,
        option_d: q.option_d || null,
        explanation: q.explanation || null,
      }));

    const keysPayload = Object.entries(questionnaireKeys).map(([qNum, opt]) => ({
      question_number: parseInt(qNum, 10),
      correct_option: opt,
    }));

    try {
      await teacherApi.updateQuestionnaire(questionnaireExam.id, questionsPayload, keysPayload);
      setQuestionnaireSuccess("Questionnaire and answer keys updated successfully!");
      initialQuestionnaireSnapshotRef.current = JSON.stringify({
        questions: questionnaireList,
        keys: questionnaireKeys,
      });
      setQuestionnaireExam((prev) =>
        prev
          ? {
              ...prev,
              answer_keys: keysPayload,
            }
          : null
      );
      await loadExams();
      setTimeout(() => setQuestionnaireSuccess(null), 3000);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save questionnaire");
    } finally {
      setSavingQuestionnaire(false);
    }
  };

  if (authLoading) {
    return <SkeletonDashboardPage role="teacher" />;
  }

  return (
    <div className="min-h-screen text-text-primary">
      <Navbar onOpenPasswordModal={() => setPasswordModalOpen(true)} />

      <main className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:pb-12 sm:px-6">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-xs text-text-muted">
          <Link href="/teacher/dashboard" className="hover:text-tan transition-colors">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-text-primary font-medium">Exams, Answer Keys & Reviewers</span>
        </div>

        {isBuilderOpen ? (
          /* Questionnaire & Answer Key Builder */
          <div className="space-y-6">
            <div className="space-y-4 border-b border-[#E5E5E5] dark:border-[#27272A]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleRequestCloseBuilder}
                    className="rounded-md border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] p-2 text-neutral-500 hover:text-[#111111] dark:hover:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
                    title="Back to Exams"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#111111] dark:text-[#FAFAFA]">
                      {editingExam ? "Edit Exam & Reviewer" : "Exam, Key & Reviewer Builder"}
                    </h1>
                    <p className="text-xs text-[#525252] dark:text-[#A1A1AA] mt-0.5">
                      Configure OMR answer keys for grading, and optionally add questions &amp; choices for student reviewer tracking.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickImportContext("builder");
                      setIsQuickImportOpen(true);
                    }}
                    className="flex items-center gap-1.5 rounded-md border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] px-3 py-1.5 text-xs font-medium text-[#111111] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
                    title="Paste formatted questionnaire text with answer keys to automatically populate the builder"
                  >
                    <ClipboardList className="h-3.5 w-3.5 text-neutral-500" />
                    Paste / Quick Import
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAiError(null);
                      setIsAiModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 rounded-md border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] px-3 py-1.5 text-xs font-medium text-[#111111] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
                    title={
                      aiQuota && aiQuota.remaining <= 0
                      ? `Generation quota reached (unlocks in ${aiQuota.resets_in_days}d)`
                      : "Auto-generate or replenish questions and answer keys from handout PDF or notes using AI"
                  }
                >
                  {aiQuota && aiQuota.remaining <= 0 ? (
                    <>
                      <Timer className="h-3.5 w-3.5 text-neutral-500" />
                      Fill from Handout (Limit Reached)
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3.5 w-3.5 text-neutral-500" />
                      Fill from Handout (AI)
                    </>
                  )}
                </button>
              </div>
              </div>

              {/* 2-Step Underline Tab Bar */}
              <div className="flex items-center gap-6 -mb-px">
                <button
                  type="button"
                  onClick={() => setBuilderTab("keys")}
                  className={`flex items-center gap-2 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    builderTab === "keys"
                      ? "border-[#111111] text-[#111111] dark:border-[#FAFAFA] dark:text-[#FAFAFA]"
                      : "border-transparent text-[#525252] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5 text-neutral-500" />
                  1. OMR Answer Keys
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderTab("questions")}
                  className={`flex items-center gap-2 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    builderTab === "questions"
                      ? "border-[#111111] text-[#111111] dark:border-[#FAFAFA] dark:text-[#FAFAFA]"
                      : "border-transparent text-[#525252] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 text-neutral-500" />
                  2. Questionnaire &amp; Reviewer
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveExam} className="space-y-6">
              {error && (
                <div className="flex items-center gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}

              {/* General Info Card */}
              <div className="glass-card rounded-2xl p-6 border border-border-default space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary mb-1">
                      Exam Title
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Midterm Examination in CS101"
                      className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 text-sm text-text-primary focus:border-steel focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-text-secondary mb-1">
                      Total Number of Questions (1 - 50)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={totalQuestions}
                      onChange={(e) => handleQuestionCountChange(parseInt(e.target.value) || 1)}
                      className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 text-sm text-text-primary focus:border-steel focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* Class Administration Notice */}
                <div className="flex items-center gap-3 rounded-xl bg-surface-base p-4 border border-border-default">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-tan-ghost border border-tan-border shrink-0">
                    <School className="h-5 w-5 text-tan" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-text-primary">
                      Class Quizzes & Grade Releases
                    </p>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      This exam serves as a questionnaire and answer key bank. You can assign it to your classes and activate online quizzes or release grades inside <strong>Class Sections</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Online Quiz Configuration Card */}
              <div className="rounded-md border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E5E5E5] dark:border-[#27272A] px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <Sliders className="h-4 w-4 text-neutral-500 shrink-0" />
                    <div>
                      <h3 className="text-sm font-semibold text-[#111111] dark:text-[#FAFAFA]">
                        Online Quiz Configuration
                      </h3>
                      <p className="text-xs text-[#525252] dark:text-[#A1A1AA]">
                        Configure student question rumbling, scrambled answer keys, and exam time limits
                      </p>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[#E5E5E5] dark:divide-[#27272A]">
                  {/* Shuffle Questions Row */}
                  <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div className="flex items-start gap-3">
                      <Shuffle className="h-4 w-4 text-neutral-500 mt-0.5 shrink-0" />
                      <div>
                        <label htmlFor="shuffleQuestionsToggle" className="text-xs font-semibold text-[#111111] dark:text-[#FAFAFA] cursor-pointer block">
                          Rumble Question &amp; Choice Order
                        </label>
                        <p className="text-xs text-[#525252] dark:text-[#A1A1AA] mt-0.5">
                          Randomizes question numbering (1..N) and choices (A–D) uniquely for each student.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      id="shuffleQuestionsToggle"
                      role="switch"
                      aria-checked={shuffleQuestions}
                      onClick={() => {
                        const next = !shuffleQuestions;
                        setShuffleQuestions(next);
                        if (next) {
                          setShuffleOptions(true);
                        }
                      }}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                        shuffleQuestions
                          ? "bg-[#111111] dark:bg-[#FAFAFA]"
                          : "bg-[#E5E5E5] dark:bg-[#27272A]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow transition duration-200 ${
                          shuffleQuestions
                            ? "translate-x-4 bg-white dark:bg-[#111111]"
                            : "translate-x-0 bg-white dark:bg-[#A1A1AA]"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Shuffle Options Row */}
                  <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div className="flex items-start gap-3">
                      <BookOpen className="h-4 w-4 text-neutral-500 mt-0.5 shrink-0" />
                      <div>
                        <label htmlFor="shuffleOptionsToggle" className="text-xs font-semibold text-[#111111] dark:text-[#FAFAFA] cursor-pointer block">
                          Scramble Choices (Dynamic Answer Key)
                        </label>
                        <p className="text-xs text-[#525252] dark:text-[#A1A1AA] mt-0.5">
                          Randomizes A, B, C, D choices per question while keeping server grading accurate.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      id="shuffleOptionsToggle"
                      role="switch"
                      aria-checked={shuffleOptions}
                      onClick={() => setShuffleOptions(!shuffleOptions)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                        shuffleOptions
                          ? "bg-[#111111] dark:bg-[#FAFAFA]"
                          : "bg-[#E5E5E5] dark:bg-[#27272A]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow transition duration-200 ${
                          shuffleOptions
                            ? "translate-x-4 bg-white dark:bg-[#111111]"
                            : "translate-x-0 bg-white dark:bg-[#A1A1AA]"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Exam Countdown Timer Row */}
                  <div className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <Timer className="h-4 w-4 text-neutral-500 mt-0.5 shrink-0" />
                        <div>
                          <label htmlFor="hasTimeLimitToggle" className="text-xs font-semibold text-[#111111] dark:text-[#FAFAFA] cursor-pointer block">
                            Exam Countdown Timer
                          </label>
                          <p className="text-xs text-[#525252] dark:text-[#A1A1AA] mt-0.5">
                            Enables a countdown timer and automatically submits the quiz when time expires.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        id="hasTimeLimitToggle"
                        role="switch"
                        aria-checked={hasTimeLimit}
                        onClick={() => setHasTimeLimit(!hasTimeLimit)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                          hasTimeLimit
                            ? "bg-[#111111] dark:bg-[#FAFAFA]"
                            : "bg-[#E5E5E5] dark:bg-[#27272A]"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow transition duration-200 ${
                            hasTimeLimit
                              ? "translate-x-4 bg-white dark:bg-[#111111]"
                              : "translate-x-0 bg-white dark:bg-[#A1A1AA]"
                          }`}
                        />
                      </button>
                    </div>

                  {/* Timer Duration Config */}
                  {hasTimeLimit && (
                    <div className="mt-4 pt-3 border-t border-[#E5E5E5] dark:border-[#27272A] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-semibold text-text-muted mr-1">Presets:</span>
                        {[15, 30, 45, 60, 90, 120].map((mins) => (
                          <button
                            type="button"
                            key={mins}
                            onClick={() => setTimeLimitMinutes(mins)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${timeLimitMinutes === mins ? "bg-steel text-white shadow-sm" : "bg-surface-overlay text-text-secondary hover:bg-surface-muted"}`}
                          >
                            {mins}m
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-xs text-text-muted font-medium">Custom Duration:</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={300}
                            value={timeLimitMinutes}
                            onChange={(e) => setTimeLimitMinutes(Math.max(1, Math.min(300, parseInt(e.target.value) || 1)))}
                            className="w-20 rounded-lg border border-border-emphasis bg-surface-base px-2.5 py-1 text-xs text-text-primary focus:border-steel focus:outline-none font-mono text-center font-bold"
                          />
                          <span className="text-xs text-text-muted font-medium">min</span>
                        </div>
                      </div>
                    </div>
                  )}
                  </div>
                </div>
              </div>

              {/* TAB 1: Answer Key Grid */}
              {builderTab === "keys" && (
                <div className="rounded-md border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 pb-3 border-b border-[#E5E5E5] dark:border-[#27272A]">
                    <div>
                      <h3 className="text-sm font-semibold text-[#111111] dark:text-[#FAFAFA] flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-neutral-500" />
                        Official Answer Key
                      </h3>
                      <p className="text-xs text-[#525252] dark:text-[#A1A1AA] mt-0.5">
                        Select the correct option (A, B, C, D) for each question to automatically grade scanned bubble sheets.
                      </p>
                    </div>

                    {/* Quick Fill Options */}
                    <div className="flex items-center gap-1 bg-[#FAFAFA] dark:bg-[#18181B] p-1 rounded-md border border-[#E5E5E5] dark:border-[#27272A] text-xs">
                      <span className="font-mono text-[11px] text-[#525252] dark:text-[#A1A1AA] px-2">Quick Fill:</span>
                      {["A", "B", "C", "D"].map((opt) => (
                        <button
                          type="button"
                          key={opt}
                          onClick={() => handleQuickFillAll(opt)}
                          className="h-6 px-2 rounded border border-transparent hover:border-[#E5E5E5] dark:hover:border-[#27272A] bg-white dark:bg-[#111113] font-mono text-xs font-semibold text-[#111111] dark:text-[#FAFAFA] hover:bg-[#111111] hover:text-white dark:hover:bg-[#FAFAFA] dark:hover:text-[#111111] transition-colors cursor-pointer"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                    {Array.from({ length: totalQuestions }, (_, i) => i + 1).map((qNum) => (
                      <div
                        key={qNum}
                        className="flex items-center justify-between rounded-md bg-[#FAFAFA] dark:bg-[#18181B] px-2.5 py-2 border border-[#E5E5E5] dark:border-[#27272A]"
                      >
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#525252] dark:text-[#A1A1AA]">
                          Q{qNum}
                        </span>
                        <div className="flex gap-1">
                          {["A", "B", "C", "D"].map((opt) => {
                            const isSelected = keys[qNum] === opt;
                            return (
                              <button
                                type="button"
                                key={opt}
                                onClick={() => setKeys({ ...keys, [qNum]: opt })}
                                className={`h-6 w-6 rounded font-mono text-xs font-semibold transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-[#111111] text-white dark:bg-[#FAFAFA] dark:text-[#111111]"
                                    : "border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#525252] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#FAFAFA]"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E5E5E5] dark:border-[#27272A] flex items-center justify-between">
                    <p className="text-xs text-[#525252] dark:text-[#A1A1AA]">
                      Want to attach full question texts and multiple-choice options for student reviewer?
                    </p>
                    <button
                      type="button"
                      onClick={() => setBuilderTab("questions")}
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#111111] dark:text-[#FAFAFA] hover:underline cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-neutral-500" />
                      Switch to Questionnaire Tab →
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: Questionnaire & Reviewer Content */}
              {builderTab === "questions" && (
                <div className="glass-card rounded-2xl p-6 border border-border-default space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-text-primary flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-tan" />
                        Questionnaire & Reviewer Details
                      </h3>
                      <p className="text-xs text-text-muted">
                        Add the question text, multiple choice labels, and explanations. When the exam is public, students can study these as a reviewer alongside their score!
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 max-h-150 overflow-y-auto pr-2">
                    {Array.from({ length: totalQuestions }, (_, i) => i + 1).map((qNum) => {
                      const q = questionsData[qNum] || {};
                      const correctKey = keys[qNum] || "A";

                      return (
                        <div
                          key={qNum}
                          className="rounded-2xl border border-border-default bg-surface-base p-4 space-y-3.5 hover:border-border-emphasis transition-colors"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border-default/60">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-text-secondary">
                                Question {qNum} of {totalQuestions}
                              </span>
                              {(() => {
                                const hasPrompt = !!q.question_text?.trim();
                                const hasChoices = !!(
                                  q.option_a?.trim() ||
                                  q.option_b?.trim() ||
                                  q.option_c?.trim() ||
                                  q.option_d?.trim()
                                );
                                if (hasPrompt && hasChoices) {
                                  return (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sage-ghost text-sage border border-sage-border">
                                      <CheckCircle2 className="h-2.5 w-2.5" />
                                      Question Ready
                                    </span>
                                  );
                                }
                                if (hasPrompt) {
                                  return (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-tan-ghost text-tan border border-tan-border">
                                      <CheckCircle2 className="h-2.5 w-2.5" />
                                      Question Added
                                    </span>
                                  );
                                }
                                return (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-surface-muted text-text-muted">
                                    No Question Yet
                                  </span>
                                );
                              })()}
                            </div>

                            {/* Quick Answer Key Picker for this question */}
                            <div className="flex items-center gap-1.5 bg-surface-overlay px-2 py-1 rounded-xl border border-border-default">
                              <span className="text-[11px] font-semibold text-text-muted flex items-center gap-1 mr-0.5">
                                <KeyRound className="h-3 w-3 text-sage" />
                                Answer Key:
                              </span>
                              {(["A", "B", "C", "D"] as const).map((opt) => {
                                const isSelected = correctKey === opt;
                                return (
                                  <button
                                    type="button"
                                    key={opt}
                                    onClick={() => setKeys({ ...keys, [qNum]: opt })}
                                    title={`Set ${opt} as answer key for Question ${qNum}`}
                                    className={`h-6 w-6 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                                      isSelected
                                        ? "bg-sage text-white shadow-md shadow-sage/30 scale-105 ring-2 ring-sage/40"
                                        : "bg-surface-base text-text-muted hover:bg-surface-subtle hover:text-text-primary"
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Question text */}
                          <div>
                            <textarea
                              rows={2}
                              placeholder={`Enter prompt for Question ${qNum}...`}
                              value={q.question_text || ""}
                              onChange={(e) =>
                                setQuestionsData({
                                  ...questionsData,
                                  [qNum]: { ...q, question_text: e.target.value },
                                })
                              }
                              className="w-full rounded-xl border border-border-emphasis bg-surface-overlay px-3 py-2 text-xs text-text-primary focus:border-steel focus:outline-none resize-y font-sans leading-relaxed"
                            />
                          </div>

                          {/* Options A - D */}
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="text-[11px] font-medium text-text-muted">
                                Choices (Click letter or Key pill to set correct answer)
                              </label>
                              <span className="text-[10px] text-text-muted font-mono">
                                Correct Key: <strong className="text-sage">{correctKey}</strong>
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {(["A", "B", "C", "D"] as const).map((opt) => {
                                const field = `option_${opt.toLowerCase()}` as keyof QuestionItem;
                                const isCorrect = correctKey === opt;

                                return (
                                  <div
                                    key={opt}
                                    className={`group flex items-center gap-2 rounded-xl border p-2 transition-all ${
                                      isCorrect
                                        ? "border-sage-border bg-sage-ghost/50 ring-1 ring-sage/30 shadow-sm"
                                        : "border-border-default bg-surface-overlay hover:border-border-emphasis"
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setKeys({ ...keys, [qNum]: opt })}
                                      title={
                                        isCorrect
                                          ? "Currently correct Answer Key"
                                          : `Click to set ${opt} as Answer Key`
                                      }
                                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold transition-all cursor-pointer ${
                                        isCorrect
                                          ? "bg-sage text-white shadow-sm ring-2 ring-sage/40"
                                          : "bg-surface-muted text-text-muted hover:bg-sage/20 hover:text-sage"
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                    <input
                                      type="text"
                                      placeholder={`Choice ${opt}`}
                                      value={(q[field] as string) || ""}
                                      onChange={(e) =>
                                        setQuestionsData({
                                          ...questionsData,
                                          [qNum]: { ...q, [field]: e.target.value },
                                        })
                                      }
                                      className="w-full bg-transparent text-xs text-text-primary focus:outline-none"
                                    />
                                    {isCorrect ? (
                                      <span className="flex items-center gap-1 text-[10px] text-sage font-bold px-2 py-0.5 rounded-md bg-sage/15 whitespace-nowrap border border-sage-border">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Key
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setKeys({ ...keys, [qNum]: opt })}
                                        className="text-[10px] text-text-muted hover:text-sage font-medium whitespace-nowrap px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-sage-ghost cursor-pointer"
                                        title={`Mark choice ${opt} as the correct answer key`}
                                      >
                                        Set key
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Explanation */}
                          <div>
                            <input
                              type="text"
                              placeholder="Reviewer explanation / notes (shown to students when reviewing their score)..."
                              value={q.explanation || ""}
                              onChange={(e) =>
                                setQuestionsData({
                                  ...questionsData,
                                  [qNum]: { ...q, explanation: e.target.value },
                                })
                              }
                              className="w-full rounded-xl border border-dashed border-border-emphasis bg-surface-overlay px-3 py-1.5 text-xs text-text-muted focus:text-text-primary focus:border-tan focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleRequestCloseBuilder}
                  className="rounded-md border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] px-5 py-2 text-xs font-medium text-[#111111] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2 rounded-md bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] px-6 py-2 text-xs font-semibold text-white dark:text-[#111111] transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Save Exam & Answer Keys"
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Main Exam List */
          <div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                  Exams, Answer Keys & Reviewers
                </h1>
                <p className="text-sm text-text-muted mt-1">
                  Manage answer keys for OMR grading and add questionnaire content for student reviewers.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAiError(null);
                    setIsAiModalOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] px-3.5 py-2 text-xs font-medium text-[#111111] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer whitespace-nowrap"
                  title={
                    aiQuota && aiQuota.remaining <= 0
                      ? `Generation quota reached (unlocks in ${aiQuota.resets_in_days}d)`
                      : "Upload a PDF or paste lecture notes to auto-generate exam questions and answer keys"
                  }
                >
                  {aiQuota && aiQuota.remaining <= 0 ? (
                    <>
                      <Timer className="h-4 w-4 text-neutral-500" />
                      Generate from Handout (Limit Reached)
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-4 w-4 text-neutral-500" />
                      Generate from Handout (AI)
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    openNewBuilder();
                    setQuickImportContext("builder");
                    setIsQuickImportOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-[#E5E5E5] dark:border-[#27272A] bg-white dark:bg-[#111113] px-3.5 py-2 text-xs font-medium text-[#111111] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer whitespace-nowrap"
                  title="Paste formatted questionnaire text with answer keys to quickly create an exam"
                >
                  <ClipboardList className="h-4 w-4 text-neutral-500" />
                  Quick Import / Paste
                </button>

                <button
                  onClick={openNewBuilder}
                  className="flex items-center justify-center gap-1.5 rounded-md bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] px-4 py-2 text-xs font-semibold text-white dark:text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Create Exam
                </button>
              </div>
            </div>

            {aiSuccessMessage && (
              <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl bg-sage-ghost border border-sage-border p-4 text-xs font-semibold text-sage animate-fade-in shadow-sm">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" />
                  <span>{aiSuccessMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAiSuccessMessage(null)}
                  className="text-text-muted hover:text-text-primary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* ── Blank Bubble Sheet Download Card ─────────────── */}
            <div className="mb-8 rounded-2xl border border-steel-border bg-steel-ghost p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-steel-ghost shrink-0">
                  <Printer className="h-5 w-5 text-steel" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-primary">Blank OMR Bubble Sheet</h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Download a blank answer sheet to print and distribute. Students shade bubbles by hand, then you scan it.
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <label className="text-xs text-text-muted">No. of Questions:</label>
                    <select
                      value={blankQuestions}
                      onChange={(e) => setBlankQuestions(Number(e.target.value))}
                      className="rounded-lg border border-border-emphasis bg-surface-overlay px-2 py-1 text-xs text-text-primary focus:border-steel focus:outline-none"
                    >
                      {[10, 20, 25, 30, 40, 50].map((n) => (
                        <option key={n} value={n}>{n} questions</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <button
                onClick={openPreview}
                disabled={previewLoading}
                className="flex items-center justify-center gap-2 rounded-xl bg-steel px-5 py-2.5 text-xs font-bold text-white hover:bg-steel-light transition-colors shrink-0 sm:self-center disabled:opacity-60"
              >
                {previewLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Printer className="h-4 w-4" />
                )}
                {previewLoading ? "Loading..." : "Preview & Download"}
              </button>
            </div>

            {loading ? (
              <SkeletonExamGrid count={3} />
            ) : error && exams.length === 0 ? (
              <div className="glass-card rounded-2xl p-12 text-center border border-border-default">
                <AlertCircle className="mx-auto h-12 w-12 text-burgundy-light mb-3" />
                <h3 className="text-lg font-bold text-text-primary">Couldn&apos;t load exams</h3>
                <p className="text-xs text-text-muted max-w-sm mx-auto mt-1 mb-6">{error}</p>
                <button
                  onClick={() => {
                    setError(null);
                    loadExams();
                  }}
                  className="rounded-xl gradient-bg-primary px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Retry
                </button>
              </div>
            ) : exams.length === 0 ? (
              <div className="glass-card rounded-2xl p-12 text-center border border-border-default">
                <FileSpreadsheet className="mx-auto h-12 w-12 text-text-faint mb-3" />
                <h3 className="text-lg font-bold text-text-primary">No Exams Created Yet</h3>
                <p className="text-xs text-text-muted max-w-sm mx-auto mt-1 mb-6">
                  Create an exam questionnaire manually, or let AI formulate questions and answer keys directly from course lecture notes.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={openNewBuilder}
                    className="rounded-xl gradient-bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-all cursor-pointer"
                  >
                    <Plus className="h-4 w-4 inline mr-1" />
                    Create First Exam
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openNewBuilder();
                      setQuickImportContext("builder");
                      setIsQuickImportOpen(true);
                    }}
                    className="flex items-center gap-2 rounded-xl border border-steel-border bg-steel-ghost px-5 py-2.5 text-xs font-bold text-steel hover:bg-steel/20 shadow-sm transition-all cursor-pointer"
                  >
                    <ClipboardList className="h-4 w-4" />
                    Quick Import / Paste
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAiError(null);
                      setIsAiModalOpen(true);
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-5 py-2.5 text-xs font-bold shadow-sm transition-all cursor-pointer ${
                      aiQuota && aiQuota.remaining <= 0
                        ? "border-tan-border bg-tan-ghost text-tan hover:bg-tan/20"
                        : "border-sage-border bg-sage-ghost text-sage hover:bg-sage/20"
                    }`}
                  >
                    {aiQuota && aiQuota.remaining <= 0 ? (
                      <>
                        <Timer className="h-4 w-4 text-tan" />
                        Generate from Handout (Limit Reached)
                      </>
                    ) : (
                      <>
                        <BookOpen className="h-4 w-4 text-sage" />
                        Generate from Handout (AI)
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {paginatedExams.map((exam) => {
                  const isOwner = exam.is_owner !== undefined ? exam.is_owner : true;
                  const isToggling = togglingVisibilityId === exam.id;
                  const questionCount = exam.questions?.filter((q) => q.question_text?.trim()).length || 0;
                  const isLocked = exam.is_public;

                  return (
                    <div
                      key={exam.id}
                      className="glass-card glass-card-hover rounded-2xl p-6 border border-border-default flex flex-col justify-between group transition-all"
                    >
                      <div>
                        {/* Header: Title and Delete */}
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h3 className="text-base font-bold text-text-primary group-hover:text-tan-light transition-colors leading-snug">
                            {exam.title}
                          </h3>
                          {isOwner && (
                            <button
                              onClick={() => setExamToDelete(exam)}
                              className="text-text-muted hover:text-burgundy-light hover:bg-burgundy-ghost rounded-lg transition-colors p-1.5 shrink-0"
                              title="Delete Exam"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        {/* Exam specs */}
                        <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted mb-3">
                          <span className="font-semibold text-text-secondary">{exam.total_questions} Questions</span>
                          <span>•</span>
                          <span className="text-sage font-mono font-medium">{exam.answer_keys.length} Keys Configured</span>
                          <span>•</span>
                          <span className={questionCount > 0 ? "text-tan font-medium" : "text-text-faint"}>
                            {questionCount > 0 ? `${questionCount} Questions in Reviewer` : "No Prompts Yet"}
                          </span>
                        </div>

                        {/* Online Quiz Configuration Badges */}
                        {(exam.has_time_limit || exam.shuffle_questions || exam.shuffle_options) && (
                          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                            {exam.has_time_limit && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-steel/15 text-steel-light border border-steel-border">
                                <Timer className="h-3 w-3" />
                                {exam.time_limit_minutes || 60}m Timer
                              </span>
                            )}
                            {exam.shuffle_questions && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-tan-ghost text-tan border border-tan-border">
                                <Shuffle className="h-3 w-3" />
                                Rumbled Questions
                              </span>
                            )}
                            {exam.shuffle_options && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-sage-ghost text-sage border border-sage-border">
                                <BookOpen className="h-3 w-3" />
                                Scrambled Keys
                              </span>
                            )}
                          </div>
                        )}

                        {/* Class Administration Notice */}
                        <div className="flex items-center gap-2.5 rounded-xl bg-surface-base p-2.5 border border-border-default text-xs text-text-muted my-3">
                          <School className="h-4 w-4 text-tan shrink-0" />
                          <span className="text-[11px] leading-tight">
                            To activate web quiz or release grades, assign this exam to your class in <strong>Class Sections</strong>.
                          </span>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="mt-4 space-y-2 pt-3 border-t border-border-default">
                        {isOwner && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              {/* Edit / View Answer Keys */}
                              <button
                                onClick={() => openEditBuilder(exam, "keys")}
                                className="flex items-center justify-center gap-1.5 rounded-xl border border-border-default bg-surface-overlay py-2 text-xs font-semibold text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
                                title="Edit answer keys"
                              >
                                <KeyRound className="h-3.5 w-3.5 text-tan" />
                                Edit Keys
                              </button>

                              {/* Questionnaire Modal Button */}
                              <button
                                onClick={() => openQuestionnaireModal(exam)}
                                className="flex items-center justify-center gap-1.5 rounded-xl border border-steel-border bg-steel/15 py-2 text-xs font-bold text-tan-light hover:bg-steel/25 transition-all cursor-pointer"
                                title="Edit questionnaire"
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                Questionnaire
                              </button>
                            </div>

                            {/* Print / Preview Bubble Sheet */}
                            <button
                              onClick={() => {
                                setBlankQuestions(exam.total_questions);
                                openPreview();
                              }}
                              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-subtle py-1.5 text-[11px] font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-muted transition-colors cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Preview Bubble Sheet ({exam.total_questions} Questions)
                            </button>
                          </div>
                        )}

                        {!isOwner && exam.is_public && (
                          <button
                            onClick={() => handleCloneExam(exam.id)}
                            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-subtle py-2 text-xs font-semibold text-text-primary hover:bg-surface-muted"
                          >
                            <Copy className="h-3.5 w-3.5 text-steel" />
                            Clone to My Exams
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                </div>
                <Pagination
                  currentPage={examPage}
                  totalPages={Math.ceil(exams.length / examPageSize)}
                  totalItems={exams.length}
                  pageSize={examPageSize}
                  onPageChange={setExamPage}
                  onPageSizeChange={setExamPageSize}
                  pageSizeOptions={[6, 9, 18]}
                  itemLabel="exams"
                />
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── Dedicated Questionnaire Editor Modal ────────────────── */}
      {questionnaireExam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={handleRequestCloseQuestionnaire}
        >
          <div
            className="relative flex flex-col bg-surface-overlay border border-border-emphasis rounded-2xl shadow-lg w-full max-w-4xl max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-default shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-tan" />
                  <h2 className="text-lg font-bold text-text-primary">
                    Questionnaire & Reviewer: {questionnaireExam.title}
                  </h2>
                </div>
                <p className="text-xs text-text-muted mt-0.5">
                  Write question prompts, multiple-choice choices, study explanations, and select correct answer keys.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuickImportContext("questionnaire");
                    setIsQuickImportOpen(true);
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-steel-border bg-steel-ghost px-3.5 py-1.5 text-xs font-bold text-steel hover:bg-steel/20 transition-all cursor-pointer shadow-sm"
                  title="Paste questionnaire text with answer keys to auto-fill"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  Paste / Quick Import
                </button>

                <button
                  onClick={handleRequestCloseQuestionnaire}
                  className="rounded-xl bg-surface-subtle p-2 text-text-secondary hover:bg-surface-muted hover:text-text-primary transition-colors cursor-pointer"
                  title="Close questionnaire"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Filter & Progress Bar */}
            <div className="flex items-center justify-between px-6 py-3 bg-surface-base border-b border-border-default shrink-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-text-muted font-medium">Filter:</span>
                <button
                  onClick={() => setQuestionFilter("all")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    questionFilter === "all"
                      ? "bg-steel text-white"
                      : "bg-surface-overlay text-text-secondary"
                  }`}
                >
                  All ({questionnaireList.length})
                </button>
                <button
                  onClick={() => setQuestionFilter("missing")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    questionFilter === "missing"
                      ? "bg-steel text-white"
                      : "bg-surface-overlay text-text-secondary"
                  }`}
                >
                  Missing Question ({questionnaireList.filter((q) => !q.question_text?.trim()).length})
                </button>
                <button
                  onClick={() => setQuestionFilter("completed")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    questionFilter === "completed"
                      ? "bg-steel text-white"
                      : "bg-surface-overlay text-text-secondary"
                  }`}
                >
                  Question Ready ({questionnaireList.filter((q) => q.question_text?.trim()).length})
                </button>
              </div>

              {questionnaireSuccess && (
                <div className="flex items-center gap-1.5 text-xs text-sage font-semibold animate-pulse">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{questionnaireSuccess}</span>
                </div>
              )}
            </div>

            {/* Questionnaire Questions List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {loadingQuestionnaire ? (
                <SkeletonQuestionnaireList count={4} />
              ) : (
                questionnaireList
                  .filter((q) => {
                    if (questionFilter === "missing") return !q.question_text?.trim();
                    if (questionFilter === "completed") return !!q.question_text?.trim();
                    return true;
                  })
                  .map((q) => {
                    const correctKey = questionnaireKeys[q.question_number] || "A";

                    return (
                      <div
                        key={q.question_number}
                        className="rounded-2xl border border-border-default bg-surface-base p-4 space-y-3.5 hover:border-border-emphasis transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border-default/60">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-text-secondary">
                              Question #{q.question_number}
                            </span>
                            {(() => {
                              const hasPrompt = !!q.question_text?.trim();
                              const hasChoices = !!(
                                q.option_a?.trim() ||
                                q.option_b?.trim() ||
                                q.option_c?.trim() ||
                                q.option_d?.trim()
                              );
                              if (hasPrompt && hasChoices) {
                                return (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sage-ghost text-sage border border-sage-border">
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    Question Ready
                                  </span>
                                );
                              }
                              if (hasPrompt) {
                                return (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-tan-ghost text-tan border border-tan-border">
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    Question Added
                                  </span>
                                );
                              }
                              return (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-surface-muted text-text-muted">
                                  No Question Yet
                                </span>
                              );
                            })()}
                          </div>

                          {/* Quick Answer Key Picker for this question */}
                          <div className="flex items-center gap-1.5 bg-surface-overlay px-2 py-1 rounded-xl border border-border-default">
                            <span className="text-[11px] font-semibold text-text-muted flex items-center gap-1 mr-0.5">
                              <KeyRound className="h-3 w-3 text-sage" />
                              Answer Key:
                            </span>
                            {(["A", "B", "C", "D"] as const).map((opt) => {
                              const isSelected = correctKey === opt;
                              return (
                                <button
                                  type="button"
                                  key={opt}
                                  onClick={() =>
                                    setQuestionnaireKeys((prev) => ({
                                      ...prev,
                                      [q.question_number]: opt,
                                    }))
                                  }
                                  title={`Select ${opt} as correct answer for Question ${q.question_number}`}
                                  className={`h-6 w-6 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                                    isSelected
                                      ? "bg-sage text-white shadow-md shadow-sage/30 scale-105 ring-2 ring-sage/40"
                                      : "bg-surface-base text-text-muted hover:bg-surface-subtle hover:text-text-primary"
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Question Text */}
                        <div>
                          <label className="block text-[11px] font-medium text-text-muted mb-1">
                            Question Prompt
                          </label>
                          <textarea
                            rows={2}
                            placeholder={`e.g. What is the powerhouse of the cell?`}
                            value={q.question_text || ""}
                            onChange={(e) => {
                              const updated = questionnaireList.map((item) =>
                                item.question_number === q.question_number
                                  ? { ...item, question_text: e.target.value }
                                  : item
                              );
                              setQuestionnaireList(updated);
                            }}
                            className="w-full rounded-xl border border-border-emphasis bg-surface-overlay px-3 py-2 text-xs text-text-primary focus:border-steel focus:outline-none"
                          />
                        </div>

                        {/* Options A - D */}
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="text-[11px] font-medium text-text-muted">
                              Choices (Click letter or Key pill to set correct answer)
                            </label>
                            <span className="text-[10px] text-text-muted font-mono">
                              Correct Key: <strong className="text-sage">{correctKey}</strong>
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {(["A", "B", "C", "D"] as const).map((opt) => {
                              const field = `option_${opt.toLowerCase()}` as keyof QuestionItem;
                              const isCorrect = correctKey === opt;

                              return (
                                <div
                                  key={opt}
                                  className={`group flex items-center gap-2 rounded-xl border p-2 transition-all ${
                                    isCorrect
                                      ? "border-sage-border bg-sage-ghost/50 ring-1 ring-sage/30 shadow-sm"
                                      : "border-border-default bg-surface-overlay hover:border-border-emphasis"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setQuestionnaireKeys((prev) => ({
                                        ...prev,
                                        [q.question_number]: opt,
                                      }))
                                    }
                                    title={
                                      isCorrect
                                        ? "Currently correct Answer Key"
                                        : `Click to set ${opt} as Answer Key`
                                    }
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold transition-all cursor-pointer ${
                                      isCorrect
                                        ? "bg-sage text-white shadow-sm ring-2 ring-sage/40"
                                        : "bg-surface-muted text-text-muted hover:bg-sage/20 hover:text-sage"
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                  <input
                                    type="text"
                                    placeholder={`Choice ${opt}`}
                                    value={(q[field] as string) || ""}
                                    onChange={(e) => {
                                      const updated = questionnaireList.map((item) =>
                                        item.question_number === q.question_number
                                          ? { ...item, [field]: e.target.value }
                                          : item
                                      );
                                      setQuestionnaireList(updated);
                                    }}
                                    className="w-full bg-transparent text-xs text-text-primary focus:outline-none"
                                  />
                                  {isCorrect ? (
                                    <span className="flex items-center gap-1 text-[10px] text-sage font-bold px-2 py-0.5 rounded-md bg-sage/15 whitespace-nowrap border border-sage-border">
                                      <CheckCircle2 className="h-3 w-3" />
                                      Key
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setQuestionnaireKeys((prev) => ({
                                          ...prev,
                                          [q.question_number]: opt,
                                        }))
                                      }
                                      className="text-[10px] text-text-muted hover:text-sage font-medium whitespace-nowrap px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-sage-ghost cursor-pointer"
                                      title={`Mark choice ${opt} as the correct answer key`}
                                    >
                                      Set key
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Explanation Note */}
                        <div>
                          <label className="block text-[11px] font-medium text-text-muted mb-1">
                            Reviewer Explanation / Hint (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="Why is this the correct answer? Explain to help students review..."
                            value={q.explanation || ""}
                            onChange={(e) => {
                              const updated = questionnaireList.map((item) =>
                                item.question_number === q.question_number
                                  ? { ...item, explanation: e.target.value }
                                  : item
                              );
                              setQuestionnaireList(updated);
                            }}
                            className="w-full rounded-xl border border-dashed border-border-emphasis bg-surface-overlay px-3 py-1.5 text-xs text-text-muted focus:text-text-primary focus:border-tan focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-border-default shrink-0 bg-surface-base">
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <span>
                  {questionnaireList.filter((q) => q.question_text?.trim()).length} of {questionnaireList.length} questions configured
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleRequestCloseQuestionnaire}
                  className="rounded-xl border border-border-emphasis bg-surface-subtle px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={savingQuestionnaire}
                  onClick={handleSaveQuestionnaire}
                  className="flex items-center gap-2 rounded-xl gradient-bg-primary px-5 py-2 text-xs font-bold text-white shadow-md shadow-steel/20 hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
                >
                  {savingQuestionnaire ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Questionnaire
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Discard Questionnaire Changes Confirmation Modal */}
      <ConfirmModal
        isOpen={showDiscardQuestionnaireConfirm}
        title="Discard Unsaved Changes?"
        message="You have unsaved changes in this questionnaire. If you exit now, any modifications to question prompts, choices, or answer keys will be lost."
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        icon={<AlertCircle className="h-5 w-5 text-tan" />}
        onConfirm={() => {
          setShowDiscardQuestionnaireConfirm(false);
          setQuestionnaireExam(null);
        }}
        onCancel={() => setShowDiscardQuestionnaireConfirm(false)}
      />

      {/* Discard Exam Builder Changes Confirmation Modal */}
      <ConfirmModal
        isOpen={showDiscardBuilderConfirm}
        title="Discard Unsaved Changes?"
        message="You have unsaved changes in this exam. If you go back now, your edits will be discarded."
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        icon={<AlertCircle className="h-5 w-5 text-tan" />}
        onConfirm={() => {
          setShowDiscardBuilderConfirm(false);
          setIsBuilderOpen(false);
        }}
        onCancel={() => setShowDiscardBuilderConfirm(false)}
      />

      {/* Delete Exam Confirmation Modal */}
      <ConfirmModal
        isOpen={!!examToDelete}
        loading={deletingExam}
        title="Delete Exam Questionnaire"
        message={`Are you sure you want to delete "${examToDelete?.title}"? All associated answer keys and scan submissions for this exam will be permanently removed.`}
        confirmText="Delete Exam"
        cancelText="Cancel"
        variant="danger"
        icon={<Trash2 className="h-5 w-5 text-burgundy-light" />}
        onConfirm={confirmDeleteExam}
        onCancel={() => setExamToDelete(null)}
      />

      <PasswordChangeModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
      />

      {/* ── PDF Preview Modal ──────────────────────────────────── */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={closePreview}
        >
          <div
            className="relative flex flex-col bg-surface-overlay border border-border-emphasis rounded-2xl shadow-lg w-full max-w-4xl"
            style={{ height: "90vh" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-border-default shrink-0">
              <div className="flex items-center gap-2">
                <Printer className="h-4 w-4 text-steel" />
                <span className="text-sm font-bold text-text-primary">
                  Blank OMR Bubble Sheet — {blankQuestions} Questions
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={downloadFromPreview}
                  className="flex items-center gap-1.5 rounded-xl bg-steel px-4 py-1.5 text-xs font-bold text-white hover:bg-steel-light transition-colors"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Download PDF
                </button>
                <button
                  onClick={closePreview}
                  className="flex items-center gap-1.5 rounded-xl bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Close
                </button>
              </div>
            </div>

            {/* PDF Viewer */}
            <iframe
              src={previewUrl}
              className="flex-1 w-full rounded-b-2xl bg-white"
              style={{ border: "none" }}
              title="Bubble Sheet Preview"
            />
          </div>
        </div>
      )}

      {/* ── AI Handout Exam Generator Modal ─────────────────── */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="glass-card rounded-2xl border border-border-default shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border-default shrink-0 bg-surface-overlay/40">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-ghost border border-sage-border text-sage">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-bold text-text-primary">
                      AI Exam Generator from Handout
                    </h2>
                    {aiQuota && (
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                        aiQuota.remaining > 0
                          ? "bg-sage-ghost text-sage border-sage-border"
                          : "bg-tan-ghost text-tan border-tan-border"
                      }`}>
                        {aiQuota.remaining > 0 ? (
                          <>
                            <BookOpen className="h-3 w-3 text-sage" />
                            {aiQuota.remaining} of {aiQuota.limit} available
                          </>
                        ) : (
                          <>
                            <Timer className="h-3 w-3 text-tan" />
                            Available again in {aiQuota.resets_in_days ?? 21}d
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted">
                    {aiQuota && aiQuota.remaining <= 0
                      ? `Monthly quota reached. Resets in ${aiQuota.resets_in_days} day${aiQuota.resets_in_days === 1 ? "" : "s"}.`
                      : "Upload lesson PDF or paste notes to automatically formulate questions, options, and answer keys"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!aiGenerating) setIsAiModalOpen(false);
                }}
                disabled={aiGenerating}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              {aiQuota && aiQuota.remaining <= 0 && (
                <div className="flex items-start gap-3 rounded-2xl bg-tan-ghost border border-tan-border p-4 text-xs">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-tan/20 text-tan">
                    <Timer className="h-4 w-4" />
                  </div>
                  <div className="space-y-1">
                    <strong className="block font-bold text-text-primary text-xs">
                      Exam Generator Limit Reached
                    </strong>
                    <p className="text-[11px] text-text-secondary leading-relaxed">
                      This automated feature is currently unavailable and taking a rest to keep shared AI resources balanced. It will be ready for you again in{" "}
                      <span className="font-bold text-tan">
                        {aiQuota.resets_in_days} day{aiQuota.resets_in_days === 1 ? "" : "s"}
                      </span>
                      .
                    </p>
                    <p className="text-[11px] text-text-muted leading-relaxed pt-0.5">
                      <strong>Note:</strong> You can continue creating exams manually, customizing answer keys, and printing bubble sheets anytime with zero limits!
                    </p>
                  </div>
                </div>
              )}

              {aiError && (
                <div className="flex items-start gap-2.5 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3.5 text-xs text-burgundy-light">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {/* Mode Switcher */}
              <div className="flex items-center gap-2 p-1 rounded-xl bg-surface-subtle border border-border-default">
                <button
                  type="button"
                  onClick={() => setAiInputMode("file")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
                    aiInputMode === "file"
                      ? "gradient-bg-primary text-white shadow-sm"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload PDF / Handout File
                </button>
                <button
                  type="button"
                  onClick={() => setAiInputMode("text")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
                    aiInputMode === "text"
                      ? "gradient-bg-primary text-white shadow-sm"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Paste Lesson Notes
                </button>
              </div>

              {/* File Input */}
              {aiInputMode === "file" ? (
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                    Select Course Handout / Module Document (.pdf, .txt, .md)
                  </label>
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-border-emphasis hover:border-sage rounded-2xl p-6 bg-surface-subtle/50 hover:bg-sage-ghost/20 cursor-pointer transition-all">
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,.docx"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setAiFile(file);
                        if (file && !aiCustomTitle) {
                          setAiCustomTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
                        }
                      }}
                      className="hidden"
                    />
                    <Upload className="h-8 w-8 text-sage mb-2" />
                    {aiFile ? (
                      <div className="text-center">
                        <span className="text-xs font-bold text-sage block">{aiFile.name}</span>
                        <span className="text-[11px] text-text-muted">
                          {(aiFile.size / 1024).toFixed(1)} KB • Click to choose a different file
                        </span>
                      </div>
                    ) : (
                      <div className="text-center">
                        <span className="text-xs font-semibold text-text-primary block">
                          Click to browse or drag & drop handout PDF
                        </span>
                        <span className="text-[11px] text-text-muted">Supports PDF, TXT, Markdown documents</span>
                      </div>
                    )}
                  </label>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                    Lecture Content / Course Notes
                  </label>
                  <textarea
                    rows={6}
                    value={aiRawText}
                    onChange={(e) => setAiRawText(e.target.value)}
                    placeholder="Paste definitions, lecture module text, chapter takeaways, or test objectives here..."
                    className="w-full rounded-xl border border-border-emphasis bg-surface-base p-3.5 text-xs text-text-primary focus:border-steel focus:outline-none font-mono"
                  />
                  {/* Sample buttons for quick test */}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-text-muted">Quick sample:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAiCustomTitle("Advance Database - Normalization & Transactions");
                        setAiRawText(`Database Management System (DBMS): Software managing digital databases.
ACID Properties: Atomicity, Consistency, Isolation, and Durability guarantees of transactions.
Atomicity: All operations in a transaction succeed completely, or the entire transaction is rolled back.
Consistency: Transactions must preserve database rules, integrity constraints, and cascades.
Isolation: Concurrent transactions execute independently without reading uncommitted intermediate states.
Durability: Committed transaction changes survive system crashes and power failures.
Normalization: Process of organizing relational tables to eliminate redundancy (1NF, 2NF, 3NF).
Primary Key: Unique, non-null column identifying each table row.
Foreign Key: Field linking to the Primary Key of another table, enforcing referential integrity.
SQL Index: B-Tree structure accelerating table search queries.`);
                      }}
                      className="text-[11px] font-semibold text-tan hover:underline"
                    >
                      Database Sample
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAiCustomTitle("Object-Oriented Programming (OOP)");
                        setAiRawText(`Encapsulation: Bundling data and methods into a single unit and restricting direct access to object internals.
Inheritance: Mechanism where a child class acquires fields and methods of a parent class.
Polymorphism: Ability of different objects to respond to the same interface or method call differently.
Abstraction: Hiding complex internal implementation details and displaying only the necessary interface to the user.
Constructor: Special method called when an object is instantiated to initialize its state.`);
                      }}
                      className="text-[11px] font-semibold text-tan hover:underline"
                    >
                      OOP Sample
                    </button>
                  </div>
                </div>
              )}

              {/* Title & Question Count Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border-default/60">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">
                    Exam Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={aiCustomTitle}
                    onChange={(e) => setAiCustomTitle(e.target.value)}
                    placeholder="e.g. Database Prelim Quiz"
                    className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2 text-xs text-text-primary focus:border-steel focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">
                    Number of Questions to Generate
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[5, 10, 15, 20, 25, 30, 50].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setAiQuestionCount(n)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                          aiQuestionCount === n
                            ? "bg-steel text-white font-bold shadow-sm"
                            : "bg-surface-subtle text-text-secondary hover:bg-surface-muted"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Question Style / Situational Scenarios Toggle */}
              <div className="pt-3 border-t border-border-default/60 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-text-secondary">
                    Question Formulation Style
                  </label>
                  <span className="text-[10px] text-text-muted">
                    {aiIncludeScenarios ? "Situational Scenarios Enabled" : "Direct Conceptual Only"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAiIncludeScenarios(true)}
                    className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      aiIncludeScenarios
                        ? "border-steel bg-steel-ghost/40 shadow-xs ring-1 ring-steel/30"
                        : "border-border-default bg-surface-base hover:border-border-emphasis opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-text-primary">
                        With Situational Scenarios
                      </span>
                      {aiIncludeScenarios && <CheckCircle2 className="h-4 w-4 text-steel" />}
                    </div>
                    <span className="text-[11px] text-text-muted mt-0.5 leading-snug">
                      50% practical workplace/computing application + 50% conceptual questions (no &quot;Scenario:&quot; label prefix).
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAiIncludeScenarios(false)}
                    className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      !aiIncludeScenarios
                        ? "border-steel bg-steel-ghost/40 shadow-xs ring-1 ring-steel/30"
                        : "border-border-default bg-surface-base hover:border-border-emphasis opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-text-primary">
                        Direct Conceptual & Definitions
                      </span>
                      {!aiIncludeScenarios && <CheckCircle2 className="h-4 w-4 text-steel" />}
                    </div>
                    <span className="text-[11px] text-text-muted mt-0.5 leading-snug">
                      100% direct definitions, functions, and key principles. No lengthy story or company scenarios.
                    </span>
                  </button>
                </div>
              </div>

              {/* Custom Prompt / Teacher's Instructions */}
              <div className="pt-3 border-t border-border-default/60">
                <button
                  type="button"
                  onClick={() => setShowCustomPromptBox(!showCustomPromptBox)}
                  className="flex items-center justify-between w-full text-left text-xs font-semibold text-text-secondary hover:text-text-primary py-1 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Sliders className="h-3.5 w-3.5 text-tan" />
                    <span>Customize AI Prompt / Teacher Specific Instructions (Optional)</span>
                  </span>
                  <span className="text-[11px] text-tan font-bold">
                    {showCustomPromptBox ? "Hide" : "+ Add Instructions"}
                  </span>
                </button>

                {showCustomPromptBox && (
                  <div className="mt-2 space-y-1.5 animate-fade-in">
                    <textarea
                      rows={3}
                      value={aiCustomInstructions}
                      onChange={(e) => setAiCustomInstructions(e.target.value)}
                      placeholder="e.g. Focus on AWS IAM and Security Groups; create challenging questions for graduating seniors; emphasize programming syntax and architectural models..."
                      className="w-full rounded-xl border border-border-emphasis bg-surface-base p-3 text-xs text-text-primary focus:border-steel focus:outline-none"
                    />
                    <p className="text-[10px] text-text-muted">
                      Your custom prompt will be directly embedded into Gemini&apos;s instructions to shape question topics and difficulty.
                    </p>
                  </div>
                )}
              </div>

              {/* Prompt & Examination Standards Inspector */}
              <div className="pt-3 border-t border-border-default/60">
                <button
                  type="button"
                  onClick={() => setShowPromptInspector(!showPromptInspector)}
                  className="flex items-center justify-between w-full text-left text-xs font-bold text-steel hover:text-steel-light transition-colors py-1 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-steel" />
                    <span>View AI Prompt & Examination Standards (STI College Standard)</span>
                  </span>
                  <ChevronRight className={`h-3.5 w-3.5 transition-transform ${showPromptInspector ? "rotate-90" : ""}`} />
                </button>

                {showPromptInspector && (
                  <div className="mt-2.5 rounded-xl bg-surface-base border border-border-default p-3.5 space-y-2.5 text-[11px] text-text-secondary animate-fade-in">
                    <p className="font-semibold text-text-primary">
                      Official STI College Exam Prompt Architecture:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-text-muted leading-relaxed">
                      <li><strong className="text-text-primary">50% Conceptual & Definitions:</strong> Questions paraphrase core concepts into clear, grammatically complete college test questions (e.g., <em>&quot;Which of the following describes the primary purpose of...&quot;</em>). No broken quotation fragments.</li>
                      <li><strong className="text-text-primary">50% Situational Scenarios:</strong> Practical computing, programming, and real-world system problem scenarios (e.g. <em>&quot;In a banking database, suppose a power outage occurs... Which ACID property guarantees recovery?&quot;</em> — written naturally without any &quot;Scenario:&quot; prefix).</li>
                      <li><strong className="text-text-primary">4 Complete Choices (A, B, C, D):</strong> Every single choice is a full, realistic term from the subject domain with plausible distractors (no incomplete words or ellipses).</li>
                      <li><strong className="text-text-primary">Randomized Keys & Explanations:</strong> Answer keys are randomly balanced across A, B, C, and D with educational explanations.</li>
                    </ul>
                    <div className="p-2.5 rounded-lg bg-surface-overlay text-[10px] font-mono text-text-faint overflow-x-auto border border-border-subtle">
                      <code>System Instruction: You are an expert college test creator and curriculum assessor at a Philippine higher education institution (such as STI College)... Formulate official multiple-choice questionnaires based on lesson handouts...</code>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 sm:p-5 border-t border-border-default shrink-0 flex items-center justify-between gap-3 bg-surface-overlay/40">
              <span className="text-[11px] text-text-muted flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-sage" />
                Powered by Google Gemini AI (Free Tier)
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  disabled={aiGenerating}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:bg-surface-muted transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                {aiQuota && aiQuota.remaining <= 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAiModalOpen(false);
                        openNewBuilder();
                        setQuickImportContext("builder");
                        setIsQuickImportOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-steel bg-steel-ghost hover:bg-steel/20 border border-steel-border transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      Paste / Quick Import
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAiModalOpen(false);
                        openNewBuilder();
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-text-primary bg-surface-muted hover:bg-surface-elevated border border-border-default transition-all cursor-pointer"
                    >
                      Build Manually
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleGenerateExamAi}
                  disabled={aiGenerating || (aiQuota !== null && aiQuota.remaining <= 0)}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl gradient-bg-primary text-xs font-bold text-white shadow-lg shadow-steel/20 hover:opacity-95 transition-all disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {aiGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Formulating Questions & Choices...
                    </>
                  ) : aiQuota && aiQuota.remaining <= 0 ? (
                    <>
                      <Timer className="h-4 w-4" />
                      Currently Unavailable (Ready in {aiQuota.resets_in_days ?? 21}d)
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-4 w-4" />
                      Generate {aiQuestionCount} Questions
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Quick Import Questionnaire & Answer Keys Modal ─────── */}
      <QuickImportModal
        isOpen={isQuickImportOpen}
        onClose={() => setIsQuickImportOpen(false)}
        onImport={
          quickImportContext === "questionnaire"
            ? handleImportIntoQuestionnaire
            : handleImportIntoBuilder
        }
        initialTitle={
          quickImportContext === "questionnaire" && questionnaireExam
            ? questionnaireExam.title
            : title
        }
        contextName={
          quickImportContext === "questionnaire" ? "Questionnaire" : "Exam Builder"
        }
        currentQuestionCount={
          quickImportContext === "questionnaire" && questionnaireExam
            ? questionnaireExam.total_questions
            : totalQuestions
        }
      />
    </div>
  );
}
