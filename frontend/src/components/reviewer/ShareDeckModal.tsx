"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Share2,
  Users,
  Search,
  Check,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Copy,
  Mail,
  MessageCircle,
  ExternalLink,
  Sparkles,
  Link2,
  Smartphone,
  BookOpen,
  Layers,
} from "lucide-react";
import {
  student as studentApi,
  StudentFriendCard,
  GeneratedReviewerDeck,
} from "@/lib/api";
import { StudentAvatar } from "@/components/avatar/StudentAvatar";
import { parseAvatarConfig } from "@/types/avatar";

interface ShareDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  deck: GeneratedReviewerDeck;
  onSharedSuccess?: (friendName: string) => void;
}

export function ShareDeckModal({
  isOpen,
  onClose,
  deck,
  onSharedSuccess,
}: ShareDeckModalProps) {
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<"links" | "friends">("links");
  const [friends, setFriends] = useState<StudentFriendCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  // Generate public-facing direct student link
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/student/dashboard?tab=reviewers&deck=${encodeURIComponent(
          deck.title
        )}`
      : "";

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      setStatusMessage(null);
      setSelectedFriendIds([]);
      setSearchQuery("");
      setCopiedLink(false);
      setNote("");
      studentApi
        .getFriends()
        .then((data) => {
          setFriends(data.friends || []);
        })
        .catch(() => {
          setStatusMessage({
            type: "error",
            text: "Could not load friends list.",
          });
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setStatusMessage({
        type: "success",
        text: "Reviewer link copied to clipboard!",
      });
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      setStatusMessage({
        type: "error",
        text: "Could not copy link automatically. Please select and copy.",
      });
    }
  };

  const handleShareMessenger = () => {
    // 1. Copy link as convenience
    navigator.clipboard?.writeText(shareUrl).catch(() => {});

    // 2. Open Facebook / Messenger dialog
    const fbSendUrl = `https://www.facebook.com/dialog/send?link=${encodeURIComponent(
      shareUrl
    )}&app_id=291494419107518&redirect_uri=${encodeURIComponent(shareUrl)}`;

    const isMobile =
      typeof window !== "undefined" &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
      // Try opening mobile Messenger app link, fallback to web
      window.location.href = `fb-messenger://share/?link=${encodeURIComponent(shareUrl)}`;
      setTimeout(() => {
        window.open(fbSendUrl, "_blank", "noopener,noreferrer");
      }, 500);
    } else {
      window.open(fbSendUrl, "_blank", "width=600,height=550,noopener,noreferrer");
    }

    setStatusMessage({
      type: "success",
      text: "Link copied! Opening Messenger...",
    });
  };

  const handleShareEmail = () => {
    const subject = `Check out this Evalo Reviewer: ${deck.title}`;
    const firstTopic = deck.topics?.[0];
    const summaryExcerpt = firstTopic
      ? `${firstTopic.topic_name}${firstTopic.description ? ` — ${firstTopic.description}` : ""}`
      : "Interactive AI study flashcards and practice quiz.";
    const flashcardCount = deck.total_flashcards || deck.flashcards?.length || 0;
    const quizCount = deck.total_quiz_cards || deck.quiz_cards?.length || 0;
    const body = `Hi!\n\nI'm sharing my study reviewer deck "${deck.title}" with you on Evalo.\n\nKey Topic:\n${summaryExcerpt}\n\n• Flashcards: ${flashcardCount}\n• Practice Quiz: ${quizCount} questions\n\nStudy it on Evalo here:\n${shareUrl}\n\nHappy studying!`;

    const mailtoUrl = `mailto:?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;

    setStatusMessage({
      type: "success",
      text: "Opening email composer with prefilled study deck details!",
    });
  };

  const handleShareWhatsApp = () => {
    const text = `Hey! Check out this study reviewer deck "${deck.title}" on Evalo:\n${shareUrl}`;
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleShareTelegram = () => {
    const text = `Study Reviewer: "${deck.title}" on Evalo`;
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleNativeShare = async () => {
    const flashcardCount = deck.total_flashcards || deck.flashcards?.length || 0;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Evalo Reviewer: ${deck.title}`,
          text: `Check out this study reviewer "${deck.title}" with ${flashcardCount} flashcards on Evalo:`,
          url: shareUrl,
        });
        setStatusMessage({
          type: "success",
          text: "Shared successfully!",
        });
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  const filteredFriends = friends.filter(
    (f) =>
      f.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.full_student_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedFriends = friends.filter((f) => selectedFriendIds.includes(f.student_id));
  const visibleIds = filteredFriends.map((f) => f.student_id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedFriendIds.includes(id));

  const toggleFriendSelection = (studentId: string) => {
    setSelectedFriendIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleToggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedFriendIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedFriendIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleSendToFriends = async () => {
    if (selectedFriendIds.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Please select at least one friend to share with.",
      });
      return;
    }

    try {
      setSubmitting(true);
      setStatusMessage(null);
      await studentApi.shareDeck({
        receiver_student_ids: selectedFriendIds,
        title: deck.title,
        deck_data: deck,
        note: note.trim() || undefined,
      });

      const recipientLabel =
        selectedFriends.length === 1
          ? selectedFriends[0].full_name
          : `${selectedFriendIds.length} friends`;

      setStatusMessage({
        type: "success",
        text: `Successfully sent to ${recipientLabel}!`,
      });
      if (onSharedSuccess) {
        onSharedSuccess(recipientLabel);
      }
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err?.detail || "Failed to share deck. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-black/50 backdrop-blur-[2px] animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] rounded-lg bg-surface-raised border border-border-default shadow-lg p-5 sm:p-7 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-border-default shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-subtle text-text-secondary border border-border-default shadow-xs shrink-0">
              <Share2 className="h-5 w-5 text-steel" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-text-primary truncate">
                Share Reviewer Deck
              </h3>
              <p className="text-xs text-text-muted line-clamp-1">
                &quot;{deck.title}&quot;
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 sm:p-1.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-subtle transition min-h-9 min-w-9 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-surface-base rounded-lg border border-border-default mt-4 shrink-0">
          <button
            type="button"
            onClick={() => setMode("links")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              mode === "links"
                ? "bg-surface-overlay text-text-primary shadow-xs border border-border-default"
                : "text-text-muted hover:text-text-primary hover:bg-surface-subtle/50"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Copy Link &amp; Apps</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("friends")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              mode === "friends"
                ? "bg-surface-overlay text-text-primary shadow-xs border border-border-default"
                : "text-text-muted hover:text-text-primary hover:bg-surface-subtle/50"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Study Friends {friends.length > 0 ? `(${friends.length})` : ""}</span>
          </button>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div
            className={`mt-3 p-3 rounded-xl text-xs flex items-center gap-2 shrink-0 ${
              statusMessage.type === "success"
                ? "bg-sage-ghost text-sage border border-sage-border"
                : "bg-burgundy-ghost text-burgundy-light border border-burgundy-border"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-burgundy-light" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="mt-4 flex-1 min-h-0 overflow-y-auto space-y-4 pr-1.5">
          {mode === "links" ? (
            <div className="space-y-4">
              {/* Direct Link Section */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-text-secondary">
                  Direct Shareable Link
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      className="w-full pl-3 pr-3 py-2.5 bg-surface-base border border-border-default rounded-xl text-xs font-mono text-text-primary select-all focus:outline-none focus:border-steel"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] text-white dark:text-[#111111] shadow-xs transition shrink-0 cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-white" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-text-muted">
                  Anyone with this link can view this reviewer on Evalo.
                </p>
              </div>

              {/* Fast Social & Messenger Apps Grid */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-text-secondary">
                  Send to Messaging Apps &amp; Email
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Facebook Messenger */}
                  <button
                    type="button"
                    onClick={handleShareMessenger}
                    className="flex items-center gap-3 p-3 rounded-lg border border-border-default bg-surface-base hover:bg-surface-subtle hover:border-border-emphasis text-left transition group cursor-pointer"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-subtle border border-border-default text-text-secondary group-hover:text-steel transition">
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-text-primary">
                        Messenger
                      </p>
                      <p className="text-[10px] text-text-muted truncate">
                        Send to chat or group
                      </p>
                    </div>
                  </button>

                  {/* Email */}
                  <button
                    type="button"
                    onClick={handleShareEmail}
                    className="flex items-center gap-3 p-3 rounded-lg border border-border-default bg-surface-base hover:bg-surface-subtle hover:border-border-emphasis text-left transition group cursor-pointer"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-subtle border border-border-default text-text-secondary group-hover:text-steel transition">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-text-primary">
                        Email
                      </p>
                      <p className="text-[10px] text-text-muted truncate">
                        Prefilled summary
                      </p>
                    </div>
                  </button>

                  {/* WhatsApp */}
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="flex items-center gap-3 p-3 rounded-lg border border-border-default bg-surface-base hover:bg-surface-subtle hover:border-border-emphasis text-left transition group cursor-pointer"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-subtle border border-border-default text-text-secondary group-hover:text-steel transition">
                      <Send className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-text-primary">
                        WhatsApp
                      </p>
                      <p className="text-[10px] text-text-muted truncate">
                        Send to contacts
                      </p>
                    </div>
                  </button>

                  {/* Telegram */}
                  <button
                    type="button"
                    onClick={handleShareTelegram}
                    className="flex items-center gap-3 p-3 rounded-lg border border-border-default bg-surface-base hover:bg-surface-subtle hover:border-border-emphasis text-left transition group cursor-pointer"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-subtle border border-border-default text-text-secondary group-hover:text-steel transition">
                      <ExternalLink className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-text-primary">
                        Telegram
                      </p>
                      <p className="text-[10px] text-text-muted truncate">
                        Post to channel or chat
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Native Device Share Button (Mobile & Desktop) */}
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-border-default bg-surface-base hover:bg-surface-subtle text-xs font-bold text-text-secondary hover:text-text-primary transition shadow-xs cursor-pointer"
              >
                <Smartphone className="h-4 w-4 text-steel" />
                <span>Open Device Share Menu (Instagram, Viber, Discord &amp; more)</span>
              </button>

              {/* Deck Summary Preview */}
              <div className="p-3.5 rounded-lg border border-border-default/60 bg-surface-subtle/40 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
                  <BookOpen className="h-3.5 w-3.5 text-steel" />
                  <span>{deck.title}</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-text-muted">
                  <span className="flex items-center gap-1">
                    <Layers className="h-3 w-3" />
                    {deck.total_flashcards || deck.flashcards?.length || 0} Flashcards
                  </span>
                  <span>•</span>
                  <span>
                    {deck.total_quiz_cards || deck.quiz_cards?.length || 0} Practice Questions
                  </span>
                </div>
                {deck.topics?.[0] && (
                  <p className="text-[11px] text-text-muted line-clamp-2 italic pt-1">
                    &quot;{deck.topics[0].topic_name}
                    {deck.topics[0].description
                      ? `: ${deck.topics[0].description}`
                      : ""}&quot;
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* Friends Tab */
            <div className="space-y-4">
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center text-text-muted">
                  <Loader2 className="h-6 w-6 animate-spin text-steel mb-2" />
                  <p className="text-xs">Loading study friends...</p>
                </div>
              ) : friends.length === 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-border-default rounded-lg p-6">
                  <Users className="h-10 w-10 text-text-muted/60 mx-auto" />
                  <p className="text-sm font-semibold text-text-primary">
                    No friends in your study circle yet
                  </p>
                  <p className="text-xs text-text-muted max-w-xs mx-auto">
                    You can switch to the &quot;Copy Link &amp; Apps&quot; tab to send this reviewer directly via Messenger, Email, or WhatsApp!
                  </p>
                </div>
              ) : (
                <>
                  {/* Search Friends */}
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter friends by name or ID..."
                      className="w-full pl-9 pr-3 py-2 bg-surface-base border border-border-default rounded-xl text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-steel"
                    />
                  </div>

                  {/* Multi-select Controls Bar */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] font-semibold text-text-muted">
                      {selectedFriendIds.length > 0 ? (
                        <span className="text-steel font-bold">
                          {selectedFriendIds.length}{" "}
                          {selectedFriendIds.length === 1 ? "friend" : "friends"} selected
                        </span>
                      ) : (
                        "Tap friends below to select one or more"
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      {selectedFriendIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedFriendIds([])}
                          className="text-[11px] font-semibold text-text-muted hover:text-text-primary transition cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                      {filteredFriends.length > 0 && (
                        <button
                          type="button"
                          onClick={handleToggleSelectAllVisible}
                          className="px-2.5 py-1 rounded-lg bg-surface-subtle hover:bg-surface-overlay border border-border-default text-[11px] font-bold text-text-primary transition cursor-pointer"
                        >
                          {allVisibleSelected ? "Deselect All" : "Select All"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Friends Selector List */}
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {filteredFriends.length === 0 ? (
                      <p className="py-6 text-center text-xs text-text-muted">
                        No friends match &quot;{searchQuery}&quot;.
                      </p>
                    ) : (
                      filteredFriends.map((friend) => {
                        const isSelected = selectedFriendIds.includes(friend.student_id);
                        return (
                          <div
                            key={friend.student_id}
                            role="checkbox"
                            aria-checked={isSelected}
                            tabIndex={0}
                            onClick={() => toggleFriendSelection(friend.student_id)}
                            onKeyDown={(e) => {
                              if (e.key === " " || e.key === "Enter") {
                                e.preventDefault();
                                toggleFriendSelection(friend.student_id);
                              }
                            }}
                            className={`flex items-center justify-between p-3 rounded-lg border transition cursor-pointer select-none ${
                              isSelected
                                ? "bg-steel-ghost/30 border-steel"
                                : "bg-surface-base border-border-default hover:border-border-emphasis"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <StudentAvatar
                                config={parseAvatarConfig(friend.avatar_config)}
                                size={40}
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-text-primary truncate">
                                  {friend.full_name}
                                </p>
                                <p className="text-[11px] text-text-muted truncate">
                                  {friend.full_student_id}{" "}
                                  {friend.section_name ? `• ${friend.section_name}` : ""}
                                </p>
                              </div>
                            </div>
                            <div
                              className={`flex h-5 w-5 items-center justify-center rounded-md border transition shrink-0 ${
                                isSelected
                                  ? "bg-steel border-steel text-white"
                                  : "border-border-emphasis bg-surface-raised"
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5" />}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Optional Note */}
                  <div>
                    <label className="block text-xs font-bold text-text-secondary mb-1.5">
                      Optional Study Note for Friends
                    </label>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Check out the pointers on polymorphism for our upcoming quiz!"
                      className="w-full p-3 bg-surface-base border border-border-default rounded-xl text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-steel resize-none"
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-5 pt-4 border-t border-border-default flex items-center justify-between">
          <span className="text-[11px] text-text-muted">
            {mode === "links" ? "Instant link sharing active" : "Study circle direct delivery"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-surface-subtle transition cursor-pointer"
            >
              Close
            </button>
            {mode === "friends" && (
              <button
                type="button"
                onClick={handleSendToFriends}
                disabled={selectedFriendIds.length === 0 || submitting || friends.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] text-white dark:text-[#111111] shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>
                  {selectedFriendIds.length === 0
                    ? "Send to Friends"
                    : selectedFriendIds.length === 1
                      ? "Send to 1 Friend"
                      : `Send to ${selectedFriendIds.length} Friends`}
                </span>
              </button>
            )}
            {mode === "links" && (
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] text-white dark:text-[#111111] shadow-xs transition cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>{copiedLink ? "Copied" : "Copy Link"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
