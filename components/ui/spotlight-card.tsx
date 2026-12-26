"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  /** Kept for backwards-compatible prop typing; no pointer hue overlay is rendered. */
  darkBand?: boolean;
}

/**
 * Clean elevated glass card container.
 * Pointer-following spotlight glow was intentionally removed to keep hover states calm and crisp.
 */
export function SpotlightCard({
  children,
  className,
}: SpotlightCardProps) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {children}
    </div>
  );
}
