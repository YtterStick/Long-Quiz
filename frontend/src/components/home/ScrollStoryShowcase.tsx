"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Lock,
  Send,
  Unlock,
  Users,
  XCircle,
} from "lucide-react";

const CHAPTERS = [
  {
    id: "omr",
    num: "01",
    title: "Click-to-Grade OMR Sheet",
    desc: "Try changing any shaded bubble on the right. Evalo recalculates scores, percentages, and key comparisons instantaneously.",
  },
  {
    id: "lobby",
    num: "02",
    title: "Live Proctored Lobby Controls",
    desc: "Lock the lobby to block latecomers or simulate an alt-tab event to see how proctoring alerts appear for instructors.",
  },
  {
    id: "keys",
    num: "03",
    title: "Missed & Unanswered Key Filter",
    desc: "Toggle between all items and only missed/unanswered items so students immediately know what to study next.",
  },
  {
    id: "circle",
    num: "04",
    title: "Multi-Select Study Circle Share",
    desc: "Pick multiple fictional classmates and send a complete reviewer deck to everyone at once.",
  },
] as const;

type ChapterId = (typeof CHAPTERS)[number]["id"];

const ANSWER_KEY = [1, 2, 0, 3];
const LETTERS = ["A", "B", "C", "D"];

const REVIEW_ITEMS = [
  { q: 1, prompt: "Primary key uniquely identifies each row in a table.", status: "correct" as const, yourAns: "A", key: "A" },
  { q: 2, prompt: "Which SQL clause filters grouped aggregate rows?", status: "missed" as const, yourAns: "WHERE", key: "HAVING" },
  { q: 3, prompt: "Unique identifier automatically generated in MongoDB.", status: "unanswered" as const, yourAns: "—", key: "_id" },
];

const SAMPLE_FRIENDS = [
  { id: "f1", init: "AR", name: "Alex R.", section: "CS201" },
  { id: "f2", init: "MS", name: "Maya S.", section: "CS201" },
  { id: "f3", init: "DC", name: "Daniel C.", section: "CS202" },
  { id: "f4", init: "ST", name: "Sam T.", section: "CS201" },
];

export function ScrollStoryShowcase() {
  const [active, setActive] = useState<ChapterId>("omr");
  const chapterRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Chapter 1: Interactive OMR
  const [shaded, setShaded] = useState<number[]>([1, 0, 0, 3]);

  // Chapter 2: Proctoring Lobby
  const [locked, setLocked] = useState(false);
  const [violations, setViolations] = useState(0);

  // Chapter 3: Review Filter
  const [filterMode, setFilterMode] = useState<"all" | "missed">("missed");

  // Chapter 4: Study Circle Multi-Select
  const [selectedFriends, setSelectedFriends] = useState<string[]>(["f1", "f2"]);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("data-chapter") as ChapterId | null;
            if (id) setActive(id);
          }
        });
      },
      { rootMargin: "-38% 0px -42% 0px", threshold: 0.05 }
    );

    Object.values(chapterRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const omrScore = shaded.filter((ans, idx) => ans === ANSWER_KEY[idx]).length;
  const visibleReviewItems =
    filterMode === "all"
      ? REVIEW_ITEMS
      : REVIEW_ITEMS.filter((item) => item.status !== "correct");

  const toggleFriend = (id: string) => {
    setSentNotice(null);
    setSelectedFriends((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSendDeck = () => {
    if (selectedFriends.length === 0) return;
    setSentNotice(`Reviewer deck sent to ${selectedFriends.length} classmate${selectedFriends.length === 1 ? "" : "s"}!`);
    setTimeout(() => setSentNotice(null), 3000);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left Scroll Chapters */}
      <div className="lg:col-span-5 space-y-4">
        {CHAPTERS.map((ch) => {
          const isCurrent = active === ch.id;
          return (
            <div
              key={ch.id}
              data-chapter={ch.id}
              ref={(el) => {
                chapterRefs.current[ch.id] = el;
              }}
              onClick={() => setActive(ch.id)}
              className={`cursor-pointer rounded-2xl border p-5 sm:p-6 transition-all duration-200 ${
                isCurrent
                  ? "border-steel bg-surface-raised shadow-sm"
                  : "border-border-default bg-surface-base/70 opacity-75 hover:opacity-100"
              }`}
            >
              <span
                className={`font-mono text-xs font-bold ${
                  isCurrent ? "text-steel" : "text-text-faint"
                }`}
              >
                {ch.num}
              </span>
              <h3 className="mt-1.5 text-base sm:text-lg font-bold text-text-primary">
                {ch.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                {ch.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Right Sticky Interactive Stage */}
      <div className="lg:col-span-7 lg:sticky lg:top-24">
        <div className="overflow-hidden rounded-2xl border border-border-emphasis bg-surface-raised shadow-md">
          <div className="flex items-center justify-between border-b border-border-default bg-surface-subtle/75 px-4 py-2.5">
            <span className="text-xs font-bold text-text-primary">
              Interactive Preview · {CHAPTERS.find((c) => c.id === active)?.title}
            </span>
            <span className="rounded-md border border-steel-border bg-steel-ghost px-2 py-0.5 font-mono text-[10px] font-semibold text-steel">
              Try clicking
            </span>
          </div>

          <div className="p-5 sm:p-6 min-h-[290px] flex flex-col justify-center">
            <AnimatePresence mode="wait">
              {active === "omr" && (
                <motion.div
                  key="story-omr"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-text-muted">
                      Click any bubble to override the sample answer:
                    </p>
                    <span className="rounded-lg border border-sage-border bg-sage-ghost px-2.5 py-1 font-mono text-xs font-bold text-sage tabular-nums">
                      {omrScore} / {ANSWER_KEY.length} · {Math.round((omrScore / ANSWER_KEY.length) * 100)}%
                    </span>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-border-default bg-surface-base p-4">
                    {ANSWER_KEY.map((keyIdx, rIdx) => {
                      const pick = shaded[rIdx];
                      const correct = pick === keyIdx;
                      return (
                        <div key={rIdx} className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-semibold text-text-muted w-7">
                            Q{rIdx + 1}
                          </span>
                          <div className="flex items-center gap-2.5">
                            {LETTERS.map((letter, cIdx) => {
                              const isPicked = pick === cIdx;
                              const isKey = keyIdx === cIdx;
                              return (
                                <button
                                  key={letter}
                                  type="button"
                                  onClick={() =>
                                    setShaded((prev) =>
                                      prev.map((v, i) => (i === rIdx ? cIdx : v))
                                    )
                                  }
                                  className={`flex h-8 w-8 items-center justify-center rounded-full border font-mono text-[11px] font-bold transition-all cursor-pointer active:scale-90 ${
                                    isPicked && correct
                                      ? "border-sage bg-sage text-white"
                                      : isPicked && !correct
                                      ? "border-burgundy bg-burgundy text-white"
                                      : isKey
                                      ? "border-sage bg-sage-ghost text-sage"
                                      : "border-border-emphasis bg-surface-raised text-text-secondary hover:border-steel"
                                  }`}
                                >
                                  {letter}
                                </button>
                              );
                            })}
                          </div>
                          <span className="w-16 text-right font-semibold">
                            {correct ? (
                              <span className="text-sage">Correct</span>
                            ) : (
                              <span className="text-burgundy-light">Key: {LETTERS[keyIdx]}</span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {active === "lobby" && (
                <motion.div
                  key="story-lobby"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary">
                      <span className={`h-2 w-2 rounded-full ${locked ? "bg-tan" : "bg-sage animate-pulse"}`} />
                      {locked ? "Lobby Locked (No Late Entries)" : "Lobby Open · 29 Enrolled"}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLocked((l) => !l)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border-emphasis bg-surface-base px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
                      >
                        {locked ? <Unlock className="h-3.5 w-3.5 text-sage" /> : <Lock className="h-3.5 w-3.5 text-tan" />}
                        {locked ? "Unlock Lobby" : "Lock Lobby"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setViolations((v) => v + 1)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-burgundy-border bg-burgundy-ghost px-3 py-1.5 text-xs font-semibold text-burgundy-light hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Simulate Alt-Tab
                      </button>
                    </div>
                  </div>

                  {locked && (
                    <div className="flex items-center gap-2 rounded-xl border border-tan-border bg-tan-ghost px-3.5 py-2.5 text-xs font-medium text-tan animate-pop">
                      <Lock className="h-4 w-4 shrink-0" />
                      Late students who are not already inside the lobby are blocked from joining.
                    </div>
                  )}

                  {violations > 0 && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-burgundy-border bg-burgundy-ghost px-3.5 py-2.5 text-xs font-medium text-burgundy-light animate-pop">
                      <span className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        Proctoring Notice: {violations} focus-loss event{violations === 1 ? "" : "s"} logged.
                      </span>
                      <button
                        type="button"
                        onClick={() => setViolations(0)}
                        className="underline text-[11px] cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-xl border border-border-default bg-surface-base p-3">
                      <p className="font-mono text-xl font-bold text-text-primary">26</p>
                      <p className="text-[11px] text-text-muted">Submitted</p>
                    </div>
                    <div className="rounded-xl border border-border-default bg-surface-base p-3">
                      <p className="font-mono text-xl font-bold text-sage">3</p>
                      <p className="text-[11px] text-text-muted">In Progress</p>
                    </div>
                    <div className="rounded-xl border border-border-default bg-surface-base p-3">
                      <p className="font-mono text-xl font-bold text-burgundy-light">{violations}</p>
                      <p className="text-[11px] text-text-muted">Flags Logged</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {active === "keys" && (
                <motion.div
                  key="story-keys"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="inline-flex rounded-xl border border-border-default bg-surface-base p-1">
                    {(
                      [
                        { id: "missed", label: "Missed & Unanswered (2)" },
                        { id: "all", label: "All Items (3)" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFilterMode(opt.id)}
                        className="relative rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        {filterMode === opt.id && (
                          <motion.span
                            layoutId="key-filter-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-steel-ghost border border-steel-border/60"
                          />
                        )}
                        <span className={`relative z-10 ${filterMode === opt.id ? "text-steel" : "text-text-muted"}`}>
                          {opt.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2.5">
                    {visibleReviewItems.map((item) => (
                      <div
                        key={item.q}
                        className="rounded-xl border border-border-default bg-surface-base p-3.5 space-y-1.5 animate-pop"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-text-primary">
                            Q{item.q}. {item.prompt}
                          </span>
                          {item.status === "correct" ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0 text-burgundy-light" />
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] font-mono">
                          <span className="text-text-muted">Your answer: <strong>{item.yourAns}</strong></span>
                          <span className="text-sage">Key: <strong>{item.key}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {active === "circle" && (
                <motion.div
                  key="story-circle"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary">
                      <Users className="h-4 w-4 text-steel" />
                      Select classmates to receive your deck
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      {selectedFriends.length} selected
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SAMPLE_FRIENDS.map((f) => {
                      const picked = selectedFriends.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleFriend(f.id)}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                            picked
                              ? "border-steel bg-steel-ghost"
                              : "border-border-default bg-surface-base hover:border-border-emphasis"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border-default bg-surface-raised text-[11px] font-bold text-text-primary">
                              {f.init}
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-text-primary">{f.name}</p>
                              <p className="text-[10px] font-mono text-text-muted">{f.section}</p>
                            </div>
                          </div>
                          {picked && <Check className="h-4 w-4 text-steel" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs font-semibold text-sage">
                      {sentNotice || ""}
                    </span>
                    <button
                      type="button"
                      onClick={handleSendDeck}
                      disabled={selectedFriends.length === 0}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl gradient-bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send Reviewer Deck
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
