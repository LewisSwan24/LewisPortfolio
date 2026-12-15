"use client";

import { useEffect, useState, type CSSProperties } from "react";

/** The bar along the top of an article that fills as the page is scrolled. */
export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0);
    };

    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();

    return () => window.removeEventListener("scroll", updateProgress);
  }, []);

  const progressStyle: CSSProperties = {
    transform: `scaleX(${progress})`,
    transformOrigin: "0 50%",
  };

  return (
    <div className="fixed top-0 left-0 right-0 h-1 bg-transparent z-50 pointer-events-none" aria-hidden="true">
      <div className="h-full w-full bg-accent reading-progress-fill" style={progressStyle} />
    </div>
  );
}
