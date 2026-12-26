"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Users,
  UserPlus,
  UserCheck,
  Search,
  Check,
  X,
  Trash2,
  BookOpen,
  GraduationCap,
  Clock,
  Loader2,
  AlertCircle,
  Share2,
  CheckCircle2,
  ArrowRight,
  Eye,
} from "lucide-react";
import { ConfirmModal } from "@/components/ConfirmModal";
import {
  student as studentApi,
  StudentFriendCard,
  StudentFriendsData,
} from "@/lib/api";
import { StudentAvatar } from "@/components/avatar/StudentAvatar";
import { parseAvatarConfig } from "@/types/avatar";
import { SkeletonFriendsCircle, Skeleton } from "@/components/ui/Skeleton";

interface StudentFriendsCircleProps {
  onOpenReviewerWithDeck?: (deck: any) => void;
}

export function StudentFriendsCircle({ onOpenReviewerWithDeck }: StudentFriendsCircleProps) {
  const [data, setData] = useState<StudentFriendsData>({
    friends: [],
    incoming_requests: [],
    outgoing_requests: [],
    classmates: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<StudentFriendCard[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [friendToRemove, setFriendToRemove] = useState<{ id: string; name: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [previewStudent, setPreviewStudent] = useState<StudentFriendCard | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadFriendsData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const res = await studentApi.getFriends();
      setData(res);
    } catch (err: any) {
      setError(err?.detail || "Could not load friends list");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadFriendsData();
  }, []);

  // Listen to cross-component updates from notification bell
  useEffect(() => {
    const handleUpdate = () => {
      loadFriendsData(true);
    };
    window.addEventListener("evalo_friends_updated", handleUpdate);
    return () => window.removeEventListener("evalo_friends_updated", handleUpdate);
  }, []);

  // Search effect
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const results = await studentApi.searchFriends(q);
        setSearchResults(results);
      } catch (e) {
        console.error("Search failed", e);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSendRequest = async (targetStudentId: string, name: string) => {
    if (pendingIds.has(targetStudentId)) return;
    const prevData = data;
    const prevSearch = searchResults;

    setPendingIds((prev) => new Set(prev).add(targetStudentId));

    try {
      const res = await studentApi.sendFriendRequest(targetStudentId);
      // Optimistically update local lists in-place without full-page spinner
      setData((prev) => {
        const targetClassmate = prev.classmates.find((c) => c.student_id === targetStudentId);
        return {
          ...prev,
          classmates: prev.classmates.filter((c) => c.student_id !== targetStudentId),
          outgoing_requests: targetClassmate
            ? [
                ...prev.outgoing_requests,
                {
                  ...targetClassmate,
                  friendship_status: "PENDING",
                },
              ]
            : prev.outgoing_requests,
        };
      });
      setSearchResults((prev) =>
        prev.map((s) =>
          s.student_id === targetStudentId ? { ...s, friendship_status: "PENDING" } : s
        )
      );
      showToast(res.message || `Friend request sent to ${name}!`);
      loadFriendsData(true);
      window.dispatchEvent(new Event("evalo_notifications_refresh"));
    } catch (err: unknown) {
      setData(prevData);
      setSearchResults(prevSearch);
      const errMsg =
        err && typeof err === "object" && "detail" in err
          ? String((err as { detail?: unknown }).detail)
          : err instanceof Error
          ? err.message
          : "Could not send friend request";
      showToast(errMsg);
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(targetStudentId);
        return next;
      });
    }
  };

  const handleRespondRequest = async (requestId: string, action: "ACCEPT" | "DECLINE") => {
    try {
      setActionLoadingId(requestId);
      const res = await studentApi.respondFriendRequest(requestId, action);
      showToast(res.message);
      await loadFriendsData(true);
      window.dispatchEvent(new Event("evalo_notifications_refresh"));
    } catch (err: any) {
      showToast(err?.detail || "Failed to respond to request");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRemoveFriend = (friendStudentId: string, name: string) => {
    setFriendToRemove({ id: friendStudentId, name });
  };

  const confirmRemoveFriend = async () => {
    if (!friendToRemove) return;
    const { id: friendStudentId, name } = friendToRemove;
    try {
      setActionLoadingId(friendStudentId);
      await studentApi.removeFriend(friendStudentId);
      showToast(`${name} removed from your study circle.`);
      setFriendToRemove(null);
      await loadFriendsData();
      window.dispatchEvent(new Event("evalo_notifications_refresh"));
    } catch (err: any) {
      showToast(err?.detail || "Could not remove friend");
    } finally {
      setActionLoadingId(null);
    }
  };

  if (loading) {
    return <SkeletonFriendsCircle />;
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-surface-overlay/95 border border-border-emphasis text-text-primary text-sm font-semibold rounded-lg shadow-lg backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="rounded-lg border border-border-default bg-surface-raised p-5 md:p-6 shadow-xs">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            <Users className="w-3.5 h-3.5 text-steel" /> Study Circle
          </div>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-text-primary">
            Classmates &amp; Shared Reviewers
          </h2>
          <p className="mt-1.5 text-sm text-text-secondary leading-relaxed">
            Connect with classmates to share study pointers, flashcards, and review decks across your courses.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-surface-raised p-5 rounded-lg border border-border-default shadow-sm">
        <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-2">
          Find Classmates &amp; Students
        </label>
        <div className="relative">
          <Search className="w-4.5 h-4.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student name or student ID..."
            className="w-full pl-11 pr-4 py-3 bg-surface-base border border-border-default rounded-xl text-sm focus:outline-none focus:border-steel focus:ring-2 focus:ring-steel/20 text-text-primary placeholder:text-text-faint transition"
          />
          {isSearching && (
            <Loader2 className="w-4 h-4 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2 text-steel" />
          )}
        </div>

        {/* Search Results Dropdown/Box */}
        {searchQuery.trim().length >= 2 && (
          <div className="mt-4 pt-4 border-t border-border-default">
            <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
              Search Results ({searchResults.length})
            </h4>
            {isSearching && searchResults.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-3.5 rounded-xl border border-border-default bg-surface-base/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                      <div className="space-y-1.5 min-w-0">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-2.5 w-16" />
                      </div>
                    </div>
                    <Skeleton className="h-7 w-20 rounded-full shrink-0" />
                  </div>
                ))}
              </div>
            ) : searchResults.length === 0 ? (
              <p className="text-sm text-text-muted py-3 text-center">
                No students found matching &quot;{searchQuery}&quot;.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchResults.map((st) => (
                  <div
                    key={st.student_id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-border-default bg-surface-base/80 hover:bg-surface-overlay hover:border-steel/40 transition shadow-xs"
                  >
                    <div
                      onClick={() => setPreviewStudent(st)}
                      className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer group"
                      title="Click to view classmate profile"
                    >
                      <div className="shrink-0 group-hover:scale-105 transition-transform">
                        <StudentAvatar
                          config={parseAvatarConfig(st.avatar_config)}
                          size={40}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-text-primary truncate group-hover:text-steel transition-colors flex items-center gap-1.5">
                          <span>{st.full_name}</span>
                          <Eye className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                        </p>
                        <p className="text-xs text-text-muted font-mono truncate">
                          ID: {st.full_student_id}
                        </p>
                      </div>
                    </div>
                    <div>
                      {st.relationship_status === "FRIEND" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-sage-ghost text-sage border border-sage-border">
                          <Check className="w-3 h-3" /> Friends
                        </span>
                      ) : st.relationship_status === "PENDING_OUTGOING" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-tan-ghost text-tan border border-tan-border">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      ) : st.relationship_status === "PENDING_INCOMING" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-steel-ghost text-steel border border-steel-border">
                          Check Requests
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSendRequest(st.student_id, st.full_name)}
                          disabled={actionLoadingId === st.student_id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] text-white dark:text-[#111111] text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer disabled:opacity-50"
                        >
                          {actionLoadingId === st.student_id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UserPlus className="w-3.5 h-3.5" />
                          )}
                          Add Friend
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Incoming Requests Banner */}
      {data.incoming_requests.length > 0 && (
        <div className="bg-tan-ghost/60 border border-tan-border rounded-lg p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4 text-tan">
            <UserPlus className="w-5 h-5" />
            <h3 className="text-base font-bold">
              Friend Requests ({data.incoming_requests.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.incoming_requests.map((req) => (
              <div
                key={req.request_id}
                className="flex items-center justify-between p-3.5 bg-surface-raised rounded-xl border border-border-default hover:border-tan-border shadow-xs transition"
              >
                <div
                  onClick={() => setPreviewStudent(req)}
                  className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer group"
                  title="Click to view classmate profile"
                >
                  <div className="shrink-0 group-hover:scale-105 transition-transform">
                    <StudentAvatar
                      config={parseAvatarConfig(req.avatar_config)}
                      size={40}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-text-primary truncate group-hover:text-steel transition-colors flex items-center gap-1.5">
                      <span>{req.full_name}</span>
                      <Eye className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                    </p>
                    <p className="text-xs text-text-muted font-mono truncate">
                      {req.full_student_id}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleRespondRequest(req.request_id!, "ACCEPT")}
                    disabled={actionLoadingId === req.request_id}
                    className="p-2 bg-sage hover:bg-sage-light text-white rounded-xl transition shadow-xs cursor-pointer"
                    title="Accept Friend"
                  >
                    {actionLoadingId === req.request_id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => handleRespondRequest(req.request_id!, "DECLINE")}
                    disabled={actionLoadingId === req.request_id}
                    className="p-2 bg-surface-subtle hover:bg-burgundy-ghost text-text-muted hover:text-burgundy-light border border-border-default rounded-xl transition cursor-pointer"
                    title="Decline"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accepted Friends Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-steel" />
            <h3 className="text-base sm:text-lg font-bold text-text-primary">
              Study Circle Friends ({data.friends.length})
            </h3>
          </div>
          <span className="text-xs text-text-muted">
            Share decks directly from your reviewer
          </span>
        </div>

        {data.friends.length === 0 ? (
          <div className="bg-surface-raised rounded-lg border-2 border-dashed border-border-default p-8 sm:p-10 text-center">
            <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-lg bg-surface-subtle border border-border-default text-steel mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-text-primary">
              No friends in your study circle yet
            </h4>
            <p className="text-xs sm:text-sm text-text-muted max-w-md mx-auto mt-1 mb-4 leading-relaxed">
              Add your classmates below to share study pointers, 3D flashcards, and custom quizzes before exams!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.friends.map((fr) => (
              <div
                key={fr.student_id}
                className="group relative bg-surface-raised rounded-lg border border-border-default hover:border-steel/50 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div
                      onClick={() => setPreviewStudent(fr)}
                      className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer group/item"
                      title="Click to view friend profile"
                    >
                      <div className="shrink-0 group-hover/item:scale-105 transition-transform">
                        <StudentAvatar
                          config={parseAvatarConfig(fr.avatar_config)}
                          size={48}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-base font-bold text-text-primary leading-snug truncate group-hover/item:text-steel transition-colors flex items-center gap-1.5">
                          <span>{fr.full_name}</span>
                          <Eye className="w-3.5 h-3.5 text-text-muted opacity-0 group-hover/item:opacity-100 transition-opacity" />
                        </h4>
                        <p className="text-xs font-mono text-text-muted">
                          {fr.full_student_id}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveFriend(fr.student_id, fr.full_name)}
                      disabled={actionLoadingId === fr.student_id}
                      className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition p-1.5 text-text-muted hover:text-burgundy-light rounded-xl hover:bg-burgundy-ghost min-h-8 min-w-8 flex items-center justify-center cursor-pointer shrink-0"
                      title="Remove from circle"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {fr.bio && (
                    <p className="text-xs text-text-secondary italic line-clamp-2 mt-1">
                      &quot;{fr.bio}&quot;
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-text-muted">
                  <span>Connected friend</span>
                  <span className="flex items-center gap-1 text-sage font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Course Classmates (Quick Connect) - 100% Theme-adaptive for Light & Dark Mode */}
      {data.classmates.length > 0 && (
        <div className="bg-surface-raised border border-border-default rounded-lg p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-text-primary">
                Classmates in Your Courses
              </h3>
              <p className="text-xs text-text-muted mt-0.5">
                Quickly add classmates enrolled in the same courses
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-steel-ghost text-steel border border-steel-border/50">
              {data.classmates.length} Classmates
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.classmates.map((cm) => (
              <div
                key={cm.student_id}
                className="flex items-center justify-between p-3.5 bg-surface-base/80 hover:bg-surface-overlay rounded-xl border border-border-default hover:border-steel/40 transition shadow-xs"
              >
                <div
                  onClick={() => setPreviewStudent(cm)}
                  className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer group"
                  title="Click to view classmate profile & avatar"
                >
                  <div className="shrink-0 group-hover:scale-105 transition-transform">
                    <StudentAvatar
                      config={parseAvatarConfig(cm.avatar_config)}
                      size={40}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-text-primary truncate group-hover:text-steel transition-colors flex items-center gap-1.5">
                      <span>{cm.full_name}</span>
                      <Eye className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                    </p>
                    <p className="text-xs text-text-muted font-mono truncate">
                      {cm.full_student_id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSendRequest(cm.student_id, cm.full_name);
                  }}
                  disabled={pendingIds.has(cm.student_id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111113] text-[#111111] dark:text-[#FAFAFA] hover:bg-neutral-100 dark:hover:bg-neutral-900 text-xs font-medium transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {pendingIds.has(cm.student_id) ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-500" />
                      <span>Adding...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Add</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Classmate / Student Profile Preview Modal */}
      {previewStudent &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 animate-in fade-in duration-200"
            onClick={() => setPreviewStudent(null)}
          >
            <div
              className="relative w-full max-w-sm rounded-lg border border-border-default bg-surface-raised p-6 shadow-lg space-y-5 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={() => setPreviewStudent(null)}
                className="absolute top-4 right-4 p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-subtle transition cursor-pointer"
                aria-label="Close profile modal"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Avatar Spotlight Stage */}
              <div className="flex flex-col items-center text-center pt-2">
                <div className="relative p-2 rounded-full bg-surface-raised border border-border-emphasis/70 shadow-md mb-3.5">
                  <StudentAvatar
                    config={parseAvatarConfig(previewStudent.avatar_config)}
                    size={104}
                    animate={true}
                  />
                </div>

                <h3 className="text-lg font-bold text-text-primary leading-tight">
                  {previewStudent.full_name}
                </h3>
                <p className="font-mono text-xs text-text-muted mt-1">
                  {previewStudent.full_student_id} • {previewStudent.username}
                </p>

                {/* Bio quote if present */}
                {previewStudent.bio ? (
                  <div className="mt-3.5 w-full rounded-lg bg-surface-subtle/70 border border-border-default p-3 text-xs text-text-secondary italic leading-relaxed">
                    &ldquo;{previewStudent.bio}&rdquo;
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] text-text-faint">
                    Classmate in your course
                  </p>
                )}
              </div>

              {/* Student Details Card */}
              <div className="rounded-lg border border-border-default bg-surface-base/80 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-text-muted">Student ID</span>
                  <span className="font-mono font-semibold text-text-primary">
                    {previewStudent.full_student_id}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-muted">Username</span>
                  <span className="font-mono text-steel font-semibold">
                    {previewStudent.username}
                  </span>
                </div>
                {previewStudent.section_name && (
                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">Course / Section</span>
                    <span className="font-semibold text-text-primary">
                      {previewStudent.section_name}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-text-muted">Status</span>
                  <span className="font-semibold text-sage flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                    Active Student
                  </span>
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-1">
                {data.friends.some((f) => f.student_id === previewStudent.student_id) ||
                previewStudent.relationship_status === "FRIEND" ? (
                  <div className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-sage-ghost border border-sage-border text-sage text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Connected in Study Circle</span>
                  </div>
                ) : data.outgoing_requests.some((r) => r.student_id === previewStudent.student_id) ||
                  previewStudent.relationship_status === "PENDING_OUTGOING" ? (
                  <div className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-surface-subtle border border-border-default text-text-muted text-xs font-semibold">
                    <Clock className="w-4 h-4 text-steel" />
                    <span>Friend Request Pending</span>
                  </div>
                ) : data.incoming_requests.some((r) => r.student_id === previewStudent.student_id) ||
                  previewStudent.relationship_status === "PENDING_INCOMING" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        const req = data.incoming_requests.find(
                          (r) => r.student_id === previewStudent.student_id
                        );
                        if (req?.request_id) {
                          await handleRespondRequest(req.request_id, "ACCEPT");
                          setPreviewStudent(null);
                        }
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-sage hover:bg-sage-light text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Accept Request</span>
                    </button>
                    <button
                      onClick={async () => {
                        const req = data.incoming_requests.find(
                          (r) => r.student_id === previewStudent.student_id
                        );
                        if (req?.request_id) {
                          await handleRespondRequest(req.request_id, "DECLINE");
                          setPreviewStudent(null);
                        }
                      }}
                      className="py-2.5 px-3.5 rounded-xl bg-surface-subtle hover:bg-burgundy-ghost text-text-muted hover:text-burgundy-light border border-border-default text-xs font-semibold transition cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={async () => {
                      await handleSendRequest(
                        previewStudent.student_id,
                        previewStudent.full_name
                      );
                      setPreviewStudent((prev) =>
                        prev
                          ? { ...prev, relationship_status: "PENDING_OUTGOING" }
                          : null
                      );
                    }}
                    disabled={actionLoadingId === previewStudent.student_id}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#111111] hover:bg-[#262626] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] text-white dark:text-[#111111] text-xs font-bold shadow-md shadow-steel/25 transition cursor-pointer disabled:opacity-50"
                  >
                    {actionLoadingId === previewStudent.student_id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UserPlus className="w-4 h-4" />
                    )}
                    <span>Add to Study Circle</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
      <ConfirmModal
        isOpen={Boolean(friendToRemove)}
        title="Remove Classmate"
        message={`Are you sure you want to remove "${friendToRemove?.name ?? ""}" from your study circle?`}
        confirmText="Remove"
        cancelText="Cancel"
        variant="danger"
        loading={Boolean(friendToRemove && actionLoadingId === friendToRemove.id)}
        onConfirm={confirmRemoveFriend}
        onCancel={() => setFriendToRemove(null)}
      />
    </div>
  );
}
