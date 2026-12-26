import React, { useId } from "react";

/**
 * Executive geometric brand mark for Evalo.
 * Minimalist dark-slate rounded tile housing a precision architectural "E"
 * monogram with a restrained emerald verification accent bar.
 * Static by default; subtle executive pulse only when `animated` is true.
 */
export function ExamIcon({
  className = "h-7 w-7",
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `evalo-bg-${uid}`;
  const scopeClass = `evalo-mark-${uid}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${animated ? scopeClass : ""}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#090D16" />
        </linearGradient>

        {animated && (
          <style>{`
            @keyframes ${scopeClass}-accent {
              0%, 100% { opacity: 0.55; transform: scaleX(0.92); }
              50% { opacity: 1; transform: scaleX(1); }
            }
            @keyframes ${scopeClass}-bars {
              0%, 100% { opacity: 0.85; }
              50% { opacity: 1; }
            }
            .${scopeClass} .evalo-anim-accent {
              transform-origin: 9px 16px;
              animation: ${scopeClass}-accent 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .${scopeClass} .evalo-anim-bars {
              animation: ${scopeClass}-bars 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            @media (prefers-reduced-motion: reduce) {
              .${scopeClass} .evalo-anim-accent,
              .${scopeClass} .evalo-anim-bars {
                animation: none;
              }
            }
          `}</style>
        )}
      </defs>

      {/* Executive rounded square plate */}
      <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" fill={`url(#${bgId})`} />
      {/* Hairline inner bevel for crisp separation on dark and light headers */}
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="7.25"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="0.75"
      />

      {/* Precision architectural "E" monogram */}
      <g className={animated ? "evalo-anim-bars" : undefined}>
        {/* Top bar */}
        <rect x="8.5" y="8" width="15" height="3" rx="1" fill="#FFFFFF" />
        {/* Bottom bar */}
        <rect x="8.5" y="21" width="15" height="3" rx="1" fill="#FFFFFF" />
        {/* Left vertical anchor */}
        <rect x="8.5" y="8" width="3.2" height="16" rx="1" fill="#FFFFFF" />
      </g>

      {/* Restrained corporate emerald middle verification bar */}
      <rect
        className={animated ? "evalo-anim-accent" : undefined}
        x="13.5"
        y="14.5"
        width="9"
        height="3"
        rx="1"
        fill="#10B981"
      />
    </svg>
  );
}
