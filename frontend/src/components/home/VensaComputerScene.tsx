"use client";

import React, { useEffect, useRef } from "react";
import { WorkstationCanvas } from "./workstation/WorkstationCanvas";

interface VensaComputerSceneProps {
  /** Base normalized progress [0..1] when the page has no vertical scroll */
  initialProgress?: number;
}

/**
 * Drop-in 3D workstation background wrapper for secondary routes.
 * Maps page scroll smoothly into the beveled PBR WorkstationCanvas choreography.
 */
export function VensaComputerScene({ initialProgress = 0.28 }: VensaComputerSceneProps) {
  const progressRef = useRef<number>(initialProgress);

  useEffect(() => {
    const updateScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 12) {
        progressRef.current = initialProgress;
        return;
      }
      const raw = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      progressRef.current = initialProgress + raw * (0.92 - initialProgress);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, [initialProgress]);

  return <WorkstationCanvas progressRef={progressRef} />;
}
