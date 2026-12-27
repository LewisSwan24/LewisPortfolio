import { memo, type ReactNode } from "react";
import styles from "./clipyard-scene.module.css";

export type SceneFrame = "16:9" | "9:16" | "1:1";

interface SceneProps {
  id: string;
  /** Number of the cut: each cut has its own backdrop, so a new one looks new. */
  cut: number;
  frame?: SceneFrame;
  playing?: boolean;
}

/** The part of the 160 by 90 picture a crop keeps, centred on the subject. */
const FOCUS: Record<string, number> = { pasta: 76, market: 66, intro: 80, roof: 112, oven: 80, host: 80 };

export function cropBox(id: string, frame: SceneFrame): { x: number; width: number } {
  if (frame === "16:9") return { x: 0, width: 160 };
  const width = frame === "9:16" ? 50.625 : 90;
  return { x: Math.min(160 - width, Math.max(0, FOCUS[id] - width / 2)), width };
}

/** Backdrop and its darker step, for the first, second and third cut. */
const BACKDROP: Record<string, readonly (readonly [string, string])[]> = {
  pasta: [["#ffd23f", "#f6bd1f"], ["#ff9fb0", "#f5839a"], ["#8fe3f3", "#6fd2e8"]],
  market: [["#9bd8ff", "#7cc5f3"], ["#ffe6a3", "#fbd67c"], ["#c4f3d2", "#a0e3b6"]],
  intro: [["#5b3df5", "#4a2ddc"], ["#e63973", "#c9285f"], ["#0a8f7a", "#077563"]],
  roof: [["#ff7b54", "#f0623d"], ["#7a4fd0", "#653abc"], ["#2c6fbb", "#1f5b9f"]],
  oven: [["#dcf1e6", "#c3e3d2"], ["#ffdcc4", "#f8c6a6"], ["#dde0ff", "#c5caf7"]],
  host: [["#13a89e", "#0d8f86"], ["#f2609e", "#dc4a88"], ["#f4a300", "#db9000"]],
};

const s = styles;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** One decimal is enough here and keeps the markup short. */
const r = (n: number) => Math.round(n * 10) / 10;

/** A loop of spaghetti: an ellipse that wobbles a little. */
function strand(cx: number, cy: number, rx: number, ry: number, phase: number): string {
  const points = range(13).map((i) => {
    const a = (i / 12) * Math.PI * 2 + phase;
    const wobble = 1 + 0.07 * Math.sin(a * 3 + phase * 5);
    return [r(cx + Math.cos(a) * rx * wobble), r(cy + Math.sin(a) * ry * wobble)] as const;
  });
  const [first, ...rest] = points;
  return rest.reduce((d, [x, y], i) => {
    const [px, py] = points[i];
    return `${d}Q${px} ${py} ${r((px + x) / 2)} ${r((py + y) / 2)}`;
  }, `M${first[0]} ${first[1]}`);
}
const NOODLE = ["#e59a17", "#f7b733", "#ffcf5c", "#f0a71b"];
const NEST = range(15).map((i) => ({
  d: strand(76 + 3 * Math.sin(i * 2.1), 54.5 - i * 0.35 + Math.cos(i * 1.7), 28 - i * 1.55, 11.2 - i * 0.55, i * 0.9),
  colour: NOODLE[i % 4],
}));

function Pasta({ shade }: { shade: string }) {
  return (
    <>
      <path d="M0 40h160v50H0z" fill={shade} />
      <g fill="#fff" opacity=".28">
        {range(11).map((i) => (
          <path key={i} d={`M${i * 18 - 12} 90 ${i * 13 + 14} 40h5L${i * 18 - 4} 90z`} />
        ))}
        <path d="M0 46h160v2.5H0zM0 56h160v3.5H0zM0 70h160v4.5H0z" />
      </g>
      {/* A glass of water */}
      <ellipse cx="140" cy="45" rx="13" ry="3.5" fill="#1c1c1f" opacity=".12" />
      <path d="M129 14h20l-2.5 30a8 2.5 0 0 1-15 0z" fill="#fff" opacity=".45" />
      <path className={s.slosh} d="M130.2 25h17.6l-1.5 18a7.5 2.2 0 0 1-14.6 0z" fill="#6cc4f0" opacity=".75" />
      <path d="m133 18 1.5 22" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="139" cy="14" rx="10" ry="2.2" fill="none" stroke="#fff" strokeWidth="1" />
      {/* The plate */}
      <ellipse cx="78" cy="66" rx="50" ry="17" fill="#1c1c1f" opacity=".16" />
      <ellipse cx="76" cy="60" rx="48" ry="21" fill="#d5dce8" />
      <ellipse cx="76" cy="58" rx="48" ry="21" fill="#fff" />
      <ellipse cx="76" cy="58" rx="43.5" ry="18.3" fill="none" stroke="#4f7fd1" strokeWidth="1" />
      <ellipse cx="76" cy="58" rx="36" ry="14.5" fill="#e8edf5" />
      <ellipse cx="76" cy="59" rx="31" ry="11.5" fill="#c97d12" opacity=".45" />
      <g fill="none" strokeWidth="2.1" strokeLinecap="round">
        {NEST.map(({ d, colour }, i) => (
          <path key={i} d={d} stroke={colour} />
        ))}
        <path d="M46 60c-4 3-6 1-8 4M107 58c4 2 3 5 8 5" stroke="#f7b733" />
      </g>
      {/* Tomatoes, lemon, basil, parmesan */}
      {[[55, 52], [98, 60], [88, 48]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="4.2" fill="#c92a2a" />
          <circle cx={x} cy={y - 0.4} r="3.5" fill="#f03e3e" />
          <path d={`M${x - 1.5} ${y - 1.5}v2M${x + 1.5} ${y - 1.5}v2M${x} ${y + 1}v1`} stroke="#ffd8a8" strokeWidth="1" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="56" cy="65" r="6.8" fill="#f5c400" />
      <circle cx="56" cy="65" r="5.7" fill="#fffbe0" />
      {range(8).map((i) => {
        const a = (i / 8) * Math.PI * 2;
        const at = (d: number, by: number) => `${r(56 + Math.cos(a + by) * d)} ${r(65 + Math.sin(a + by) * d)}`;
        return <path key={i} d={`M${at(1, 0)} ${at(4.9, -0.3)} ${at(4.9, 0.3)}z`} fill="#ffe14a" stroke="#ffe14a" strokeWidth=".6" strokeLinejoin="round" />;
      })}
      <g className={s.leaf}>
        <path d="M80 44c2-7 9-8 12-6-1 5-6 8-12 6z" fill="#2b8a3e" />
        <path d="M80 44c-5-5-11-4-13-1 3 4 9 5 13 1z" fill="#37b24d" />
        <path d="M80 44c-2 5 1 9 4 10 2-4 0-8-4-10z" fill="#2f9e44" />
        <path d="m80 44 10-5M80 44l-11-1M80 44l3 8" stroke="#8ce99a" strokeWidth=".7" />
      </g>
      <g fill="#fff6d6">
        {[[66, 50], [73, 60], [83, 57], [92, 54], [61, 58], [70, 55], [86, 63], [77, 50]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y}l2-.8.6 1-2 .8z`} />
        ))}
      </g>
      {/* The fork turns, with spaghetti round it */}
      <g className={s.twirl}>
        <path d="M81.5 38 108 1.5" stroke="#868e96" strokeWidth="3.8" strokeLinecap="round" />
        <path d="M81 37 107 1.5" stroke="#dee2e6" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M75.5 39c0 5 11 8 13 1.5l-5-4.5h-4z" fill="#868e96" />
        <path d="m75.7 39-2.7 11M79.7 41l-2.7 11M84 42l-2.7 11M88.3 41l-2.8 11" stroke="#868e96" strokeWidth="1.7" strokeLinecap="round" />
        <g fill="none" strokeWidth="2" strokeLinecap="round">
          <path d="M71 47c4 5 15 6 18 1" stroke="#ffcf5c" />
          <path d="M70 50c4 5 16 6 19 1" stroke="#f0a71b" />
          <path d="M71 53c4 4 13 5 16 1" stroke="#f7b733" />
        </g>
      </g>
      <g fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        <path className={s.steam} d="M48 36c-5-6 5-9 0-16" />
        <path className={`${s.steam} ${s.second}`} d="M58 31c-6-7 6-11 0-19" />
        <path className={`${s.steam} ${s.third}`} d="M68 33c-4-5 4-8 0-14" />
      </g>
    </>
  );
}

/** A crate of fruit: two rows, each fruit with its own shine. */
function Crate({ x, fill, dark, leaf }: { x: number; fill: string; dark: string; leaf?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {[[4, 50], [10.5, 50], [17, 50], [7.2, 45.5], [13.8, 45.5]].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="3.7" fill={dark} />
          <circle cx={cx - 0.3} cy={cy - 0.4} r="3.2" fill={fill} />
          <circle cx={cx - 1.4} cy={cy - 1.6} r=".9" fill="#fff" opacity=".75" />
          {leaf && <path d={`M${cx} ${cy - 3}q1.5-2 3-1.2-.8 1.8-3 1.2z`} fill="#2f9e44" />}
        </g>
      ))}
      <path d="M0 51h21v8H0z" fill="#c68b56" />
      <path d="M0 54.5h21M0 51h21" stroke="#9c6236" strokeWidth=".9" />
      <path d="M8 55.5h6v5H8z" fill="#fff" />
      <path d="M9.2 57.2h3.6M9.2 58.8h2.4" stroke="#495057" strokeWidth=".6" />
    </g>
  );
}

function Market({ shade }: { shade: string }) {
  return (
    <>
      <path className={s.cloud} d="M118 17a6 6 0 0 1 11.5-2.5A5 5 0 0 1 138 18a3.5 3.5 0 0 1-.5 7H117a4 4 0 0 1 1-8z" fill="#fff" opacity=".9" />
      {/* Houses behind */}
      <g fill={shade}>
        <path d="M0 26 9 18l9 8v46H0zM18 34h16v38H18zM104 30l8-8 8 8v42h-16zM120 40h20v32h-20zM140 33l10-9 10 9v39h-20z" />
      </g>
      <g fill="#fff" opacity=".6">
        <path d="M6 30h5v6H6zM22 40h4v5h-4zM109 35h5v6h-5zM125 46h4v5h-4zM132 46h4v5h-4zM147 40h5v7h-5z" />
      </g>
      <path d="M0 70h160v20H0z" fill="#d9a877" />
      <path d="M0 70h160v2.5H0z" fill="#b98352" />
      <path d="M0 79h160M20 72l-8 18M52 72l-4 18M84 72v18M116 72l4 18M146 72l9 18" stroke="#c48f5e" strokeWidth=".9" />
      {/* Bunting */}
      <path d="M0 8q40 12 80 2t80-1" fill="none" stroke="#fff" strokeWidth=".8" />
      <g className={s.bunting}>
        {range(12).map((i) => {
          const x = 6 + i * 13;
          const y = r(9.5 + 3.5 * Math.sin((x / 80) * Math.PI));
          return <path key={i} d={`M${x} ${y}h7l-3.5 7z`} fill={["#e5383b", "#ffd23f", "#2f9e44", "#4f7fd1"][i % 4]} />;
        })}
      </g>
      {/* The seller */}
      <g className={s.nod}>
        <path d="M52 50c0-12 20-12 20 0z" fill="#2f9e44" />
        <path d="M57 42h10v10H57z" fill="#fff" />
        <circle cx="62" cy="33.5" r="6" fill="#c98a5e" />
        <path d="M56 33c-1-8 13-8 12 0-3-1-4-3-5-3-2 2-5 2-7 3z" fill="#343a40" />
        <path d="M60 34.2h.1M64.2 34.2h.1" stroke="#1c1c1f" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M60.3 36.6q1.7 1.4 3.4 0" fill="none" stroke="#7a3b1c" strokeWidth=".8" strokeLinecap="round" />
      </g>
      {/* The stall */}
      <path d="M24 28h2.5v44H24zM97.5 28h2.5v44h-2.5z" fill="#8a5a34" />
      <path d="M22 57h80v3.5H22z" fill="#a8703f" />
      <path d="M25 60h74v14H25z" fill="#8a5a34" />
      <path d="M25 64.5h74M25 69h74M43 60v14M62 60v14M81 60v14" stroke="#70451f" strokeWidth=".8" />
      <Crate x={27} fill="#ff9f3d" dark="#e8750a" leaf />
      <Crate x={51.5} fill="#8fd14f" dark="#5c940d" />
      <Crate x={76} fill="#ff5c5c" dark="#c92a2a" leaf />
      <circle className={s.hop} cx="37" cy="41.5" r="3.5" fill="#ff9f3d" stroke="#e8750a" strokeWidth=".7" />
      <g className={s.awning}>
        {range(8).map((i) => (
          <g key={i} fill={i % 2 ? "#fff" : "#e5383b"}>
            <path d={`M${r(24 + i * 9.5)} 15h9.5l${r((i - 2.5) * 0.55)} 13H${r(20 + i * 10.5)}z`} />
            <path d={`M${r(20 + i * 10.5)} 28h10.5a5.25 4.5 0 0 1-10.5 0z`} />
          </g>
        ))}
        <path d="M20 28h84" stroke="#1c1c1f" strokeWidth=".7" opacity=".25" />
      </g>
      {/* A shopper going past */}
      <g className={s.stroll}>
        <ellipse cx="129" cy="83" rx="11" ry="1.8" fill="#1c1c1f" opacity=".18" />
        <g className={s.bob}>
          <g className={s.legA}>
            <path d="M130 66v13" stroke="#16324f" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M130.5 81h-5" stroke="#e5383b" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <g className={s.legB}>
            <path d="M130 66v13" stroke="#1d4570" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M130.5 81h-5" stroke="#fa5252" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <path d="M121 68c0-23 18-23 18 0z" fill="#6a4cff" />
          <path d="M131 51.5c6 2 8 9 8 16.5h-5c1-6 0-12-3-16.5z" fill="#5438dd" />
          <g className={s.arm}>
            <path d="M130 55v10" stroke="#7d63ff" strokeWidth="4" strokeLinecap="round" />
            <circle cx="130" cy="67" r="2" fill="#8d5a3b" />
            <path d="M126 68h9l-1 10h-7z" fill="#ffe8b8" stroke="#c98d5b" strokeWidth=".8" />
            <path d="M128 68c-1-5-3-6-4-7M130.5 68v-8M133 68c0-4 2-5 3-6" fill="none" stroke="#40a34f" strokeWidth="1.5" strokeLinecap="round" />
          </g>
          <circle cx="129" cy="44" r="6.5" fill="#8d5a3b" />
          <path d="M135 43c3 3 3 8 0 11-3-1-4-7-2-11z" fill="#2b1a10" />
          <path d="M121 41.5c1-9 15-9 15.5 0z" fill="#ffd23f" />
          <path d="M118 41.8h18.5" stroke="#f0b400" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M125.5 45h.1" stroke="#1c1c1f" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M124 48q1.5.8 2.8 0" fill="none" stroke="#4a2618" strokeWidth=".8" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
}

function Intro({ shade }: { shade: string }) {
  return (
    <>
      {/* The countdown at the head of a film */}
      <path d="M80 45 80-60 200-60 200 45z" fill={shade} className={s.sweep} />
      <path d="M0 45h160M80 0v90" stroke="#fff" strokeWidth=".8" opacity=".5" />
      <circle cx="80" cy="45" r="37" fill="none" stroke="#fff" strokeWidth="1" opacity=".6" />
      <circle cx="80" cy="45" r="31" fill="none" stroke="#fff" strokeWidth="2.2" />
      <g className={s.spin} stroke="#ffd23f" strokeWidth="2.2" strokeLinecap="round">
        {range(24).map((i) => {
          const a = (i / 24) * Math.PI * 2;
          const from = i % 2 ? 26 : 23;
          return <path key={i} d={`M${r(80 + Math.cos(a) * from)} ${r(45 + Math.sin(a) * from)}L${r(80 + Math.cos(a) * 28)} ${r(45 + Math.sin(a) * 28)}`} />;
        })}
      </g>
      <circle cx="80" cy="45" r="20" fill="#fff" />
      <g fill="none" stroke="#1c1c1f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path className={s.three} d="M74 35.5c4-3.5 12-1.5 11.5 4 0 3.5-3 5-6.5 5 4 0 7.5 2 7.5 5.5 0 6-9 7.5-13 3.5" />
        <path className={s.two} d="M73.5 39c1-7 13-7 13 0 0 5-10 9-13 15.5h13.5" />
        <path className={s.one} d="m75.5 39 5.5-4.5v20.5M75.5 55h11" />
      </g>
      {[6, 148].map((x) => (
        <g key={x} fill="#fff" opacity=".85">
          {range(7).map((i) => (
            <rect key={i} x={x} y={3 + i * 12.7} width="6" height="8" rx="1.5" />
          ))}
        </g>
      ))}
      <rect className={s.hop} x="22" y="62" width="11" height="11" rx="2.5" fill="#ff8fa3" />
      <circle className={`${s.hop} ${s.second}`} cx="131" cy="21" r="6" fill="#7bdff2" />
      <path className={`${s.hop} ${s.third}`} d="m130 74 6-11 6 11z" fill="#ffd23f" />
      <path className={s.pulse} d="M28 16v10M23 21h10" stroke="#8ce99a" strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

const WINDOWS = [
  [3, 60], [8, 60], [3, 67], [8, 74], [22, 48], [27, 48], [32, 48], [22, 55], [32, 55], [27, 62], [22, 69], [32, 69], [43, 63], [48, 63], [43, 70], [59, 55], [64, 55], [59, 62], [64, 69], [77, 68], [82, 75],
] as const;

function Roof({ shade }: { shade: string }) {
  return (
    <>
      <path d="M0 0h160v14H0z" fill={shade} />
      <path d="M0 28h160v62H0z" fill="#ffb35c" opacity=".45" />
      <path d="M0 42h160v48H0z" fill="#ffd77a" opacity=".5" />
      <path d="M12 6h.1M36 10h.1M78 5h.1M122 9h.1M148 5h.1M98 14h.1" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" className={s.twinkle} />
      <g className={s.sun}>
        <circle cx="60" cy="36" r="23" fill="#fff3b8" opacity=".3" />
        <circle cx="60" cy="36" r="18.5" fill="#fff3b8" opacity=".45" />
        <circle cx="60" cy="36" r="14.5" fill="#fff6cf" />
      </g>
      <g className={s.cloud} fill="#fff" opacity=".55">
        <path d="M70 26h34a2 2 0 0 1 0 4H70a2 2 0 0 1 0-4zM80 31h30a1.5 1.5 0 0 1 0 3H80a1.5 1.5 0 0 1 0-3zM20 21h24a1.7 1.7 0 0 1 0 3.4H20a1.7 1.7 0 0 1 0-3.4z" />
      </g>
      <g className={s.birds} fill="none" stroke="#2b2350" strokeWidth="1.1" strokeLinecap="round">
        <path d="M22 32q3-3 5 0 2-3 5 0M32 27q2.5-2.5 4 0 1.5-2.5 4 0M14 27q2-2 3.5 0 1.5-2 3.5 0" />
      </g>
      {/* Far, then near */}
      <path d="M0 52h8v-6h7v9h10V42h9v12h9V47h6l3-6 3 6h6v8h12V46h10v9h12v-6h14v8h16v-9h9v6h20v-8h12v46H0z" fill="#8a5aa8" opacity=".75" />
      <path d="M0 56h14v-3h4V43h20v14h16V50h15v13h20v27H0z" fill="#2b2350" />
      <path d="M27 43V33M24 34.5h6M25 37h4M61 50v-7M58.5 44h5M59.5 46h3" stroke="#2b2350" strokeWidth="1" />
      <circle className={s.blinker} cx="27" cy="32.5" r="1.2" fill="#ff5d5d" />
      <g fill="#ffd23f">
        {WINDOWS.map(([x, y], i) => (
          <path key={i} className={i % 5 === 0 ? s.window : i % 7 === 0 ? `${s.window} ${s.second}` : undefined} opacity={i % 3 === 1 ? 0.35 : 1} d={`M${x} ${y}h3v4h-3z`} />
        ))}
      </g>
      {/* The roof */}
      <path d="M86 62h74v28H86z" fill="#3b2f6b" />
      <path d="M84 60h78v4H84z" fill="#51428c" />
      <path d="M86 70h74M86 77h74M86 84h74M94 64v6M108 64v6M122 64v6M136 64v6M150 64v6M101 70v7M115 70v7M129 70v7M143 70v7M94 77v7M108 77v7M122 77v7M136 77v7M150 77v7" stroke="#2b2350" strokeWidth=".9" />
      <path d="M140 40h13v20h-13z" fill="#7d4a3a" />
      <path d="M138.5 38h16v4h-16z" fill="#955b48" />
      <path d="M140 47h13M140 53h13M146 42v5M143 47v6M150 47v6M146 53v7" stroke="#5f3529" strokeWidth=".8" />
      <g fill="#fff" opacity=".55">
        <circle className={s.smoke} cx="146" cy="34" r="3" />
        <circle className={`${s.smoke} ${s.second}`} cx="147" cy="33" r="3.5" />
      </g>
      {/* The cat */}
      <ellipse cx="114" cy="60.5" rx="14" ry="1.3" fill="#1c1638" />
      <path className={s.tail} d="M122 58c13 2 15-10 9-14-2-1.5-4 .5-2.5 2" fill="none" stroke="#17122e" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M102.5 60c-1-5 .5-8 1.5-11 1.5-4.5 4-7 8-7 8 0 13 8 12 18z" fill="#17122e" />
      <path d="M118 47c4 4 5 8 4.5 12" fill="none" stroke="#ff9d5c" strokeWidth=".9" opacity=".8" strokeLinecap="round" />
      <path d="M105 60v-9M109.5 60v-8" stroke="#2f2757" strokeWidth=".9" strokeLinecap="round" />
      <g className={s.look}>
        <path d="M100 38c0-5 3.5-7.5 8-7.5s8 2.5 8 7.5-3.5 7.5-8 7.5-8-2.5-8-7.5z" fill="#17122e" />
        <path d="M100.5 36 100 25.5l6.5 5.5z" fill="#17122e" />
        <path className={s.ear} d="m115.5 36 .5-10.5-6.5 5.5z" fill="#17122e" />
        <path d="m101.7 32-.3-3.8 2.6 2.3zM114.3 32l.3-3.8-2.6 2.3z" fill="#e88fa6" />
        <g className={s.blink}>
          <ellipse cx="104.7" cy="37.3" rx="1.9" ry="2.1" fill="#ffd23f" />
          <ellipse cx="111.3" cy="37.3" rx="1.9" ry="2.1" fill="#ffd23f" />
          <path d="M104.7 36v2.6M111.3 36v2.6" stroke="#17122e" strokeWidth="1" strokeLinecap="round" />
        </g>
        <path d="M107.2 40.3h1.6l-.8 1z" fill="#e88fa6" />
        <path d="M98 39.5l4.5.7M98 42l4.5-.6M118 39.5l-4.5.7M118 42l-4.5-.6" stroke="#cfc6f0" strokeWidth=".5" strokeLinecap="round" />
      </g>
      <path d="M103.5 45c3 2 7 2 10 .3" fill="none" stroke="#e5383b" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="108" cy="47.3" r="1.4" fill="#ffd23f" />
    </>
  );
}

function Oven({ shade }: { shade: string }) {
  return (
    <>
      <path d="M0 15h160M0 30h160M0 45h160M0 60h160M0 75h160M10 0v15M40 0v15M130 0v15M155 0v15M0 15v15M20 15v15M140 15v15M10 30v15M150 30v15M20 45v15M140 45v15M10 60v15M150 60v15M20 75v15M140 75v15" stroke={shade} strokeWidth="1.3" />
      {/* A mitt on its hook */}
      <path d="M11 25v3" stroke="#868e96" strokeWidth="1.5" strokeLinecap="round" />
      <g className={s.swing}>
        <path d="M5 42c-1-8 0-13 6-13s7 5 6 13c3-3 6-1 4 2l-4 6v7H5z" fill="#e5383b" />
        <path d="M5 53h12v5H5z" fill="#fff" />
        <path d="M8 34l6 6M8 40l6 6M14 34l-6 6M14 40l-6 6" stroke="#ff8787" strokeWidth=".8" />
      </g>
      {/* The oven */}
      <ellipse cx="80" cy="88" rx="58" ry="2.5" fill="#1c1c1f" opacity=".15" />
      <rect x="26" y="4" width="108" height="83" rx="6" fill="#4a5059" />
      <rect x="26" y="4" width="108" height="17" rx="6" fill="#626a75" />
      <path d="M26 18h108v3H26z" fill="#3b4048" />
      {[38, 51, 109, 122].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="11.5" r="4.6" fill="#2b2f36" />
          <circle cx={x} cy="11.2" r="3.7" fill="#e9ecef" />
          <path d="M0 0v-2.8" transform={`translate(${x} 11.2) rotate(${[40, 120, -30, 0][i]})`} stroke="#e5383b" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      ))}
      <rect x="65" y="7" width="30" height="9" rx="1.5" fill="#12151a" />
      <g fill="none" stroke="#5cf2b8" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M71 9v5M74 9h3v2.5h-3V14h3M84 9v2.5h3M87 9v5M89.8 9h3v5h-3z" />
        <path className={s.blinker} d="M80.5 10.2h.1M80.5 13h.1" strokeWidth="1.4" />
      </g>
      <path d="M40 25.5h80" stroke="#2b2f36" strokeWidth="4" strokeLinecap="round" />
      <path d="M40 24.8h80" stroke="#ced4da" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="33" y="30" width="94" height="52" rx="5" fill="#23262b" />
      <rect x="37" y="33.5" width="86" height="45" rx="3" fill="#4a1c0a" />
      <rect className={s.glow} x="37" y="33.5" width="86" height="45" rx="3" fill="#f76707" />
      <path className={s.glow} d="M40 78.5c6-20 74-20 80 0z" fill="#ffa94d" />
      <path className={s.glow} d="M44 37.5h72M44 40.5h72" stroke="#ff4d1a" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M37 70.5h86" stroke="#dee2e6" strokeWidth="1.3" />
      <path d="M43 70.5v5M51 70.5v5M59 70.5v5M67 70.5v5M75 70.5v5M83 70.5v5M91 70.5v5M99 70.5v5M107 70.5v5M115 70.5v5M37 75.5h86" stroke="#adb5bd" strokeWidth=".7" opacity=".7" />
      {/* The loaf and two rolls */}
      <g className={s.rise}>
        <path d="M54 66c-7-15 7-22 26-22s33 7 26 22z" fill="#a65e1f" />
        <path d="M55.5 63c-5-13 7-17.5 24.5-17.5S109.5 50 104.5 63c-13-3.5-36-3.5-49 0z" fill="#d38a3c" />
        <path d="M60 54c3-5 11-6.5 20-6.5" fill="none" stroke="#f1b873" strokeWidth="2" strokeLinecap="round" />
        {[65, 76, 87].map((x) => (
          <g key={x}>
            <path d={`M${x} 60c1-5 3-9 7-12`} fill="none" stroke="#8a4a14" strokeWidth="4" strokeLinecap="round" />
            <path d={`M${x + 0.4} 59.5c1-5 3-8 6.5-11`} fill="none" stroke="#fbe3b6" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ))}
        <path d="M60 58h.1M71 51h.1M84 58h.1M98 55h.1M95 60h.1M80 49h.1" stroke="#fff4dc" strokeWidth="1" strokeLinecap="round" />
      </g>
      <path d="M50 63h60l-3 7.5H53z" fill="#868e96" />
      <path d="M50 63h60v1.8H50z" fill="#ced4da" />
      {[42, 118].map((x) => (
        <g key={x} className={`${s.rise} ${s.second}`}>
          <path d={`M${x - 5} 70c-1-8 11-8 10 0z`} fill="#c67a2e" />
          <path d={`M${x - 2} 65.5q2-1.5 4 0`} fill="none" stroke="#fbe3b6" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      ))}
      <path d="M42 78.5 72 33.5h9l-30 45zM56 78.5l30-45h4l-30 45z" fill="#fff" opacity=".13" />
      <g fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".9">
        <path className={s.steam} d="M139 34c-4-5 4-8 0-13" />
        <path className={`${s.steam} ${s.second}`} d="M146 38c-4-6 4-9 0-15" />
      </g>
    </>
  );
}

function Host({ shade }: { shade: string }) {
  return (
    <>
      {/* Foam on the wall */}
      <g fill={shade}>
        {range(8).flatMap((c) => range(4).map((n) => ((c + n) % 2 ? null : <path key={`${c}-${n}`} d={`M${c * 20} ${n * 20}h20v20h-20z`} />)))}
      </g>
      <g stroke="#fff" strokeWidth=".7" opacity=".16">
        {range(16).map((i) => (
          <path key={i} d={`M${i * 10 + 5} 0v80`} />
        ))}
      </g>
      {/* ON AIR */}
      <rect x="112" y="7" width="36" height="14" rx="3" fill="#2b2f36" />
      <rect className={s.glow} x="114" y="9" width="32" height="10" rx="2" fill="#ff3b3b" />
      <g fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M118.5 11.5h2.5v5h-2.5zM123.5 16.5v-5l3 5v-5M131 16.5l1.7-5 1.7 5M131.7 14.8h2M137 11.5v5M140 16.5v-5h2.5v2.5H140l2.5 2.5" />
      </g>
      {/* A shelf */}
      <path d="M8 30h32v2H8z" fill="#8a5a34" />
      <path d="M11 18h4v12h-4z" fill="#ffd23f" />
      <path d="M15.5 16h3.5v14h-3.5z" fill="#fff" />
      <path d="M19.5 19h4v11h-4z" fill="#4f7fd1" />
      <path d="M28 25h8l-1 5h-6z" fill="#e8e2d4" />
      <path className={s.leaf} d="M32 25c-6-1-6-7-5-9 4 1 5 5 5 9zm0 0c5-1 6-6 5-8-4 1-5 4-5 8zm0 0c-1-5 0-9 0-10 2 2 2 6 0 10z" fill="#2f9e44" />
      {/* Sound */}
      <g fill="#fff" opacity=".85">
        {range(6).flatMap((i) => [18 + i * 5, 118 + i * 5].map((x, side) => {
          const h = [8, 16, 11, 21, 13, 18][side ? 5 - i : i];
          return <rect key={x} className={`${s.level} ${[s.first, s.second, s.third][i % 3]}`} x={x} y={r(54 - h / 2)} width="2.6" height={h} rx="1.3" />;
        }))}
      </g>
      {/* The host */}
      <path d="M45 90c0-17 13-24 35-24s35 7 35 24z" fill="#e0b84a" />
      <path d="M47 90c0-15 12-22 33-22s33 7 33 22z" fill="#ffd96b" />
      <path d="M58 90V77M102 90V77" stroke="#e0b84a" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M70 67c2 7 18 7 20 0l3 2c-3 9-23 9-26 0z" fill="#fff3cc" />
      <g className={s.nod}>
        <path d="M74 57h12v11c-3 3-9 3-12 0z" fill="#d99770" />
        <path d="M62 38c0-13 7-19 18-19s18 6 18 19-7 23-18 23-18-10-18-23z" fill="#f3b991" />
        <path d="M64 47c2 9 9 14 16 14s14-5 16-14c-2 6-9 9-16 9s-14-3-16-9z" fill="#e6a47c" />
        <path d="M60.5 42C56 16 70 12 82 13c14 0 22 10 17.5 29-1-8-3-12-6-15-4 4-20 5-26 2-3 3-5 7-7 13z" fill="#4a2618" />
        <path d="M66 24c5-5 14-7 22-5M64 30c1-3 2-4 4-6" fill="none" stroke="#7a452c" strokeWidth="1.3" strokeLinecap="round" />
        <g className={s.brows} fill="none" stroke="#4a2618" strokeWidth="1.7" strokeLinecap="round">
          <path d="M69 34.5q3-2 6-.5M85 34q3-1.5 6 .5" />
        </g>
        <g className={s.blink}>
          <ellipse cx="72.5" cy="40" rx="3" ry="3.2" fill="#fff" />
          <ellipse cx="87.5" cy="40" rx="3" ry="3.2" fill="#fff" />
          <circle cx="73" cy="40.3" r="1.9" fill="#2b1a10" />
          <circle cx="88" cy="40.3" r="1.9" fill="#2b1a10" />
          <path d="M73.6 39.5h.1M88.6 39.5h.1" stroke="#fff" strokeWidth="1" strokeLinecap="round" />
        </g>
        <path d="M80 42q-1.8 3.5.6 4" fill="none" stroke="#c97f58" strokeWidth="1.1" strokeLinecap="round" />
        <ellipse cx="68" cy="46" rx="3" ry="1.7" fill="#f28b82" opacity=".55" />
        <ellipse cx="92" cy="46" rx="3" ry="1.7" fill="#f28b82" opacity=".55" />
        <g className={s.talk}>
          <path d="M75 49.5q5-1.2 10 0c0 6-10 6-10 0z" fill="#7d1626" />
          <path d="M76 49.6q4-1 8 0v1h-8z" fill="#fff" />
          <path d="M77.5 53q2.5-1.5 5 0-2.5 1.5-5 0z" fill="#f28b82" />
        </g>
        <path d="M59 38C57 5 103 5 101 38" fill="none" stroke="#1c1c1f" strokeWidth="3" />
        <path d="M63 25c4-11 28-15 35 0" fill="none" stroke="#5c6470" strokeWidth=".9" />
        {[55, 97].map((x) => (
          <g key={x}>
            <rect x={x} y="33" width="8" height="15" rx="3.5" fill="#1c1c1f" />
            <rect x={x + (x < 80 ? 1.2 : 4.8)} y="35.5" width="2" height="10" rx="1" fill="#ff6b6b" />
          </g>
        ))}
      </g>
      {/* Microphone on its arm */}
      <path d="M150 90 134 62 106 66" fill="none" stroke="#343a40" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="134" cy="62" r="2.3" fill="#868e96" />
      <g transform="rotate(-24 102 65)">
        <rect x="93" y="60" width="17" height="10" rx="5" fill="#495057" />
        <rect x="93" y="60" width="9" height="10" rx="4.5" fill="#868e96" />
        <path d="M95.5 61.5v7M98 60.5v9M100.5 60.5v9" stroke="#495057" strokeWidth=".7" />
        <path d="M103.5 60v10" stroke="#ffd23f" strokeWidth="1.3" />
      </g>
      {/* Desk, mug, mixer */}
      <path d="M0 82h160v8H0z" fill="#70451f" />
      <path d="M0 82h160v1.6H0z" fill="#a8703f" />
      <path d="M20 71h11v11H20z" fill="#fff" />
      <path d="M31 73.5q5 .5 4 4t-4 2.5" fill="none" stroke="#fff" strokeWidth="1.8" />
      <path d="M22.5 75.5h6v2h-6z" fill="#e5383b" />
      <path className={s.steam} d="M25 69c-3-3 3-5 0-9" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </>
  );
}

const SCENES: Record<string, (props: { shade: string }) => ReactNode> = { pasta: Pasta, market: Market, intro: Intro, roof: Roof, oven: Oven, host: Host };

/** A made-up clip, drawn and moving. The words beside it say which one it is. */
export const ClipyardScene = memo(function ClipyardScene({ id, cut, frame = "16:9", playing = false }: SceneProps) {
  const { x, width } = cropBox(id, frame);
  const Picture = SCENES[id];
  const [base, shade] = BACKDROP[id][(cut - 1) % 3];
  return (
    <svg viewBox={`${x} 0 ${width} 90`} className={styles.scene} data-playing={playing} aria-hidden="true" focusable="false">
      <path d="M0 0h160v90H0z" fill={base} />
      <Picture shade={shade} />
    </svg>
  );
});
