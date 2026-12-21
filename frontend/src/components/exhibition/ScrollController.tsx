"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  VIEW_CHAPTERS,
  getActiveChapterIndex,
  getStepTargetProgress,
  type ArtifactViewId,
} from "./exhibitionManifest";
import { AudioEngine } from "./AudioEngine";
import { useExhibition } from "./CanvasLayout";

gsap.registerPlugin(ScrollTrigger);

interface ScrollControllerProps {
  view: ArtifactViewId;
  stageRef: React.RefObject<HTMLElement | null>;
  horizontalSectionRef?: React.RefObject<HTMLElement | null>;
  horizontalTrackRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Single scroll owner combining Lenis smooth scrolling with GSAP ScrollTrigger (scrub: 1.2).
 * Connects the active view's vertical 3D showcase (0..1) and optional horizontal workflow strip
 * directly to the persistent CanvasLayout / SceneDirector with zero double scroll-jacking.
 */
export function ScrollController({
  view,
  stageRef,
  horizontalSectionRef,
  horizontalTrackRef,
}: ScrollControllerProps) {
  const { progressRef, setUiProgress, registerScrollActions } = useExhibition();

  useEffect(() => {
    const stageElement = stageRef.current;
    if (!stageElement) return;

    // Reset progress to 0 smoothly on entering a new exhibition view
    progressRef.current = 0;
    setUiProgress(0);
    window.scrollTo({ top: 0, behavior: "auto" });

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedQuery.matches;
    const chapters = VIEW_CHAPTERS[view];

    let lenis: Lenis | null = null;
    let tickFn: ((time: number) => void) | null = null;
    let activeStep = 0;
    let lastUi = -1;

    if (!reducedMotion) {
      lenis = new Lenis({ lerp: 0.065, smoothWheel: true });
      lenis.on("scroll", (e: { velocity?: number }) => {
        ScrollTrigger.update();
        if (typeof e.velocity === "number") {
          AudioEngine.setScrollVelocity(e.velocity);
        }
      });
      tickFn = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(tickFn);
      gsap.ticker.lagSmoothing(0);
    }

    const proxy = { p: 0 };
    const stageTween = gsap.to(proxy, {
      p: 1,
      ease: "none",
      scrollTrigger: {
        trigger: stageElement,
        start: "top top",
        end: "bottom bottom",
        scrub: reducedMotion ? true : 1.5,
      },
      onUpdate: () => {
        const val = Math.max(0, Math.min(1, proxy.p));
        progressRef.current = val;
        if (Math.abs(val - lastUi) > 0.003 || val === 0 || val === 1) {
          lastUi = val;
          setUiProgress(val);
        }
        const nextStep = getActiveChapterIndex(view, val);
        if (nextStep !== activeStep) {
          activeStep = nextStep;
          AudioEngine.playChapterSnap(nextStep);
        }
      },
    });

    // Optional Single-Owner Horizontal Workflow Strip (View 01 `/`)
    const mm = gsap.matchMedia();
    const hSection = horizontalSectionRef?.current;
    const hTrack = horizontalTrackRef?.current;
    if (hSection && hTrack) {
      mm.add("(min-width: 1024px)", () => {
        const getShift = () => {
          const overflow = hTrack.scrollWidth - window.innerWidth + 120;
          return overflow > 0 ? -overflow : 0;
        };
        const hTween = gsap.to(hTrack, {
          x: getShift,
          ease: "none",
          scrollTrigger: {
            trigger: hSection,
            start: "top top",
            end: "bottom bottom",
            scrub: reducedMotion ? true : 1.0,
            invalidateOnRefresh: true,
          },
        });
        return () => {
          hTween.scrollTrigger?.kill();
          hTween.kill();
          gsap.set(hTrack, { clearProps: "transform" });
        };
      });
    }

    const gotoStep = (index: number, updateHash = true) => {
      const clamped = Math.max(0, Math.min(chapters.length - 1, index));
      const chapter = chapters[clamped];
      const targetProgress = getStepTargetProgress(view, clamped);
      const scrollable = Math.max(1, stageElement.offsetHeight - window.innerHeight);
      const targetY = stageElement.offsetTop + scrollable * targetProgress;

      AudioEngine.playChapterSnap(clamped);
      if (updateHash && typeof window !== "undefined") {
        try {
          window.history.replaceState(null, "", `#${chapter.anchor}`);
        } catch {
          // Ignore restricted history APIs
        }
      }

      if (lenis && !reducedMotion) {
        lenis.scrollTo(targetY, { duration: 1.0, force: true, lock: false });
      } else {
        window.scrollTo({ top: targetY, behavior: "auto" });
        progressRef.current = targetProgress;
        setUiProgress(targetProgress);
      }
    };

    const scrollToElement = (selector: string) => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (!el) return;
      if (lenis && !reducedMotion) {
        lenis.scrollTo(el, { duration: 1.0, force: true, lock: false });
      } else {
        el.scrollIntoView({ behavior: "auto", block: "start" });
      }
    };

    registerScrollActions({ gotoStep, scrollToElement });

    const syncFromHash = () => {
      const raw = window.location.hash.replace(/^#/, "").toLowerCase();
      if (!raw) return;
      const match = raw.match(/^step-?0?(\d{1,2})$/);
      if (match) {
        const idx = parseInt(match[1], 10) - 1;
        if (idx >= 0 && idx < chapters.length) gotoStep(idx, false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (/^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx < chapters.length) {
          e.preventDefault();
          gotoStep(idx);
        }
        return;
      }

      const stageBottom =
        stageElement.offsetTop + stageElement.offsetHeight - window.innerHeight * 0.5;
      if (window.scrollY > stageBottom) return;

      if (e.key === "PageDown" && activeStep < chapters.length - 1) {
        e.preventDefault();
        gotoStep(activeStep + 1);
      } else if (e.key === "PageUp" && activeStep > 0) {
        e.preventDefault();
        gotoStep(activeStep - 1);
      }
    };

    const onReducedChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };

    window.addEventListener("hashchange", syncFromHash);
    window.addEventListener("keydown", onKeyDown);
    reducedQuery.addEventListener("change", onReducedChange);

    ScrollTrigger.refresh();
    const hashTimer = window.setTimeout(syncFromHash, 80);

    return () => {
      window.clearTimeout(hashTimer);
      window.removeEventListener("hashchange", syncFromHash);
      window.removeEventListener("keydown", onKeyDown);
      reducedQuery.removeEventListener("change", onReducedChange);
      registerScrollActions(null);

      stageTween.scrollTrigger?.kill();
      stageTween.kill();
      mm.revert();
      if (tickFn) gsap.ticker.remove(tickFn);
      lenis?.destroy();
    };
  }, [view, stageRef, horizontalSectionRef, horizontalTrackRef, progressRef, setUiProgress, registerScrollActions]);

  return null;
}
