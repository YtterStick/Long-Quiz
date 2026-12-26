"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Copy,
  GripVertical,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import {
  GeneratedReviewerDeck,
  ReviewerFlashcard,
  ReviewerQuizCard,
  ReviewerTopic,
} from "@/lib/api";
import { ConfirmModal } from "@/components/ConfirmModal";

interface StudyReviewerEditorProps {
  deck: GeneratedReviewerDeck;
  folders: Array<{ id: string; name: string; color: string }>;
  saving: boolean;
  onCancel: () => void;
  onSave: (payload: {
    title: string;
    folderId: string;
    flashcards: ReviewerFlashcard[];
    quizCards: ReviewerQuizCard[];
    topics: ReviewerTopic[];
  }) => Promise<void>;
  onNotify?: (msg: string) => void;
}

type EditorTab = "flashcards" | "quiz" | "pointers";

interface UndoToastState {
  id: number;
  message: string;
  onUndo: () => void;
}

interface AutoGrowTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
}

function AutoGrowTextarea({ value, className = "", onChange, ...rest }: AutoGrowTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  useEffect(() => {
    const handleResize = () => {
      const el = ref.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => {
        if (ref.current) {
          ref.current.style.height = "auto";
          ref.current.style.height = `${ref.current.scrollHeight}px`;
        }
        onChange?.(e);
      }}
      className={`resize-none overflow-hidden ${className}`}
      {...rest}
    />
  );
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function normalizeFlashcards(cards: ReviewerFlashcard[]) {
  return cards.map((c) => ({
    front: (c.front || "").trim(),
    back: (c.back || "").trim(),
    category: c.category || "General",
  }));
}

function normalizeQuiz(cards: ReviewerQuizCard[]) {
  return cards.map((q) => ({
    question: (q.question || "").trim(),
    options: {
      A: q.options?.A || "",
      B: q.options?.B || "",
      C: q.options?.C || "",
      D: q.options?.D || "",
    },
    correct_option: q.correct_option || "A",
    explanation: (q.explanation || "").trim(),
  }));
}

function normalizeTopics(topics: ReviewerTopic[]) {
  return topics.map((t) => ({
    topic_name: (t.topic_name || "").trim(),
    description: (t.description || "").trim(),
    bullet_points: (t.bullet_points || []).map((b) => b || ""),
  }));
}

export function StudyReviewerEditor({
  deck,
  folders,
  saving,
  onCancel,
  onSave,
  onNotify,
}: StudyReviewerEditorProps) {
  const initialTitle = deck.title || "";
  const initialFolderId = (deck as { folder_id?: string }).folder_id || "general";

  const initialFlashcards = useMemo<ReviewerFlashcard[]>(
    () =>
      (deck.flashcards || []).map((c, idx) => ({
        id: c.id || `card-init-${idx}`,
        front: c.front || "",
        back: c.back || "",
        category: c.category || "General",
      })),
    [deck]
  );

  const initialQuiz = useMemo<ReviewerQuizCard[]>(
    () =>
      (deck.quiz_cards || []).map((q, idx) => ({
        id: q.id || `quiz-init-${idx}`,
        question_number: q.question_number || idx + 1,
        question: q.question || "",
        options: {
          A: q.options?.A || "",
          B: q.options?.B || "",
          C: q.options?.C || "",
          D: q.options?.D || "",
        },
        correct_option: (["A", "B", "C", "D"].includes(q.correct_option)
          ? q.correct_option
          : "A") as "A" | "B" | "C" | "D",
        correct_answer_text: q.correct_answer_text || "",
        explanation: q.explanation || "",
      })),
    [deck]
  );

  const initialTopics = useMemo<ReviewerTopic[]>(
    () =>
      (deck.topics || []).map((t) => ({
        topic_name: t.topic_name || "",
        description: t.description || "",
        key_terms: [...(t.key_terms || [])],
        bullet_points:
          t.bullet_points && t.bullet_points.length > 0 ? [...t.bullet_points] : [""],
        exam_tips: [...(t.exam_tips || [])],
      })),
    [deck]
  );

  const [title, setTitle] = useState(initialTitle);
  const [folderId, setFolderId] = useState(initialFolderId);
  const [activeTab, setActiveTab] = useState<EditorTab>("flashcards");
  const [flashcards, setFlashcards] = useState<ReviewerFlashcard[]>(initialFlashcards);
  const [quizCards, setQuizCards] = useState<ReviewerQuizCard[]>(initialQuiz);
  const [topics, setTopics] = useState<ReviewerTopic[]>(initialTopics);

  // Flashcards search & drag
  const [cardSearch, setCardSearch] = useState("");
  const [dragCardIdx, setDragCardIdx] = useState<number | null>(null);
  const [dragOverCardIdx, setDragOverCardIdx] = useState<number | null>(null);

  // Quiz expand/collapse & explanation toggles
  const [expandedQuizIds, setExpandedQuizIds] = useState<Set<string>>(() => {
    if (initialQuiz.length <= 5) {
      return new Set(initialQuiz.map((q) => q.id));
    }
    return new Set(initialQuiz.length > 0 ? [initialQuiz[0].id] : []);
  });
  const [openExplanationIds, setOpenExplanationIds] = useState<Set<string>>(
    () => new Set(initialQuiz.filter((q) => Boolean(q.explanation?.trim())).map((q) => q.id))
  );

  // Pointers drag & focus refs
  const [dragTopicIdx, setDragTopicIdx] = useState<number | null>(null);
  const [dragOverTopicIdx, setDragOverTopicIdx] = useState<number | null>(null);
  const bulletRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Unsaved guard & Undo Toast
  const [discardModalOpen, setDiscardModalOpen] = useState(false);
  const [undoToast, setUndoToast] = useState<UndoToastState | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const baselineSnapshots = useMemo(
    () => ({
      meta: JSON.stringify({ title: initialTitle.trim(), folderId: initialFolderId }),
      flashcards: JSON.stringify(normalizeFlashcards(initialFlashcards)),
      quiz: JSON.stringify(normalizeQuiz(initialQuiz)),
      pointers: JSON.stringify(normalizeTopics(initialTopics)),
    }),
    [initialTitle, initialFolderId, initialFlashcards, initialQuiz, initialTopics]
  );

  const dirtyMeta =
    JSON.stringify({ title: title.trim(), folderId }) !== baselineSnapshots.meta;
  const dirtyFlashcards =
    JSON.stringify(normalizeFlashcards(flashcards)) !== baselineSnapshots.flashcards;
  const dirtyQuiz = JSON.stringify(normalizeQuiz(quizCards)) !== baselineSnapshots.quiz;
  const dirtyPointers =
    JSON.stringify(normalizeTopics(topics)) !== baselineSnapshots.pointers;
  const isDirty = dirtyMeta || dirtyFlashcards || dirtyQuiz || dirtyPointers;

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const triggerUndoToast = (message: string, onUndo: () => void) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({ id: Date.now(), message, onUndo });
    undoTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 6000);
  };

  const handleCancelClick = () => {
    if (isDirty) {
      setDiscardModalOpen(true);
    } else {
      onCancel();
    }
  };

  const handleSaveClick = async () => {
    if (!isDirty || saving) return;
    await onSave({
      title,
      folderId,
      flashcards,
      quizCards,
      topics,
    });
  };

  // Flashcards helpers
  const normalizedSearch = cardSearch.trim().toLowerCase();
  const visibleFlashcards = flashcards
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => {
      if (!normalizedSearch) return true;
      return (
        card.front.toLowerCase().includes(normalizedSearch) ||
        card.back.toLowerCase().includes(normalizedSearch)
      );
    });

  const handleAddFlashcard = () => {
    setCardSearch("");
    const newCard: ReviewerFlashcard = {
      id: makeId("card"),
      front: "",
      back: "",
      category: "General",
    };
    setFlashcards((prev) => [newCard, ...prev]);
  };

  const handleDeleteFlashcard = (index: number) => {
    const removed = flashcards[index];
    if (!removed) return;
    setFlashcards((prev) => prev.filter((_, i) => i !== index));
    triggerUndoToast("Flashcard removed", () => {
      setFlashcards((prev) => {
        const next = [...prev];
        next.splice(Math.min(index, next.length), 0, removed);
        return next;
      });
    });
  };

  const handleCardDrop = (targetIndex: number) => {
    if (dragCardIdx === null || dragCardIdx === targetIndex) {
      setDragCardIdx(null);
      setDragOverCardIdx(null);
      return;
    }
    setFlashcards((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragCardIdx, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setDragCardIdx(null);
    setDragOverCardIdx(null);
  };

  // Quiz helpers
  const allQuizExpanded =
    quizCards.length > 0 && quizCards.every((q) => expandedQuizIds.has(q.id));

  const toggleAllQuiz = () => {
    if (allQuizExpanded) {
      setExpandedQuizIds(new Set());
    } else {
      setExpandedQuizIds(new Set(quizCards.map((q) => q.id)));
    }
  };

  const toggleQuizExpand = (id: string) => {
    setExpandedQuizIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddQuestion = () => {
    const id = makeId("quiz");
    const newQ: ReviewerQuizCard = {
      id,
      question_number: 1,
      question: "",
      options: { A: "", B: "", C: "", D: "" },
      correct_option: "A",
      correct_answer_text: "",
      explanation: "",
    };
    setQuizCards((prev) => [newQ, ...prev]);
    setExpandedQuizIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleDuplicateQuestion = (index: number) => {
    const source = quizCards[index];
    if (!source) return;
    const id = makeId("quiz");
    const copy: ReviewerQuizCard = {
      ...source,
      id,
      options: { ...source.options },
    };
    setQuizCards((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
    setExpandedQuizIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleDeleteQuestion = (index: number) => {
    const removed = quizCards[index];
    if (!removed) return;
    setQuizCards((prev) => prev.filter((_, i) => i !== index));
    triggerUndoToast("Question removed", () => {
      setQuizCards((prev) => {
        const next = [...prev];
        next.splice(Math.min(index, next.length), 0, removed);
        return next;
      });
    });
  };

  // Pointers helpers
  const handleAddTopic = () => {
    setTopics((prev) => [
      {
        topic_name: "",
        description: "",
        key_terms: [],
        bullet_points: [""],
        exam_tips: [],
      },
      ...prev,
    ]);
  };

  const handleDeleteTopic = (index: number) => {
    const removed = topics[index];
    if (!removed) return;
    setTopics((prev) => prev.filter((_, i) => i !== index));
    triggerUndoToast("Topic section removed", () => {
      setTopics((prev) => {
        const next = [...prev];
        next.splice(Math.min(index, next.length), 0, removed);
        return next;
      });
    });
  };

  const handleTopicDrop = (targetIndex: number) => {
    if (dragTopicIdx === null || dragTopicIdx === targetIndex) {
      setDragTopicIdx(null);
      setDragOverTopicIdx(null);
      return;
    }
    setTopics((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragTopicIdx, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setDragTopicIdx(null);
    setDragOverTopicIdx(null);
  };

  const focusBullet = (topicIdx: number, bulletIdx: number) => {
    requestAnimationFrame(() => {
      const el = bulletRefs.current[`${topicIdx}-${bulletIdx}`];
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  };

  const handlePointerToCard = (topicName: string, bullet: string) => {
    const clean = bullet.trim();
    if (!clean) return;
    const colonIdx = clean.indexOf(":");
    let front = topicName.trim() || "Key Concept";
    let back = clean;
    if (colonIdx > 1 && colonIdx < 60) {
      front = clean.slice(0, colonIdx).trim();
      back = clean.slice(colonIdx + 1).trim() || clean;
    }
    const newCard: ReviewerFlashcard = {
      id: makeId("card"),
      front,
      back,
      category: topicName.trim() || "General",
    };
    setFlashcards((prev) => [...prev, newCard]);
    onNotify?.("Added pointer to Flashcards");
  };

  const tabs: Array<{ id: EditorTab; label: string; count: number; dirty: boolean }> = [
    { id: "flashcards", label: "Flashcards", count: flashcards.length, dirty: dirtyFlashcards },
    { id: "quiz", label: "Quiz Questions", count: quizCards.length, dirty: dirtyQuiz },
    { id: "pointers", label: "Pointers", count: topics.length, dirty: dirtyPointers },
  ];

  return (
    <div className="space-y-4">
      {/* ── Sticky Editor Header & Tab Bar ── */}
      <div className="sticky top-14 z-20 rounded-lg border border-zinc-200 dark:border-white/[0.12] bg-white/95 dark:bg-[#111114]/95 backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Deck title"
              aria-label="Deck title"
              className="flex-1 min-w-0 rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-3 py-1.5 text-sm font-semibold text-zinc-950 dark:text-zinc-100 focus:border-[#7C3AED] dark:focus:border-[#A78BFA] focus:outline-none"
            />
            <select
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              aria-label="Deck folder"
              className="rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-3 py-1.5 font-mono text-xs text-zinc-950 dark:text-zinc-100 focus:border-[#7C3AED] dark:focus:border-[#A78BFA] focus:outline-none"
            >
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            {isDirty && (
              <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="h-1.5 w-1.5 rounded-full bg-[#165B33] dark:bg-[#34D399]" />
                Unsaved changes
              </span>
            )}
            <button
              type="button"
              onClick={handleCancelClick}
              disabled={saving}
              className="rounded-md border border-zinc-300 dark:border-white/[0.16] bg-transparent px-3.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveClick}
              disabled={!isDirty || saving}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                isDirty && !saving
                  ? "bg-[#18181B] hover:bg-[#27272A] text-[#FAFAFA] dark:bg-[#E4E4E7] dark:hover:bg-white dark:text-[#09090B] cursor-pointer"
                  : "border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] text-[#71717A] dark:text-[#71717A] cursor-not-allowed"
              }`}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Changes
            </button>
          </div>
        </div>

        {/* Underline Tab Bar */}
        <div className="flex items-center gap-5 sm:gap-6 px-4 border-t border-zinc-200 dark:border-white/[0.12] overflow-x-auto no-scrollbar">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? "border-[#18181B] text-[#09090B] dark:border-[#E4E4E7] dark:text-[#F4F4F5]"
                    : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                <span>{t.label}</span>
                <span className="font-mono text-[11px] tabular-nums opacity-75">
                  ({t.count})
                </span>
                {t.dirty && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#165B33] dark:bg-[#34D399]"
                    aria-label="Unsaved edits in tab"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── TAB 1: FLASHCARDS ── */}
      {activeTab === "flashcards" && (
        <section className="rounded-lg border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] overflow-hidden">
          {/* Compact Sub-Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 border-b border-zinc-200 dark:border-white/[0.12] bg-zinc-100/70 dark:bg-[#0F0F13]">
            <button
              type="button"
              onClick={handleAddFlashcard}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-300 dark:border-white/[0.16] bg-white dark:bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-950 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer self-start"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Flashcard
            </button>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A]" />
              <input
                type="search"
                value={cardSearch}
                onChange={(e) => setCardSearch(e.target.value)}
                placeholder="Search flashcards..."
                aria-label="Search flashcards"
                className="w-full rounded-md border border-zinc-200 dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-white/[0.05] pl-8 pr-3 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-[#71717A] focus:border-[#7C3AED] dark:focus:border-[#A78BFA] focus:outline-none"
              />
            </div>
          </div>

          <div className="hidden sm:grid sm:grid-cols-[52px_1fr_1fr_36px] gap-3 px-4 py-2 border-b border-zinc-200 dark:border-white/[0.12] font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
            <span />
            <span>Front / Term</span>
            <span>Back / Definition</span>
            <span />
          </div>

          {visibleFlashcards.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              {normalizedSearch
                ? "No flashcards match your search."
                : "No flashcards yet. Click Add Flashcard above to start."}
            </div>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-white/[0.10]">
              {visibleFlashcards.map(({ card, index }) => {
                const isDragOver = dragOverCardIdx === index && dragCardIdx !== index;
                return (
                  <div
                    key={card.id}
                    draggable={!normalizedSearch}
                    onDragStart={() => setDragCardIdx(index)}
                    onDragOver={(e) => {
                      if (normalizedSearch) return;
                      e.preventDefault();
                      setDragOverCardIdx(index);
                    }}
                    onDragLeave={() => {
                      if (dragOverCardIdx === index) setDragOverCardIdx(null);
                    }}
                    onDrop={(e) => {
                      if (normalizedSearch) return;
                      e.preventDefault();
                      handleCardDrop(index);
                    }}
                    onDragEnd={() => {
                      setDragCardIdx(null);
                      setDragOverCardIdx(null);
                    }}
                    className={`grid grid-cols-1 sm:grid-cols-[52px_1fr_1fr_36px] gap-2.5 sm:gap-3 px-4 py-3 items-stretch transition-colors ${
                      isDragOver
                        ? "border-t-2 border-t-[#165B33] dark:border-t-[#34D399] bg-[#165B33]/5 dark:bg-emerald-500/5"
                        : ""
                    }`}
                  >
                    <div className="flex items-center gap-1 self-start pt-1.5 select-none">
                      <span
                        title={normalizedSearch ? "Clear search to reorder" : "Drag to reorder"}
                        className={`text-[#71717A] ${
                          normalizedSearch ? "opacity-30" : "cursor-grab active:cursor-grabbing hover:text-zinc-950 dark:hover:text-zinc-100"
                        }`}
                      >
                        <GripVertical className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-[#71717A]">
                        {pad2(index + 1)}
                      </span>
                    </div>

                    <AutoGrowTextarea
                      value={card.front}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFlashcards((prev) =>
                          prev.map((c, i) => (i === index ? { ...c, front: val } : c))
                        );
                      }}
                      placeholder="Front / Term"
                      className="w-full h-full rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-3 py-2 text-xs font-medium leading-relaxed text-zinc-950 dark:text-zinc-100 focus:border-[#7C3AED] dark:focus:border-[#A78BFA] focus:outline-none"
                    />

                    <AutoGrowTextarea
                      value={card.back}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFlashcards((prev) =>
                          prev.map((c, i) => (i === index ? { ...c, back: val } : c))
                        );
                      }}
                      placeholder="Back / Definition"
                      className="w-full h-full rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-3 py-2 text-xs leading-relaxed text-zinc-950 dark:text-zinc-100 focus:border-[#7C3AED] dark:focus:border-[#A78BFA] focus:outline-none"
                    />

                    <button
                      type="button"
                      onClick={() => handleDeleteFlashcard(index)}
                      aria-label={`Delete flashcard ${pad2(index + 1)}`}
                      className="flex h-8 w-8 self-start items-center justify-center rounded-md text-[#71717A] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ── TAB 2: QUIZ QUESTIONS ── */}
      {activeTab === "quiz" && (
        <section className="space-y-3">
          {/* Compact Sub-Header */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] px-4 py-3">
            <button
              type="button"
              onClick={handleAddQuestion}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-white/[0.16] bg-zinc-100 dark:bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-950 dark:text-zinc-100 hover:bg-[#ECE9E2] dark:hover:bg-[#353841] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Question
            </button>

            {quizCards.length > 0 && (
              <button
                type="button"
                onClick={toggleAllQuiz}
                className="rounded-md border border-zinc-300 dark:border-white/[0.16] bg-transparent px-3 py-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                {allQuizExpanded ? "Collapse All" : "Expand All"}
              </button>
            )}
          </div>

          {quizCards.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 dark:border-white/[0.16] bg-white dark:bg-[#111114] p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No quiz questions yet. Click Add Question above to start.
            </div>
          ) : (
            quizCards.map((q, idx) => {
              const isExpanded = expandedQuizIds.has(q.id);
              const showExplanation =
                openExplanationIds.has(q.id) || Boolean(q.explanation?.trim());
              return (
                <div
                  key={q.id}
                  className="rounded-lg border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] overflow-hidden"
                >
                  {/* Question Card Header */}
                  <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-transparent">
                    <button
                      type="button"
                      onClick={() => toggleQuizExpand(q.id)}
                      className="flex flex-1 min-w-0 items-center gap-2.5 text-left cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-[#71717A] shrink-0" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-[#71717A] shrink-0" />
                      )}
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#71717A] shrink-0">
                        Q{pad2(idx + 1)}
                      </span>
                      {!isExpanded && (
                        <span className="truncate text-xs text-zinc-700 dark:text-zinc-300">
                          {q.question.trim() || "Untitled question"}
                        </span>
                      )}
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDuplicateQuestion(idx)}
                        title="Duplicate question"
                        aria-label={`Duplicate question Q${pad2(idx + 1)}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#71717A] hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(idx)}
                        title="Delete question"
                        aria-label={`Delete question Q${pad2(idx + 1)}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#71717A] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Editor Body */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-3 border-t border-zinc-200 dark:border-white/[0.12] space-y-3">
                      <AutoGrowTextarea
                        value={q.question}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuizCards((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, question: val } : item
                            )
                          );
                        }}
                        placeholder="Question stem..."
                        className="w-full rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-3 py-2 text-xs font-medium leading-relaxed text-zinc-950 dark:text-zinc-100 focus:border-[#7C3AED] dark:focus:border-[#A78BFA] focus:outline-none"
                      />

                      {/* 2x2 Options Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(["A", "B", "C", "D"] as const).map((optKey) => {
                          const isKey = q.correct_option === optKey;
                          return (
                            <div
                              key={optKey}
                              className={`flex items-center gap-2.5 rounded-md border px-3 py-2 transition-colors ${
                                isKey
                                  ? "border-[#165B33] bg-[#165B33]/10 dark:border-[#34D399] dark:bg-emerald-500/10"
                                  : "border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05]"
                              }`}
                            >
                              <button
                                type="button"
                                role="radio"
                                aria-checked={isKey}
                                aria-label={`Mark option ${optKey} as correct`}
                                onClick={() => {
                                  setQuizCards((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, correct_option: optKey } : item
                                    )
                                  );
                                }}
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                                  isKey
                                    ? "border-[#18181B] dark:border-[#E4E4E7]"
                                    : "border-[#71717A] dark:border-[#71717A]"
                                }`}
                              >
                                {isKey && (
                                  <span className="h-2 w-2 rounded-full bg-[#165B33] dark:bg-[#34D399]" />
                                )}
                              </button>
                              <span
                                className={`font-mono text-[11px] font-semibold shrink-0 ${
                                  isKey
                                    ? "text-[#7C3AED] dark:text-[#A78BFA]"
                                    : "text-[#71717A]"
                                }`}
                              >
                                {optKey}
                              </span>
                              <input
                                type="text"
                                value={q.options[optKey] || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setQuizCards((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            options: { ...item.options, [optKey]: val },
                                          }
                                        : item
                                    )
                                  );
                                }}
                                placeholder={`Choice ${optKey}`}
                                className="flex-1 min-w-0 bg-transparent text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-[#71717A] focus:outline-none"
                              />
                            </div>
                          );
                        })}
                      </div>

                      {/* Collapsible Explanation / Rationale */}
                      {showExplanation ? (
                        <div className="space-y-1">
                          <label className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                            Explanation / Rationale
                          </label>
                          <AutoGrowTextarea
                            value={q.explanation || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQuizCards((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, explanation: val } : item
                                )
                              );
                            }}
                            placeholder="Optional explanation shown after answering..."
                            className="w-full rounded-md border border-zinc-200 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.05] px-3 py-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 focus:border-[#7C3AED] dark:focus:border-[#A78BFA] focus:outline-none"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenExplanationIds((prev) => {
                              const next = new Set(prev);
                              next.add(q.id);
                              return next;
                            })
                          }
                          className="text-xs font-medium text-[#71717A] hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                        >
                          + Add explanation
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      )}

      {/* ── TAB 3: POINTERS ── */}
      {activeTab === "pointers" && (
        <section className="space-y-3">
          {/* Compact Sub-Header */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#111114] px-4 py-3">
            <button
              type="button"
              onClick={handleAddTopic}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-white/[0.16] bg-zinc-100 dark:bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-950 dark:text-zinc-100 hover:bg-[#ECE9E2] dark:hover:bg-[#353841] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Topic Section
            </button>

            <span className="font-mono text-[10px] text-[#71717A]">
              Inline **bold** &amp; `code` · Enter = new bullet · Backspace = remove empty
            </span>
          </div>

          {topics.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 dark:border-white/[0.16] bg-white dark:bg-[#111114] p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No topic sections yet. Click Add Topic Section above to start.
            </div>
          ) : (
            topics.map((topic, tIdx) => {
              const bullets =
                topic.bullet_points && topic.bullet_points.length > 0
                  ? topic.bullet_points
                  : [""];
              const isDragOver = dragOverTopicIdx === tIdx && dragTopicIdx !== tIdx;

              return (
                <div
                  key={tIdx}
                  draggable
                  onDragStart={() => setDragTopicIdx(tIdx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverTopicIdx(tIdx);
                  }}
                  onDragLeave={() => {
                    if (dragOverTopicIdx === tIdx) setDragOverTopicIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleTopicDrop(tIdx);
                  }}
                  onDragEnd={() => {
                    setDragTopicIdx(null);
                    setDragOverTopicIdx(null);
                  }}
                  className={`rounded-lg border bg-white dark:bg-[#111114] p-4 space-y-3 transition-colors ${
                    isDragOver
                      ? "border-[#18181B] dark:border-[#E4E4E7]"
                      : "border-zinc-200 dark:border-white/[0.12]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      title="Drag to reorder topic section"
                      className="text-[#71717A] cursor-grab active:cursor-grabbing hover:text-zinc-950 dark:hover:text-zinc-100 shrink-0"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      value={topic.topic_name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTopics((prev) =>
                          prev.map((item, i) =>
                            i === tIdx ? { ...item, topic_name: val } : item
                          )
                        );
                      }}
                      placeholder="Topic title..."
                      className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-zinc-950 dark:text-zinc-100 placeholder:text-[#71717A] focus:outline-none border-b border-transparent focus:border-zinc-200 dark:focus:border-[#4D515C] pb-0.5"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteTopic(tIdx)}
                      aria-label={`Delete topic ${topic.topic_name || tIdx + 1}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#71717A] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Outliner Bullets */}
                  <ul className="space-y-1.5 pl-6">
                    {bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="group flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#71717A] shrink-0" />
                        <input
                          ref={(el) => {
                            bulletRefs.current[`${tIdx}-${bIdx}`] = el;
                          }}
                          type="text"
                          value={bullet}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTopics((prev) =>
                              prev.map((item, i) => {
                                if (i !== tIdx) return item;
                                const nextBullets = [...(item.bullet_points || [""])];
                                nextBullets[bIdx] = val;
                                return { ...item, bullet_points: nextBullets };
                              })
                            );
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              setTopics((prev) =>
                                prev.map((item, i) => {
                                  if (i !== tIdx) return item;
                                  const nextBullets = [...(item.bullet_points || [""])];
                                  nextBullets.splice(bIdx + 1, 0, "");
                                  return { ...item, bullet_points: nextBullets };
                                })
                              );
                              focusBullet(tIdx, bIdx + 1);
                            } else if (
                              e.key === "Backspace" &&
                              bullet === "" &&
                              bullets.length > 1
                            ) {
                              e.preventDefault();
                              setTopics((prev) =>
                                prev.map((item, i) => {
                                  if (i !== tIdx) return item;
                                  const nextBullets = (item.bullet_points || [""]).filter(
                                    (_, j) => j !== bIdx
                                  );
                                  return {
                                    ...item,
                                    bullet_points:
                                      nextBullets.length > 0 ? nextBullets : [""],
                                  };
                                })
                              );
                              focusBullet(tIdx, Math.max(0, bIdx - 1));
                            }
                          }}
                          placeholder="Type a key point (use **bold** or `code`)..."
                          className="flex-1 min-w-0 rounded px-2 py-1 bg-transparent hover:bg-zinc-50 dark:hover:bg-white/[0.04] focus:bg-[#F4F2EE] dark:focus:bg-[#2E3138] text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-[#71717A] focus:outline-none transition-colors"
                        />
                        {bullet.trim() && (
                          <button
                            type="button"
                            onClick={() => handlePointerToCard(topic.topic_name, bullet)}
                            title="Convert this bullet into a flashcard"
                            className="shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100 rounded border border-zinc-300 dark:border-white/[0.16] bg-zinc-100 dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-700 dark:text-zinc-300 hover:border-[#165B33] hover:text-[#165B33] dark:hover:border-[#34D399] dark:hover:text-[#34D399] transition-all cursor-pointer"
                          >
                            &rarr; Card
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* ── Unified Non-Blocking Undo Toast ── */}
      {undoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 flex items-center gap-3 rounded-lg border border-white/[0.12] bg-[#09090B] px-4 py-2.5 text-xs text-[#F4F4F5] shadow-lg"
        >
          <span>{undoToast.message}</span>
          <span className="text-[#52525B]" aria-hidden>
            ·
          </span>
          <button
            type="button"
            onClick={() => {
              undoToast.onUndo();
              if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
              setUndoToast(null);
            }}
            className="font-semibold text-[#34D399] hover:underline cursor-pointer"
          >
            Undo
          </button>
        </div>
      )}

      {/* ── Unsaved Changes Confirmation Dialog ── */}
      <ConfirmModal
        isOpen={discardModalOpen}
        title="Discard unsaved changes?"
        message="You have pending edits across this study deck. Leaving the editor now will discard them."
        confirmText="Discard"
        cancelText="Keep Editing"
        variant="danger"
        onConfirm={() => {
          setDiscardModalOpen(false);
          onCancel();
        }}
        onCancel={() => setDiscardModalOpen(false)}
      />
    </div>
  );
}
