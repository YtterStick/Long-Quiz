"use client";

import { toast } from "@/components/ui/ToastProvider";
import React, { useEffect, useState, useMemo, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { teacher as teacherApi } from "@/lib/api";
import { Pagination } from "@/components/ui/Pagination";
import {
  School,
  Plus,
  Users,
  Upload,
  UserPlus,
  UserCheck,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ChevronLeft,
  Search,
  UserX,
  BookOpen,
  X,
  ArrowRight,
  ShieldCheck,
  Hash,
  KeyRound,
  Bell,
  IdCard,
  Globe,
  Lock,
  FileCheck,
  FileSpreadsheet,
  Monitor,
  Play,
  Activity,
  Pencil,
  LayoutGrid,
  Table as TableIcon,
  List,
  Clock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { PasswordChangeModal } from "@/components/PasswordChangeModal";
import {
  Skeleton,
  SkeletonSectionGrid,
  SkeletonDashboardPage,
} from "@/components/ui/Skeleton";
import { ConfirmModal } from "@/components/ConfirmModal";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { LiveExamMonitorModal } from "@/components/LiveExamMonitorModal";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { toTitleCaseName, formatCourseLabel } from "@/lib/format";

const SECTION_BADGE_COLORS = [
  "bg-steel-ghost text-steel border-steel-border hover:bg-steel/20",
  "bg-sage-ghost text-sage border-sage-border hover:bg-sage/20",
  "bg-tan-ghost text-tan border-tan-border hover:bg-tan/20",
  "bg-cream-ghost text-cream border-cream-border hover:bg-cream/20",
  "bg-burgundy-ghost text-burgundy-light border-burgundy-border hover:bg-burgundy/20",
] as const;

interface SectionItem {
  id: string;
  name: string;
  subject: string;
  created_at: string;
  student_count: number;
}

interface StudentItem {
  id: string;
  student_number: number;
  full_student_id?: string;
  section_id?: string | null;
  section?: {
    id: string;
    name: string;
    subject?: string;
  } | null;
  enrolled_sections?: Array<{
    id: string;
    name: string;
    subject: string;
  }>;
  user: {
    id: string;
    first_name: string;
    last_name: string;
    username: string;
    avatar_url?: string | null;
  };
  avatar_config?: string | null;
  bio?: string | null;
  temp_password?: string;
  has_pending_reset_request?: boolean;
}

interface SectionExamItem {
  id: string;
  section_id: string;
  exam_id: string;
  is_online_active: boolean;
  is_grades_released: boolean;
  is_started?: boolean;
  release_mode?: "FULL" | "SCORES_ONLY";
  created_at: string;
  exam?: {
    id: string;
    title: string;
    total_questions: number;
    is_public: boolean;
    has_time_limit?: boolean;
    time_limit_minutes?: number | null;
    answer_keys: Array<{ id: string; question_number: number; correct_option: string }>;
    questions?: Array<{
      id: string;
      question_number: number;
      question_text: string;
      option_a?: string | null;
      option_b?: string | null;
      option_c?: string | null;
      option_d?: string | null;
      explanation?: string | null;
    }>;
  };
  submission_count: number;
  average_score?: number | null;
  max_score?: number | null;
}

interface TeacherBankExamItem {
  id: string;
  title: string;
  total_questions: number;
  answer_keys: Array<{ id: string; question_number: number; correct_option: string }>;
  questions?: Array<{
    id: string;
    question_number: number;
    question_text: string;
  }>;
}

export default function TeacherSectionsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // Top-level navigation: Sections view vs Student Directory
  const [activeTab, setActiveTab] = useState<"sections" | "directory">("sections");

  const [sections, setSections] = useState<SectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  // Active selected section for managing students & exams
  const [selectedSection, setSelectedSection] = useState<SectionItem | null>(null);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  // Pagination states
  const [sectionsPage, setSectionsPage] = useState(1);
  const [sectionsPageSize, setSectionsPageSize] = useState(6);
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterPageSize, setRosterPageSize] = useState(9);
  const [dirPage, setDirPage] = useState(1);
  const [dirPageSize, setDirPageSize] = useState(12);
  const [secExamsPage, setSecExamsPage] = useState(1);
  const [secExamsPageSize, setSecExamsPageSize] = useState(6);

  // View modes: "grid" (Cards) | "table" | "list"
  const [rosterViewMode, setRosterViewMode] = useState<"grid" | "table" | "list">("grid");
  const [rosterSearch, setRosterSearch] = useState("");
  const [directoryViewMode, setDirectoryViewMode] = useState<"grid" | "table" | "list">("table");

  // Persistence ref to restore exact user position across browser refreshes
  const navHydratedRef = useRef(false);
  const pendingRestoreRef = useRef<{
    sectionId?: string | null;
    studentId?: string | null;
    monitorExamId?: string | null;
    rosterPage?: number;
    secExamsPage?: number;
    dirPage?: number;
  }>({});

  useEffect(() => {
    try {
      const savedRoster = localStorage.getItem("evalo_roster_view");
      if (savedRoster === "grid" || savedRoster === "table" || savedRoster === "list") {
        setRosterViewMode(savedRoster);
      }
      const savedDir = localStorage.getItem("evalo_dir_view");
      if (savedDir === "grid" || savedDir === "table" || savedDir === "list") {
        setDirectoryViewMode(savedDir);
      }

      const params = new URLSearchParams(window.location.search);
      const rawState = sessionStorage.getItem("evalo_teacher_sections_state");
      const parsed = rawState ? JSON.parse(rawState) : {};

      const tabParam = params.get("tab") || parsed.activeTab;
      if (tabParam === "sections" || tabParam === "directory") {
        setActiveTab(tabParam);
      }
      const subTabParam = params.get("subtab") || parsed.sectionViewTab;
      if (subTabParam === "students" || subTabParam === "exams") {
        setSectionViewTab(subTabParam);
      }
      if (parsed.directoryFilter === "all" || parsed.directoryFilter === "unassigned") {
        setDirectoryFilter(parsed.directoryFilter);
      }
      if (typeof parsed.directorySearch === "string") {
        setDirectorySearch(parsed.directorySearch);
      }
      if (typeof parsed.rosterSearch === "string") {
        setRosterSearch(parsed.rosterSearch);
      }
      if (typeof parsed.sectionsPage === "number" && parsed.sectionsPage > 0) {
        setSectionsPage(parsed.sectionsPage);
      }

      pendingRestoreRef.current = {
        sectionId: params.get("section") || parsed.selectedSectionId || null,
        studentId: params.get("student") || parsed.selectedStudentDetailId || null,
        monitorExamId: params.get("monitor") || parsed.monitoringExamId || null,
        rosterPage: typeof parsed.rosterPage === "number" ? parsed.rosterPage : 1,
        secExamsPage: typeof parsed.secExamsPage === "number" ? parsed.secExamsPage : 1,
        dirPage: typeof parsed.dirPage === "number" ? parsed.dirPage : 1,
      };
      if (pendingRestoreRef.current.dirPage && pendingRestoreRef.current.dirPage > 1) {
        setDirPage(pendingRestoreRef.current.dirPage);
      }
    } catch {
      // Ignore
    }
  }, []);

  const handleRosterViewModeChange = (mode: "grid" | "table" | "list") => {
    setRosterViewMode(mode);
    try {
      localStorage.setItem("evalo_roster_view", mode);
    } catch {
      // Ignore
    }
  };

  const handleDirectoryViewModeChange = (mode: "grid" | "table" | "list") => {
    setDirectoryViewMode(mode);
    try {
      localStorage.setItem("evalo_dir_view", mode);
    } catch {
      // Ignore
    }
  };

  // Sub-tabs inside selected section: "students" vs "exams"
  const [sectionViewTab, setSectionViewTab] = useState<"students" | "exams">("students");
  const [sectionExams, setSectionExams] = useState<SectionExamItem[]>([]);
  const [sectionExamsLoading, setSectionExamsLoading] = useState(false);
  const [teacherBankExams, setTeacherBankExams] = useState<TeacherBankExamItem[]>([]);
  const [isAssignExamOpen, setIsAssignExamOpen] = useState(false);
  const [assignSearch, setAssignSearch] = useState("");
  const [assigningExamId, setAssigningExamId] = useState<string | null>(null);
  const [examToUnassign, setExamToUnassign] = useState<SectionExamItem | null>(null);
  const [togglingSectionOnlineId, setTogglingSectionOnlineId] = useState<string | null>(null);
  const [togglingSectionGradesId, setTogglingSectionGradesId] = useState<string | null>(null);
  const [monitoringSectionExam, setMonitoringSectionExam] = useState<SectionExamItem | null>(null);

  // All students across application
  const [allStudents, setAllStudents] = useState<StudentItem[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [directorySearch, setDirectorySearch] = useState("");
  const [directoryFilter, setDirectoryFilter] = useState<"all" | "unassigned">("all");
  const [directorySectionFilter, setDirectorySectionFilter] = useState<string>("all");
  const [directorySort, setDirectorySort] = useState<{
    field: "name" | "id" | "section" | "status";
    dir: "asc" | "desc";
  }>({ field: "name", dir: "asc" });
  const [selectedDirIds, setSelectedDirIds] = useState<Set<string>>(new Set());
  const [bulkTargetSectionId, setBulkTargetSectionId] = useState<string>("");
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [copiedStudentId, setCopiedStudentId] = useState<string | null>(null);
  const [sectionPopoverStudentId, setSectionPopoverStudentId] = useState<string | null>(null);
  const [popoverUpdatingKey, setPopoverUpdatingKey] = useState<string | null>(null);

  useEffect(() => {
    if (!sectionPopoverStudentId) return;
    const closePopover = () => setSectionPopoverStudentId(null);
    document.addEventListener("click", closePopover);
    return () => document.removeEventListener("click", closePopover);
  }, [sectionPopoverStudentId]);

  // Student Info Detail Modal (Clicking any student in directory or roster)
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<StudentItem | null>(null);
  const [modalTargetSection, setModalTargetSection] = useState<string>("");
  const [updatingSection, setUpdatingSection] = useState(false);
  const [removingCourseId, setRemovingCourseId] = useState<string | null>(null);

  // Deletion / Unenroll confirm states
  const [sectionToDelete, setSectionToDelete] = useState<SectionItem | null>(null);
  const [studentToUnenroll, setStudentToUnenroll] = useState<StudentItem | null>(null);
  const [studentToPermanentlyDelete, setStudentToPermanentlyDelete] = useState<StudentItem | null>(null);

  // Modals
  const [isCreateSectionOpen, setIsCreateSectionOpen] = useState(false);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isEnrollExistingOpen, setIsEnrollExistingOpen] = useState(false);
  const [enrollSearch, setEnrollSearch] = useState("");
  const [enrollSectionFilter, setEnrollSectionFilter] = useState<string>("all");
  const [selectedEnrollIds, setSelectedEnrollIds] = useState<string[]>([]);
  const [bulkEnrolling, setBulkEnrolling] = useState(false);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [isCsvUploadOpen, setIsCsvUploadOpen] = useState(false);

  // Form states for creating student
  const [studentFirstName, setStudentFirstName] = useState("");
  const [studentLastName, setStudentLastName] = useState("");
  const [studentOmrId, setStudentOmrId] = useState("");
  const [studentTargetSection, setStudentTargetSection] = useState<string>("");
  const [newStudentCredentials, setNewStudentCredentials] = useState<{
    name: string;
    student_number: number;
    full_student_id: string;
    username: string;
    temp_password?: string;
  } | null>(null);

  // Form states for section
  const [sectionName, setSectionName] = useState("");
  const [sectionSubject, setSectionSubject] = useState("");

  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvResult, setCsvResult] = useState<{ created: number; students: StudentItem[] } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [detailCopied, setDetailCopied] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [tempPasswordIssued, setTempPasswordIssued] = useState<{
    studentName: string;
    username: string;
    fullStudentId: string;
    tempPassword: string;
  } | null>(null);
  const [copiedTempPassword, setCopiedTempPassword] = useState(false);

  // Edit Section & Subject Modal state
  const [editingSection, setEditingSection] = useState<SectionItem | null>(null);
  const [editSectionName, setEditSectionName] = useState("");
  const [editSectionSubject, setEditSectionSubject] = useState("");
  const [savingSection, setSavingSection] = useState(false);
  const [editSectionError, setEditSectionError] = useState<string | null>(null);

  // Edit Student Modal state
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
  const [editStudentFirstName, setEditStudentFirstName] = useState("");
  const [editStudentLastName, setEditStudentLastName] = useState("");
  const [editStudentNumber, setEditStudentNumber] = useState("");
  const [editStudentSectionId, setEditStudentSectionId] = useState("");
  const [savingStudent, setSavingStudent] = useState(false);
  const [editStudentError, setEditStudentError] = useState<string | null>(null);

  // Modal in-flight loading states
  const [deletingSection, setDeletingSection] = useState(false);
  const [unrollingStudent, setUnrollingStudent] = useState(false);
  const [permanentlyDeletingStudent, setPermanentlyDeletingStudent] = useState(false);
  const [unassigningExam, setUnassigningExam] = useState(false);

  useEffect(() => { 
    if (!authLoading && (!user || user.role !== "TEACHER")) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  const loadSections = async () => {
    setLoading(true);
    try {
      const data = await teacherApi.listSections();
      setSections(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load sections");
    } finally {
      setLoading(false);
    }
  };

  const loadAllStudents = async () => {
    setDirectoryLoading(true);
    try {
      const data = await teacherApi.listAllStudents();
      setAllStudents(data as StudentItem[]);
    } catch (err: unknown) {
      console.error("Failed to load student directory:", err);
    } finally {
      setDirectoryLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    if (user && user.role === "TEACHER") {
      setLoading(true);
      setDirectoryLoading(true);
      Promise.all([teacherApi.listSections(), teacherApi.listAllStudents()])
        .then(async ([sectionsData, studentsData]) => {
          if (ignore) return;
          setSections(sectionsData);
          const typedStudents = studentsData as StudentItem[];
          setAllStudents(typedStudents);

          const restore = pendingRestoreRef.current;
          if (restore.studentId) {
            const matchedSt = typedStudents.find((s) => s.id === restore.studentId);
            if (matchedSt) {
              setSelectedStudentDetail(matchedSt);
            }
          }

          if (restore.sectionId) {
            const target = restore.sectionId.toLowerCase();
            const matchedSec = sectionsData.find(
              (s) => s.id === restore.sectionId || s.name.toLowerCase() === target
            );
            if (matchedSec) {
              setSelectedSection(matchedSec);
              setStudentsLoading(true);
              setSectionExamsLoading(true);
              try {
                const [secStudents, secExams] = await Promise.all([
                  teacherApi.listStudents(matchedSec.id),
                  teacherApi.listSectionExams(matchedSec.id),
                ]);
                if (!ignore) {
                  setStudents(secStudents as StudentItem[]);
                  const typedExams = secExams as SectionExamItem[];
                  setSectionExams(typedExams);
                  if (restore.rosterPage && restore.rosterPage > 1) {
                    setRosterPage(restore.rosterPage);
                  }
                  if (restore.secExamsPage && restore.secExamsPage > 1) {
                    setSecExamsPage(restore.secExamsPage);
                  }
                  if (restore.monitorExamId) {
                    const matchedSe = typedExams.find((se) => se.exam_id === restore.monitorExamId);
                    if (matchedSe) {
                      setMonitoringSectionExam(matchedSe);
                    }
                  }
                }
              } catch (err) {
                console.error("Failed to restore section data:", err);
              } finally {
                if (!ignore) {
                  setStudentsLoading(false);
                  setSectionExamsLoading(false);
                }
              }
            }
          }
          navHydratedRef.current = true;
        })
        .catch((err: unknown) => {
          if (!ignore) setError(err instanceof Error ? err.message : "Failed to load sections");
          navHydratedRef.current = true;
        })
        .finally(() => {
          if (!ignore) {
            setLoading(false);
            setDirectoryLoading(false);
          }
        });
    }
    return () => {
      ignore = true;
    };
  }, [user]);

  // Continuously persist teacher sections navigation state so browser refresh stays in place
  useEffect(() => {
    if (!navHydratedRef.current || typeof window === "undefined") return;
    try {
      const statePayload = {
        activeTab,
        selectedSectionId: selectedSection?.id || null,
        sectionViewTab,
        selectedStudentDetailId: selectedStudentDetail?.id || null,
        monitoringExamId: monitoringSectionExam?.exam_id || null,
        directoryFilter,
        directorySearch,
        rosterSearch,
        sectionsPage,
        rosterPage,
        dirPage,
        secExamsPage,
      };
      sessionStorage.setItem("evalo_teacher_sections_state", JSON.stringify(statePayload));

      const url = new URL(window.location.href);
      if (selectedSection) {
        url.searchParams.set("section", selectedSection.id);
        url.searchParams.set("subtab", sectionViewTab);
        url.searchParams.delete("tab");
      } else {
        url.searchParams.delete("section");
        url.searchParams.delete("subtab");
        if (activeTab === "directory") {
          url.searchParams.set("tab", "directory");
        } else {
          url.searchParams.delete("tab");
        }
      }
      if (selectedStudentDetail) {
        url.searchParams.set("student", selectedStudentDetail.id);
      } else {
        url.searchParams.delete("student");
      }
      if (monitoringSectionExam) {
        url.searchParams.set("monitor", monitoringSectionExam.exam_id);
      } else {
        url.searchParams.delete("monitor");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {
      // Ignore storage errors
    }
  }, [
    activeTab,
    selectedSection,
    sectionViewTab,
    selectedStudentDetail,
    monitoringSectionExam,
    directoryFilter,
    directorySearch,
    rosterSearch,
    sectionsPage,
    rosterPage,
    dirPage,
    secExamsPage,
  ]);

  const loadStudents = async (sectionId: string) => {
    setStudentsLoading(true);
    try {
      const data = await teacherApi.listStudents(sectionId);
      setStudents(data as StudentItem[]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load students");
    } finally {
      setStudentsLoading(false);
    }
  };

  const loadSectionExams = async (sectionId: string) => {
    setSectionExamsLoading(true);
    try {
      const data = await teacherApi.listSectionExams(sectionId);
      setSectionExams(data as SectionExamItem[]);
    } catch (err: unknown) {
      console.error("Failed to load section exams:", err);
    } finally {
      setSectionExamsLoading(false);
    }
  };

  const loadTeacherBankExams = async () => {
    try {
      const data = await teacherApi.listExams(false);
      setTeacherBankExams(data as TeacherBankExamItem[]);
    } catch (err: unknown) {
      console.error("Failed to load teacher bank exams:", err);
    }
  };

  const handleOpenAssignModal = async () => {
    setAssignSearch("");
    setIsAssignExamOpen(true);
    await loadTeacherBankExams();
  };

  const handleAssignExamToSection = async (examId: string) => {
    if (!selectedSection) return;
    setAssigningExamId(examId);
    try {
      await teacherApi.assignExamToSection(selectedSection.id, examId);
      await loadSectionExams(selectedSection.id);
      setIsAssignExamOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to assign exam to class");
    } finally {
      setAssigningExamId(null);
    }
  };

  const confirmUnassignExam = async () => {
    if (!selectedSection || !examToUnassign) return;
    try {
      await teacherApi.unassignExamFromSection(selectedSection.id, examToUnassign.exam_id);
      setExamToUnassign(null);
      await loadSectionExams(selectedSection.id);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to unassign exam from class");
    }
  };

  const handleToggleSectionOnline = async (se: SectionExamItem) => {
    if (!selectedSection) return;
    setTogglingSectionOnlineId(se.id);
    const nextVal = !se.is_online_active;
    try {
      const res = await teacherApi.toggleSectionExamOnline(selectedSection.id, se.exam_id, nextVal);
      setSectionExams((prev) =>
        prev.map((item) => (item.id === se.id ? { ...item, is_online_active: res.is_online_active } : item))
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle online web quiz");
    } finally {
      setTogglingSectionOnlineId(null);
    }
  };

  const handleToggleSectionGrades = async (se: SectionExamItem) => {
    if (!selectedSection) return;
    setTogglingSectionGradesId(se.id);
    const nextVal = !se.is_grades_released;
    try {
      const res = await teacherApi.toggleSectionExamGrades(
        selectedSection.id,
        se.exam_id,
        nextVal,
        se.release_mode || "FULL"
      );
      setSectionExams((prev) =>
        prev.map((item) =>
          item.id === se.id
            ? { ...item, is_grades_released: res.is_grades_released, release_mode: res.release_mode }
            : item
        )
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle grade release");
    } finally {
      setTogglingSectionGradesId(null);
    }
  };

  const handleChangeReleaseMode = async (se: SectionExamItem, mode: "FULL" | "SCORES_ONLY") => {
    if (!selectedSection || (se.release_mode || "FULL") === mode) return;
    setTogglingSectionGradesId(se.id);
    try {
      const res = await teacherApi.toggleSectionExamGrades(selectedSection.id, se.exam_id, se.is_grades_released, mode);
      setSectionExams((prev) =>
        prev.map((item) =>
          item.id === se.id
            ? { ...item, is_grades_released: res.is_grades_released, release_mode: res.release_mode }
            : item
        )
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to change release mode");
    } finally {
      setTogglingSectionGradesId(null);
    }
  };

  const openStudentDetail = (s: StudentItem) => {
    // Prefer the enriched record from allStudents so enrolled_sections is always populated
    const enriched = allStudents.find((st) => st.id === s.id) || s;
    setSelectedStudentDetail(enriched);
    setModalTargetSection("");
    setDetailCopied(false);
    setTempPasswordIssued(null);
    setCopiedTempPassword(false);
  };

  const handleDirectPasswordReset = async () => {
    if (!selectedStudentDetail) return;
    setResettingPassword(true);
    try {
      const res = await teacherApi.resetStudentPassword(selectedStudentDetail.id);
      setTempPasswordIssued({
        studentName: res.student_name,
        username: res.username,
        fullStudentId: res.full_student_id,
        tempPassword: res.temp_password,
      });
      await loadAllStudents();
      if (selectedSection) {
        await loadStudents(selectedSection.id);
      }
      const refreshed = (await teacherApi.listAllStudents()).find((st) => st.id === selectedStudentDetail.id);
      if (refreshed) {
        setSelectedStudentDetail(refreshed as StudentItem);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reset student password");
    } finally {
      setResettingPassword(false);
    }
  };

  const handleCopyTempPassword = () => {
    if (!tempPasswordIssued) return;
    const text = `LongQuiz Login Credentials\nStudent: ${tempPasswordIssued.studentName}\nStudent ID: ${tempPasswordIssued.fullStudentId}\nUsername: ${tempPasswordIssued.username}\nTemporary Password: ${tempPasswordIssued.tempPassword}\n\n* You will be prompted to set your personal password upon sign-in.`;
    navigator.clipboard.writeText(text);
    setCopiedTempPassword(true);
    setTimeout(() => setCopiedTempPassword(false), 2000);
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await teacherApi.createSection({ name: sectionName, subject: sectionSubject });
      setSectionName("");
      setSectionSubject("");
      setIsCreateSectionOpen(false);
      await loadSections();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create section");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDeleteSection = async () => {
    if (!sectionToDelete) return;
    setDeletingSection(true);
    try {
      await teacherApi.deleteSection(sectionToDelete.id);
      if (selectedSection?.id === sectionToDelete.id) setSelectedSection(null);
      setSectionToDelete(null);
      await loadSections();
      await loadAllStudents();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete section");
    } finally {
      setDeletingSection(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const targetSec = selectedSection?.id || (studentTargetSection ? studentTargetSection : undefined);
      const res = await teacherApi.createStudent({
        first_name: studentFirstName.trim(),
        last_name: studentLastName.trim(),
        student_number: studentOmrId.trim() || undefined,
        section_id: targetSec,
      });

      setNewStudentCredentials({
        name: `${studentFirstName.trim()} ${studentLastName.trim()}`,
        student_number: res.student_number,
        full_student_id: res.full_student_id || `02000${String(res.student_number).padStart(6, "0")}`,
        username: res.user.username,
        temp_password: res.temp_password,
      });

      setStudentFirstName("");
      setStudentLastName("");
      setStudentOmrId("");
      setStudentTargetSection("");

      if (selectedSection) {
        await loadStudents(selectedSection.id);
      }
      await loadSections();
      await loadAllStudents();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add student");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnrollExisting = async (studentId: string) => {
    if (!selectedSection) return;
    setEnrollingId(studentId);
    try {
      await teacherApi.enrollStudent(selectedSection.id, studentId);
      setSelectedEnrollIds((prev) => prev.filter((id) => id !== studentId));
      await loadStudents(selectedSection.id);
      await loadSections();
      await loadAllStudents();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to enroll student");
    } finally {
      setEnrollingId(null);
    }
  };

  const handleToggleEnrollSelect = (studentId: string) => {
    setSelectedEnrollIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleBulkEnrollSelected = async () => {
    if (!selectedSection || selectedEnrollIds.length === 0) return;
    setBulkEnrolling(true);
    try {
      const results = await Promise.allSettled(
        selectedEnrollIds.map((sid) => teacherApi.enrollStudent(selectedSection.id, sid))
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - succeeded;
      setSelectedEnrollIds([]);
      await loadStudents(selectedSection.id);
      await loadSections();
      await loadAllStudents();
      if (failed === 0) {
        toast.success(`Enrolled ${succeeded} student${succeeded === 1 ? "" : "s"} into ${selectedSection.name}.`);
      } else {
        toast.error(`Enrolled ${succeeded}, failed ${failed}.`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to enroll selected students");
    } finally {
      setBulkEnrolling(false);
    }
  };

  const handleModalUpdateSection = async () => {
    if (!selectedStudentDetail || !modalTargetSection) return;
    setUpdatingSection(true);
    try {
      const updated = await teacherApi.enrollStudent(modalTargetSection, selectedStudentDetail.id);
      setModalTargetSection("");
      setSelectedStudentDetail(updated as StudentItem);
      await Promise.all([
        loadAllStudents(),
        loadSections(),
        ...(selectedSection ? [loadStudents(selectedSection.id)] : []),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to enroll student into course");
    } finally {
      setUpdatingSection(false);
    }
  };

  const handleModalUnenroll = async (sectionIdToRemove?: string) => {
    const targetSecId = sectionIdToRemove || selectedStudentDetail?.section_id;
    if (!selectedStudentDetail || !targetSecId) return;
    setRemovingCourseId(targetSecId);
    try {
      await teacherApi.unenrollStudent(targetSecId, selectedStudentDetail.id);
      setSelectedStudentDetail((prev) =>
        prev
          ? {
              ...prev,
              enrolled_sections: (prev.enrolled_sections || []).filter((s) => s.id !== targetSecId),
            }
          : null
      );
      await Promise.all([
        loadAllStudents(),
        loadSections(),
        ...(selectedSection ? [loadStudents(selectedSection.id)] : []),
      ]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to remove student from course");
    } finally {
      setRemovingCourseId(null);
    }
  };

  const handleCsvUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSection || !csvFile) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await teacherApi.addStudentsCSV(selectedSection.id, csvFile);
      setCsvResult(res as { created: number; students: StudentItem[] });
      setCsvFile(null);
      await loadStudents(selectedSection.id);
      await loadSections();
      await loadAllStudents();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "CSV Upload failed");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmUnenrollStudent = async () => {
    if (!studentToUnenroll || !selectedSection) return;
    setUnrollingStudent(true);
    try {
      await teacherApi.unenrollStudent(selectedSection.id, studentToUnenroll.id);
      const sId = selectedSection.id;
      setStudentToUnenroll(null);
      await loadStudents(sId);
      await loadSections();
      await loadAllStudents();
      if (selectedStudentDetail?.id === studentToUnenroll.id) {
        setSelectedStudentDetail(null);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to unenroll student");
    } finally {
      setUnrollingStudent(false);
    }
  };

  const confirmPermanentDeleteStudent = async () => {
    if (!studentToPermanentlyDelete) return;
    setPermanentlyDeletingStudent(true);
    try {
      await teacherApi.deleteStudent(studentToPermanentlyDelete.id);
      const sId = studentToPermanentlyDelete.section_id || selectedSection?.id;
      setStudentToPermanentlyDelete(null);
      if (selectedStudentDetail?.id === studentToPermanentlyDelete.id) {
        setSelectedStudentDetail(null);
      }
      if (sId && selectedSection) {
        await loadStudents(sId);
      }
      await loadSections();
      await loadAllStudents();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete student account");
    } finally {
      setPermanentlyDeletingStudent(false);
    }
  };

  const openEditSectionModal = (sec: SectionItem) => {
    setEditingSection(sec);
    setEditSectionName(sec.name);
    setEditSectionSubject(sec.subject);
    setEditSectionError(null);
  };

  const handleSaveSectionEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    if (!editSectionName.trim() || !editSectionSubject.trim()) {
      setEditSectionError("Section name and subject name are required.");
      return;
    }
    setSavingSection(true);
    setEditSectionError(null);
    try {
      const updated = await teacherApi.updateSection(editingSection.id, {
        name: editSectionName.trim(),
        subject: editSectionSubject.trim(),
      });
      setSections((prev) =>
        prev.map((s) =>
          s.id === updated.id ? { ...s, name: updated.name, subject: updated.subject } : s
        )
      );
      if (selectedSection?.id === updated.id) {
        setSelectedSection((prev) =>
          prev ? { ...prev, name: updated.name, subject: updated.subject } : null
        );
      }
      setEditingSection(null);
    } catch (err: unknown) {
      setEditSectionError(err instanceof Error ? err.message : "Failed to update section");
    } finally {
      setSavingSection(false);
    }
  };

  const openEditStudentModal = (s: StudentItem) => {
    setEditingStudent(s);
    setEditStudentFirstName(s.user.first_name);
    setEditStudentLastName(s.user.last_name);
    setEditStudentNumber(String(s.student_number));
    setEditStudentSectionId(s.section_id || "");
    setEditStudentError(null);
  };

  const handleSaveStudentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    if (!editStudentFirstName.trim() || !editStudentLastName.trim()) {
      setEditStudentError("First name and last name are required.");
      return;
    }
    setSavingStudent(true);
    setEditStudentError(null);
    try {
      const res = await teacherApi.updateStudent(editingStudent.id, {
        first_name: editStudentFirstName.trim(),
        last_name: editStudentLastName.trim(),
        student_number: editStudentNumber.trim() ? editStudentNumber.trim() : undefined,
      });
      await loadAllStudents();
      if (selectedSection) {
        await loadStudents(selectedSection.id);
      }
      if (selectedStudentDetail?.id === editingStudent.id) {
        setSelectedStudentDetail((prev) =>
          prev
            ? {
                ...prev,
                student_number: res.student_number,
                full_student_id: res.full_student_id,
                section_id: res.section_id,
                section: res.section,
                enrolled_sections: (res as StudentItem).enrolled_sections ?? prev.enrolled_sections,
                user: {
                  ...prev.user,
                  first_name: res.user.first_name,
                  last_name: res.user.last_name,
                },
              }
            : null
        );
      }
      setEditingStudent(null);
    } catch (err: unknown) {
      setEditStudentError(err instanceof Error ? err.message : "Failed to update student");
    } finally {
      setSavingStudent(false);
    }
  };

  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    [sections]
  );

  const getSectionBadgeClass = (sectionId?: string | null) => {
    if (!sectionId) return SECTION_BADGE_COLORS[0];
    const idx = sortedSections.findIndex((sec) => sec.id === sectionId);
    return SECTION_BADGE_COLORS[(idx >= 0 ? idx : 0) % SECTION_BADGE_COLORS.length];
  };

  // Filter students for Student Directory tab
  const filteredDirectoryStudents = useMemo(() => {
    return allStudents.filter((s) => {
      const enrolledCount = s.enrolled_sections?.length ?? (s.section ? 1 : 0);
      if (directoryFilter === "unassigned" && enrolledCount > 0) return false;
      if (directorySectionFilter !== "all") {
        const inTargetSection =
          s.enrolled_sections?.some((sec) => sec.id === directorySectionFilter) ||
          s.section_id === directorySectionFilter;
        if (!inTargetSection) return false;
      }
      if (!directorySearch.trim()) return true;
      const term = directorySearch.toLowerCase().trim();
      const fullName = `${s.user.first_name} ${s.user.last_name}`.toLowerCase();
      const idStr = `02000${String(s.student_number).padStart(6, "0")}`;
      const rawId = String(s.student_number);
      const userStr = s.user.username.toLowerCase();
      return (
        fullName.includes(term) ||
        idStr.includes(term) ||
        rawId.includes(term) ||
        userStr.includes(term)
      );
    });
  }, [allStudents, directoryFilter, directorySectionFilter, directorySearch]);

  const sortedDirectoryStudents = useMemo(() => {
    const list = [...filteredDirectoryStudents];
    const mult = directorySort.dir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (directorySort.field === "id") {
        return (a.student_number - b.student_number) * mult;
      }
      if (directorySort.field === "section") {
        const secA = a.enrolled_sections?.[0]?.name || a.section?.name || "\uffff";
        const secB = b.enrolled_sections?.[0]?.name || b.section?.name || "\uffff";
        return secA.localeCompare(secB, undefined, { numeric: true }) * mult;
      }
      if (directorySort.field === "status") {
        const stA = a.has_pending_reset_request ? 0 : 1;
        const stB = b.has_pending_reset_request ? 0 : 1;
        return (stA - stB) * mult;
      }
      const nameA = `${a.user.first_name} ${a.user.last_name}`.toLowerCase();
      const nameB = `${b.user.first_name} ${b.user.last_name}`.toLowerCase();
      return nameA.localeCompare(nameB) * mult;
    });
    return list;
  }, [filteredDirectoryStudents, directorySort]);

  const handleSortDirectory = (field: "name" | "id" | "section" | "status") => {
    setDirectorySort((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { field, dir: "asc" }
    );
  };

  const handleCopyStudentId = (e: React.MouseEvent, studentId: string, fullId: string) => {
    e.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(fullId);
    }
    setCopiedStudentId(studentId);
    setTimeout(() => {
      setCopiedStudentId((curr) => (curr === studentId ? null : curr));
    }, 1500);
  };

  const handleToggleSelectStudent = (e: React.MouseEvent | React.ChangeEvent, studentId: string) => {
    e.stopPropagation();
    setSelectedDirIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  const handleQuickSectionToggle = async (
    e: React.MouseEvent,
    student: StudentItem,
    sectionId: string,
    isEnrolled: boolean
  ) => {
    e.stopPropagation();
    const key = `${student.id}:${sectionId}`;
    setPopoverUpdatingKey(key);
    try {
      if (isEnrolled) {
        await teacherApi.unenrollStudent(sectionId, student.id);
      } else {
        await teacherApi.enrollStudent(sectionId, student.id);
      }
      await Promise.all([loadAllStudents(), loadSections()]);
      setSectionPopoverStudentId(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update section assignment");
    } finally {
      setPopoverUpdatingKey(null);
    }
  };

  const handleBulkAssignSection = async () => {
    if (!bulkTargetSectionId || selectedDirIds.size === 0) return;
    setBulkProcessing(true);
    try {
      await Promise.allSettled(
        Array.from(selectedDirIds).map((stuId) =>
          teacherApi.enrollStudent(bulkTargetSectionId, stuId)
        )
      );
      await Promise.all([loadAllStudents(), loadSections()]);
      setSelectedDirIds(new Set());
      setBulkTargetSectionId("");
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleBulkRemoveFromRoster = async () => {
    if (selectedDirIds.size === 0) return;
    setBulkProcessing(true);
    try {
      const targetStudents = allStudents.filter((s) => selectedDirIds.has(s.id));
      const tasks: Array<Promise<unknown>> = [];
      for (const s of targetStudents) {
        if (directorySectionFilter !== "all") {
          tasks.push(teacherApi.unenrollStudent(directorySectionFilter, s.id));
        } else {
          const secIds = new Set<string>(
            s.enrolled_sections?.map((sec) => sec.id) || (s.section_id ? [s.section_id] : [])
          );
          for (const secId of secIds) {
            tasks.push(teacherApi.unenrollStudent(secId, s.id));
          }
        }
      }
      await Promise.allSettled(tasks);
      await Promise.all([loadAllStudents(), loadSections()]);
      setSelectedDirIds(new Set());
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleExportDirectoryCsv = (onlySelected = false) => {
    const rowsSource = onlySelected
      ? sortedDirectoryStudents.filter((s) => selectedDirIds.has(s.id))
      : sortedDirectoryStudents;
    if (rowsSource.length === 0) return;
    const esc = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const header = ["Student ID", "OMR Code", "Full Name", "Username", "Sections", "Status"].join(",");
    const lines = rowsSource.map((s) => {
      const omr = String(s.student_number).padStart(6, "0");
      const fullId = `02000${omr}`;
      const name = toTitleCaseName(`${s.user.first_name} ${s.user.last_name}`);
      const secs = (s.enrolled_sections || []).map((sec) => sec.name).join(" | ") || "Unassigned";
      const status = s.has_pending_reset_request ? "Reset Requested" : "Active";
      return [esc(fullId), esc(omr), esc(name), esc(s.user.username), esc(secs), esc(status)].join(",");
    });
    const csvContent = [header, ...lines].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = onlySelected ? "selected_students_omr.csv" : "student_directory_omr.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Reset pagination when search / active section changes (after initial hydration)
  useEffect(() => {
    if (!navHydratedRef.current) return;
    setDirPage(1);
  }, [directorySearch, directoryFilter, directorySectionFilter, dirPageSize]);

  // Filter students in current section roster
  const filteredRosterStudents = useMemo(() => {
    if (!rosterSearch.trim()) return students;
    const term = rosterSearch.toLowerCase().trim();
    return students.filter((s) => {
      const fullName = `${s.user.first_name} ${s.user.last_name}`.toLowerCase();
      const idStr = `02000${String(s.student_number).padStart(6, "0")}`;
      const rawId = String(s.student_number);
      const userStr = s.user.username.toLowerCase();
      return (
        fullName.includes(term) ||
        idStr.includes(term) ||
        rawId.includes(term) ||
        userStr.includes(term)
      );
    });
  }, [students, rosterSearch]);

  useEffect(() => {
    if (!navHydratedRef.current) return;
    setRosterPage(1);
  }, [selectedSection, rosterSearch, rosterPageSize]);

  useEffect(() => {
    if (!navHydratedRef.current) return;
    setSecExamsPage(1);
  }, [selectedSection, secExamsPageSize]);

  const paginatedSections = useMemo(() => {
    const start = (sectionsPage - 1) * sectionsPageSize;
    return sections.slice(start, start + sectionsPageSize);
  }, [sections, sectionsPage, sectionsPageSize]);

  const paginatedRosterStudents = useMemo(() => {
    const start = (rosterPage - 1) * rosterPageSize;
    return filteredRosterStudents.slice(start, start + rosterPageSize);
  }, [filteredRosterStudents, rosterPage, rosterPageSize]);

  const paginatedDirectoryStudents = useMemo(() => {
    const start = (dirPage - 1) * dirPageSize;
    return sortedDirectoryStudents.slice(start, start + dirPageSize);
  }, [sortedDirectoryStudents, dirPage, dirPageSize]);

  const allVisibleSelected =
    paginatedDirectoryStudents.length > 0 &&
    paginatedDirectoryStudents.every((s) => selectedDirIds.has(s.id));

  const handleToggleSelectAllVisible = () => {
    setSelectedDirIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        paginatedDirectoryStudents.forEach((s) => next.delete(s.id));
      } else {
        paginatedDirectoryStudents.forEach((s) => next.add(s.id));
      }
      return next;
    });
  };

  const paginatedSectionExams = useMemo(() => {
    const start = (secExamsPage - 1) * secExamsPageSize;
    return sectionExams.slice(start, start + secExamsPageSize);
  }, [sectionExams, secExamsPage, secExamsPageSize]);

  // Filter available students for enrolling into the current section
  const availableToEnroll = allStudents.filter((s) => {
    if (!selectedSection) return false;
    // Don't show if already in current section's roster
    if (students.some((st) => st.id === s.id)) return false;
    if (s.enrolled_sections?.some((sec) => sec.id === selectedSection.id)) return false;
    if (enrollSectionFilter === "unassigned") {
      if ((s.enrolled_sections?.length ?? (s.section ? 1 : 0)) > 0) return false;
    } else if (enrollSectionFilter !== "all") {
      const inFilteredSec =
        s.enrolled_sections?.some((sec) => sec.id === enrollSectionFilter) ||
        s.section_id === enrollSectionFilter;
      if (!inFilteredSec) return false;
    }
    if (!enrollSearch.trim()) return true;
    const term = enrollSearch.toLowerCase().trim();
    const fullName = `${s.user.first_name} ${s.user.last_name}`.toLowerCase();
    const idStr = `02000${String(s.student_number).padStart(6, "0")}`;
    const fullId = (s.full_student_id || "").toLowerCase();
    const rawId = String(s.student_number);
    const userStr = s.user.username.toLowerCase();
    return (
      fullName.includes(term) ||
      idStr.includes(term) ||
      fullId.includes(term) ||
      rawId.includes(term) ||
      userStr.includes(term)
    );
  });

  // Filter teacher bank exams available to assign to this section
  const availableToAssignExams = teacherBankExams.filter((exam) => {
    const alreadyAssigned = sectionExams.some((se) => se.exam_id === exam.id);
    if (alreadyAssigned) return false;
    if (!assignSearch.trim()) return true;
    const term = assignSearch.toLowerCase().trim();
    return exam.title.toLowerCase().includes(term);
  });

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
          {selectedSection ? (
            <>
              <button
                onClick={() => setSelectedSection(null)}
                className="hover:text-tan transition-colors cursor-pointer"
              >
                Sections & Roster
              </button>
              <span>/</span>
              <span className="text-text-primary font-medium">{selectedSection.name}</span>
            </>
          ) : (
            <span className="text-text-primary font-medium">Sections & Student Directory</span>
          )}
        </div>

        {/* Section Detail View or Main Tabs */}
        {selectedSection ? (
          /* Single Section Management (Roster + Exams) */
          <div>
            {/* Header: Class Info & Context Actions */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedSection(null)}
                  className="rounded-xl bg-surface-subtle p-2 text-text-muted hover:bg-surface-muted hover:text-text-primary transition-colors cursor-pointer"
                  title="Back to Sections"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#18181B] dark:text-[#F4F4F5]">
                      {selectedSection.name}
                    </h1>
                    <span className="rounded border border-[#D6D3CD] bg-[#F4F2EE] px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#525252] dark:border-[#3A3D45] dark:bg-[#2E3138] dark:text-[#A1A1AA]">
                      {formatCourseLabel(selectedSection.subject)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditSectionModal(selectedSection)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer ml-1"
                      title="Edit Section Name & Subject"
                    >
                      <Pencil className="h-3.5 w-3.5 text-neutral-500" />
                      <span>Edit Section</span>
                    </button>
                  </div>
                  <p className="font-mono text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA] mt-1">
                    {students.length} Enrolled {students.length === 1 ? "Student" : "Students"} · {sectionExams.length} {sectionExams.length === 1 ? "Assigned Exam" : "Assigned Exams"}
                  </p>
                </div>
              </div>

              {/* Context Actions depending on sub-tab */}
              <div className="flex flex-wrap items-center gap-2">
                {sectionViewTab === "students" ? (
                  <>
                    <button
                      onClick={() => {
                        setEnrollSearch("");
                        setEnrollSectionFilter("all");
                        setSelectedEnrollIds([]);
                        setIsEnrollExistingOpen(true);
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] px-3 py-1.5 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer"
                    >
                      <UserCheck className="h-4 w-4 text-neutral-500" />
                      Enroll Registered Student
                    </button>
                    <button
                      onClick={() => {
                        setCsvResult(null);
                        setIsCsvUploadOpen(true);
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] px-3 py-1.5 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="h-4 w-4 text-neutral-500" />
                      Import Excel / CSV
                    </button>
                    <button
                      onClick={() => {
                        setNewStudentCredentials(null);
                        setStudentTargetSection(selectedSection.id);
                        setIsAddStudentOpen(true);
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-md bg-[#165B33] dark:bg-[#227A48] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#114627] dark:hover:bg-[#1D6B3F] transition-colors cursor-pointer"
                    >
                      <UserPlus className="h-4 w-4" />
                      Register & Add
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleOpenAssignModal}
                    className="flex items-center justify-center gap-1.5 rounded-md bg-[#165B33] dark:bg-[#227A48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114627] dark:hover:bg-[#1D6B3F] transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Assign Exam to Class
                  </button>
                )}
              </div>
            </div>

            {/* Class Sub-navigation Underline Tabs */}
            <div className="flex items-center gap-6 mb-6 border-b border-[#D6D3CD] dark:border-[#3A3D45]">
              <button
                onClick={() => setSectionViewTab("students")}
                className={`-mb-px flex items-center gap-2 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  sectionViewTab === "students"
                    ? "border-[#111111] text-[#111111] dark:border-[#FAFAFA] dark:text-[#FAFAFA]"
                    : "border-transparent text-[#525252] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
                }`}
              >
                <Users className="h-4 w-4 text-neutral-500" />
                <span>Enrolled Students</span>
                <span className="font-mono text-[11px] tabular-nums text-neutral-500">
                  ({students.length})
                </span>
              </button>

              <button
                onClick={() => setSectionViewTab("exams")}
                className={`-mb-px flex items-center gap-2 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  sectionViewTab === "exams"
                    ? "border-[#111111] text-[#111111] dark:border-[#FAFAFA] dark:text-[#FAFAFA]"
                    : "border-transparent text-[#525252] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
                }`}
              >
                <FileCheck className="h-4 w-4 text-neutral-500" />
                <span>Class Exams &amp; Quizzes</span>
                <span className="font-mono text-[11px] tabular-nums text-neutral-500">
                  ({sectionExams.length})
                </span>
              </button>
            </div>

            {/* Sub-tab 1: Enrolled Students List with Cards, Table, and List views */}
            {sectionViewTab === "students" && (
              <div className="space-y-4">
                {/* Roster Toolbar: Search & View Switcher (Cards | Table | List) */}
                {students.length > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-raised/40 p-3 rounded-2xl border border-border-default">
                    {/* Search Input */}
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                      <input
                        type="text"
                        value={rosterSearch}
                        onChange={(e) => setRosterSearch(e.target.value)}
                        placeholder="Search student ID, name, or username..."
                        className="w-full rounded-xl border border-border-default bg-surface-base pl-9 pr-8 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-steel focus:outline-none transition-colors"
                      />
                      {rosterSearch && (
                        <button
                          type="button"
                          onClick={() => setRosterSearch("")}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer"
                          title="Clear search"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {/* View Controls: View Mode Switcher & Rows Info */}
                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      {rosterSearch && (
                        <span className="text-[11px] text-text-muted hidden md:inline">
                          Filtered: <strong className="text-text-primary">{filteredRosterStudents.length}</strong> of {students.length}
                        </span>
                      )}

                      {/* View Switcher: Cards | Table | List */}
                      <div className="inline-flex rounded-md bg-[#FFFFFF] dark:bg-[#24262B] p-0.5 border border-[#D6D3CD] dark:border-[#3A3D45]">
                        <button
                          type="button"
                          onClick={() => handleRosterViewModeChange("grid")}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                            rosterViewMode === "grid"
                              ? "bg-[#165B33] text-white dark:bg-[#227A48] dark:text-white"
                              : "text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                          }`}
                          title="Card Grid View"
                        >
                          <LayoutGrid className="h-3.5 w-3.5" />
                          <span>Cards</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRosterViewModeChange("table")}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                            rosterViewMode === "table"
                              ? "bg-[#165B33] text-white dark:bg-[#227A48] dark:text-white"
                              : "text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                          }`}
                          title="Table View"
                        >
                          <TableIcon className="h-3.5 w-3.5" />
                          <span>Table</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRosterViewModeChange("list")}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                            rosterViewMode === "list"
                              ? "bg-[#165B33] text-white dark:bg-[#227A48] dark:text-white"
                              : "text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                          }`}
                          title="List View"
                        >
                          <List className="h-3.5 w-3.5" />
                          <span>List</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {studentsLoading ? (
                  rosterViewMode === "table" ? (
                    <div className="rounded-2xl border border-border-default bg-surface-raised overflow-hidden p-4 space-y-3">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="animate-pulse h-10 bg-surface-subtle rounded-xl" />
                      ))}
                    </div>
                  ) : rosterViewMode === "list" ? (
                    <div className="space-y-2.5">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="animate-pulse h-16 bg-surface-subtle rounded-xl border border-border-default" />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="animate-pulse rounded-2xl bg-surface-subtle p-5 border border-border-default space-y-3">
                          <div className="h-4 w-28 bg-surface-muted rounded" />
                          <div className="h-5 w-40 bg-surface-muted rounded" />
                        </div>
                      ))}
                    </div>
                  )
                ) : students.length === 0 ? (
                  <div className="glass-card rounded-2xl p-12 text-center border border-border-default space-y-4">
                    <Users className="mx-auto h-12 w-12 text-text-faint" />
                    <p className="font-semibold text-text-primary text-base">No students enrolled in this section yet</p>
                    <p className="text-xs text-text-muted max-w-sm mx-auto">
                      You can enroll students registered in the application, or register brand new students directly into this section.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      <button
                        onClick={() => {
                          setEnrollSearch("");
                          setIsEnrollExistingOpen(true);
                        }}
                        className="rounded-xl border border-border-emphasis bg-surface-subtle px-4 py-2 text-xs font-semibold text-tan hover:bg-surface-muted cursor-pointer"
                      >
                        Enroll Registered Student
                      </button>
                      <button
                        onClick={() => {
                          setNewStudentCredentials(null);
                          setStudentTargetSection(selectedSection.id);
                          setIsAddStudentOpen(true);
                        }}
                        className="rounded-xl gradient-bg-primary px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        Register New Student
                      </button>
                    </div>
                  </div>
                ) : filteredRosterStudents.length === 0 ? (
                  <div className="glass-card rounded-2xl p-10 text-center border border-border-default space-y-3">
                    <Search className="mx-auto h-10 w-10 text-text-muted opacity-50" />
                    <p className="font-semibold text-text-primary text-sm">
                      No enrolled students matching &ldquo;{rosterSearch}&rdquo;
                    </p>
                    <p className="text-xs text-text-muted">
                      Check the spelling or try searching by student ID or username.
                    </p>
                    <button
                      type="button"
                      onClick={() => setRosterSearch("")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-muted transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear Search
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* ── VIEW 1: CARD GRID (like this) ── */}
                    {rosterViewMode === "grid" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {paginatedRosterStudents.map((s) => (
                          <div
                            key={s.id}
                            onClick={() => openStudentDetail(s)}
                            className="glass-card glass-card-hover rounded-2xl p-5 border border-border-default hover:border-steel/40 transition-all cursor-pointer flex flex-col justify-between group space-y-4 shadow-sm"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs text-neutral-500 tabular-nums">
                                    ID: 02000{String(s.student_number).padStart(6, "0")}
                                  </span>
                                  {s.has_pending_reset_request && (
                                    <span className="inline-flex items-center gap-1 rounded border border-[#D6D3CD] dark:border-[#3A3D45] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                                      <KeyRound className="h-2.5 w-2.5" />
                                      Reset Requested
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditStudentModal(s);
                                    }}
                                    className="rounded-md p-1.5 text-neutral-400 hover:text-[#18181B] dark:hover:text-[#F4F4F5] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer"
                                    title="Edit Student Name & Info"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setStudentToUnenroll(s);
                                    }}
                                    className="rounded-md p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer"
                                    title="Remove from Section (Unenroll)"
                                  >
                                    <UserX className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <UserAvatar
                                  name={`${s.user.first_name} ${s.user.last_name}`}
                                  avatarUrl={s.user.avatar_url}
                                  size="lg"
                                />
                                <div className="min-w-0 flex-1">
                                  <h3 className="font-semibold text-sm text-[#18181B] dark:text-[#F4F4F5] truncate">
                                    {s.user.first_name} {s.user.last_name}
                                  </h3>
                                  <p className="font-mono text-xs text-neutral-500 truncate">
                                    @{s.user.username}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-end pt-3 border-t border-[#D6D3CD] dark:border-[#3A3D45]">
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] px-2.5 py-1 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] group-hover:bg-[#ECE9E2] dark:group-hover:bg-[#2E3138] group-hover:text-[#165B33] dark:group-hover:text-[#34D399] transition-colors">
                                Student Info &rarr;
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* ── VIEW 2: TABLE VIEW ── */}
                    {rosterViewMode === "table" && (
                      <div className="rounded-2xl border border-border-default bg-surface-raised shadow-xs overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-border-default bg-surface-base/80 text-[11px] uppercase font-bold text-text-muted tracking-wider">
                                <th className="py-3.5 px-4">Student ID</th>
                                <th className="py-3.5 px-4">Student Name</th>
                                <th className="py-3.5 px-4">Username</th>
                                <th className="py-3.5 px-4">Status</th>
                                <th className="py-3.5 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-default/60">
                              {paginatedRosterStudents.map((s) => (
                                <tr
                                  key={s.id}
                                  onClick={() => openStudentDetail(s)}
                                  className="hover:bg-surface-subtle/70 transition-colors cursor-pointer group"
                                >
                                  {/* Student ID */}
                                  <td className="py-3.5 px-4 font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                                    ID: 02000{String(s.student_number).padStart(6, "0")}
                                  </td>

                                  {/* Student Name */}
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <div className="flex items-center gap-2.5">
                                      <UserAvatar
                                        name={`${s.user.first_name} ${s.user.last_name}`}
                                        avatarUrl={s.user.avatar_url}
                                        size="sm"
                                      />
                                      <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                                        {s.user.first_name} {s.user.last_name}
                                      </span>
                                    </div>
                                  </td>

                                  {/* Username */}
                                  <td className="py-3.5 px-4 font-mono text-xs text-neutral-500 whitespace-nowrap">
                                    @{s.user.username}
                                  </td>

                                  {/* Status */}
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    {s.has_pending_reset_request ? (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-tan/15 px-2.5 py-0.5 text-[10px] font-bold text-tan border border-tan/30">
                                        <KeyRound className="h-2.5 w-2.5" />
                                        Reset Requested
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 text-[11px] text-sage font-medium">
                                        <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                                        Enrolled
                                      </span>
                                    )}
                                  </td>

                                  {/* Actions */}
                                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openEditStudentModal(s);
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-text-muted hover:text-steel hover:bg-steel-ghost border border-transparent hover:border-steel-border transition-colors cursor-pointer"
                                        title="Edit Student Info"
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                        <span className="hidden sm:inline">Edit</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setStudentToUnenroll(s);
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-text-muted hover:text-burgundy-light hover:bg-burgundy-ghost border border-transparent hover:border-burgundy-border transition-colors cursor-pointer"
                                        title="Remove from Section (Unenroll)"
                                      >
                                        <UserX className="h-3.5 w-3.5" />
                                        <span className="hidden sm:inline">Remove</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openStudentDetail(s);
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-steel-light hover:bg-steel-ghost border border-transparent hover:border-steel-border transition-colors cursor-pointer"
                                        title="View Student Info"
                                      >
                                        <span>Info &rarr;</span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* ── VIEW 3: COMPACT LIST VIEW ── */}
                    {rosterViewMode === "list" && (
                      <div className="space-y-2">
                        {paginatedRosterStudents.map((s) => (
                          <div
                            key={s.id}
                            onClick={() => openStudentDetail(s)}
                            className="glass-card glass-card-hover rounded-xl p-3 sm:px-4 sm:py-3 border border-border-default hover:border-steel/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 group shadow-xs"
                          >
                            {/* Left: Avatar + Names */}
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <UserAvatar
                                name={`${s.user.first_name} ${s.user.last_name}`}
                                avatarUrl={s.user.avatar_url}
                                size="md"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-semibold text-sm text-[#18181B] dark:text-[#F4F4F5] truncate">
                                    {s.user.first_name} {s.user.last_name}
                                  </h3>
                                  <span className="font-mono text-xs text-neutral-500">
                                    @{s.user.username}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="font-mono text-xs text-neutral-500 tabular-nums">
                                    ID: 02000{String(s.student_number).padStart(6, "0")}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Middle: Reset request badge or enrolled status */}
                            <div className="flex items-center gap-2 shrink-0">
                              {s.has_pending_reset_request ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-tan/15 px-2.5 py-0.5 text-[10px] font-bold text-tan border border-tan/30">
                                  <KeyRound className="h-2.5 w-2.5" />
                                  Reset Requested
                                </span>
                              ) : (
                                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-0.5 text-[10px] font-medium text-text-muted border border-border-default">
                                  <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                                  Enrolled
                                </span>
                              )}
                            </div>

                            {/* Right: Actions */}
                            <div className="flex items-center gap-1.5 shrink-0 justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-border-default/50">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditStudentModal(s);
                                }}
                                className="rounded-lg bg-surface-subtle p-2 text-text-muted hover:text-steel hover:bg-steel-ghost transition-colors cursor-pointer"
                                title="Edit Student Info"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setStudentToUnenroll(s);
                                }}
                                className="rounded-lg bg-surface-subtle p-2 text-text-muted hover:bg-burgundy-ghost hover:text-burgundy-light transition-colors cursor-pointer"
                                title="Remove from Section (Unenroll)"
                              >
                                <UserX className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openStudentDetail(s);
                                }}
                                className="flex items-center gap-1 rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] px-2.5 py-1.5 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer"
                              >
                                <span>Student Info</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <Pagination
                      currentPage={rosterPage}
                      totalPages={Math.max(1, Math.ceil(filteredRosterStudents.length / rosterPageSize))}
                      totalItems={filteredRosterStudents.length}
                      pageSize={rosterPageSize}
                      onPageChange={setRosterPage}
                      onPageSizeChange={setRosterPageSize}
                      pageSizeOptions={[9, 15, 30, 50, 100]}
                      itemLabel="students in roster"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Sub-tab 2: Class Exams & Quizzes */}
            {sectionViewTab === "exams" && (
              <div>
                {sectionExamsLoading ? (
                  <div className="space-y-4">
                    {[1, 2].map((i) => (
                      <div key={i} className="animate-pulse rounded-2xl bg-surface-subtle p-6 border border-border-default space-y-4">
                        <div className="h-5 w-48 bg-surface-muted rounded" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="h-28 bg-surface-muted rounded-xl" />
                          <div className="h-28 bg-surface-muted rounded-xl" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : sectionExams.length === 0 ? (
                  <div className="glass-card rounded-2xl p-12 text-center border border-border-default space-y-4">
                    <FileCheck className="mx-auto h-12 w-12 text-text-faint" />
                    <p className="font-semibold text-text-primary text-base">No exams assigned to this class yet</p>
                    <p className="text-xs text-text-muted max-w-md mx-auto">
                      Assign an exam from your Exam Bank to conduct online desktop web quizzes, scan paper OMR bubble sheets, and manage grade releases for {selectedSection.name}.
                    </p>
                    <div className="flex justify-center gap-2 pt-2">
                      <button
                        onClick={handleOpenAssignModal}
                        className="flex items-center gap-1.5 rounded-xl gradient-bg-primary px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-steel/20 hover:opacity-95 transition-all cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        Assign Exam from Bank
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {paginatedSectionExams.map((se) => (
                      <div
                        key={se.id}
                        className="rounded-lg p-5 sm:p-6 border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] shadow-[0_1px_2px_rgba(24,24,27,0.05)] space-y-5 transition-colors"
                      >
                        {/* Top: Title, Monospace Metadata, and Protected Unassign */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#D6D3CD] dark:border-[#3A3D45]">
                          <div className="space-y-1">
                            <h3 className="font-display font-bold text-base sm:text-lg text-[#18181B] dark:text-[#F4F4F5]">
                              {se.exam?.title || "Class Exam"}
                            </h3>
                            <p className="font-mono text-xs text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                              {se.exam?.total_questions || 0} Questions · {se.exam?.answer_keys?.length || 0} Keys Configured
                              {se.exam?.questions && se.exam.questions.length > 0
                                ? ` · ${se.exam.questions.length} Reviewer Prompts`
                                : ""}
                              {se.exam?.has_time_limit
                                ? ` · ${se.exam.time_limit_minutes || 60}m Timer`
                                : ""}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExamToUnassign(se)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] hover:text-rose-600 dark:hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 transition-colors cursor-pointer"
                              title="Remove exam from this section"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Remove from Class</span>
                            </button>
                          </div>
                        </div>

                        {/* Middle: DUAL CONTROLS (balanced with items-start + contextual telemetry) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                          {/* Control 1: Online Web Quiz */}
                          <div className="rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] p-4 transition-colors flex flex-col space-y-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#2E3138] text-[#52525B] dark:text-[#A1A1AA]">
                                  <Globe className="h-4 w-4" />
                                </div>
                                <div>
                                  <h4 className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                                    Online Desktop Quiz
                                  </h4>
                                  <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                                    Student Web Portal Access
                                  </p>
                                </div>
                              </div>

                              <span className="inline-flex items-center gap-1.5 rounded border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#2E3138] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] shrink-0">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                    se.is_online_active ? "bg-emerald-500" : "bg-neutral-400"
                                  }`}
                                />
                                {se.is_online_active ? "ACTIVE (ONLINE)" : "INACTIVE (PAPER)"}
                              </span>
                            </div>

                            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                              {se.is_online_active
                                ? "Students in this class can take this quiz online in desktop full-screen mode."
                                : "Online quiz closed for this class. Use printed paper OMR bubble sheets or activate when ready."}
                            </p>

                            <div className="rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#2E3138] px-3 py-2 font-mono text-[11px] tabular-nums text-[#52525B] dark:text-[#A1A1AA] flex flex-wrap items-center justify-between gap-2">
                              <span>Mode: Full-screen · Tab lock: Enabled</span>
                              <span className={se.is_started ? "text-[#165B33] dark:text-emerald-300 font-semibold" : ""}>
                                Session: {se.is_started ? "Live now" : "Standby"}
                              </span>
                            </div>

                            <div className="pt-2.5 border-t border-[#D6D3CD] dark:border-[#3A3D45] flex items-center justify-between">
                              <span className="text-xs font-medium text-[#3F3F46] dark:text-[#D4D4D8]">
                                Enable online quiz
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleSectionOnline(se)}
                                disabled={togglingSectionOnlineId === se.id}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
                                  se.is_online_active
                                    ? "bg-[#165B33] dark:bg-[#227A48]"
                                    : "bg-[#D6D3CD] dark:bg-[#3A3D45]"
                                }`}
                                role="switch"
                                aria-checked={se.is_online_active}
                                aria-label="Enable online quiz"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow transition duration-200 ${
                                    se.is_online_active
                                      ? "translate-x-4 bg-white"
                                      : "translate-x-0 bg-white dark:bg-[#A1A1AA]"
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* Control 2: Grades & Reviewer Release */}
                          <div className="rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] p-4 transition-colors flex flex-col space-y-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#2E3138] text-[#52525B] dark:text-[#A1A1AA]">
                                  <FileSpreadsheet className="h-4 w-4" />
                                </div>
                                <div>
                                  <h4 className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                                    Grades &amp; Reviewer
                                  </h4>
                                  <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                                    Class Score &amp; Solution Visibility
                                  </p>
                                </div>
                              </div>

                              <span className="inline-flex items-center gap-1.5 rounded border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#2E3138] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] shrink-0">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                    se.is_grades_released ? "bg-emerald-500" : "bg-neutral-400"
                                  }`}
                                />
                                {se.is_grades_released ? "RELEASED TO CLASS" : "HIDDEN FROM CLASS"}
                              </span>
                            </div>

                            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                              {!se.is_grades_released
                                ? "Grades and questions are strictly confidential. Students cannot see scores or reviewer."
                                : (se.release_mode || "FULL") === "SCORES_ONLY"
                                ? "Students in this class can only see their score. Questionnaire and answer key stay hidden."
                                : "Students in this class can view their exam score, correct answers, and questionnaire reviewer."}
                            </p>

                            {/* What to release (subtle tinted active state so it doesn't compete with primary CTA) */}
                            <div>
                              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                                What to release
                              </span>
                              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#F4F2EE] dark:bg-[#2E3138] border border-[#D6D3CD] dark:border-[#3A3D45]">
                                {([
                                  { key: "SCORES_ONLY", label: "Scores only", hint: "Score & %" },
                                  { key: "FULL", label: "Full review", hint: "Score + questions + key" },
                                ] as const).map((opt) => {
                                  const active = (se.release_mode || "FULL") === opt.key;
                                  return (
                                    <button
                                      key={opt.key}
                                      id={`release-mode-${se.id}-${opt.key}`}
                                      type="button"
                                      onClick={() => handleChangeReleaseMode(se, opt.key)}
                                      disabled={togglingSectionGradesId === se.id}
                                      className={`rounded px-2.5 py-1.5 text-left transition-colors cursor-pointer disabled:opacity-60 ${
                                        active
                                          ? "bg-emerald-500/15 border border-emerald-500/40 text-[#165B33] dark:text-emerald-300"
                                          : "border border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                                      }`}
                                    >
                                      <span className="block text-[11px] font-semibold">{opt.label}</span>
                                      <span
                                        className={`block text-[9px] ${
                                          active
                                            ? "text-[#165B33]/80 dark:text-emerald-300/80"
                                            : "text-[#71717A]"
                                        }`}
                                      >
                                        {opt.hint}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-[#D6D3CD] dark:border-[#3A3D45] flex items-center justify-between">
                              <span className="text-xs font-medium text-[#3F3F46] dark:text-[#D4D4D8]">
                                Visible to class
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleSectionGrades(se)}
                                disabled={togglingSectionGradesId === se.id}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
                                  se.is_grades_released
                                    ? "bg-[#165B33] dark:bg-[#227A48]"
                                    : "bg-[#D6D3CD] dark:bg-[#3A3D45]"
                                }`}
                                role="switch"
                                aria-checked={se.is_grades_released}
                                aria-label="Visible to class"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow transition duration-200 ${
                                    se.is_grades_released
                                      ? "translate-x-4 bg-white"
                                      : "translate-x-0 bg-white dark:bg-[#A1A1AA]"
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Bottom: Class Stats & Actions */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#D6D3CD] dark:border-[#3A3D45]">
                          <div className="flex items-center gap-2.5 font-mono text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                            <span>
                              <strong className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">{se.submission_count}</strong> of{" "}
                              <strong className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">{students.length}</strong> submitted
                            </span>
                            <span className="text-[#D6D3CD] dark:text-[#4D515C]">·</span>
                            <span>
                              Avg:{" "}
                              <strong className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                                {se.average_score !== null && se.average_score !== undefined
                                  ? `${se.average_score.toFixed(1)} / ${se.max_score || se.exam?.total_questions || 0}`
                                  : "N/A"}
                              </strong>
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => setMonitoringSectionExam(se)}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[#165B33] dark:bg-[#227A48] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#114627] dark:hover:bg-[#1D6B3F] transition-colors cursor-pointer"
                              title="Open section gradebook, student submissions, and live monitoring"
                            >
                              {se.is_started ? (
                                <>
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse shrink-0" />
                                  <span>Monitor Live Exam</span>
                                </>
                              ) : se.is_online_active ? (
                                <>
                                  <Monitor className="h-3.5 w-3.5" />
                                  <span>Live Lobby &amp; Gradebook</span>
                                </>
                              ) : (
                                <>
                                  <FileSpreadsheet className="h-3.5 w-3.5" />
                                  <span>
                                    Gradebook &amp; Submissions{se.submission_count > 0 ? ` (${se.submission_count} Records)` : ""}
                                  </span>
                                </>
                              )}
                            </button>

                            <Link
                              href={`/teacher/scan?section_id=${selectedSection.id}&exam_id=${se.exam_id}`}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] px-3 py-1.5 text-xs font-medium text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors"
                            >
                              <Upload className="h-3.5 w-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                              Scan Bubble Sheets
                            </Link>
                            <Link
                              href="/teacher/exams"
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] px-3 py-1.5 text-xs font-medium text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors"
                            >
                              <BookOpen className="h-3.5 w-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                              Exam Bank
                            </Link>
                          </div>
                        </div>
                      </div>

                    ))}
                    {sectionExams.length > secExamsPageSize && (
                      <Pagination
                        currentPage={secExamsPage}
                        totalPages={Math.ceil(sectionExams.length / secExamsPageSize)}
                        totalItems={sectionExams.length}
                        pageSize={secExamsPageSize}
                        onPageChange={setSecExamsPage}
                        onPageSizeChange={setSecExamsPageSize}
                        pageSizeOptions={[6, 12]}
                        itemLabel="assigned exams"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Main View: Class Sections & Student Directory Tabs */
          <div className="space-y-6">
            {/* Header + Underline Tabs */}
            <div className="space-y-4 border-b border-[#D6D3CD] dark:border-[#3A3D45]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#18181B] dark:text-[#F4F4F5]">
                    Sections &amp; Student Directory
                  </h1>
                  <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1">
                    Manage academic classes, class rosters, and registered student accounts.
                  </p>
                </div>

                {activeTab === "sections" && (
                  <button
                    onClick={() => setIsCreateSectionOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#165B33] dark:bg-[#227A48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114627] dark:hover:bg-[#1D6B3F] transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>Create Section</span>
                  </button>
                )}
              </div>

              {/* Clean Underline Tab Bar */}
              <div className="flex items-center gap-6 -mb-px">
                <button
                  onClick={() => setActiveTab("sections")}
                  className={`flex items-center gap-2 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === "sections"
                      ? "border-[#111111] text-[#111111] dark:border-[#FAFAFA] dark:text-[#FAFAFA]"
                      : "border-transparent text-[#525252] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
                  }`}
                >
                  <School className="h-4 w-4 text-neutral-500" />
                  <span>Class Sections</span>
                  <span className="font-mono text-[11px] tabular-nums text-neutral-500">
                    ({sections.length})
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab("directory")}
                  className={`flex items-center gap-2 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === "directory"
                      ? "border-[#111111] text-[#111111] dark:border-[#FAFAFA] dark:text-[#FAFAFA]"
                      : "border-transparent text-[#525252] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
                  }`}
                >
                  <Users className="h-4 w-4 text-neutral-500" />
                  <span>Student Directory</span>
                  <span className="font-mono text-[11px] tabular-nums text-neutral-500">
                    ({allStudents.length})
                  </span>
                </button>
              </div>
            </div>

            {/* Tab 1: Class Sections */}
            {activeTab === "sections" && (
              <div>
                {loading ? (
                  <SkeletonSectionGrid count={3} />
                ) : sections.length === 0 ? (
                  <div className="rounded-md border border-dashed border-[#B8B3AA] dark:border-[#4D515C] bg-[#FFFFFF] dark:bg-[#24262B] p-8 text-center">
                    <School className="mx-auto h-8 w-8 text-neutral-400 mb-2" />
                    <h3 className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">No Sections Created</h3>
                    <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] max-w-sm mx-auto mt-1 mb-4">
                      Create your first section (e.g. BT401) to begin enrolling students.
                    </p>
                    <button
                      onClick={() => setIsCreateSectionOpen(true)}
                      className="rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] px-3.5 py-1.5 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] cursor-pointer"
                    >
                      + Create First Section
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {paginatedSections.map((sec) => (
                      <div
                        key={sec.id}
                        className="rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] p-5 flex flex-col justify-between hover:border-[#B8B3AA] dark:hover:border-[#4D515C] transition-colors"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="rounded border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#2E3138] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] truncate">
                              {formatCourseLabel(sec.subject)}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditSectionModal(sec);
                                }}
                                className="text-neutral-400 hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors p-1 cursor-pointer rounded hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138]"
                                title="Edit Section & Subject Name"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSectionToDelete(sec)}
                                className="text-neutral-400 hover:text-rose-600 transition-colors p-1 cursor-pointer rounded hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138]"
                                title="Delete Section"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <h3 className="font-mono text-lg font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                            {sec.name}
                          </h3>
                          <div className="mt-2 flex items-center gap-2 font-mono text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                            <Users className="h-3.5 w-3.5 text-neutral-500" />
                            <span>{sec.student_count} Enrolled Students</span>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-2 pt-3 border-t border-[#D6D3CD] dark:border-[#3A3D45]">
                          <button
                            onClick={() => {
                              setSelectedSection(sec);
                              setSectionViewTab("students");
                              loadStudents(sec.id);
                              loadSectionExams(sec.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer"
                          >
                            <Users className="h-3.5 w-3.5 text-neutral-500" />
                            <span>Roster</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedSection(sec);
                              setSectionViewTab("exams");
                              loadStudents(sec.id);
                              loadSectionExams(sec.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer"
                          >
                            <FileCheck className="h-3.5 w-3.5 text-neutral-500" />
                            <span>Exams &amp; Quizzes</span>
                          </button>
                        </div>
                      </div>
                    ))}
                    </div>
                    <Pagination
                      currentPage={sectionsPage}
                      totalPages={Math.ceil(sections.length / sectionsPageSize)}
                      totalItems={sections.length}
                      pageSize={sectionsPageSize}
                      onPageChange={setSectionsPage}
                      onPageSizeChange={setSectionsPageSize}
                      pageSizeOptions={[6, 9, 18]}
                      itemLabel="sections"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Student Directory (Table default, Card Grid, Compact List) */}
            {activeTab === "directory" && (
              <div className="space-y-4">
                {/* Single Clean Horizontal Control Bar */}
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Search Input */}
                    <div className="relative w-full sm:w-56">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                      <input
                        type="text"
                        value={directorySearch}
                        onChange={(e) => setDirectorySearch(e.target.value)}
                        placeholder="Search ID, name, or @user..."
                        className="w-full rounded-xl border border-border-emphasis bg-surface-base pl-8 pr-3 py-1.5 text-xs text-text-primary focus:border-steel focus:outline-none"
                      />
                    </div>

                    {/* Filter Pills */}
                    <div className="inline-flex rounded-md bg-[#F4F4F5] dark:bg-[#2E3138] p-0.5 border border-[#D6D3CD] dark:border-[#3A3D45]">
                      <button
                        type="button"
                        onClick={() => setDirectoryFilter("all")}
                        className={`rounded px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          directoryFilter === "all"
                            ? "bg-[#165B33] text-white dark:bg-[#227A48] dark:text-white"
                            : "text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                        }`}
                      >
                        All {directoryLoading ? "..." : `(${allStudents.length})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDirectoryFilter("unassigned")}
                        className={`rounded px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          directoryFilter === "unassigned"
                            ? "bg-[#165B33] text-white dark:bg-[#227A48] dark:text-white"
                            : "text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                        }`}
                      >
                        Not in Roster{" "}
                        {directoryLoading
                          ? "..."
                          : `(${allStudents.filter((s) => (s.enrolled_sections?.length ?? (s.section ? 1 : 0)) === 0).length})`}
                      </button>
                    </div>

                    {/* Section Filter Dropdown */}
                    <select
                      aria-label="Filter by Section"
                      value={directorySectionFilter}
                      onChange={(e) => setDirectorySectionFilter(e.target.value)}
                      className="rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] px-3 py-1.5 text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] focus:border-[#165B33] dark:focus:border-[#34D399] focus:outline-none cursor-pointer"
                    >
                      <option value="all">All Sections</option>
                      {sortedSections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name} ({sec.student_count})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Right Group: View Switcher + Export CSV + Register Student */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* View Switcher: Cards | Table | List */}
                    <div className="inline-flex rounded-md bg-[#FFFFFF] dark:bg-[#24262B] p-0.5 border border-[#D6D3CD] dark:border-[#3A3D45]">
                      <button
                        type="button"
                        onClick={() => handleDirectoryViewModeChange("grid")}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-all cursor-pointer ${
                          directoryViewMode === "grid"
                            ? "bg-[#165B33] text-white dark:bg-[#227A48] dark:text-white"
                            : "text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                        }`}
                        title="Card Grid View"
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>Cards</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDirectoryViewModeChange("table")}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-all cursor-pointer ${
                          directoryViewMode === "table"
                            ? "bg-[#165B33] text-white dark:bg-[#227A48] dark:text-white"
                            : "text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                        }`}
                        title="Table View"
                      >
                        <TableIcon className="h-3.5 w-3.5" />
                        <span>Table</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDirectoryViewModeChange("list")}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-all cursor-pointer ${
                          directoryViewMode === "list"
                            ? "bg-[#165B33] text-white dark:bg-[#227A48] dark:text-white"
                            : "text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                        }`}
                        title="List View"
                      >
                        <List className="h-3.5 w-3.5" />
                        <span>List</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleExportDirectoryCsv(false)}
                      disabled={sortedDirectoryStudents.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] px-3 py-1.5 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] transition-colors cursor-pointer disabled:opacity-40"
                      title="Export visible student directory to CSV"
                    >
                      <Download className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
                      <span>Export CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNewStudentCredentials(null);
                        setStudentTargetSection("");
                        setIsAddStudentOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#165B33] hover:bg-[#114627] dark:bg-[#227A48] dark:hover:bg-[#1D6B3F] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5 shrink-0" />
                      <span>Register Student</span>
                    </button>
                  </div>
                </div>

                {/* Directory Content */}
                <div>
                  {directoryLoading ? (
                    directoryViewMode === "table" ? (
                      <div className="rounded-2xl border border-border-default bg-surface-raised overflow-hidden p-4 space-y-2.5">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                          <div key={i} className="animate-pulse h-10 bg-surface-subtle rounded-xl" />
                        ))}
                      </div>
                    ) : directoryViewMode === "list" ? (
                      <div className="space-y-1.5">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                          <div key={i} className="animate-pulse h-12 bg-surface-subtle rounded-xl border border-border-default" />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                          <div key={i} className="animate-pulse rounded-2xl bg-surface-subtle p-5 border border-border-default space-y-3">
                            <div className="flex justify-between items-center">
                              <div className="h-4 w-28 bg-surface-muted rounded" />
                              <div className="h-4 w-20 bg-surface-muted rounded-full" />
                            </div>
                            <div className="h-5 w-40 bg-surface-muted rounded" />
                            <div className="h-3 w-24 bg-surface-muted rounded" />
                          </div>
                        ))}
                      </div>
                    )
                  ) : sortedDirectoryStudents.length === 0 ? (
                    <div className="glass-card rounded-2xl p-12 text-center border border-border-default space-y-2">
                      <Users className="mx-auto h-10 w-10 text-text-faint" />
                      <p className="font-semibold text-text-secondary">No registered students found</p>
                      <p className="text-xs text-text-muted">
                        {directorySearch || directorySectionFilter !== "all"
                          ? "Try adjusting your search or section filter."
                          : "Register students into the application directory to use them across any class section."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* ── DIRECTORY VIEW 1: CARD GRID ── */}
                      {directoryViewMode === "grid" && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                          {paginatedDirectoryStudents.map((s) => {
                            const omrCode = String(s.student_number).padStart(6, "0");
                            const fullId = `02000${omrCode}`;
                            const displayName = toTitleCaseName(`${s.user.first_name} ${s.user.last_name}`);
                            const isSelected = selectedDirIds.has(s.id);
                            const isPopoverOpen = sectionPopoverStudentId === s.id;

                            return (
                              <div
                                key={s.id}
                                onClick={() => openStudentDetail(s)}
                                className={`glass-card glass-card-hover rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between group space-y-3 shadow-sm ${
                                  isSelected
                                    ? "border-steel ring-1 ring-steel/40 bg-steel-ghost/10"
                                    : "border-border-default hover:border-steel/40"
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2 mb-2.5">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={(e) => handleToggleSelectStudent(e, s.id)}
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={`Select ${displayName}`}
                                        className="h-3.5 w-3.5 rounded border-border-emphasis bg-surface-base accent-steel cursor-pointer shrink-0"
                                      />
                                      <button
                                        type="button"
                                        onClick={(e) => handleCopyStudentId(e, s.id, fullId)}
                                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-text-secondary hover:text-steel transition-colors cursor-pointer truncate"
                                        title="Click to copy Student ID"
                                      >
                                        <span>ID: {fullId}</span>
                                        {copiedStudentId === s.id ? (
                                          <Check className="h-3 w-3 text-sage shrink-0" />
                                        ) : (
                                          <Copy className="h-2.5 w-2.5 opacity-60 shrink-0" />
                                        )}
                                      </button>
                                    </div>

                                    {/* Interactive Color-Coded Section Badge */}
                                    <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSectionPopoverStudentId(isPopoverOpen ? null : s.id)
                                        }
                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                                          s.enrolled_sections && s.enrolled_sections.length > 0
                                            ? getSectionBadgeClass(s.enrolled_sections[0].id)
                                            : "bg-cream-ghost text-cream border-cream-border hover:bg-cream/20"
                                        }`}
                                        title="Click to reassign section"
                                      >
                                        <span>
                                          {s.enrolled_sections && s.enrolled_sections.length > 0
                                            ? s.enrolled_sections[0].name
                                            : "Unassigned"}
                                        </span>
                                        {s.enrolled_sections && s.enrolled_sections.length > 1 && (
                                          <span>+{s.enrolled_sections.length - 1}</span>
                                        )}
                                        <ChevronDown className="h-2.5 w-2.5 opacity-75" />
                                      </button>

                                      {isPopoverOpen && (
                                        <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-border-emphasis bg-surface-overlay p-1.5 shadow-lg z-40 space-y-0.5">
                                          <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                                            Assign Section
                                          </p>
                                          {sortedSections.map((sec) => {
                                            const enrolled =
                                              s.enrolled_sections?.some((es) => es.id === sec.id) || false;
                                            const busy = popoverUpdatingKey === `${s.id}:${sec.id}`;
                                            return (
                                              <button
                                                key={sec.id}
                                                type="button"
                                                disabled={busy}
                                                onClick={(e) => handleQuickSectionToggle(e, s, sec.id, enrolled)}
                                                className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-surface-subtle transition-colors cursor-pointer text-left"
                                              >
                                                <span className="font-semibold text-text-primary truncate">
                                                  {sec.name}
                                                </span>
                                                {busy ? (
                                                  <Loader2 className="h-3 w-3 animate-spin text-steel shrink-0" />
                                                ) : enrolled ? (
                                                  <Check className="h-3.5 w-3.5 text-sage shrink-0" />
                                                ) : null}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Student Name & Username */}
                                  <div className="flex items-center gap-3">
                                    <UserAvatar
                                      name={displayName}
                                      avatarUrl={s.user.avatar_url}
                                      size="md"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <h3 className="font-bold text-sm text-text-primary truncate group-hover:text-tan transition-colors">
                                          {displayName}
                                        </h3>
                                        <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-text-muted border border-border-default">
                                          @{s.user.username}
                                        </span>
                                      </div>
                                      {s.has_pending_reset_request && (
                                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-tan/15 px-2 py-0.5 text-[10px] font-bold text-tan border border-tan/30">
                                          <KeyRound className="h-2.5 w-2.5" />
                                          Reset Requested
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-2.5 border-t border-border-default/60 text-[11px] text-text-muted">
                                  <span className="truncate max-w-[190px]">
                                    {s.enrolled_sections && s.enrolled_sections.length > 0
                                      ? s.enrolled_sections
                                          .map((sec) => formatCourseLabel(sec.subject || sec.name))
                                          .join(" • ")
                                      : "Global Student Account"}
                                  </span>
                                  <span className="font-semibold text-steel-light shrink-0">
                                    View Info &rarr;
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* ── DIRECTORY VIEW 2: TABLE VIEW (DEFAULT) ── */}
                      {directoryViewMode === "table" && (
                        <div className="rounded-2xl border border-border-default bg-surface-raised shadow-xs overflow-visible">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-border-default bg-surface-base/80 text-[11px] uppercase font-bold text-text-muted tracking-wider">
                                  <th className="py-3 px-3.5 w-10">
                                    <input
                                      type="checkbox"
                                      checked={allVisibleSelected}
                                      onChange={handleToggleSelectAllVisible}
                                      aria-label="Select all visible students"
                                      className="h-3.5 w-3.5 rounded border-border-emphasis bg-surface-base accent-steel cursor-pointer"
                                    />
                                  </th>
                                  <th className="py-3 px-3.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSortDirectory("name")}
                                      className="inline-flex items-center gap-1 hover:text-text-primary transition-colors cursor-pointer uppercase"
                                    >
                                      <span>Student Name</span>
                                      {directorySort.field === "name" ? (
                                        directorySort.dir === "asc" ? (
                                          <ArrowUp className="h-3 w-3 text-steel" />
                                        ) : (
                                          <ArrowDown className="h-3 w-3 text-steel" />
                                        )
                                      ) : (
                                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                                      )}
                                    </button>
                                  </th>
                                  <th className="py-3 px-3.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSortDirectory("id")}
                                      className="inline-flex items-center gap-1 hover:text-text-primary transition-colors cursor-pointer uppercase"
                                    >
                                      <span>Student ID</span>
                                      {directorySort.field === "id" ? (
                                        directorySort.dir === "asc" ? (
                                          <ArrowUp className="h-3 w-3 text-steel" />
                                        ) : (
                                          <ArrowDown className="h-3 w-3 text-steel" />
                                        )
                                      ) : (
                                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                                      )}
                                    </button>
                                  </th>
                                  <th className="py-3 px-3.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSortDirectory("section")}
                                      className="inline-flex items-center gap-1 hover:text-text-primary transition-colors cursor-pointer uppercase"
                                    >
                                      <span>Section</span>
                                      {directorySort.field === "section" ? (
                                        directorySort.dir === "asc" ? (
                                          <ArrowUp className="h-3 w-3 text-steel" />
                                        ) : (
                                          <ArrowDown className="h-3 w-3 text-steel" />
                                        )
                                      ) : (
                                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                                      )}
                                    </button>
                                  </th>
                                  <th className="py-3 px-3.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSortDirectory("status")}
                                      className="inline-flex items-center gap-1 hover:text-text-primary transition-colors cursor-pointer uppercase"
                                    >
                                      <span>Status</span>
                                      {directorySort.field === "status" ? (
                                        directorySort.dir === "asc" ? (
                                          <ArrowUp className="h-3 w-3 text-steel" />
                                        ) : (
                                          <ArrowDown className="h-3 w-3 text-steel" />
                                        )
                                      ) : (
                                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                                      )}
                                    </button>
                                  </th>
                                  <th className="py-3 px-3.5 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border-default/60">
                                {paginatedDirectoryStudents.map((s) => {
                                  const omrCode = String(s.student_number).padStart(6, "0");
                                  const fullId = `02000${omrCode}`;
                                  const displayName = toTitleCaseName(`${s.user.first_name} ${s.user.last_name}`);
                                  const isSelected = selectedDirIds.has(s.id);
                                  const isPopoverOpen = sectionPopoverStudentId === s.id;

                                  return (
                                    <tr
                                      key={s.id}
                                      onClick={() => openStudentDetail(s)}
                                      className={`transition-colors cursor-pointer group ${
                                        isSelected ? "bg-steel-ghost/15" : "hover:bg-surface-subtle/60"
                                      }`}
                                    >
                                      {/* Checkbox */}
                                      <td className="py-2.5 px-3.5" onClick={(e) => e.stopPropagation()}>
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={(e) => handleToggleSelectStudent(e, s.id)}
                                          aria-label={`Select ${displayName}`}
                                          className="h-3.5 w-3.5 rounded border-border-emphasis bg-surface-base accent-steel cursor-pointer"
                                        />
                                      </td>

                                      {/* Student Name & Muted Username Badge */}
                                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                                        <div className="flex items-center gap-2.5">
                                          <UserAvatar
                                            name={displayName}
                                            avatarUrl={s.user.avatar_url}
                                            size="sm"
                                          />
                                          <div className="flex items-center gap-2">
                                            <span className="font-bold text-text-primary group-hover:text-tan transition-colors">
                                              {displayName}
                                            </span>
                                            <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-text-muted border border-border-default/70">
                                              @{s.user.username}
                                            </span>
                                          </div>
                                        </div>
                                      </td>

                                      {/* Combined Student / OMR ID with Click-to-Copy */}
                                      <td className="py-2.5 px-3.5 font-mono whitespace-nowrap">
                                        <button
                                          type="button"
                                          onClick={(e) => handleCopyStudentId(e, s.id, fullId)}
                                          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] text-text-secondary hover:text-steel hover:bg-steel-ghost/40 transition-colors cursor-pointer"
                                          title="Click to copy Student ID"
                                        >
                                          <span className="font-semibold text-text-primary">ID: {fullId}</span>
                                          {copiedStudentId === s.id ? (
                                            <Check className="h-3 w-3 text-sage shrink-0" />
                                          ) : (
                                            <Copy className="h-3 w-3 opacity-50 group-hover:opacity-100 shrink-0" />
                                          )}
                                        </button>
                                      </td>

                                      {/* Color-Coded Interactive Section Badges */}
                                      <td className="py-2.5 px-3.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                        <div className="relative inline-flex items-center gap-1 flex-wrap">
                                          {s.enrolled_sections && s.enrolled_sections.length > 0 ? (
                                            s.enrolled_sections.map((sec) => (
                                              <button
                                                key={sec.id}
                                                type="button"
                                                onClick={() =>
                                                  setSectionPopoverStudentId(isPopoverOpen ? null : s.id)
                                                }
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border transition-colors cursor-pointer ${getSectionBadgeClass(sec.id)}`}
                                                title={`${formatCourseLabel(sec.subject)} — Click to reassign`}
                                              >
                                                <span>{sec.name}</span>
                                                <ChevronDown className="h-2.5 w-2.5 opacity-75" />
                                              </button>
                                            ))
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setSectionPopoverStudentId(isPopoverOpen ? null : s.id)
                                              }
                                              className="inline-flex items-center gap-1 rounded-full bg-cream-ghost px-2.5 py-0.5 text-[11px] font-semibold text-cream border border-cream-border hover:bg-cream/20 transition-colors cursor-pointer"
                                              title="Click to assign section"
                                            >
                                              <span>Unassigned</span>
                                              <ChevronDown className="h-2.5 w-2.5 opacity-75" />
                                            </button>
                                          )}

                                          {isPopoverOpen && (
                                            <div className="absolute left-0 top-full mt-1.5 w-52 rounded-xl border border-border-emphasis bg-surface-overlay p-1.5 shadow-lg z-40 space-y-0.5">
                                              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                                                Reassign Section
                                              </p>
                                              {sortedSections.map((sec) => {
                                                const enrolled =
                                                  s.enrolled_sections?.some((es) => es.id === sec.id) || false;
                                                const busy = popoverUpdatingKey === `${s.id}:${sec.id}`;
                                                return (
                                                  <button
                                                    key={sec.id}
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={(e) => handleQuickSectionToggle(e, s, sec.id, enrolled)}
                                                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-surface-subtle transition-colors cursor-pointer text-left"
                                                  >
                                                    <span className="font-semibold text-text-primary truncate">
                                                      {sec.name}
                                                    </span>
                                                    {busy ? (
                                                      <Loader2 className="h-3 w-3 animate-spin text-steel shrink-0" />
                                                    ) : enrolled ? (
                                                      <Check className="h-3.5 w-3.5 text-sage shrink-0" />
                                                    ) : null}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          )}
                                        </div>
                                      </td>

                                      {/* Status */}
                                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                                        {s.has_pending_reset_request ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-tan/15 px-2.5 py-0.5 text-[10px] font-bold text-tan border border-tan/30">
                                            <KeyRound className="h-2.5 w-2.5" />
                                            Reset Requested
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1.5 text-[11px] text-sage font-medium">
                                            <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                                            Active
                                          </span>
                                        )}
                                      </td>

                                      {/* Actions */}
                                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                        <div className="inline-flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              openEditStudentModal(s);
                                            }}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-text-muted hover:text-steel hover:bg-steel-ghost border border-transparent hover:border-steel-border transition-colors cursor-pointer"
                                            title="Edit Student Info"
                                          >
                                            <Pencil className="h-3.5 w-3.5" />
                                            <span className="hidden sm:inline">Edit</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              openStudentDetail(s);
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-steel-light hover:bg-steel-ghost border border-transparent hover:border-steel-border transition-colors cursor-pointer"
                                            title="View Student Info"
                                          >
                                            <span>Manage &rarr;</span>
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* ── DIRECTORY VIEW 3: COMPACT LIST VIEW ── */}
                      {directoryViewMode === "list" && (
                        <div className="space-y-1.5">
                          {paginatedDirectoryStudents.map((s) => {
                            const omrCode = String(s.student_number).padStart(6, "0");
                            const fullId = `02000${omrCode}`;
                            const displayName = toTitleCaseName(`${s.user.first_name} ${s.user.last_name}`);
                            const isSelected = selectedDirIds.has(s.id);
                            const isPopoverOpen = sectionPopoverStudentId === s.id;

                            return (
                              <div
                                key={s.id}
                                onClick={() => openStudentDetail(s)}
                                className={`glass-card glass-card-hover rounded-xl px-3.5 py-2 border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 group shadow-xs ${
                                  isSelected
                                    ? "border-steel ring-1 ring-steel/40 bg-steel-ghost/10"
                                    : "border-border-default hover:border-steel/40"
                                }`}
                              >
                                {/* Left: Checkbox + Avatar + Names & Combined IDs */}
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => handleToggleSelectStudent(e, s.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    aria-label={`Select ${displayName}`}
                                    className="h-3.5 w-3.5 rounded border-border-emphasis bg-surface-base accent-steel cursor-pointer shrink-0"
                                  />
                                  <UserAvatar
                                    name={displayName}
                                    avatarUrl={s.user.avatar_url}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h3 className="font-bold text-sm text-text-primary truncate group-hover:text-tan transition-colors">
                                        {displayName}
                                      </h3>
                                      <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-text-muted border border-border-default/70">
                                        @{s.user.username}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={(e) => handleCopyStudentId(e, s.id, fullId)}
                                      className="inline-flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-text-muted hover:text-steel transition-colors cursor-pointer"
                                      title="Click to copy Student ID"
                                    >
                                      <span className="font-semibold text-text-secondary">ID: {fullId}</span>
                                      {copiedStudentId === s.id ? (
                                        <Check className="h-3 w-3 text-sage shrink-0" />
                                      ) : (
                                        <Copy className="h-2.5 w-2.5 opacity-60 shrink-0" />
                                      )}
                                    </button>
                                  </div>
                                </div>

                                {/* Interactive Color-Coded Section Badges & Status */}
                                <div
                                  className="relative flex items-center gap-1.5 shrink-0 flex-wrap"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {s.enrolled_sections && s.enrolled_sections.length > 0 ? (
                                    s.enrolled_sections.map((sec) => (
                                      <button
                                        key={sec.id}
                                        type="button"
                                        onClick={() =>
                                          setSectionPopoverStudentId(isPopoverOpen ? null : s.id)
                                        }
                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border transition-colors cursor-pointer ${getSectionBadgeClass(sec.id)}`}
                                        title={`${formatCourseLabel(sec.subject)} — Click to reassign`}
                                      >
                                        <span>{sec.name}</span>
                                        <ChevronDown className="h-2.5 w-2.5 opacity-75" />
                                      </button>
                                    ))
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSectionPopoverStudentId(isPopoverOpen ? null : s.id)
                                      }
                                      className="inline-flex items-center gap-1 rounded-full bg-cream-ghost px-2.5 py-0.5 text-[11px] font-semibold text-cream border border-cream-border hover:bg-cream/20 transition-colors cursor-pointer"
                                    >
                                      <span>Unassigned</span>
                                      <ChevronDown className="h-2.5 w-2.5 opacity-75" />
                                    </button>
                                  )}

                                  {isPopoverOpen && (
                                    <div className="absolute right-0 top-full mt-1.5 w-52 rounded-xl border border-border-emphasis bg-surface-overlay p-1.5 shadow-lg z-40 space-y-0.5">
                                      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                                        Reassign Section
                                      </p>
                                      {sortedSections.map((sec) => {
                                        const enrolled =
                                          s.enrolled_sections?.some((es) => es.id === sec.id) || false;
                                        const busy = popoverUpdatingKey === `${s.id}:${sec.id}`;
                                        return (
                                          <button
                                            key={sec.id}
                                            type="button"
                                            disabled={busy}
                                            onClick={(e) => handleQuickSectionToggle(e, s, sec.id, enrolled)}
                                            className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-surface-subtle transition-colors cursor-pointer text-left"
                                          >
                                            <span className="font-semibold text-text-primary truncate">
                                              {sec.name}
                                            </span>
                                            {busy ? (
                                              <Loader2 className="h-3 w-3 animate-spin text-steel shrink-0" />
                                            ) : enrolled ? (
                                              <Check className="h-3.5 w-3.5 text-sage shrink-0" />
                                            ) : null}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {s.has_pending_reset_request && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-tan/15 px-2 py-0.5 text-[10px] font-bold text-tan border border-tan/30">
                                      <KeyRound className="h-2.5 w-2.5" />
                                      Reset
                                    </span>
                                  )}
                                </div>

                                {/* Right: Actions */}
                                <div className="flex items-center gap-1.5 shrink-0 justify-end pt-1.5 sm:pt-0 border-t sm:border-t-0 border-border-default/50">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditStudentModal(s);
                                    }}
                                    className="rounded-lg bg-surface-subtle p-1.5 text-text-muted hover:text-steel hover:bg-steel-ghost transition-colors cursor-pointer"
                                    title="Edit Student Info"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openStudentDetail(s);
                                    }}
                                    className="flex items-center gap-1 rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-steel-light hover:bg-steel-ghost hover:text-white transition-colors cursor-pointer"
                                  >
                                    <span>Manage</span>
                                    <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <Pagination
                        currentPage={dirPage}
                        totalPages={Math.ceil(sortedDirectoryStudents.length / dirPageSize)}
                        totalItems={sortedDirectoryStudents.length}
                        pageSize={dirPageSize}
                        onPageChange={setDirPage}
                        onPageSizeChange={setDirPageSize}
                        pageSizeOptions={[12, 24, 48]}
                        itemLabel="registered students"
                      />
                    </div>
                  )}
                </div>

                {/* Floating Bulk-Action Bar */}
                {selectedDirIds.size > 0 && (
                  <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B]/95 backdrop-blur-xl px-4 py-2.5 shadow-lg flex flex-wrap items-center justify-between gap-2.5 animate-in fade-in slide-in-from-bottom-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-steel text-white px-2.5 py-0.5 text-xs font-bold">
                        {selectedDirIds.size} selected
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDirIds(new Set())}
                        className="text-xs font-semibold text-text-muted hover:text-text-primary transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Target section for bulk assign"
                          value={bulkTargetSectionId}
                          onChange={(e) => setBulkTargetSectionId(e.target.value)}
                          className="rounded-xl border border-border-default bg-surface-base px-2.5 py-1.5 text-xs text-text-primary focus:border-steel focus:outline-none cursor-pointer"
                        >
                          <option value="">Assign Section...</option>
                          {sortedSections.map((sec) => (
                            <option key={sec.id} value={sec.id}>
                              {sec.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!bulkTargetSectionId || bulkProcessing}
                          onClick={handleBulkAssignSection}
                          className="inline-flex items-center gap-1 rounded-xl bg-steel hover:bg-steel-light px-3 py-1.5 text-xs font-bold text-white transition-all disabled:opacity-40 cursor-pointer"
                        >
                          {bulkProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          <span>Assign</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleExportDirectoryCsv(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border-default bg-surface-subtle hover:bg-surface-muted px-3 py-1.5 text-xs font-bold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-tan" />
                        <span>Export CSV</span>
                      </button>

                      <button
                        type="button"
                        disabled={bulkProcessing}
                        onClick={handleBulkRemoveFromRoster}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-burgundy-border bg-burgundy-ghost hover:bg-burgundy/25 px-3 py-1.5 text-xs font-bold text-burgundy-light transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove from Roster</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal: Student Info & Management (Clicking any student) */}
      {selectedStudentDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B]/95 p-6 shadow-lg backdrop-blur-2xl space-y-5 animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-border-default pb-4">
              <div className="flex items-center gap-3.5">
                <UserAvatar
                  name={`${selectedStudentDetail.user.first_name} ${selectedStudentDetail.user.last_name}`}
                  avatarUrl={selectedStudentDetail.user.avatar_url}
                  size="lg"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-text-primary">
                      {selectedStudentDetail.user.first_name} {selectedStudentDetail.user.last_name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => openEditStudentModal(selectedStudentDetail)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-border-default bg-surface-subtle hover:bg-surface-muted text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                      title="Edit Student Name"
                    >
                      <Pencil className="h-3.5 w-3.5 text-steel" />
                      <span>Edit Name</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="font-mono text-xs text-tan font-medium">
                      {selectedStudentDetail.user.username}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(selectedStudentDetail.user.username);
                        setDetailCopied(true);
                        setTimeout(() => setDetailCopied(false), 2000);
                      }}
                      className="text-text-muted hover:text-text-primary transition-colors cursor-pointer p-0.5"
                      title="Copy Username"
                    >
                      {detailCopied ? <Check className="h-3 w-3 text-sage" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </div>
                  {selectedStudentDetail.bio && (
                    <p className="mt-1 text-xs text-text-secondary italic">
                      &ldquo;{selectedStudentDetail.bio}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudentDetail(null)}
                className="rounded-xl p-2 text-text-muted hover:bg-surface-subtle hover:text-text-primary transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Pending Password Reset Alert Banner */}
            {selectedStudentDetail.has_pending_reset_request && (
              <div className="rounded-2xl border border-tan/40 bg-linear-to-r from-tan/15 via-tan/10 to-transparent p-3.5 flex items-center justify-between gap-3 animate-in fade-in">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-tan/20 text-tan border border-tan/30">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-text-primary">Password Reset Requested</p>
                    <p className="text-[11px] text-text-secondary truncate">
                      Student requested account recovery credentials.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDirectPasswordReset}
                  disabled={resettingPassword}
                  className="shrink-0 flex items-center gap-1.5 rounded-xl gradient-bg-primary px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {resettingPassword ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
                  <span>Reset Now</span>
                </button>
              </div>
            )}

            {/* Identification Badges Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface-base p-3.5 border border-border-default space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] uppercase font-semibold text-text-muted tracking-wider">
                  <IdCard className="h-3.5 w-3.5 text-steel" />
                  <span>Full Student ID</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-text-primary text-sm tracking-wide">
                    02000{String(selectedStudentDetail.student_number).padStart(6, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`02000${String(selectedStudentDetail.student_number).padStart(6, "0")}`);
                      setDetailCopied(true);
                      setTimeout(() => setDetailCopied(false), 2000);
                    }}
                    className="text-text-muted hover:text-text-primary transition-colors cursor-pointer p-1"
                    title="Copy Student ID"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-surface-base p-3.5 border border-border-default space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] uppercase font-semibold text-text-muted tracking-wider">
                  <Hash className="h-3.5 w-3.5 text-tan" />
                  <span>OMR Shading Digit</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-tan text-sm tracking-widest">
                    {String(selectedStudentDetail.student_number).padStart(6, "0")}
                  </span>
                  <span className="text-[10px] text-text-faint font-sans">(6 digits)</span>
                </div>
              </div>
            </div>

            {/* Course Memberships (Microsoft Teams Style - Scoped to Logged-In Teacher) */}
            <div className="rounded-2xl bg-surface-base p-4 border border-border-default space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-text-primary">Your Courses & Class Memberships</span>
                  <p className="text-[10px] text-text-muted mt-0.5">
                    Courses managed by you that this student is enrolled in.
                  </p>
                </div>
                <span className="rounded-full bg-steel/15 px-2.5 py-0.5 text-[10px] font-bold text-steel-light border border-steel/30">
                  {selectedStudentDetail.enrolled_sections?.length ?? (selectedStudentDetail.section ? 1 : 0)} Course(s)
                </span>
              </div>

              {(selectedStudentDetail.enrolled_sections && selectedStudentDetail.enrolled_sections.length > 0) ? (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {selectedStudentDetail.enrolled_sections.map((sec) => (
                    <div
                      key={sec.id}
                      className="flex items-center justify-between rounded-xl bg-surface-subtle p-2.5 border border-border-emphasis"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-steel/15 text-steel-light border border-steel/25">
                          <School className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-text-primary truncate">
                            {sec.name}
                          </p>
                          <p className="text-[10px] text-text-muted truncate">
                            {sec.subject}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleModalUnenroll(sec.id)}
                        disabled={removingCourseId !== null || updatingSection}
                        className="text-xs font-semibold text-burgundy-light hover:text-burgundy hover:underline transition-colors cursor-pointer shrink-0 ml-2 disabled:opacity-50"
                        title={`Remove student from ${sec.name}`}
                      >
                        {removingCourseId === sec.id ? "Removing..." : "Remove"}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl bg-surface-subtle p-3 border border-border-emphasis text-xs text-text-muted">
                  <span className="flex h-2 w-2 rounded-full bg-cream-border shrink-0" />
                  <span>Not enrolled in any of your courses yet</span>
                </div>
              )}

              {/* Add Student to Additional Course */}
              {sections.some(
                (sec) => !(selectedStudentDetail.enrolled_sections || []).some((es) => es.id === sec.id)
              ) && (
                <div className="space-y-2 pt-2 border-t border-border-default/60">
                  <label className="block text-[11px] font-semibold text-text-secondary">
                    Add Student to Course:
                  </label>
                  <CustomSelect
                    value={modalTargetSection}
                    onChange={(val) => setModalTargetSection(val)}
                    placeholder="Select a course to enroll student..."
                    options={[
                      { value: "", label: "Select a course to enroll student..." },
                      ...sections
                        .filter(
                          (sec) => !(selectedStudentDetail.enrolled_sections || []).some((es) => es.id === sec.id)
                        )
                        .map((sec) => ({
                          value: sec.id,
                          label: sec.name,
                          badge: sec.subject,
                        })),
                    ]}
                  />
                  {modalTargetSection && (
                    <button
                      type="button"
                      onClick={handleModalUpdateSection}
                      disabled={updatingSection || removingCourseId !== null}
                      className="w-full flex items-center justify-center gap-2 rounded-xl gradient-bg-primary py-2 px-3 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {updatingSection ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                      <span>{updatingSection ? "Adding to Course..." : "Add to Course"}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Account Security & Password Reset */}
            <div className="rounded-2xl bg-surface-base p-4 border border-border-default space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-steel" />
                  <span className="text-xs font-bold text-text-primary">Account Security & Credentials</span>
                </div>
                <span className="rounded-full bg-sage-ghost px-2 py-0.5 text-[10px] font-semibold text-sage border border-sage-border">
                  Active Account
                </span>
              </div>

              {tempPasswordIssued ? (
                <div className="rounded-xl border border-sage-border bg-sage-ghost/15 p-3.5 space-y-2.5 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sage flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5" />
                      New Temporary Password Generated!
                    </span>
                    <button
                      type="button"
                      onClick={() => setTempPasswordIssued(null)}
                      className="text-[10px] text-text-muted hover:text-text-primary cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-surface-base border border-border-emphasis px-3 py-2 text-xs font-mono">
                    <span className="font-bold text-steel-light text-sm tracking-wider">
                      {tempPasswordIssued.tempPassword}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyTempPassword}
                      className="flex items-center gap-1 text-xs text-text-muted hover:text-text-primary transition-colors cursor-pointer"
                    >
                      {copiedTempPassword ? <Check className="h-3.5 w-3.5 text-sage" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedTempPassword ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <p className="text-[10px] text-text-muted leading-relaxed">
                    Give this temporary password to {selectedStudentDetail.user.first_name}. They will be prompted to set their own secure password on next login.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleDirectPasswordReset}
                  disabled={resettingPassword}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-steel/30 bg-steel/10 py-2.5 px-4 text-xs font-semibold text-steel-light hover:bg-steel/20 hover:border-steel/50 transition-all cursor-pointer disabled:opacity-50"
                >
                  {resettingPassword ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Generating Temporary Password...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4 text-steel" />
                      <span>Reset Student Password</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Footer with permanent delete option */}
            <div className="flex items-center justify-between pt-2 border-t border-border-default">
              <button
                type="button"
                onClick={() => {
                  setStudentToPermanentlyDelete(selectedStudentDetail);
                }}
                className="text-xs text-burgundy-light hover:text-burgundy hover:underline flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Permanently Delete Student</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedStudentDetail(null)}
                className="rounded-xl border border-border-emphasis bg-surface-subtle px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text-primary transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Enroll Registered Student into Current Section */}
      {isEnrollExistingOpen && selectedSection && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          onClick={() => setIsEnrollExistingOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] shadow-lg overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#D6D3CD] dark:border-[#3A3D45]">
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#18181B] dark:text-[#F4F4F5]">
                  Enroll into {selectedSection.name}
                </h2>
                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                  Select one or more registered students from the global directory to enroll into this class.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEnrollExistingOpen(false)}
                className="rounded-md p-1.5 text-neutral-400 hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Sticky Filter Toolbar */}
            <div className="px-5 py-3 border-b border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#1A1B1E] flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
                <input
                  type="text"
                  value={enrollSearch}
                  onChange={(e) => setEnrollSearch(e.target.value)}
                  placeholder="Search by student ID, name, or username..."
                  className="w-full rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] pl-9 pr-3 py-1.5 text-xs text-[#18181B] dark:text-[#F4F4F5] placeholder:text-neutral-400 focus:border-[#165B33] dark:focus:border-[#34D399] focus:outline-none"
                />
              </div>
              <select
                aria-label="Filter by Section"
                value={enrollSectionFilter}
                onChange={(e) => setEnrollSectionFilter(e.target.value)}
                className="rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] px-3 py-1.5 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] focus:border-[#165B33] dark:focus:border-[#34D399] focus:outline-none cursor-pointer sm:w-44"
              >
                <option value="all">All Sections</option>
                <option value="unassigned">Unassigned</option>
                {sortedSections
                  .filter((sec) => sec.id !== selectedSection.id)
                  .map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name}
                    </option>
                  ))}
              </select>
            </div>

            {/* Flat Divided Student List */}
            <div className="max-h-[380px] overflow-y-auto divide-y divide-[#D6D3CD] dark:divide-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B]">
              {availableToEnroll.length === 0 ? (
                <div className="py-10 text-center text-xs text-neutral-500">
                  No matching students found to enroll.
                </div>
              ) : (
                availableToEnroll.map((s) => {
                  const isChecked = selectedEnrollIds.includes(s.id);
                  const fullId = s.full_student_id || `02000${String(s.student_number).padStart(6, "0")}`;
                  const currentSections =
                    s.enrolled_sections && s.enrolled_sections.length > 0
                      ? s.enrolled_sections.map((sec) => sec.name).join(", ")
                      : s.section?.name || "Unassigned";

                  return (
                    <div
                      key={s.id}
                      onClick={() => handleToggleEnrollSelect(s.id)}
                      className={`flex items-center justify-between gap-3 px-5 py-2.5 transition-colors cursor-pointer ${
                        isChecked
                          ? "bg-neutral-100/70 dark:bg-neutral-900"
                          : "hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleEnrollSelect(s.id)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${s.user.first_name} ${s.user.last_name}`}
                          className="h-3.5 w-3.5 rounded border-[#D6D3CD] dark:border-[#4D515C] accent-[#111111] dark:accent-[#FAFAFA] cursor-pointer shrink-0"
                        />
                        <UserAvatar
                          name={`${s.user.first_name} ${s.user.last_name}`}
                          avatarUrl={s.user.avatar_url}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-sm text-neutral-900 dark:text-neutral-100 truncate">
                            {s.user.first_name} {s.user.last_name}
                          </div>
                          <div className="font-mono text-xs text-neutral-500 tabular-nums truncate">
                            {fullId} · @{s.user.username}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="hidden sm:inline-flex rounded border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#2E3138] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
                          {currentSections}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEnrollExisting(s.id);
                          }}
                          disabled={enrollingId === s.id || bulkEnrolling}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D6D3CD] dark:border-[#4D515C] bg-[#FFFFFF] dark:bg-[#24262B] px-2.5 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {enrollingId === s.id ? (
                            <Loader2 className="h-3 w-3 animate-spin text-neutral-500" />
                          ) : null}
                          <span>Enroll</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 border-t border-[#D6D3CD] dark:border-[#3A3D45] bg-[#F4F2EE] dark:bg-[#1A1B1E] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="font-mono text-xs text-neutral-500 tabular-nums">
                {selectedEnrollIds.length > 0 ? (
                  <span className="inline-flex items-center gap-2">
                    <strong className="text-[#18181B] dark:text-[#F4F4F5]">
                      {selectedEnrollIds.length} selected
                    </strong>
                    <span className="text-neutral-300 dark:text-neutral-700">·</span>
                    <button
                      type="button"
                      onClick={() => setSelectedEnrollIds([])}
                      className="text-neutral-500 hover:text-[#18181B] dark:hover:text-[#F4F4F5] underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </span>
                ) : (
                  <span>{availableToEnroll.length} students available</span>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEnrollExistingOpen(false)}
                  className="rounded-md border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] px-4 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-[#ECE9E2] dark:hover:bg-[#2E3138] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBulkEnrollSelected}
                  disabled={selectedEnrollIds.length === 0 || bulkEnrolling}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#165B33] dark:bg-[#227A48] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#114627] dark:hover:bg-[#1D6B3F] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {bulkEnrolling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Enroll Selected ({selectedEnrollIds.length})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Register Student (New Account) */}
      {isAddStudentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] p-6 shadow-lg">
            <h2 className="text-lg font-bold text-text-primary mb-2">Register Student</h2>
            <p className="text-xs text-text-muted mb-5">
              Create a student account or enroll an existing global account. Assign their student ID with static prefix <strong className="text-tan">02000</strong> and 6-digit OMR bubble digit.
            </p>

            {newStudentCredentials ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-sage-ghost border border-sage-border p-4">
                  <div className="flex items-center gap-2 text-sage font-semibold text-sm mb-3">
                    <CheckCircle2 className="h-5 w-5" />
                    {newStudentCredentials.temp_password ? "Student Account Created!" : "Existing Global Account Enrolled!"}
                  </div>
                  <div className="space-y-2 text-xs font-mono bg-surface-base p-3 rounded-lg border border-border-default">
                    <p className="text-text-secondary">Name: <span className="text-text-primary font-semibold">{newStudentCredentials.name}</span></p>
                    <p className="text-text-secondary">Full Student ID: <span className="text-sage font-bold">{newStudentCredentials.full_student_id}</span></p>
                    <p className="text-text-secondary">Username: <span className="text-tan font-bold">{newStudentCredentials.username}</span></p>
                    {newStudentCredentials.temp_password ? (
                      <p className="text-text-secondary">Temp Password: <span className="text-cream font-bold">{newStudentCredentials.temp_password}</span></p>
                    ) : (
                      <p className="text-steel-light font-sans font-medium text-[11px] pt-1">
                        ℹ This student already has an active account. Enrolled into this section successfully. Their existing password remains active.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const text = newStudentCredentials.temp_password
                        ? `Student: ${newStudentCredentials.name}\nStudent ID: ${newStudentCredentials.full_student_id}\nUsername: ${newStudentCredentials.username}\nPassword: ${newStudentCredentials.temp_password}`
                        : `Student: ${newStudentCredentials.name}\nStudent ID: ${newStudentCredentials.full_student_id}\nUsername: ${newStudentCredentials.username}\nEnrolled into section. (Existing password preserved)`;
                      navigator.clipboard.writeText(text);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-subtle py-2.5 text-xs font-semibold text-text-primary hover:bg-surface-muted cursor-pointer"
                  >
                    {copied ? <Check className="h-4 w-4 text-sage" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied!" : "Copy Details"}
                  </button>
                  <button
                    onClick={() => {
                      setNewStudentCredentials(null);
                      setIsAddStudentOpen(false);
                    }}
                    className="flex-1 rounded-xl gradient-bg-primary py-2.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddStudent} className="space-y-4">
                {error && (
                  <div className="flex items-center gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                    <AlertCircle className="h-4 w-4" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Section Assignment */}
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">
                    Assign to Class Section
                  </label>
                  {selectedSection ? (
                    <div className="rounded-xl border border-border-emphasis bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold text-steel-light">
                      Enrolling into: <strong>{selectedSection.name}</strong> ({selectedSection.subject})
                    </div>
                  ) : (
                    <CustomSelect
                      value={studentTargetSection}
                      onChange={(val) => setStudentTargetSection(val)}
                      placeholder="None (Keep unassigned in Student Directory)"
                      options={[
                        { value: "", label: "None (Keep unassigned in Student Directory)" },
                        ...sections.map((sec) => ({
                          value: sec.id,
                          label: sec.name,
                          badge: sec.subject,
                        })),
                      ]}
                    />
                  )}
                </div>

                {/* Student ID with static 02000 prefix */}
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">
                    Student ID (OMR Number)
                  </label>
                  <div className="flex items-center rounded-xl border border-border-emphasis bg-surface-base focus-within:border-steel transition-colors overflow-hidden">
                    <div className="bg-surface-subtle px-3 py-2.5 text-xs font-mono font-bold text-text-secondary border-r border-border-emphasis flex items-center gap-1 select-none">
                      <span className="text-sage font-extrabold">02000</span>
                      <span className="text-text-muted">-</span>
                    </div>
                    <input
                      type="text"
                      maxLength={6}
                      value={studentOmrId}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                        setStudentOmrId(val);
                      }}
                      placeholder="e.g. 282222 (leave blank to auto-generate)"
                      className="w-full bg-transparent px-3 py-2.5 text-sm font-mono text-text-primary focus:outline-none placeholder:text-text-faint"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-text-muted mt-1">
                    <span>Static prefix <strong className="text-text-secondary">02000</strong></span>
                    {studentOmrId ? (
                      <span className="font-mono text-tan font-semibold">Full: 02000{studentOmrId.padStart(6, "0")}</span>
                    ) : (
                      <span className="italic text-text-faint">Auto-generates if empty</span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={studentFirstName}
                    onChange={(e) => setStudentFirstName(e.target.value)}
                    placeholder="e.g. Juan"
                    className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 text-sm text-text-primary focus:border-steel focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={studentLastName}
                    onChange={(e) => setStudentLastName(e.target.value)}
                    placeholder="e.g. Dela Cruz"
                    className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 text-sm text-text-primary focus:border-steel focus:outline-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddStudentOpen(false);
                      setStudentOmrId("");
                      setError(null);
                    }}
                    className="w-1/2 rounded-xl border border-border-emphasis bg-surface-subtle py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-1/2 flex items-center justify-center gap-2 rounded-xl gradient-bg-primary py-2.5 text-xs font-semibold text-white shadow-lg shadow-steel/20 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Student"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal: Create Section */}
      {isCreateSectionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] p-6 shadow-lg">
            <h2 className="text-lg font-bold text-text-primary mb-2">Create Section</h2>
            <p className="text-xs text-text-muted mb-5">
              Specify the section name and course subject.
            </p>

            <form onSubmit={handleCreateSection} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Section Name</label>
                <input
                  type="text"
                  required
                  value={sectionName}
                  onChange={(e) => setSectionName(e.target.value)}
                  placeholder="e.g. BSIT 3-A"
                  className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 text-sm text-text-primary focus:border-steel focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Subject / Course</label>
                <input
                  type="text"
                  required
                  value={sectionSubject}
                  onChange={(e) => setSectionSubject(e.target.value)}
                  placeholder="e.g. Information Management"
                  className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3.5 py-2.5 text-sm text-text-primary focus:border-steel focus:outline-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateSectionOpen(false)}
                  className="w-1/2 rounded-xl border border-border-emphasis bg-surface-subtle py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-1/2 flex items-center justify-center gap-2 rounded-xl gradient-bg-primary py-2.5 text-xs font-semibold text-white shadow-lg shadow-steel/20 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Section"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel / CSV Bulk Upload Modal */}
      {isCsvUploadOpen && selectedSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] p-6 shadow-lg space-y-4 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-start justify-between border-b border-border-default pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-ghost text-sage border border-sage-border">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-text-primary">Import Students from Excel / CSV</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Class: <span className="text-text-primary font-semibold">{selectedSection.name}</span> ({selectedSection.subject})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCsvResult(null);
                  setIsCsvUploadOpen(false);
                }}
                className="rounded-xl bg-surface-subtle p-2 text-text-muted hover:text-text-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed">
              Upload your official school roster file (<strong>.xlsx</strong>, <strong>.xls</strong>, or <strong>.csv</strong>). The system automatically reads only the <strong>ID</strong> and <strong>Name</strong> columns.
            </p>

            {/* Expected format hint */}
            <div className="rounded-xl border border-border-default bg-surface-base/80 p-3 text-xs space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">
                Supported Column Layout
              </span>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead>
                    <tr className="border-b border-border-default text-text-muted">
                      <th className="pb-1 pr-3">ID</th>
                      <th className="pb-1 pr-3">Name</th>
                      <th className="pb-1 text-text-faint">Other columns (ignored)</th>
                    </tr>
                  </thead>
                  <tbody className="text-text-secondary divide-y divide-border-default/40">
                    <tr>
                      <td className="py-1 pr-3 text-tan">2000100001</td>
                      <td className="py-1 pr-3">DELA CRUZ</td>
                      <td className="py-1 text-text-faint">Section, Plan, Year...</td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-3 text-tan">2000100002</td>
                      <td className="py-1 pr-3">SANTOS, ALEX REYES</td>
                      <td className="py-1 text-text-faint">Section, Plan, Year...</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-text-muted pt-1 flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-sage shrink-0" />
                <span>Full Names formatted as <code className="text-tan">LASTNAME,FIRSTNAME</code> are automatically parsed into first and last names.</span>
              </p>
            </div>

            {csvResult ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-sage-ghost border border-sage-border p-4 text-xs">
                  <p className="font-bold text-sage mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    Successfully enrolled {csvResult.created} students into this class!
                  </p>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 font-mono text-[11px] pr-1">
                    {csvResult.students.map((s, idx) => (
                      <div key={idx} className="rounded-lg bg-surface-base/60 p-2 border border-border-default/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <div>
                          <strong className="text-text-primary">{s.user.first_name} {s.user.last_name}</strong>
                          <span className="text-text-muted block text-[10px]">
                            ID: 02000{String(s.student_number).padStart(6, "0")} • Username: {s.user.username}
                          </span>
                        </div>
                        {s.temp_password && (
                          <span className="rounded bg-steel/15 px-2 py-0.5 text-[10px] font-bold text-steel-light border border-steel/30 self-start sm:self-auto">
                            Pass: {s.temp_password}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCsvResult(null);
                    setIsCsvUploadOpen(false);
                  }}
                  className="w-full rounded-xl gradient-bg-primary py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-95"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCsvUpload} className="space-y-4">
                {error && (
                  <div className="flex items-center gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                <div className="rounded-xl border border-dashed border-border-emphasis bg-surface-base p-6 text-center space-y-2">
                  <FileSpreadsheet className="mx-auto h-8 w-8 text-sage mb-1" />
                  <p className="text-xs font-semibold text-text-primary">
                    Select your Excel or CSV file
                  </p>
                  <p className="text-[11px] text-text-muted">
                    Supports .xlsx, .xls, and .csv files
                  </p>
                  <input
                    id="student-excel-upload"
                    type="file"
                    accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                    required
                    onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                    className="text-xs text-text-muted file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sage-ghost file:text-sage hover:file:bg-sage-ghost cursor-pointer mx-auto block mt-2"
                  />
                  {csvFile && (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-surface-subtle border border-border-default px-3 py-1 text-xs text-sage font-semibold">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      {csvFile.name}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCsvUploadOpen(false)}
                    className="w-1/2 rounded-xl border border-border-emphasis bg-surface-subtle py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="submit-excel-import"
                    disabled={submitting || !csvFile}
                    className="w-1/2 flex items-center justify-center gap-2 rounded-xl gradient-bg-primary py-2.5 text-xs font-bold text-white shadow-lg shadow-steel/20 disabled:opacity-50 cursor-pointer hover:opacity-95"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        Import Students
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Section Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!sectionToDelete}
        loading={deletingSection}
        title="Delete Class Section"
        message={`Are you sure you want to delete "${sectionToDelete?.name}" (${sectionToDelete?.subject})? All ${sectionToDelete?.student_count || 0} enrolled student accounts and past exam grades will remain safe and preserved in the application directory.`}
        confirmText="Delete Section"
        cancelText="Cancel"
        variant="danger"
        icon={<Trash2 className="h-5 w-5 text-burgundy-light" />}
        onConfirm={confirmDeleteSection}
        onCancel={() => setSectionToDelete(null)}
      />

      {/* Student Unenroll from Section Confirmation Modal */}
      <ConfirmModal
        isOpen={!!studentToUnenroll}
        loading={unrollingStudent}
        title="Remove Student from Section"
        message={`Are you sure you want to remove ${studentToUnenroll?.user.first_name} ${studentToUnenroll?.user.last_name} (ID: 02000${String(studentToUnenroll?.student_number).padStart(6, "0")}) from "${selectedSection?.name}"? Their student account, login credentials, and quiz submissions will NOT be deleted and will remain intact in the application.`}
        confirmText="Remove from Section"
        cancelText="Cancel"
        variant="danger"
        icon={<UserX className="h-5 w-5 text-burgundy-light" />}
        onConfirm={confirmUnenrollStudent}
        onCancel={() => setStudentToUnenroll(null)}
      />

      {/* Permanent Account Delete Confirmation Modal (Directory only) */}
      <ConfirmModal
        isOpen={!!studentToPermanentlyDelete}
        loading={permanentlyDeletingStudent}
        title="Permanently Delete Student Account"
        message={`Are you sure you want to permanently delete the account for ${studentToPermanentlyDelete?.user.first_name} ${studentToPermanentlyDelete?.user.last_name} (ID: 02000${String(studentToPermanentlyDelete?.student_number).padStart(6, "0")})? This action cannot be undone.`}
        confirmText="Permanently Delete"
        cancelText="Cancel"
        variant="danger"
        icon={<Trash2 className="h-5 w-5 text-burgundy-light" />}
        onConfirm={confirmPermanentDeleteStudent}
        onCancel={() => setStudentToPermanentlyDelete(null)}
      />
      {/* Assign Exam to Section Modal */}
      {isAssignExamOpen && selectedSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 animate-in fade-in">
          <div className="w-full max-w-xl rounded-lg border border-[#D6D3CD] dark:border-[#3A3D45] bg-[#FFFFFF] dark:bg-[#24262B] p-6 shadow-lg space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-text-primary">Assign Exam to {selectedSection.name}</h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Select an exam from your Exam Bank to schedule an online quiz or paper exam for this class.
                </p>
              </div>
              <button
                onClick={() => setIsAssignExamOpen(false)}
                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text-primary transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search Bank Exams */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="text"
                value={assignSearch}
                onChange={(e) => setAssignSearch(e.target.value)}
                placeholder="Search exam by title..."
                className="w-full rounded-xl border border-border-emphasis bg-surface-base pl-9 pr-3.5 py-2.5 text-xs text-text-primary focus:border-steel focus:outline-none"
              />
            </div>

            {/* Exam List */}
            <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
              {availableToAssignExams.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-emphasis p-8 text-center space-y-3">
                  <FileCheck className="mx-auto h-8 w-8 text-text-faint" />
                  <p className="text-xs text-text-muted">
                    {assignSearch
                      ? "No unassigned exams matching your search."
                      : teacherBankExams.length === 0
                      ? "You haven't created any exams in your Exam Bank yet."
                      : "All exams from your Exam Bank are already assigned to this class."}
                  </p>
                  <Link
                    href="/teacher/exams"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-emphasis bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-tan hover:bg-surface-muted transition-colors"
                  >
                    Go to Exam Bank &rarr;
                  </Link>
                </div>
              ) : (
                availableToAssignExams.map((exam) => (
                  <div
                    key={exam.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border-default bg-surface-subtle p-3.5 hover:border-steel/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-text-primary truncate">{exam.title}</h4>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-text-muted">
                        <span>{exam.total_questions} Questions</span>
                        <span>•</span>
                        <span>{exam.answer_keys?.length || 0} Keys</span>
                        {exam.questions && exam.questions.length > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-sage">{exam.questions.length} Reviewer Qs</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleAssignExamToSection(exam.id)}
                      disabled={assigningExamId === exam.id}
                      className="shrink-0 flex items-center gap-1.5 rounded-xl gradient-bg-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
                    >
                      {assigningExamId === exam.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Assigning...
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Assign to Class
                        </>
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-border-default/60">
              <button
                type="button"
                onClick={() => setIsAssignExamOpen(false)}
                className="rounded-xl border border-border-emphasis bg-surface-subtle px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-muted transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exam Unassign Confirmation Modal */}
      <ConfirmModal
        isOpen={!!examToUnassign}
        loading={unassigningExam}
        title="Remove Exam from Class"
        message={`Are you sure you want to remove "${examToUnassign?.exam?.title || "this exam"}" from ${selectedSection?.name}? The exam questionnaire and answer keys remain safe in your Exam Bank. Student submissions will be preserved.`}
        confirmText="Remove Exam"
        cancelText="Cancel"
        variant="danger"
        icon={<Trash2 className="h-5 w-5 text-burgundy-light" />}
        onConfirm={confirmUnassignExam}
        onCancel={() => setExamToUnassign(null)}
      />

      {/* Live Exam Monitor & Lobby Proctoring Modal */}
      {monitoringSectionExam && selectedSection && (
        <LiveExamMonitorModal
          isOpen={!!monitoringSectionExam}
          onClose={() => setMonitoringSectionExam(null)}
          sectionId={selectedSection.id}
          sectionName={selectedSection.name}
          examId={monitoringSectionExam.exam_id}
          examTitle={monitoringSectionExam.exam?.title || "Class Exam"}
          totalQuestions={monitoringSectionExam.exam?.total_questions || 50}
          onStatusChanged={(isOnline, isStarted) => {
            setSectionExams((prev) =>
              prev.map((item) =>
                item.id === monitoringSectionExam.id
                  ? { ...item, is_online_active: isOnline, is_started: isStarted }
                  : item
              )
            );
          }}
        />
      )}


      {/* ── MODAL: EDIT SECTION & SUBJECT ─────────────────────── */}
      {editingSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-border-default bg-surface-raised p-6 shadow-lg space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border-default pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-tan-ghost text-tan border border-tan-border">
                  <Pencil className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-text-primary">Edit Section & Subject</h2>
                  <p className="text-[11px] text-text-muted">Update class section name and course subject.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-subtle cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editSectionError && (
              <div className="flex items-center gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{editSectionError}</span>
              </div>
            )}

            <form onSubmit={handleSaveSectionEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">
                  Section / Class Name <span className="text-burgundy">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editSectionName}
                  onChange={(e) => setEditSectionName(e.target.value)}
                  placeholder="e.g. BSIT 3-A"
                  className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3 py-2 text-xs text-text-primary placeholder-text-faint focus:border-steel focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">
                  Subject / Course Name <span className="text-burgundy">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editSectionSubject}
                  onChange={(e) => setEditSectionSubject(e.target.value)}
                  placeholder="e.g. Data Structures & Algorithms"
                  className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3 py-2 text-xs text-text-primary placeholder-text-faint focus:border-steel focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSection(null)}
                  className="flex-1 rounded-xl border border-border-default bg-surface-base py-2.5 text-xs font-bold text-text-muted hover:text-text-primary hover:bg-surface-subtle cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSection}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl gradient-bg-primary py-2.5 text-xs font-bold text-white shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {savingSection ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: EDIT STUDENT NAME & DETAILS ─────────────────── */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-border-default bg-surface-raised p-6 shadow-lg space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border-default pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-steel-ghost text-steel border border-steel-border">
                  <Pencil className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-text-primary">Edit Student</h2>
                  <p className="text-[11px] text-text-muted">Update student name and institutional profile.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-subtle cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editStudentError && (
              <div className="flex items-center gap-2 rounded-xl bg-burgundy-ghost border border-burgundy-border p-3 text-xs text-burgundy-light">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{editStudentError}</span>
              </div>
            )}

            <form onSubmit={handleSaveStudentEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">
                    First Name <span className="text-burgundy">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editStudentFirstName}
                    onChange={(e) => setEditStudentFirstName(e.target.value)}
                    placeholder="e.g. Maria"
                    className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3 py-2 text-xs text-text-primary placeholder-text-faint focus:border-steel focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">
                    Last Name <span className="text-burgundy">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editStudentLastName}
                    onChange={(e) => setEditStudentLastName(e.target.value)}
                    placeholder="e.g. Santos"
                    className="w-full rounded-xl border border-border-emphasis bg-surface-base px-3 py-2 text-xs text-text-primary placeholder-text-faint focus:border-steel focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">
                  Student ID (OMR Number)
                </label>
                <div className="flex items-center rounded-xl border border-border-emphasis bg-surface-base focus-within:border-steel transition-colors overflow-hidden">
                  <span className="px-3 py-2 text-xs font-mono font-bold text-text-muted bg-surface-subtle border-r border-border-default select-none">
                    02000
                  </span>
                  <input
                    type="text"
                    maxLength={6}
                    value={editStudentNumber}
                    onChange={(e) => setEditStudentNumber(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="282222"
                    className="w-full bg-transparent px-3 py-2 text-xs font-mono font-bold text-text-primary placeholder-text-faint focus:outline-none"
                  />
                </div>
                <p className="text-[10px] text-text-muted mt-1">6-digit number printed on bubble sheets.</p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="flex-1 rounded-xl border border-border-default bg-surface-base py-2.5 text-xs font-bold text-text-muted hover:text-text-primary hover:bg-surface-subtle cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl gradient-bg-primary py-2.5 text-xs font-bold text-white shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {savingStudent ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PasswordChangeModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
      />
    </div>
  );
}

