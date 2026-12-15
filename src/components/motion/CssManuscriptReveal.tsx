import type { ReactNode } from "react";
import styles from "./manuscript.module.css";

interface CssManuscriptRevealProps {
  children: ReactNode;
  className?: string;
}

/**
 * The ManuscriptReveal look without GSAP (v7.0 P1-a). Items marked
 * `data-focus-item` settle from 0.92 opacity and 12px (6px on phones) as they
 * scroll in, all through CSS scroll-driven animation. No JavaScript: a server component, nothing to
 * hydrate. Browsers without `animation-timeline: view()` and anyone with
 * reduced motion get the finished state, still.
 *
 * Case pages use this: the GSAP version cost about 250 ms of style reads on a
 * 4x-slowed phone (v7.0 review, P1 profile).
 */
export function CssManuscriptReveal({ children, className = "" }: CssManuscriptRevealProps) {
  return (
    <div
      className={`${styles.manuscriptWrap} ${styles.cssReveal} ${className}`.trim()}
      data-css-reveal=""
    >
      {children}
    </div>
  );
}
