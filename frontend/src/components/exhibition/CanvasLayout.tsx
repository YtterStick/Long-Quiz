"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useScroll } from "framer-motion";
import { ArrowRight, Volume2, VolumeX, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  VIEW_CHAPTERS,
  VIEW_META,
  isAuthPath,
  resolveViewFromPath,
  type ArtifactViewId,
  type ViewChapter,
} from "./exhibitionManifest";
import {
  createSceneDirector,
  type DebugTelemetry,
  type SceneDirectorHandle,
} from "./SceneDirector";
import { AudioEngine } from "./AudioEngine";
import { SystemTransitionCurtain } from "./SystemTransitionCurtain";
import { DebugOverlay } from "./DebugOverlay";

interface ScrollActions {
  gotoStep: (index: number) => void;
  scrollToElement: (selector: string) => void;
}

interface ExhibitionContextValue {
  activeView: ArtifactViewId;
  progressRef: React.MutableRefObject<number>;
  uiProgress: number;
  setUiProgress: (p: number) => void;
  setHandoffZoom: (zoom: number) => void;
  navigateWithCurtain: (href: string, label: string, targetView?: ArtifactViewId) => void;
  jumpToStep: (index: number) => void;
  scrollToSection: (selector: string) => void;
  registerScrollActions: (actions: ScrollActions | null) => void;
  setReticleActive: (active: boolean) => void;
  openInspectModal: (chapter: ViewChapter) => void;
}

const ExhibitionContext = createContext<ExhibitionContextValue | null>(null);

export function useExhibition(): ExhibitionContextValue {
  const ctx = useContext(ExhibitionContext);
  if (!ctx) {
    throw new Error("useExhibition must be used inside CanvasLayout");
  }
  return ctx;
}

const NAV_ITEMS = [
  { num: "00", label: "Core Workstation", href: "/", targetView: "intro" as ArtifactViewId },
  { num: "01", label: "The Network", href: "/network", targetView: "network" as ArtifactViewId },
  { num: "02", label: "Purpose & Developer", href: "/about", targetView: "purpose" as ArtifactViewId },
  { num: "03", label: "Sign In", href: "/login", targetView: "purpose" as ArtifactViewId },
];

/**
 * Root persistent WebGL canvas layout wrapping the entire Next.js app.
 * - Keeps ONE WebGL canvas mounted across /, /network, /about, and auth screens.
 * - Disposes the canvas cleanly when navigating into authenticated dashboards (/teacher, /student, /admin/dashboard).
 * - Owns the 00% -> 100% preloader, Corner HUD, bottom baseline bar, SystemTransitionCurtain,
 *   cursor-following CLICK & INSPECT reticle, full-screen Inspect Drawer, and dev DebugOverlay.
 */
export function CanvasLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();
  const { scrollYProgress } = useScroll();

  const resolvedView = resolveViewFromPath(pathname);
  const exhibitionActive = resolvedView !== null;
  const authScreen = isAuthPath(pathname);
  const effectiveView: ArtifactViewId = resolvedView ?? "intro";

  const canvasHostRef = useRef<HTMLDivElement>(null);
  const directorRef = useRef<SceneDirectorHandle | null>(null);
  const progressRef = useRef<number>(authScreen ? 0.52 : 0);
  const handoffZoomRef = useRef<number>(0);
  const scrollActionsRef = useRef<ScrollActions | null>(null);
  const transitionTimerRef = useRef<number[]>([]);

  const telemetryRef = useRef<DebugTelemetry>({
    activeView: effectiveView,
    progress: 0,
    activeStageCode: "01",
    activeReveal: 0,
    fps: 60,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    quality: "high",
    reducedMotion: false,
    tabHidden: false,
    cameraPos: [...VIEW_CHAPTERS[effectiveView][0].cameraPos],
    lookAt: [...VIEW_CHAPTERS[effectiveView][0].lookAt],
  });

  const [uiProgress, setUiProgress] = useState<number>(0);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [preloaderDone, setPreloaderDone] = useState<boolean>(false);
  const [navOpen, setNavOpen] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(false);
  const [curtain, setCurtain] = useState<{ visible: boolean; label: string }>({
    visible: false,
    label: "",
  });
  const [inspectedChapter, setInspectedChapter] = useState<ViewChapter | null>(null);

  // RAF-driven cursor reticle state (zero React state updates per mousemove)
  const reticleRef = useRef<HTMLDivElement>(null);
  const reticleVisibleRef = useRef<boolean>(false);
  const cursorTargetRef = useRef({ x: 0, y: 0 });
  const cursorCurrentRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    return AudioEngine.subscribe(setSoundOn);
  }, []);

  // Mount or dispose the single persistent WebGL SceneDirector when entering/leaving exhibition routes
  useEffect(() => {
    if (!exhibitionActive) {
      if (directorRef.current) {
        directorRef.current.dispose();
        directorRef.current = null;
      }
      return;
    }

    const host = canvasHostRef.current;
    if (!host) return;

    if (!directorRef.current) {
      const director = createSceneDirector({
        container: host,
        initialView: effectiveView,
        progressRef,
        handoffZoomRef,
        telemetryRef,
        onLoadProgress: (pct) => {
          setLoadProgress(pct);
          if (pct >= 100) {
            window.setTimeout(() => setPreloaderDone(true), 240);
          }
        },
      });
      directorRef.current = director;
      if (!director) {
        setLoadProgress(100);
        setPreloaderDone(true);
      }
    } else {
      handoffZoomRef.current = 0;
      directorRef.current.setView(effectiveView);
      if (authScreen) {
        progressRef.current = 0.52;
      }
    }
  }, [exhibitionActive, effectiveView, authScreen]);

  // Clean unmount safety
  useEffect(() => {
    return () => {
      transitionTimerRef.current.forEach((id) => window.clearTimeout(id));
      directorRef.current?.dispose();
      directorRef.current = null;
    };
  }, []);

  // Smooth RAF cursor-following CLICK & INSPECT reticle
  useEffect(() => {
    if (!exhibitionActive || authScreen) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (coarse || reduced) return;

    const onMove = (e: MouseEvent) => {
      cursorTargetRef.current.x = e.clientX;
      cursorTargetRef.current.y = e.clientY;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let rafId = 0;
    const tick = () => {
      const el = reticleRef.current;
      if (el) {
        cursorCurrentRef.current.x += (cursorTargetRef.current.x - cursorCurrentRef.current.x) * 0.16;
        cursorCurrentRef.current.y += (cursorTargetRef.current.y - cursorCurrentRef.current.y) * 0.16;
        el.style.transform = `translate3d(${(cursorCurrentRef.current.x - 48).toFixed(1)}px, ${(cursorCurrentRef.current.y - 48).toFixed(1)}px, 0)`;
        el.style.opacity = reticleVisibleRef.current ? "1" : "0";
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMove);
    };
  }, [exhibitionActive, authScreen]);

  // Escape closes inspect drawer or nav overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setInspectedChapter(null);
        setNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const registerScrollActions = useCallback((actions: ScrollActions | null) => {
    scrollActionsRef.current = actions;
  }, []);

  const jumpToStep = useCallback((index: number) => {
    scrollActionsRef.current?.gotoStep(index);
  }, []);

  const scrollToSection = useCallback((selector: string) => {
    scrollActionsRef.current?.scrollToElement(selector);
  }, []);

  const setReticleActive = useCallback((active: boolean) => {
    reticleVisibleRef.current = active;
  }, []);

  const setHandoffZoom = useCallback((zoom: number) => {
    handoffZoomRef.current = Math.max(0, Math.min(1, zoom));
  }, []);

  const openInspectModal = useCallback((chapter: ViewChapter) => {
    AudioEngine.playChapterSnap(chapter.index);
    reticleVisibleRef.current = false;
    setInspectedChapter(chapter);
  }, []);

  const navigateWithCurtain = useCallback(
    (href: string, label: string, targetView?: ArtifactViewId) => {
      setNavOpen(false);
      setInspectedChapter(null);
      reticleVisibleRef.current = false;

      if (pathname === href) {
        jumpToStep(0);
        return;
      }

      AudioEngine.playCurtainTransition();
      setCurtain({ visible: true, label });

      const t1 = window.setTimeout(() => {
        handoffZoomRef.current = 0;
        if (targetView && directorRef.current) {
          progressRef.current = 0;
          setUiProgress(0);
          directorRef.current.setView(targetView);
        }
        router.push(href);
      }, 240);

      const t2 = window.setTimeout(() => {
        setCurtain({ visible: false, label: "" });
        directorRef.current?.triggerDollyIntro();
      }, 540);

      transitionTimerRef.current.push(t1, t2);
    },
    [pathname, router, jumpToStep]
  );

  const handleDebugSwitchView = useCallback(
    (viewId: ArtifactViewId) => {
      const meta = VIEW_META[viewId];
      navigateWithCurtain(meta.route, `${meta.code} ${meta.label}`, viewId);
    },
    [navigateWithCurtain]
  );

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const ctxValue: ExhibitionContextValue = {
    activeView: effectiveView,
    progressRef,
    uiProgress,
    setUiProgress,
    setHandoffZoom,
    navigateWithCurtain,
    jumpToStep,
    scrollToSection,
    registerScrollActions,
    setReticleActive,
    openInspectModal,
  };

  // Dashboards & OAuth callbacks render completely clean without exhibition WebGL or HUD
  if (!exhibitionActive) {
    return <ExhibitionContext.Provider value={ctxValue}>{children}</ExhibitionContext.Provider>;
  }

  return (
    <ExhibitionContext.Provider value={ctxValue}>
      <div className="relative min-h-screen bg-[#0C111A] text-[#F1F5F9] overflow-x-clip selection:bg-[#3B82F6] selection:text-white">
        {/* Single Persistent Root WebGL Canvas Host */}
        <div
          ref={canvasHostRef}
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none"
        />

        {/* 00% -> 100% Hardware Shader Preloader */}
        {!preloaderDone && (
          <div
            aria-label="Loading Evalo 3D exhibition"
            className={`fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#0C111A] transition-opacity duration-500 ${
              loadProgress >= 100 ? "opacity-0 pointer-events-none" : "opacity-100"
            }`}
          >
            <div className="w-64 space-y-3 px-4">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em]">
                <span className="text-[#F1F5F9]">EVALO // 3D</span>
                <span className="text-[#3B82F6]">{String(Math.min(100, Math.round(loadProgress))).padStart(2, "0")}%</span>
              </div>
              <div className="h-[2px] w-full bg-[#1E293B] overflow-hidden">
                <div
                  className="h-full bg-[#3B82F6] transition-[width] duration-200"
                  style={{ width: `${Math.min(100, loadProgress)}%` }}
                />
              </div>
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#64748B]">
                Initializing Shaders &amp; Scene Director
              </p>
            </div>
          </div>
        )}

        {/* Top-Left Evalo Hardware Emblem */}
        <button
          type="button"
          onMouseEnter={() => AudioEngine.playHoverDetent()}
          onClick={() => navigateWithCurtain("/", "00 Core Workstation", "intro")}
          aria-label="Evalo Home"
          className="fixed top-5 left-5 z-50 flex items-center gap-2.5 bg-[#0C111A]/85 backdrop-blur-md border border-[#1E293B] px-3.5 py-2 hover:border-[#3B82F6] transition-colors cursor-pointer"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3V21" stroke="#3B82F6" strokeWidth="1.8" />
            <path d="M12 12L20 7.5" stroke="#3B82F6" strokeWidth="1.8" />
            <path d="M12 12L4 16.5" stroke="#F1F5F9" strokeWidth="1.4" />
            <circle cx="12" cy="12" r="2" fill="#3B82F6" />
          </svg>
          <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#F1F5F9]">
            Evalo
          </span>
        </button>

        {/* Top-Right Minimal 3-Bar NAV Trigger */}
        <button
          type="button"
          onMouseEnter={() => AudioEngine.playHoverDetent()}
          onClick={() => setNavOpen(true)}
          aria-label="Open navigation overlay"
          className="fixed top-5 right-5 z-50 flex flex-col items-center gap-1 bg-[#0C111A]/85 backdrop-blur-md border border-[#1E293B] px-3 py-2 hover:border-[#3B82F6] transition-colors cursor-pointer"
        >
          <span className="flex items-end gap-1 h-3.5" aria-hidden="true">
            <span className="w-[1.5px] h-1.5 bg-[#94A3B8]" />
            <span className="w-[1.5px] h-2.5 bg-[#F1F5F9]" />
            <span className="w-[1.5px] h-3.5 bg-[#3B82F6]" />
          </span>
          <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.22em] text-[#F1F5F9]">
            Nav
          </span>
        </button>

        {/* Far-Right Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="fixed top-0 right-0 bottom-0 z-40 w-[2px] bg-[#1E293B] pointer-events-none"
        >
          <motion.div
            className="h-full w-full origin-top bg-[#3B82F6]"
            style={{ scaleY: scrollYProgress }}
          />
        </div>

        {/* Cursor-Following Circular CLICK & INSPECT Reticle */}
        {!authScreen && (
          <div
            ref={reticleRef}
            aria-hidden="true"
            className="hidden lg:flex fixed top-0 left-0 z-[35] h-24 w-24 flex-col items-center justify-center gap-1 rounded-full border border-white/25 bg-[#0C111A]/60 backdrop-blur-xs pointer-events-none transition-opacity duration-200"
            style={{ opacity: 0, willChange: "transform, opacity" }}
          >
            <svg width="10" height="24" viewBox="0 0 10 24" fill="none">
              <path d="M5 1V23" stroke="#F1F5F9" strokeWidth="1" />
              <path d="M2 4L5 1L8 4" stroke="#3B82F6" strokeWidth="1" />
              <path d="M2 20L5 23L8 20" stroke="#3B82F6" strokeWidth="1" />
            </svg>
            <span className="font-mono text-[7px] tracking-[0.18em] text-[#F1F5F9] uppercase">
              Click &amp; Inspect
            </span>
          </div>
        )}

        {/* Active Route Content */}
        <div className="relative z-10">{children}</div>

        {/* Unified Calm Bottom Baseline Bar */}
        <footer className="fixed bottom-0 inset-x-0 z-40 h-12 px-5 sm:px-6 border-t border-white/[0.07] bg-[#0C111A]/75 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => AudioEngine.toggle()}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#CBD5E1] hover:text-[#3B82F6] transition-colors cursor-pointer"
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 text-[#3B82F6]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#64748B]" />
              )}
              <span>{soundOn ? "Sound On" : "Click For Sound"}</span>
            </button>
            <span className="hidden md:block h-3 w-px bg-[#1E293B]" aria-hidden="true" />
            <span className="hidden md:inline font-mono text-[10px] uppercase tracking-[0.18em] text-[#64748B]">
              © {new Date().getFullYear()} Evalo · STI Teacher Built
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-end gap-[2px] h-3" aria-hidden="true">
              {[0.4, 0.9, 0.6, 1].map((h, i) => (
                <span
                  key={i}
                  className={`w-[2px] bg-[#3B82F6] transition-all duration-300 ${
                    soundOn ? "animate-pulse" : "opacity-30"
                  }`}
                  style={{ height: `${soundOn ? h * 12 : 4}px` }}
                />
              ))}
            </div>
            <Link
              href={!loading && user ? dashboardHref : "/login"}
              onMouseEnter={() => AudioEngine.playHoverDetent()}
              className="inline-flex items-center gap-2 border border-[#1E293B] bg-[#161B24]/90 px-3.5 py-1.5 font-display text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#F1F5F9] hover:bg-[#3B82F6] hover:border-[#3B82F6] transition-colors"
            >
              <span>{!loading && user ? "Open Dashboard" : "Sign In"}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </footer>

        {/* Full-Screen Exhibition NAV Overlay */}
        <AnimatePresence>
          {navOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 z-[60] bg-[#0C111A]/97 backdrop-blur-md text-[#F1F5F9] flex flex-col justify-between p-6 sm:p-12 overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#94A3B8]">
                  Evalo · 3D Tech Exhibition
                </span>
                <button
                  type="button"
                  onClick={() => setNavOpen(false)}
                  aria-label="Close navigation overlay"
                  className="flex h-10 w-10 items-center justify-center border border-[#1E293B] text-[#F1F5F9] hover:border-[#3B82F6] hover:text-[#3B82F6] transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mx-auto w-full max-w-6xl grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-14 my-auto">
                <nav className="flex flex-col gap-5 sm:gap-7">
                  {NAV_ITEMS.slice(0, 2).map((item) => (
                    <button
                      key={item.num}
                      type="button"
                      onMouseEnter={() => AudioEngine.playHoverDetent()}
                      onClick={() => navigateWithCurtain(item.href, `${item.num} ${item.label}`, item.targetView)}
                      className="group flex items-baseline gap-4 text-left cursor-pointer"
                    >
                      <span className="font-mono text-xs tracking-[0.2em] text-[#3B82F6]">
                        {item.num}
                      </span>
                      <span className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F1F5F9] group-hover:translate-x-2 group-hover:text-[#3B82F6] transition-all">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </nav>

                <nav className="flex flex-col gap-5 sm:gap-7 md:border-l md:border-[#1E293B] md:pl-14 md:justify-center">
                  {NAV_ITEMS.slice(2).map((item) => {
                    const isLogin = item.href === "/login";
                    const href = isLogin && !loading && user ? dashboardHref : item.href;
                    const label = isLogin && !loading && user ? "Open Dashboard" : item.label;
                    return (
                      <button
                        key={item.num}
                        type="button"
                        onMouseEnter={() => AudioEngine.playHoverDetent()}
                        onClick={() => navigateWithCurtain(href, `${item.num} ${label}`, isLogin ? undefined : item.targetView)}
                        className="group flex items-baseline gap-4 text-left cursor-pointer"
                      >
                        <span className="font-mono text-xs tracking-[0.2em] text-[#3B82F6]">
                          {item.num}
                        </span>
                        <span className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F1F5F9] group-hover:translate-x-2 group-hover:text-[#3B82F6] transition-all">
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E293B] pt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#64748B]">
                <span>Microsoft 365 SSO · @fairview.sti.edu.ph</span>
                <span>Developed by an STI Teacher</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Full-Screen Architectural Click-to-Inspect Drawer */}
        <AnimatePresence>
          {inspectedChapter && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setInspectedChapter(null)}
              role="dialog"
              aria-modal="true"
              aria-label={`${inspectedChapter.title} details`}
              className="fixed inset-0 z-[65] bg-[#0B0F17]/96 backdrop-blur-xl text-[#F1F5F9] flex flex-col justify-between p-6 sm:p-12 lg:p-16 overflow-y-auto"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="mx-auto w-full max-w-6xl flex flex-col gap-10 my-auto"
              >
                <div className="flex items-start justify-between gap-6">
                  <div className="space-y-2.5 max-w-3xl">
                    <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#3B82F6]">
                      {inspectedChapter.eyebrow}
                    </p>
                    <h3 className="font-display text-[clamp(2rem,5vw,4rem)] font-bold tracking-[-0.035em] leading-[1.02] text-[#F1F5F9]">
                      {inspectedChapter.inspectHeading}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedChapter(null)}
                    aria-label="Close inspect drawer"
                    className="flex h-11 w-11 items-center justify-center border border-[#1E293B] text-[#F1F5F9] hover:border-[#3B82F6] hover:text-[#3B82F6] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="font-sans text-base sm:text-lg leading-relaxed text-[#CBD5E1] max-w-3xl border-t border-[#1E293B] pt-6">
                  {inspectedChapter.inspectBody}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {inspectedChapter.inspectCards.map((card, i) => (
                    <motion.div
                      key={card.code}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.06 * i, duration: 0.32 }}
                      className="border border-[#1E293B] bg-[#161B24]/92 p-6 space-y-4 hover:border-[#3B82F6] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="text-[#64748B] tracking-[0.2em]">{card.code}</span>
                        <span className="border border-[#3B82F6]/35 bg-[#3B82F6]/12 px-2 py-0.5 text-[#3B82F6] tracking-[0.08em]">
                          {card.metric}
                        </span>
                      </div>
                      <h4 className="font-display text-xl font-bold tracking-[-0.02em] text-[#F1F5F9]">
                        {card.title}
                      </h4>
                      <p className="font-sans text-sm leading-relaxed text-[#94A3B8]">
                        {card.detail}
                      </p>
                    </motion.div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E293B] pt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#64748B]">
                  <span>{inspectedChapter.specLine}</span>
                  <span>Press Esc or click outside to return</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hardware-Toned Transition Curtain */}
        <SystemTransitionCurtain visible={curtain.visible} label={curtain.label} />

        {/* Dev-Only Telemetry HUD (?debug=1 or Shift+D) */}
        <DebugOverlay
          telemetryRef={telemetryRef}
          onJumpToStep={jumpToStep}
          onSwitchView={handleDebugSwitchView}
        />
      </div>
    </ExhibitionContext.Provider>
  );
}
