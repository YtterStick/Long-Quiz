"use client";

import React from "react";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  color?: "tan" | "steel" | "sage" | "cream" | "burgundy";
  compact?: boolean;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "steel",
  compact = false,
}: StatCardProps) {
  const colorMap = {
    tan: { bg: "bg-tan-ghost", text: "text-tan", border: "border-tan-border" },
    steel: { bg: "bg-steel-ghost", text: "text-steel", border: "border-steel-border" },
    sage: { bg: "bg-sage-ghost", text: "text-sage", border: "border-sage-border" },
    cream: { bg: "bg-cream-ghost", text: "text-cream", border: "border-cream-border" },
    burgundy: {
      bg: "bg-burgundy-ghost",
      text: "text-burgundy-light",
      border: "border-burgundy-border",
    },
  };

  const style = colorMap[color];

  return (
    <div
      className={`flex items-center justify-between rounded-xl border border-border-default bg-surface-raised transition-colors hover:border-border-emphasis ${
        compact ? "p-3.5 sm:p-4" : "p-5"
      }`}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-text-muted uppercase tracking-wider truncate">
          {title}
        </p>
        <h3
          className={`font-semibold tabular-nums tracking-tight text-text-primary ${
            compact ? "mt-0.5 text-xl sm:text-2xl" : "mt-1 text-2xl sm:text-3xl"
          }`}
        >
          {value}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-text-muted truncate">
            {subtitle}
          </p>
        )}
      </div>

      <div
        className={`flex shrink-0 items-center justify-center border ${style.bg} ${style.text} ${style.border} ${
          compact ? "h-9 w-9 rounded-lg" : "h-10 w-10 rounded-lg"
        }`}
      >
        <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} />
      </div>
    </div>
  );
}
