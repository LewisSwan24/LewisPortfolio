"use client";

import { useRef, type ReactNode } from "react";
import { useGsapChoreography } from "@/lib/motion/useGsapChoreography";
import styles from "./manuscript.module.css";

interface ManuscriptRevealProps {
  children: ReactNode;
  className?: string;
  itemSelector?: string;
  stagger?: number;
}

/**
 * Scroll reveal container. Keeps all items legible (`opacity >= 0.92`) prior to trigger and
 * settles instantly when `prefers-reduced-motion: reduce` is active.
 */
export function ManuscriptReveal({
  children,
  className = "",
  itemSelector = "[data-manuscript-item]",
  stagger = 0.04,
}: ManuscriptRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { motionMode } = useGsapChoreography(containerRef, {
    itemSelector,
    stagger,
  });

  return (
    <div
      ref={containerRef}
      className={`${styles.manuscriptWrap} ${className}`.trim()}
      data-motion-mode={motionMode}
    >
      {children}
    </div>
  );
}
