"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";

interface SystemTransitionCurtainProps {
  visible: boolean;
  label: string;
}

/**
 * Hardware-toned view transition shutter rendered above the persistent WebGL canvas.
 * Closes cleanly with a 1px Evalo Cobalt leading edge while SceneDirector swaps 3D artifacts.
 */
export function SystemTransitionCurtain({ visible, label }: SystemTransitionCurtainProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-live="polite"
          aria-label={`Switching to ${label}`}
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          exit={{ scaleY: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[75] origin-bottom bg-[#0C111A] border-t border-[#3B82F6] flex flex-col items-center justify-center pointer-events-auto"
        >
          <div className="text-center space-y-2.5 px-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#3B82F6]">
              Switching Module
            </p>
            <p className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#F1F5F9]">
              {label}
            </p>
            <div className="mx-auto h-px w-24 bg-[#3B82F6]/60 mt-3" aria-hidden="true" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
