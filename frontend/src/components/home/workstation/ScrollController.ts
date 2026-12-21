import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  REDUCED_MOTION_KEYFRAMES,
  SCROLL_CHAPTERS,
  getActiveStageIndex,
} from "./scrollConfig";
import { soundEngine } from "./soundEngine";

gsap.registerPlugin(ScrollTrigger);

export interface ScrollControllerOptions {
  stageElement: HTMLElement;
  horizontalSection?: HTMLElement | null;
  horizontalTrack?: HTMLElement | null;
  onProgress: (progress: number) => void;
  onStepChange?: (stepIndex: number) => void;
}

export interface ScrollControllerHandle {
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
  dispose: () => void;
}

declare global {
  interface Window {
    __evaloScroll?: ScrollControllerHandle;
  }
}

/**
 * Single scroll owner combining Lenis smooth scrolling with GSAP ScrollTrigger (scrub: 1.2).
 * Coordinates both the vertical 3D showcase (0..1 progress + gotoStep0..gotoStep7 + URL/keyboard
 * anchors) and the horizontal workflow strip handoff with zero nested or double scroll-jacking.
 */
export function createScrollController(
  options: ScrollControllerOptions
): ScrollControllerHandle {
  const {
    stageElement,
    horizontalSection,
    horizontalTrack,
    onProgress,
    onStepChange,
  } = options;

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

  // 1. Vertical 3D Showcase Scrubbed Progress (0..1)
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
        onStepChange?.(nextStep);
        soundEngine.playStepCue(nextStep);
      }
    },
  });

  // 2. Single-Owner Horizontal Workflow Strip Handoff (Desktop lg+ via gsap.matchMedia)
  const mm = gsap.matchMedia();
  if (horizontalSection && horizontalTrack) {
    mm.add("(min-width: 1024px)", () => {
      const getShift = () => {
        const overflow = horizontalTrack.scrollWidth - window.innerWidth + 120;
        return overflow > 0 ? -overflow : 0;
      };

      const hTween = gsap.to(horizontalTrack, {
        x: getShift,
        ease: "none",
        scrollTrigger: {
          trigger: horizontalSection,
          start: "top top",
          end: "bottom bottom",
          scrub: reducedMotion ? true : 1.0,
          invalidateOnRefresh: true,
        },
      });

      return () => {
        hTween.scrollTrigger?.kill();
        hTween.kill();
        gsap.set(horizontalTrack, { clearProps: "transform" });
      };
    });
  }

  const getStepScrollY = (stepIndex: number) => {
    const clamped = Math.max(0, Math.min(SCROLL_CHAPTERS.length - 1, stepIndex));
    const chapter = SCROLL_CHAPTERS[clamped];
    const targetProgress = REDUCED_MOTION_KEYFRAMES[chapter.id].progress;
    const scrollable = Math.max(1, stageElement.offsetHeight - window.innerHeight);
    return stageElement.offsetTop + scrollable * targetProgress;
  };

  const gotoStep = (index: number, updateHash = true) => {
    const clamped = Math.max(0, Math.min(SCROLL_CHAPTERS.length - 1, index));
    const chapter = SCROLL_CHAPTERS[clamped];
    const targetY = getStepScrollY(clamped);

    soundEngine.playStepCue(clamped);

    if (updateHash && typeof window !== "undefined") {
      try {
        window.history.replaceState(null, "", `#${chapter.anchor}`);
      } catch {
        // Ignore history restrictions in sandboxed iframes
      }
    }

    if (lenis && !reducedMotion) {
      // force: true cleanly interrupts existing inertia without fighting user scroll afterwards
      lenis.scrollTo(targetY, {
        duration: 1.05,
        force: true,
        lock: false,
      });
    } else {
      window.scrollTo({ top: targetY, behavior: "auto" });
      const kfProgress = REDUCED_MOTION_KEYFRAMES[chapter.id].progress;
      onProgress(kfProgress);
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

  // Honor URL hash anchors (#step-01 .. #step-08) on initial load & hashchange
  const syncFromHash = () => {
    const raw = window.location.hash.replace(/^#/, "").toLowerCase();
    if (!raw) return;
    const match = raw.match(/^step-?0?([1-8])$/);
    if (match) {
      const idx = parseInt(match[1], 10) - 1;
      gotoStep(idx, false);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(target.tagName)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    // Number keys 1..8 jump directly to chapters 0..7
    if (/^[1-8]$/.test(e.key)) {
      e.preventDefault();
      gotoStep(parseInt(e.key, 10) - 1);
      return;
    }

    // Only intercept PageDown/PageUp step jumps while currently inside the 3D stage
    const stageBottom = stageElement.offsetTop + stageElement.offsetHeight - window.innerHeight * 0.5;
    if (window.scrollY > stageBottom) return;

    if (e.key === "PageDown") {
      if (activeStep < SCROLL_CHAPTERS.length - 1) {
        e.preventDefault();
        gotoStep(activeStep + 1);
      }
    } else if (e.key === "PageUp") {
      if (activeStep > 0) {
        e.preventDefault();
        gotoStep(activeStep - 1);
      }
    }
  };

  const onReducedChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
  };

  window.addEventListener("hashchange", syncFromHash);
  window.addEventListener("keydown", onKeyDown);
  reducedQuery.addEventListener("change", onReducedChange);

  ScrollTrigger.refresh();
  // Defer initial hash jump one frame so layout heights are settled
  const hashTimer = window.setTimeout(syncFromHash, 60);

  const handle: ScrollControllerHandle = {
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
    dispose: () => {
      window.clearTimeout(hashTimer);
      window.removeEventListener("hashchange", syncFromHash);
      window.removeEventListener("keydown", onKeyDown);
      reducedQuery.removeEventListener("change", onReducedChange);

      stageTween.scrollTrigger?.kill();
      stageTween.kill();
      mm.revert();

      if (tickFn) gsap.ticker.remove(tickFn);
      lenis?.destroy();
      if (window.__evaloScroll === handle) {
        delete window.__evaloScroll;
      }
    },
  };

  window.__evaloScroll = handle;
  return handle;
}
