import type { ReactNode } from "react";
import styles from "./clipyard-scene.module.css";

export type SceneFrame = "16:9" | "9:16" | "1:1";

interface SceneProps {
  id: string;
  /** Number of the cut: each cut has its own background, so a new one looks new. */
  cut: number;
  frame?: SceneFrame;
  playing?: boolean;
}

/** The part of the 160 by 90 picture a crop keeps, centred on the subject. */
const FOCUS: Record<string, number> = { pasta: 76, market: 62, intro: 80, roof: 112, oven: 80, host: 80 };

export function cropBox(id: string, frame: SceneFrame): { x: number; width: number } {
  if (frame === "16:9") return { x: 0, width: 160 };
  const width = frame === "9:16" ? 50.625 : 90;
  return { x: Math.min(160 - width, Math.max(0, FOCUS[id] - width / 2)), width };
}

const BACKDROP: Record<string, readonly [string, string, string]> = {
  pasta: ["#ffd23f", "#ff8fa3", "#7bdff2"],
  market: ["#8fd3ff", "#ffe08a", "#b8f2c9"],
  intro: ["#5b3df5", "#e63973", "#0a8f7a"],
  roof: ["#ff7b54", "#7a4fd0", "#2c6fbb"],
  oven: ["#d8f0e3", "#ffd9c0", "#d9dcff"],
  host: ["#13a89e", "#f2609e", "#f4a300"],
};

const s = styles;

function Pasta() {
  return (
    <>
      <path d="M0 62h160v28H0z" fill="#fff" opacity=".35" />
      <ellipse cx="76" cy="58" rx="46" ry="22" fill="#fff" />
      <ellipse cx="76" cy="57" rx="34" ry="15" fill="#e9eef5" />
      <g fill="none" stroke="#f0a71b" strokeWidth="4" strokeLinecap="round">
        <path d="M50 56c6-16 44-18 52-2" />
        <path d="M54 61c10 9 38 9 46-1" />
        <path d="M60 54c4-9 28-9 33 1s-24 10-27 3 13-9 18-3" stroke="#ffc23d" />
      </g>
      <circle cx="58" cy="62" r="7" fill="#ffe94a" stroke="#fff" strokeWidth="2" />
      <path d="M58 56v12M52 62h12" stroke="#fff" strokeWidth="1.5" />
      <path d="M92 48c6-7 12-5 13-4-1 6-7 9-13 4zM90 50c-1 8 5 11 8 11 1-6-2-11-8-11z" fill="#2f9e44" />
      <g className={s.twirl}>
        <path d="M78 50 104 6" stroke="#5c6470" strokeWidth="4" strokeLinecap="round" />
        <path d="m72 47 5 12M77 44l5 12M82 45l3 9" stroke="#5c6470" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
        <path className={s.steam} d="M46 34c-5-6 5-9 0-16" />
        <path className={`${s.steam} ${s.second}`} d="M60 30c-5-6 5-9 0-16" />
      </g>
    </>
  );
}

function Market() {
  return (
    <>
      <path className={s.cloud} d="M118 20a7 7 0 0 1 13-3 6 6 0 0 1 9 5 4 4 0 0 1-1 8h-21a5 5 0 0 1 0-10z" fill="#fff" />
      <path d="M0 72h160v18H0z" fill="#c98d5b" />
      <path d="M28 34h4v40h-4zM96 34h4v40h-4z" fill="#7b4b2a" />
      <path d="M24 54h80v20H24z" fill="#a8663a" />
      <g className={s.awning}>
        <path d="M20 18h88l4 16H16z" fill="#fff" />
        <path d="M20 18h15l-3 16H16zM49 18h15v16H48zM79 18h14l3 16H80z" fill="#e5383b" />
        <path d="M16 34h16a8 6 0 0 1-16 0zM48 34h16a8 6 0 0 1-16 0zM80 34h16a8 6 0 0 1-16 0z" fill="#e5383b" />
        <path d="M32 34h16a8 6 0 0 1-16 0zM64 34h16a8 6 0 0 1-16 0zM96 34h16a8 6 0 0 1-16 0z" fill="#fff" />
      </g>
      <g>
        <circle cx="34" cy="51" r="6" fill="#ff8c1a" />
        <circle cx="45" cy="51" r="6" fill="#ff8c1a" />
        <circle className={s.hop} cx="40" cy="43" r="6" fill="#ff9f3d" />
        <circle cx="60" cy="51" r="6" fill="#2f9e44" />
        <circle cx="71" cy="51" r="6" fill="#51b85f" />
        <circle cx="86" cy="51" r="6" fill="#e5383b" />
        <circle cx="96" cy="51" r="6" fill="#e5383b" />
      </g>
      <g className={s.stroll}>
        <g className={s.bob}>
          <path className={s.legA} d="M126 66v14" stroke="#1d3557" strokeWidth="5" strokeLinecap="round" />
          <path className={s.legB} d="M132 66v14" stroke="#1d3557" strokeWidth="5" strokeLinecap="round" />
          <path d="M119 68c0-22 20-22 20 0z" fill="#6a4cff" />
          <circle cx="129" cy="42" r="8" fill="#8d5a3b" />
          <path d="M120 40a9 9 0 0 1 18 0z" fill="#ffd23f" />
          <path d="M137 56h12l-2 14h-8z" fill="#ffe08a" stroke="#c98d5b" strokeWidth="1.5" />
        </g>
      </g>
    </>
  );
}

function Intro() {
  return (
    <>
      <circle className={s.pulse} cx="80" cy="45" r="30" fill="#fff" opacity=".22" />
      <g className={s.spin}>
        <path d="M80 5v12M80 73v12M40 45h12M108 45h12M52 17l8 8M100 65l8 8M52 73l8-8M100 25l8-8" stroke="#ffd23f" strokeWidth="5" strokeLinecap="round" />
      </g>
      <circle cx="80" cy="45" r="21" fill="#fff" />
      <path className={s.pulse} d="M74 34v22l19-11z" fill="#1c1c1f" />
      <rect className={s.hop} x="14" y="58" width="16" height="16" rx="3" fill="#ff8fa3" />
      <circle className={`${s.hop} ${s.second}`} cx="138" cy="24" r="9" fill="#7bdff2" />
    </>
  );
}

function Roof() {
  return (
    <>
      <path d="M0 0h160v26H0z" fill="#fff" opacity=".12" />
      <path d="M0 46h160v44H0z" fill="#ffd23f" opacity=".35" />
      <circle className={s.sun} cx="58" cy="38" r="17" fill="#fff1a8" />
      <path d="M0 58h18V44h20v18h16V50h14v14h20v26H0zM88 60h72v30H88z" fill="#2b2350" />
      <g fill="#ffd23f">
        <path className={s.window} d="M6 64h5v6H6zM24 50h5v6h-5z" />
        <path className={`${s.window} ${s.second}`} d="M30 62h5v6h-5zM59 56h5v6h-5zM74 70h5v6h-5z" />
      </g>
      <g fill="#14102b">
        <path className={s.tail} d="M124 59c12 2 14-10 8-15" fill="none" stroke="#14102b" strokeWidth="4" strokeLinecap="round" />
        <path d="M104 60c0-14 4-18 10-18s13 6 13 18z" />
        <circle cx="108" cy="38" r="8" />
        <path d="m101 34 1-10 6 6zM115 34l0-10-6 6z" />
      </g>
      <path className={s.blink} d="M104.5 38h1.5M110 38h1.5" stroke="#ffd23f" strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}

function Oven() {
  return (
    <>
      <rect x="26" y="8" width="108" height="78" rx="8" fill="#5c6470" />
      <circle cx="42" cy="19" r="4" fill="#fff" />
      <circle cx="56" cy="19" r="4" fill="#fff" />
      <path d="M92 17h30v4H92z" fill="#ff5d3a" />
      <rect x="36" y="30" width="88" height="48" rx="6" fill="#3a1408" />
      <rect className={s.glow} x="36" y="30" width="88" height="48" rx="6" fill="#ff7a1a" />
      <path d="M40 70h80" stroke="#ffd9a0" strokeWidth="2" />
      <g className={s.rise}>
        <path d="M52 70c-6-22 12-26 28-26s34 4 28 26z" fill="#d9903d" />
        <path d="M66 50l-5 9M81 48l-4 10M96 50l-3 9" stroke="#fbe0b0" strokeWidth="4" strokeLinecap="round" />
      </g>
    </>
  );
}

function Host() {
  return (
    <>
      <g fill="#fff" opacity=".55">
        <rect className={s.level} x="12" y="30" width="6" height="30" rx="3" />
        <rect className={`${s.level} ${s.second}`} x="23" y="22" width="6" height="46" rx="3" />
        <rect className={s.level} x="131" y="22" width="6" height="46" rx="3" />
        <rect className={`${s.level} ${s.second}`} x="142" y="30" width="6" height="30" rx="3" />
      </g>
      <path d="M46 90c0-20 16-26 34-26s34 6 34 26z" fill="#fff1a8" />
      <g className={s.nod}>
        <path d="M73 58h14v12H73z" fill="#e0a07a" />
        <circle cx="80" cy="42" r="21" fill="#f3b991" />
        <path d="M58 42c-2-30 46-30 44 0-6-2-8-12-10-14-8 6-24 6-28 4-2 4-3 8-6 10z" fill="#4a2618" />
        <path className={s.blink} d="M72 42h.1M88 42h.1" stroke="#1c1c1f" strokeWidth="5" strokeLinecap="round" />
        <ellipse className={s.talk} cx="80" cy="53" rx="6" ry="4" fill="#8c1c2b" />
        <path d="M57 40a23 23 0 0 1 46 0" fill="none" stroke="#1c1c1f" strokeWidth="4" />
        <rect x="52" y="37" width="9" height="15" rx="4" fill="#1c1c1f" />
        <rect x="99" y="37" width="9" height="15" rx="4" fill="#1c1c1f" />
      </g>
      <path d="M112 90 98 66" stroke="#1c1c1f" strokeWidth="4" />
      <rect x="90" y="56" width="12" height="17" rx="6" transform="rotate(-30 96 64)" fill="#5c6470" />
    </>
  );
}

const SCENES: Record<string, () => ReactNode> = { pasta: Pasta, market: Market, intro: Intro, roof: Roof, oven: Oven, host: Host };

/** A made-up clip, drawn and moving. The words beside it say which one it is. */
export function ClipyardScene({ id, cut, frame = "16:9", playing = false }: SceneProps) {
  const { x, width } = cropBox(id, frame);
  const Picture = SCENES[id];
  return (
    <svg viewBox={`${x} 0 ${width} 90`} className={styles.scene} data-playing={playing} aria-hidden="true" focusable="false">
      <path d="M0 0h160v90H0z" fill={BACKDROP[id][(cut - 1) % 3]} />
      <Picture />
    </svg>
  );
}
