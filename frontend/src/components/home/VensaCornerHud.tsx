"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll } from "framer-motion";
import { ArrowRight, Volume2, VolumeX, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const LEFT_LINKS = [
  { num: "01", label: "Intro", target: "#intro", isRoute: false },
  { num: "02", label: "Inside", target: "#inside", isRoute: false },
  { num: "03", label: "Hardware", target: "#hardware", isRoute: false },
];

const RIGHT_LINKS = [
  { num: "04", label: "Vision & Mission", target: "#vision", isRoute: false },
  { num: "05", label: "Showcase", target: "#showcase", isRoute: false },
  { num: "06", label: "About", target: "/about", isRoute: true },
  { num: "07", label: "Sign In", target: "/login", isRoute: true },
];

export function VensaCornerHud() {
  const { user, loading } = useAuth();
  const { scrollYProgress } = useScroll();
  const [navOpen, setNavOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const toggleSound = () => {
    if (soundOn) {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.25);
      }
      setSoundOn(false);
      return;
    }

    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = 0;

        // Calm warm architectural drone (subtle harmonic fifth)
        const osc1 = ctx.createOscillator();
        osc1.type = "sine";
        osc1.frequency.value = 73.42; // D2

        const osc2 = ctx.createOscillator();
        osc2.type = "triangle";
        osc2.frequency.value = 110.0; // A2

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 260;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(master);
        master.connect(ctx.destination);

        osc1.start();
        osc2.start();
        audioCtxRef.current = ctx;
        gainRef.current = master;
      }
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume().catch(() => {});
      }
      gainRef.current?.gain.setTargetAtTime(0.035, audioCtxRef.current.currentTime, 0.35);
      setSoundOn(true);
    } catch {
      setSoundOn(false);
    }
  };

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const handleAnchor = (selector: string) => {
    setNavOpen(false);
    const el = document.querySelector(selector);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {/* Top-Left Sharp Crimson-Black Axis Emblem */}
      <Link
        href="/"
        aria-label="Evalo Home"
        className="fixed top-5 left-5 z-50 flex items-center gap-2.5 bg-[#1A0B0B]/95 border border-white/15 px-3 py-2.5 hover:border-[#E52521] transition-colors"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3V21" stroke="#E52521" strokeWidth="1.8" />
          <path d="M12 12L20 7.5" stroke="#E52521" strokeWidth="1.8" />
          <path d="M12 12L4 16.5" stroke="#F2F2F2" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="2" fill="#E52521" />
        </svg>
        <span className="font-condensed text-[11px] font-bold uppercase tracking-[0.22em] text-[#F2F2F2]">
          Evalo
        </span>
      </Link>

      {/* Top-Right Minimal 3-Bar NAV Trigger */}
      <button
        type="button"
        onClick={() => setNavOpen(true)}
        aria-label="Open navigation overlay"
        className="fixed top-5 right-5 z-50 flex flex-col items-center gap-1.5 bg-[#0D0C0E]/80 backdrop-blur-sm border border-white/10 px-3.5 py-2.5 hover:border-[#E52521] transition-colors cursor-pointer"
      >
        <span className="flex items-end gap-1 h-4" aria-hidden="true">
          <span className="w-[1.5px] h-2 bg-[#F2F2F2]" />
          <span className="w-[1.5px] h-3 bg-[#F2F2F2]" />
          <span className="w-[1.5px] h-4 bg-[#E52521]" />
        </span>
        <span className="font-condensed text-[9px] font-bold uppercase tracking-[0.26em] text-[#F2F2F2]">
          Nav
        </span>
      </button>

      {/* Far-Right Razor-Thin Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 right-0 bottom-0 z-40 w-[2px] bg-white/10 pointer-events-none"
      >
        <motion.div
          className="h-full w-full origin-top bg-[#F2F2F2]"
          style={{ scaleY: scrollYProgress }}
        />
      </div>

      {/* Bottom-Left Sound Pill + Attribution */}
      <div className="fixed bottom-5 left-5 z-40 flex items-center gap-3">
        <button
          type="button"
          onClick={toggleSound}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 backdrop-blur-md px-3 py-1.5 font-condensed text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2F2F2] hover:border-[#E52521] transition-colors cursor-pointer"
        >
          {soundOn ? <Volume2 className="h-3 w-3 text-[#E52521]" /> : <VolumeX className="h-3 w-3 text-white/60" />}
          <span>{soundOn ? "Sound On" : "Click For Sound"}</span>
        </button>
        <span className="hidden md:inline font-condensed text-[10px] uppercase tracking-[0.2em] text-white/50">
          © {new Date().getFullYear()} Evalo · STI Teacher Built
        </span>
      </div>

      {/* Bottom-Right Sign In Pill + Mini Equalizer */}
      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5">
        <div className="hidden sm:flex items-end gap-[2px] h-3 px-1" aria-hidden="true">
          {[0.4, 0.9, 0.6, 1].map((h, i) => (
            <span
              key={i}
              className={`w-[2px] bg-[#E52521] transition-all duration-300 ${
                soundOn ? "animate-pulse" : "opacity-40"
              }`}
              style={{ height: `${soundOn ? h * 12 : 4}px` }}
            />
          ))}
        </div>
        <Link
          href={!loading && user ? dashboardHref : "/login"}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-4 py-2 font-condensed text-[11px] font-bold uppercase tracking-[0.18em] text-[#F2F2F2] hover:bg-[#E52521] hover:border-[#E52521] transition-colors"
        >
          <span>{!loading && user ? "Open Dashboard" : "Sign In"}</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Full-Screen Wireframe-Bisected NAV Overlay */}
      <AnimatePresence>
        {navOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[60] bg-[#0D0C0E]/97 backdrop-blur-md text-[#F2F2F2] flex flex-col justify-between p-6 sm:p-12 overflow-hidden"
          >
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
              <div className="absolute left-1/2 top-0 h-[160vh] w-px -translate-x-1/2 -rotate-[28deg] origin-top bg-white/10" />
              <div className="absolute left-[46%] top-0 h-[160vh] w-px -rotate-[28deg] origin-top bg-[#E52521]/45" />
            </div>

            <div className="relative z-10 flex items-center justify-between">
              <span className="font-condensed text-[11px] uppercase tracking-[0.26em] text-white/55">
                Evalo · STI Faculty &amp; Students
              </span>
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                aria-label="Close navigation overlay"
                className="flex h-10 w-10 items-center justify-center border border-white/20 text-[#F2F2F2] hover:border-[#E52521] hover:text-[#E52521] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative z-10 mx-auto w-full max-w-6xl grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-16 my-auto">
              <nav className="flex flex-col gap-5 sm:gap-7">
                {LEFT_LINKS.map((item, idx) => (
                  <motion.button
                    key={item.num}
                    type="button"
                    initial={{ opacity: 0, x: -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * idx }}
                    onClick={() => handleAnchor(item.target)}
                    className="group flex items-baseline gap-4 text-left cursor-pointer"
                  >
                    <span className="font-condensed text-xs tracking-[0.2em] text-[#E52521]">
                      {item.num}
                    </span>
                    <span className="font-sans text-4xl sm:text-6xl font-medium tracking-[-0.03em] text-[#F2F2F2] group-hover:translate-x-2 group-hover:text-[#E52521] transition-all">
                      {item.label}
                    </span>
                  </motion.button>
                ))}
              </nav>

              <nav className="flex flex-col gap-4 sm:gap-6 md:mt-16">
                {RIGHT_LINKS.map((item, idx) =>
                  item.isRoute ? (
                    <motion.div
                      key={item.num}
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + 0.05 * idx }}
                    >
                      <Link
                        href={item.target === "/login" && !loading && user ? dashboardHref : item.target}
                        onClick={() => setNavOpen(false)}
                        className="group flex items-baseline gap-4 text-left"
                      >
                        <span className="font-condensed text-xs tracking-[0.2em] text-[#E52521]">
                          {item.num}
                        </span>
                        <span className="font-sans text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#F2F2F2] group-hover:translate-x-2 group-hover:text-[#E52521] transition-all">
                          {item.target === "/login" && !loading && user ? "Dashboard" : item.label}
                        </span>
                      </Link>
                    </motion.div>
                  ) : (
                    <motion.button
                      key={item.num}
                      type="button"
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + 0.05 * idx }}
                      onClick={() => handleAnchor(item.target)}
                      className="group flex items-baseline gap-4 text-left cursor-pointer"
                    >
                      <span className="font-condensed text-xs tracking-[0.2em] text-[#E52521]">
                        {item.num}
                      </span>
                      <span className="font-sans text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#F2F2F2] group-hover:translate-x-2 group-hover:text-[#E52521] transition-all">
                        {item.label}
                      </span>
                    </motion.button>
                  )
                )}
              </nav>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 font-condensed text-[11px] uppercase tracking-[0.2em] text-white/50">
              <span>Microsoft 365 SSO · @fairview.sti.edu.ph</span>
              <span>Developed by an STI Teacher</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
