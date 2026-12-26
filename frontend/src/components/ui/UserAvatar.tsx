"use client";

import React, { useState } from "react";

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

function getInitials(name: string): string {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-11 w-11 text-sm",
};

export function UserAvatar({
  name,
  avatarUrl,
  size = "md",
  className = "",
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl && !imgError) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name || "User avatar"}
        onError={() => setImgError(true)}
        className={`${sizeClass} shrink-0 rounded-full object-cover border border-[#E5E5E5] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#18181B] ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || "User avatar"}
      className={`${sizeClass} shrink-0 flex items-center justify-center rounded-full border border-[#E5E5E5] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#18181B] font-mono font-semibold text-[#111111] dark:text-[#FAFAFA] select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
