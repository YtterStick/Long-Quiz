import React, { useId } from "react";

/**
 * Modern, multidimensional bespoke brand emblem for Evalo.
 * Preserves the signature curved-facet geometric "e" prism in a refined
 * Emerald-Teal palette with a sculpted Amber-Gold rising checkmark ribbon
 * and 4-point apex diamond spark. Static by default; animated only when
 * `animated` is true.
 */
export function ExamIcon({
  className = "h-8 w-8",
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const leftId = `evalo-left-${uid}`;
  const rightId = `evalo-right-${uid}`;
  const topId = `evalo-top-${uid}`;
  const ribbonId = `evalo-ribbon-${uid}`;
  const specId = `evalo-spec-${uid}`;
  const shadowId = `evalo-shadow-${uid}`;
  const scopeClass = `evalo-emblem-${uid}`;

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${animated ? scopeClass : ""}`}
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        {/* Layer 1: Deep Emerald-Teal Left Wing */}
        <linearGradient id={leftId} x1="4" y1="12" x2="18" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>

        {/* Layer 2: Vivid Emerald-Teal Right Foundation Wing */}
        <linearGradient id={rightId} x1="14" y1="18" x2="30" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>

        {/* Layer 3: Crisp Mint-Teal Top Curved Prism Arch */}
        <linearGradient id={topId} x1="6" y1="4" x2="28" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#2DD4BF" />
        </linearGradient>

        {/* Layer 4: Sculpted Amber-Gold Rising Checkmark Ribbon */}
        <linearGradient id={ribbonId} x1="9" y1="27" x2="32" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="40%" stopColor="#F59E0B" />
          <stop offset="76%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>

        {/* Inner specular highlight along upper edge of checkmark ribbon */}
        <linearGradient id={specId} x1="10" y1="18" x2="31" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.4" />
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
        </linearGradient>

        {/* Clean subtle drop shadow for depth */}
        <filter id={shadowId} x="-22%" y="-22%" width="144%" height="144%">
          <feDropShadow dx="0" dy="1.8" stdDeviation="1.8" floodColor="#042F2E" floodOpacity="0.38" />
        </filter>

        {animated && (
          <style>{`
            @keyframes ${scopeClass}-left {
              0%, 100% { transform: translate(0px, 0px) rotate(0deg) scale(1); }
              30% { transform: translate(-2.2px, 1.2px) rotate(-6deg) scale(0.96); }
              65% { transform: translate(0.8px, -0.8px) rotate(2deg) scale(1.03); }
            }
            @keyframes ${scopeClass}-right {
              0%, 100% { transform: translate(0px, 0px) rotate(0deg) scale(1); opacity: 0.92; }
              35% { transform: translate(2.4px, 1.6px) rotate(6deg) scale(0.95); opacity: 0.78; }
              70% { transform: translate(-0.8px, -0.6px) rotate(-2deg) scale(1.04); opacity: 1; }
            }
            @keyframes ${scopeClass}-top {
              0%, 100% { transform: translate(0px, 0px) rotate(0deg) scale(1); }
              32% { transform: translate(0px, -2.6px) rotate(-3deg) scale(1.05); }
              68% { transform: translate(0.6px, 0.8px) rotate(2deg) scale(0.98); }
            }
            @keyframes ${scopeClass}-check {
              0%, 100% { opacity: 0.9; transform: scale(1); }
              45%, 75% { opacity: 1; transform: scale(1.04); }
            }
            @keyframes ${scopeClass}-spark {
              0%, 28% { transform: scale(0) rotate(0deg); opacity: 0; }
              52% { transform: scale(1.3) rotate(12deg); opacity: 1; }
              74% { transform: scale(1) rotate(0deg); opacity: 1; }
              92%, 100% { transform: scale(0) rotate(0deg); opacity: 0; }
            }
            @keyframes ${scopeClass}-ring {
              0%, 38% { transform: scale(0.4); opacity: 0; }
              56% { transform: scale(1.65); opacity: 0.7; }
              85%, 100% { transform: scale(2.4); opacity: 0; }
            }
            .${scopeClass} .evalo-anim-left {
              transform-origin: 13px 17px;
              animation: ${scopeClass}-left 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .${scopeClass} .evalo-anim-right {
              transform-origin: 21px 19px;
              animation: ${scopeClass}-right 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .${scopeClass} .evalo-anim-top {
              transform-origin: 19px 9px;
              animation: ${scopeClass}-top 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .${scopeClass} .evalo-anim-check {
              transform-origin: 20px 18px;
              animation: ${scopeClass}-check 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .${scopeClass} .evalo-anim-spark {
              transform-origin: 31.8px 7.6px;
              animation: ${scopeClass}-spark 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .${scopeClass} .evalo-anim-ring {
              transform-origin: 31.8px 7.6px;
              animation: ${scopeClass}-ring 2.2s cubic-bezier(0.16, 1, 0.3, 1) infinite;
            }
            @media (prefers-reduced-motion: reduce) {
              .${scopeClass} .evalo-anim-left,
              .${scopeClass} .evalo-anim-right,
              .${scopeClass} .evalo-anim-top,
              .${scopeClass} .evalo-anim-check,
              .${scopeClass} .evalo-anim-spark,
              .${scopeClass} .evalo-anim-ring {
                animation: none;
              }
            }
          `}</style>
        )}
      </defs>

      {/* ── Layer 1: Left Assessment Wing / Base ───────────────────── */}
      <path
        className={animated ? "evalo-anim-left" : undefined}
        d="M 6 10 C 6 6.5, 9.5 4, 13 5.5 L 20 8.5 L 12 28 C 8 28, 6 24, 6 18 Z"
        fill={`url(#${leftId})`}
      />

      {/* ── Layer 2: Right Foundation Wing ────────────────────────── */}
      <path
        className={animated ? "evalo-anim-right" : undefined}
        d="M 20 8.5 L 29 13 C 32 14.5, 32 18.5, 29.5 20.5 L 18 29.5 C 15 32, 11 29, 12 25 Z"
        fill={`url(#${rightId})`}
        opacity="0.92"
      />

      {/* ── Layer 3: Top Curved Prism Arch ────────────────────────── */}
      <path
        className={animated ? "evalo-anim-top" : undefined}
        d="M 8 11 C 9 6, 14 3, 20 4 C 26 5, 30 9, 31 15 L 24 15 C 23 11, 20 8, 15 8 C 12 8, 9.5 9.5, 8 11 Z"
        fill={`url(#${topId})`}
      />

      {/* ── Layer 4: Sculpted Rising Amber-Gold Checkmark Ribbon ──── */}
      <g className={animated ? "evalo-anim-check" : undefined} filter={`url(#${shadowId})`}>
        <path
          d="M 8.6 18.2 C 8.0 17.5, 8.9 16.4, 9.9 16.6 C 10.6 16.7, 11.2 17.1, 11.8 17.7 L 16.2 21.8 L 30.8 7.2 C 31.3 6.7, 32.2 6.8, 32.5 7.4 C 32.8 8.0, 32.6 8.8, 32.1 9.4 L 18.1 25.4 C 17.1 26.5, 15.4 26.6, 14.3 25.5 L 8.6 18.2 Z"
          fill={`url(#${ribbonId})`}
        />
        {/* Crisp upper specular edge */}
        <path
          d="M 10.2 17.3 L 16.2 22.8 L 31.5 7.6"
          stroke={`url(#${specId})`}
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* ── Layer 5: 4-Point Geometric Apex Diamond Spark ─────────── */}
      {animated && (
        <circle
          className="evalo-anim-ring"
          cx="31.8"
          cy="7.6"
          r="3"
          stroke="#FDE68A"
          strokeWidth="1.1"
          fill="none"
        />
      )}
      <path
        className={animated ? "evalo-anim-spark" : undefined}
        d="M 31.8 4.2 L 32.65 6.75 L 35.2 7.6 L 32.65 8.45 L 31.8 11 L 30.95 8.45 L 28.4 7.6 L 30.95 6.75 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
