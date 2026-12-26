import React, { useId } from "react";

/**
 * Evalo bespoke animated optical brand emblem.
 * Architectural dark-zinc tile framing three precision answer bars ("E")
 * with a Violet optical scan beam and Emerald verified checkmark.
 * Scopes SVG <defs> IDs with useId() so multiple instances never collide.
 */
export function ExamIcon({
  className = "h-8 w-8",
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const clipId = `evalo-clip-${uid}`;
  const beamGradId = `evalo-beam-${uid}`;
  const trailGradId = `evalo-trail-${uid}`;
  const borderGradId = `evalo-border-${uid}`;
  const baseGradId = `evalo-base-${uid}`;
  const scopeClass = `evalo-mark-${uid}`;

  const cycle = animated ? "1.6s" : "4.8s";

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${scopeClass}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="2" y="2" width="32" height="32" rx="9" />
        </clipPath>

        {/* Deep zinc architectural tile base */}
        <linearGradient id={baseGradId} x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#18181B" />
          <stop offset="100%" stopColor="#0E0E11" />
        </linearGradient>

        {/* Crisp hairline border with subtle top specular */}
        <linearGradient id={borderGradId} x1="18" y1="2" x2="18" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="45%" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
        </linearGradient>

        {/* Violet optical scan beam */}
        <linearGradient id={beamGradId} x1="2" y1="0" x2="34" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" stopOpacity="0" />
          <stop offset="20%" stopColor="#7C3AED" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#C4B5FD" stopOpacity="1" />
          <stop offset="80%" stopColor="#A78BFA" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
        </linearGradient>

        {/* Translucent scan trail behind beam */}
        <linearGradient id={trailGradId} x1="18" y1="0" x2="18" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" stopOpacity="0" />
          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.32" />
        </linearGradient>

        <style>{`
          @keyframes ${scopeClass}-scan {
            0% { transform: translateY(2px); opacity: 0; }
            12% { opacity: 1; }
            62% { transform: translateY(26px); opacity: 1; }
            74% { transform: translateY(28px); opacity: 0; }
            100% { transform: translateY(2px); opacity: 0; }
          }
          @keyframes ${scopeClass}-bar1 {
            0%, 100% { opacity: 0.92; }
            18% { opacity: 1; }
            40% { opacity: 0.88; }
          }
          @keyframes ${scopeClass}-bar2 {
            0%, 18%, 100% { opacity: 0.78; }
            34% { opacity: 1; }
            55% { opacity: 0.76; }
          }
          @keyframes ${scopeClass}-bar3 {
            0%, 36%, 100% { opacity: 0.62; }
            50% { opacity: 1; }
            72% { opacity: 0.62; }
          }
          @keyframes ${scopeClass}-check {
            0%, 100% { opacity: ${animated ? "0.45" : "0.88"}; transform: scale(1); }
            52% { opacity: 1; transform: scale(${animated ? "1.14" : "1.06"}); }
            68% { opacity: 1; transform: scale(1); }
          }
          @keyframes ${scopeClass}-ring {
            0%, 42% { transform: scale(0.5); opacity: 0; }
            56% { transform: scale(1.1); opacity: 0.7; }
            84%, 100% { transform: scale(1.9); opacity: 0; }
          }
          .${scopeClass} .ev-scan {
            animation: ${scopeClass}-scan ${cycle} cubic-bezier(0.45, 0, 0.25, 1) infinite;
          }
          .${scopeClass} .ev-bar1 {
            animation: ${scopeClass}-bar1 ${cycle} ease-in-out infinite;
          }
          .${scopeClass} .ev-bar2 {
            animation: ${scopeClass}-bar2 ${cycle} ease-in-out infinite;
          }
          .${scopeClass} .ev-bar3 {
            animation: ${scopeClass}-bar3 ${cycle} ease-in-out infinite;
          }
          .${scopeClass} .ev-check {
            transform-origin: 24px 24px;
            animation: ${scopeClass}-check ${cycle} ease-in-out infinite;
          }
          .${scopeClass} .ev-ring {
            transform-origin: 24px 24px;
            animation: ${scopeClass}-ring ${cycle} cubic-bezier(0.16, 1, 0.3, 1) infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .${scopeClass} .ev-scan,
            .${scopeClass} .ev-bar1,
            .${scopeClass} .ev-bar2,
            .${scopeClass} .ev-bar3,
            .${scopeClass} .ev-check,
            .${scopeClass} .ev-ring {
              animation: none;
            }
            .${scopeClass} .ev-scan {
              opacity: 0;
            }
          }
        `}</style>
      </defs>

      {/* Rounded Architectural Tile Base */}
      <rect x="2" y="2" width="32" height="32" rx="9" fill={`url(#${baseGradId})`} />

      {/* Clipped Interior Layer */}
      <g clipPath={`url(#${clipId})`}>
        {/* Subtle top specular reflection */}
        <path d="M2 2H34V7C26 5.2 10 5.2 2 7V2Z" fill="rgba(255,255,255,0.04)" />

        {/* Three Precision Horizontal Bars (Geometric "E" / Optical Answer Rows) */}
        <rect
          className="ev-bar1"
          x="9"
          y="10.5"
          width="18"
          height="3.2"
          rx="1.6"
          fill="#F4F4F5"
        />
        <rect
          className="ev-bar2"
          x="9"
          y="16.6"
          width="13"
          height="3.2"
          rx="1.6"
          fill="#D4D4D8"
        />
        <rect
          className="ev-bar3"
          x="9"
          y="22.7"
          width="8.5"
          height="3.2"
          rx="1.6"
          fill="#A1A1AA"
        />

        {/* Emerald Expanding Verification Ring (active loading mode) */}
        {animated && (
          <circle
            className="ev-ring"
            cx="24"
            cy="24"
            r="4.2"
            stroke="#34D399"
            strokeWidth="1.2"
            fill="none"
          />
        )}

        {/* Emerald Verified Checkmark */}
        <path
          className="ev-check"
          d="M20.2 24.1L22.7 26.5L27.8 21.2"
          stroke="#34D399"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Violet Optical Scan Beam + Trail */}
        <g className="ev-scan">
          <rect x="2" y="-8" width="32" height="9" fill={`url(#${trailGradId})`} />
          <rect x="2" y="0" width="32" height="1.5" fill={`url(#${beamGradId})`} />
        </g>
      </g>

      {/* Crisp Hairline Inner Border */}
      <rect
        x="2.5"
        y="2.5"
        width="31"
        height="31"
        rx="8.5"
        stroke={`url(#${borderGradId})`}
        strokeWidth="1"
      />
    </svg>
  );
}
