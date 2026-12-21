"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  BUILD_STAGES,
  getActiveStageIndex,
  getStepTargetProgress,
} from "./buildStages";
import { soundEngine } from "./soundEngine";

gsap.registerPlugin(ScrollTrigger);

export interface ScrollEngineHandle {
  gotoStep: (index: number) => void;
  gotoStep0: () => void;
  gotoStep1: () => void;
  gotoStep2: () => void;
  gotoStep3: () => void;
  gotoStep4: () => void;
  gotoStep5: () => void;
  gotoStep6: () => void;
  gotoStep7: () => void;
  scrollToElement: (selector: string) => void;
}

declare global {
  interface Window {
    __evaloScroll?: ScrollEngineHandle;
  }
}

interface ScrollEngineProps {
  stageRef: React.RefObject<HTMLElement | null>;
  horizontalSectionRef?: React.RefObject<HTMLElement | null>;
  horizontalTrackRef?: React.RefObject<HTMLElement | null>;
  engineRef: React.MutableRefObject<ScrollEngineHandle | null>;
  onProgress: (progress: number) => void;
}

/**
 * Single scroll owner combining Lenis smooth scrolling with GSAP ScrollTrigger (scrub: 1.2).
 * Coordinates both the vertical 3D PC assembly sequence (0..1 + discrete gotoStep0..gotoStep7
 * + URL/keyboard anchors + sound cues) and the horizontal workflow strip handoff with
 * zero double scroll-jacking.
 */
export function ScrollEngine({
  stageRef,
  horizontalSectionRef,
  horizontalTrackRef,
  engineRef,
  onProgress,
}: ScrollEngineProps) {
  useEffect(() => {
    const stageElement = stageRef.current;
    if (!stageElement) return;

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedQuery.matches;

    let lenis: Lenis | null = null;
    let tickFn: ((time: number) => void) | null = null;
    let activeStep = 0;

    if (!reducedMotion) {
      lenis = new Lenis({
        lerp: 0.08,
        smoothWheel: true,
      });

      lenis.on("scroll", (e: { velocity?: number }) => {
        ScrollTrigger.update();
        if (typeof e.velocity === "number") {
          soundEngine.setScrollVelocity(e.velocity);
        }
      });

      tickFn = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickFn);
      gsap.ticker.lagSmoothing(0);
    }

    // 1. Vertical 3D PC Assembly Scrubbed Progress (0..1)
    const proxy = { p: 0 };
    const stageTween = gsap.to(proxy, {
      p: 1,
      ease: "none",
      scrollTrigger: {
        trigger: stageElement,
        start: "top top",
        end: "bottom bottom",
        scrub: reducedMotion ? true : 1.2,
      },
      onUpdate: () => {
        const val = Math.max(0, Math.min(1, proxy.p));
        onProgress(val);

        const nextStep = getActiveStageIndex(val);
        if (nextStep !== activeStep) {
          activeStep = nextStep;
          soundEngine.playStepCue(nextStep);
        }
      },
    });

    // 2. Single-Owner Horizontal Workflow Strip Handoff (Desktop lg+ via gsap.matchMedia)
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
      const clamped = Math.max(0, Math.min(BUILD_STAGES.length - 1, index));
      const stage = BUILD_STAGES[clamped];
      const targetProgress = getStepTargetProgress(clamped);
      const scrollable = Math.max(1, stageElement.offsetHeight - window.innerHeight);
      const targetY = stageElement.offsetTop + scrollable * targetProgress;

      soundEngine.playStepCue(clamped);

      if (updateHash && typeof window !== "undefined") {
        try {
          window.history.replaceState(null, "", `#${stage.anchor}`);
        } catch {
          // Ignore restricted history APIs
        }
      }

      if (lenis && !reducedMotion) {
        lenis.scrollTo(targetY, { duration: 1.05, force: true, lock: false });
      } else {
        window.scrollTo({ top: targetY, behavior: "auto" });
        onProgress(targetProgress);
      }
    };

    const scrollToElement = (selector: string) => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (!el) return;
      if (lenis && !reducedMotion) {
        lenis.scrollTo(el, { duration: 1.05, force: true, lock: false });
      } else {
        el.scrollIntoView({ behavior: "auto", block: "start" });
      }
    };

    const syncFromHash = () => {
      const raw = window.location.hash.replace(/^#/, "").toLowerCase();
      if (!raw) return;
      const match = raw.match(/^step-?0?([1-8])$/);
      if (match) {
        gotoStep(parseInt(match[1], 10) - 1, false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (/^[1-8]$/.test(e.key)) {
        e.preventDefault();
        gotoStep(parseInt(e.key, 10) - 1);
        return;
      }

      const stageBottom =
        stageElement.offsetTop + stageElement.offsetHeight - window.innerHeight * 0.5;
      if (window.scrollY > stageBottom) return;

      if (e.key === "PageDown" && activeStep < BUILD_STAGES.length - 1) {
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
    const hashTimer = window.setTimeout(syncFromHash, 60);

    const handle: ScrollEngineHandle = {
      gotoStep: (i) => gotoStep(i, true),
      gotoStep0: () => gotoStep(0, true),
      gotoStep1: () => gotoStep(1, true),
      gotoStep2: () => gotoStep(2, true),
      gotoStep3: () => gotoStep(3, true),
      gotoStep4: () => gotoStep(4, true),
      gotoStep5: () => gotoStep(5, true),
      gotoStep6: () => gotoStep(6, true),
      gotoStep7: () => gotoStep(7, true),
      scrollToElement,
    };

    engineRef.current = handle;
    window.__evaloScroll = handle;

    return () => {
      window.clearTimeout(hashTimer);
      window.removeEventListener("hashchange", syncFromHash);
      window.removeEventListener("keydown", onKeyDown);
      reducedQuery.removeEventListener("change", onReducedChange);

      stageTween.scrollTrigger?.kill();
      stageTween.kill();
      mm.revert();
      if (tickFn) gsap.ticker.remove(tickFn);
      lenis?.destroy();

      engineRef.current = null;
      if (window.__evaloScroll === handle) {
        delete window.__evaloScroll;
      }
    };
  }, [stageRef, horizontalSectionRef, horizontalTrackRef, engineRef, onProgress]);

  return null;
}
