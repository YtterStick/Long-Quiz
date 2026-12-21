"use client";

import React, { useEffect, useRef } from "react";
import { PcAssemblyRig } from "./workstation/PcAssemblyRig";

interface VensaComputerSceneProps {
  /** Base normalized progress [0..1] when the page has minimal vertical scroll */
  initialProgress?: number;
}

/**
 * Drop-in 3D assembly backdrop wrapper for secondary public routes.
 * Maps page scroll smoothly across the macro white-to-color PcAssemblyRig.
 */
export function VensaComputerScene({ initialProgress = 0.88 }: VensaComputerSceneProps) {
  const progressRef = useRef<number>(initialProgress);

  useEffect(() => {
    const updateScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 12) {
        progressRef.current = initialProgress;
        return;
      }
      const raw = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      progressRef.current = 0.18 + raw * 0.78;
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, [initialProgress]);

  return <PcAssemblyRig progressRef={progressRef} />;
}
