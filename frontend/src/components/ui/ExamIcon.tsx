import React, { useId } from "react";

/**
 * Evalo bespoke freestanding monogram emblem.
 * Bold geometric "E" whose lower stroke sweeps seamlessly into a checkmark (✓).
 * Static by default; optional subtle draw/pulse when `animated` is true.
 */
export function ExamIcon({
  className = "h-8 w-8",
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const topGradId = `evalo-top-${uid}`;
  const midGradId = `evalo-mid-${uid}`;
  const checkGradId = `evalo-check-${uid}`;
  const scopeClass = `evalo-mono-${uid}`;

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${animated ? scopeClass : ""}`}
      aria-hidden="true"
    >
      <defs>
        {/* Top bar gradient: soft lavender-violet to rich violet */}
        <linearGradient id={topGradId} x1="6" y1="8.5" x2="26" y2="8.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="55%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>

        {/* Middle bar gradient: crisp violet to indigo */}
        <linearGradient id={midGradId} x1="6" y1="17.5" x2="19.5" y2="17.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>

        {/* Lower E -> Checkmark sweep: violet through indigo to sky-cyan */}
        <linearGradient id={checkGradId} x1="6" y1="26.5" x2="30" y2="13" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="48%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>

        {animated && (
          <style>{`
            @keyframes ${scopeClass}-bar {
              0%, 100% { opacity: 0.55; }
              40%, 75% { opacity: 1; }
            }
            @keyframes ${scopeClass}-check {
              0% { stroke-dasharray: 38; stroke-dashoffset: 38; opacity: 0.35; }
              48%, 78% { stroke-dasharray: 38; stroke-dashoffset: 0; opacity: 1; }
              100% { stroke-dasharray: 38; stroke-dashoffset: -38; opacity: 0.35; }
            }
            .${scopeClass} .ev-top {
              animation: ${scopeClass}-bar 1.8s ease-in-out infinite;
            }
            .${scopeClass} .ev-mid {
              animation: ${scopeClass}-bar 1.8s ease-in-out 0.16s infinite;
            }
            .${scopeClass} .ev-check {
              stroke-dasharray: 38;
              animation: ${scopeClass}-check 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            @media (prefers-reduced-motion: reduce) {
              .${scopeClass} .ev-top,
              .${scopeClass} .ev-mid,
              .${scopeClass} .ev-check {
                animation: none;
                stroke-dashoffset: 0;
                opacity: 1;
              }
            }
          `}</style>
        )}
      </defs>

      {/* Top bar of E */}
      <path
        className={animated ? "ev-top" : undefined}
        d="M 7 8.5 H 25.5"
        stroke={`url(#${topGradId})`}
        strokeWidth="4.6"
        strokeLinecap="round"
      />

      {/* Middle bar of E */}
      <path
        className={animated ? "ev-mid" : undefined}
        d="M 7 17.5 H 19"
        stroke={`url(#${midGradId})`}
        strokeWidth="4.6"
        strokeLinecap="round"
      />

      {/* Lower E stroke sweeping seamlessly into Checkmark (✓) */}
      <path
        className={animated ? "ev-check" : undefined}
        d="M 7 26.5 L 14.5 29.5 L 30 13"
        stroke={`url(#${checkGradId})`}
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
