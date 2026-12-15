"use client";

import { useEffect, useState } from "react";
import type { SimulatorProps } from "./types";
import styles from "./primers-stopping-sim.module.css";

const POSTER = "/projects/primers/06-seat.jpg";

const COPY = {
  en: {
    src: "/demos/stopping/en.html",
    title: "Stopping distance and reaction time, a lesson from Primers",
    alt: "The view from the driver's seat along an empty street",
    idle: "The lesson loads when you press the button.",
    action: "Take the driver's seat",
    ready: "Press Drive. Brake when the ball rolls out: press space or click the picture.",
    open: "Open the lesson in a new tab",
  },
  zh: {
    src: "/demos/stopping/zh.html",
    title: "刹车距离和反应时间，Primers 里的一课",
    alt: "坐在驾驶座上，看着一条空的街道",
    idle: "按下按钮，才会载入这节课。",
    action: "坐进驾驶座",
    ready: "点「开车」。看到球滚出来就踩刹车：按空格，或者点画面。",
    open: "在新标签页打开这节课",
  },
} as const;

/** The real lesson in a frame. Nothing of it loads until someone asks for it. */
export function PrimersStoppingSim({ locale, onStatusChange }: SimulatorProps) {
  const [live, setLive] = useState(false);
  const copy = COPY[locale];

  useEffect(() => {
    onStatusChange?.(live ? copy.ready : copy.idle);
  }, [live, copy, onStatusChange]);

  return (
    <div className={styles.root} data-testid="primers-stopping">
      <div className={styles.frame} data-live={live}>
        {live ? (
          <iframe src={copy.src} title={copy.title} />
        ) : (
          <button
            type="button"
            className="case-demo-poster"
            onClick={() => setLive(true)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={POSTER} alt={copy.alt} loading="lazy" />
            <span className="case-demo-cta">{copy.action}</span>
          </button>
        )}
      </div>
      <a className="case-demo-open" href={copy.src} target="_blank" rel="noopener noreferrer">
        {copy.open}
      </a>
    </div>
  );
}
