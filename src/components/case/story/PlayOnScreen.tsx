"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A figure whose drawing moves only while it can be seen. */
export function PlayOnScreen({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setPlaying(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <figure ref={ref} className={className} data-playing={playing}>
      {children}
    </figure>
  );
}
