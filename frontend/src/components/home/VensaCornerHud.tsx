"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll } from "framer-motion";
import { ArrowRight, Volume2, VolumeX, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { soundEngine } from "@/components/home/workstation/soundEngine";

const LEFT_LINKS = [
  { num: "01", label: "Overview", target: "#intro", isRoute: false },
  { num: "02", label: "Vision & Mission", target: "#vision", isRoute: false },
  { num: "03", label: "Capabilities", target: "#capabilities", isRoute: false },
];

const RIGHT_LINKS = [
  { num: "04", label: "Interactive Showcase", target: "#showcase", isRoute: false },
  { num: "05", label: "About", target: "/about", isRoute: true },
  { num: "06", label: "Sign In", target: "/login", isRoute: true },
];

export function VensaCornerHud() {
  const { user, loading } = useAuth();
  const { scrollYProgress } = useScroll();
  const [navOpen, setNavOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    return soundEngine.subscribe(setSoundOn);
  }, []);

  const toggleSound = () => {
    soundEngine.toggle();
  };

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const handleAnchor = (selector: string) => {
    setNavOpen(false);
    if (typeof window !== "undefined" && window.__evaloScroll) {
      if (selector === "#intro") {
        window.__evaloScroll.gotoStep0();
      } else {
        window.__evaloScroll.scrollToElement(selector);
      }
      return;
    }
    const el = document.querySelector(selector);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {/* Top-Left Evalo Hardware Axis Emblem (Evalo Midnight Slate + Cobalt) */}
      <Link
        href="/"
        aria-label="Evalo Home"
        className="fixed top-5 left-5 z-50 flex items-center gap-2.5 bg-[#161B24]/92 backdrop-blur-md border border-[#263040] px-3.5 py-2.5 hover:border-[#3B82F6] transition-colors"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3V21" stroke="#3B82F6" strokeWidth="1.8" />
          <path d="M12 12L20 7.5" stroke="#60A5FA" strokeWidth="1.8" />
          <path d="M12 12L4 16.5" stroke="#F3F4F6" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="2" fill="#3B82F6" />
        </svg>
        <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#F3F4F6]">
          Evalo
        </span>
      </Link>

      {/* Top-Right Minimal 3-Bar NAV Trigger */}
      <button
        type="button"
        onClick={() => setNavOpen(true)}
        aria-label="Open navigation overlay"
        className="fixed top-5 right-5 z-50 flex flex-col items-center gap-1.5 bg-[#161B24]/88 backdrop-blur-md border border-[#263040] px-3.5 py-2.5 hover:border-[#3B82F6] transition-colors cursor-pointer"
      >
        <span className="flex items-end gap-1 h-4" aria-hidden="true">
          <span className="w-[1.5px] h-2 bg-[#CBD5E1]" />
          <span className="w-[1.5px] h-3 bg-[#F3F4F6]" />
          <span className="w-[1.5px] h-4 bg-[#3B82F6]" />
        </span>
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-[#F3F4F6]">
          Nav
        </span>
      </button>

      {/* Far-Right Razor-Thin Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 right-0 bottom-0 z-40 w-[2px] bg-[#263040] pointer-events-none"
      >
        <motion.div
          className="h-full w-full origin-top bg-[#3B82F6]"
          style={{ scaleY: scrollYProgress }}
        />
      </div>

      {/* Bottom-Left Sound Pill + Attribution */}
      <div className="fixed bottom-5 left-5 z-40 flex items-center gap-3">
        <button
          type="button"
          onClick={toggleSound}
          className="inline-flex items-center gap-1.5 border border-[#263040] bg-[#161B24]/88 backdrop-blur-md px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#F3F4F6] hover:border-[#3B82F6] transition-colors cursor-pointer"
        >
          {soundOn ? (
            <Volume2 className="h-3 w-3 text-[#60A5FA]" />
          ) : (
            <VolumeX className="h-3 w-3 text-[#94A3B8]" />
          )}
          <span>{soundOn ? "Sound On" : "Click For Sound"}</span>
        </button>
        <span className="hidden md:inline font-mono text-[10px] uppercase tracking-[0.18em] text-[#64748B]">
          © {new Date().getFullYear()} Evalo · STI Teacher Built
        </span>
      </div>

      {/* Bottom-Right Sign In Pill + Mini Equalizer */}
      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5">
        <div className="hidden sm:flex items-end gap-[2px] h-3 px-1" aria-hidden="true">
          {[0.4, 0.9, 0.6, 1].map((h, i) => (
            <span
              key={i}
              className={`w-[2px] bg-[#3B82F6] transition-all duration-300 ${
                soundOn ? "animate-pulse" : "opacity-35"
              }`}
              style={{ height: `${soundOn ? h * 12 : 4}px` }}
            />
          ))}
        </div>
        <Link
          href={!loading && user ? dashboardHref : "/login"}
          className="inline-flex items-center gap-2 border border-[#37455C] bg-[#161B24]/90 backdrop-blur-md px-4 py-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3F4F6] hover:bg-[#2563EB] hover:border-[#2563EB] transition-colors"
        >
          <span>{!loading && user ? "Open Dashboard" : "Sign In"}</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Full-Screen Architectural NAV Overlay */}
      <AnimatePresence>
        {navOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[60] bg-[#0E1117]/97 backdrop-blur-md text-[#F3F4F6] flex flex-col justify-between p-6 sm:p-12 overflow-hidden"
          >
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
              <div className="absolute left-1/2 top-0 h-[160vh] w-px -translate-x-1/2 -rotate-[28deg] origin-top bg-[#263040]" />
              <div className="absolute left-[46%] top-0 h-[160vh] w-px -rotate-[28deg] origin-top bg-[#3B82F6]/40" />
            </div>

            <div className="relative z-10 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#94A3B8]">
                Evalo · STI Faculty &amp; Students
              </span>
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                aria-label="Close navigation overlay"
                className="flex h-10 w-10 items-center justify-center border border-[#37455C] text-[#F3F4F6] hover:border-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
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
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * idx }}
                    onClick={() => handleAnchor(item.target)}
                    className="group flex items-baseline gap-4 text-left cursor-pointer"
                  >
                    <span className="font-mono text-xs tracking-[0.2em] text-[#60A5FA]">
                      {item.num}
                    </span>
                    <span className="font-display text-4xl sm:text-6xl font-bold tracking-[-0.03em] text-[#F3F4F6] group-hover:translate-x-2 group-hover:text-[#60A5FA] transition-all">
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
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + 0.05 * idx }}
                    >
                      <Link
                        href={
                          item.target === "/login" && !loading && user
                            ? dashboardHref
                            : item.target
                        }
                        onClick={() => setNavOpen(false)}
                        className="group flex items-baseline gap-4 text-left"
                      >
                        <span className="font-mono text-xs tracking-[0.2em] text-[#60A5FA]">
                          {item.num}
                        </span>
                        <span className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F3F4F6] group-hover:translate-x-2 group-hover:text-[#60A5FA] transition-all">
                          {item.target === "/login" && !loading && user
                            ? "Dashboard"
                            : item.label}
                        </span>
                      </Link>
                    </motion.div>
                  ) : (
                    <motion.button
                      key={item.num}
                      type="button"
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + 0.05 * idx }}
                      onClick={() => handleAnchor(item.target)}
                      className="group flex items-baseline gap-4 text-left cursor-pointer"
                    >
                      <span className="font-mono text-xs tracking-[0.2em] text-[#60A5FA]">
                        {item.num}
                      </span>
                      <span className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F3F4F6] group-hover:translate-x-2 group-hover:text-[#60A5FA] transition-all">
                        {item.label}
                      </span>
                    </motion.button>
                  )
                )}
              </nav>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#263040] pt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#64748B]">
              <span>Microsoft 365 SSO · @fairview.sti.edu.ph</span>
              <span>Developed by an STI Teacher</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
