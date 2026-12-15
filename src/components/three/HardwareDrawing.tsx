import type { ReactNode } from "react";
import {
  MAZE,
  MAZE_BALL,
  MAZE_FINISH,
  MAZE_START,
  MAZE_TELEPORTS,
  MAZE_TELEPORT_EXIT,
  MAZE_TRAPS,
  MAZE_WALLS,
  cellCentre,
} from "@/lib/hardware/maze-geometry";
import { STICK_C_PLUS, STICK_PORTS, STICK_S3, STRAP, type StickSpec } from "@/lib/hardware/stick-geometry";
import type { HardwareZoneId } from "@/lib/replay/hardware-twin-map";
import type { ReplayTrackSlug } from "@/lib/replay/schema";
import styles from "./hardware-drawing.module.css";

type Locale = "en" | "zh";

/** A part of the drawing that lights up when the replay reaches it. */
function Zone({ id, active, children }: { id: HardwareZoneId; active: HardwareZoneId | null; children: ReactNode }) {
  return (
    <g className={styles.zone} data-zone={id} data-active={id === active}>
      {children}
    </g>
  );
}

/** A dimension line with its figure, across (w) or down (h). */
function Dim({ x, y, w, h, text }: { x: number; y: number; w?: number; h?: number; text: string }) {
  const x2 = x + (w ?? 0);
  const y2 = y + (h ?? 0);
  return (
    <g className={styles.dim}>
      <path d={w ? `M${x} ${y}H${x2}M${x} ${y - 4}v8M${x2} ${y - 4}v8` : `M${x} ${y}V${y2}M${x - 4} ${y}h8M${x - 4} ${y2}h8`} />
      {w ? (
        <text x={(x + x2) / 2} y={y - 6} textAnchor="middle">{text}</text>
      ) : (
        <text x={x - 7} y={(y + y2) / 2 + 4} textAnchor="end">{text}</text>
      )}
    </g>
  );
}

const star = (cx: number, cy: number, r: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    return `${(cx + Math.cos(a) * k).toFixed(2)} ${(cy + Math.sin(a) * k).toFixed(2)}`;
  }).join("L")}Z`;

/* ---------- Walkie: one StickS3, three sides, and its two ways to the PC ---------- */

function WalkieDrawing({ active, locale }: { active: HardwareZoneId | null; locale: Locale }) {
  const zh = locale === "zh";
  const s = STICK_S3;
  const k = 4.5;
  const top = 46;
  const front = { x: 58, y: top };
  const side = { x: 214, y: top };
  const end = { x: 344, y: 188 };
  const { w, h, d, r } = s.body;
  const { usb, grove } = STICK_PORTS;
  return (
    <>
      <Dim x={front.x} y={30} w={w * k} text="24 mm" />
      <Dim x={40} y={top} h={h * k} text="48" />
      <Dim x={side.x} y={30} w={d * k} text="15 mm" />

      <Zone id="chassis" active={active}>
        <rect className={styles.body} x={front.x} y={front.y} width={w * k} height={h * k} rx={r * k} />
        <rect
          className={styles.glass}
          x={front.x + (s.screen.x - s.screen.w / 2) * k}
          y={front.y + (s.screen.y - s.screen.h / 2) * k}
          width={s.screen.w * k}
          height={s.screen.h * k}
          rx={3}
        />
        {/* The face it shows while Claude Code waits for an answer, turned as the wrist sees it. */}
        <g transform={`translate(${front.x + s.screen.x * k} ${front.y + s.screen.y * k}) rotate(90)`}>
          <rect className={styles.bar} x={-56} y={-34} width={112} height={18} />
          <text className={styles.lcdTitle} x={-53} y={-20.5}>{zh ? "允许 Bash ？" : "Allow Bash?"}</text>
          <path className={styles.lcdLine} d="M-52 -5H36M-52 6H14" />
          <text className={styles.lcdFoot} x={-53} y={27}>{zh ? "前键允许 侧键拒绝" : "Front yes · Side no"}</text>
        </g>
        <rect className={styles.body} x={side.x} y={side.y} width={d * k} height={h * k} rx={7} />
        <path className={styles.seam} d={`M${side.x + 5.2 * k} ${side.y}v${h * k}`} />
        {/* Hat socket on the top end, speaker slots beside it. */}
        <path className={styles.seam} d={`M${side.x + 8 * k} ${side.y}v${3.2 * k}h${6 * k}`} />
      </Zone>

      <Zone id="front-key" active={active}>
        <rect
          className={styles.key}
          x={front.x + (s.faceKey.x - s.faceKey.w / 2) * k}
          y={front.y + (s.faceKey.y - s.faceKey.h / 2) * k}
          width={s.faceKey.w * k}
          height={s.faceKey.h * k}
          rx={s.faceKey.r * k}
        />
        <rect
          className={styles.key}
          x={front.x + w * k}
          y={front.y + (s.sideKey.y - s.sideKey.h / 2) * k}
          width={4}
          height={s.sideKey.h * k}
          rx={1.5}
        />
        <rect
          className={styles.key}
          x={side.x + 3.6 * k}
          y={side.y + (s.sideKey.y - s.sideKey.h / 2) * k}
          width={7 * k}
          height={s.sideKey.h * k}
          rx={4}
        />
        <rect className={styles.key} x={side.x - 4} y={side.y + (s.faceKey.y - s.faceKey.h / 2) * k} width={4} height={s.faceKey.h * k} rx={1.5} />
        <text className={styles.label} x={front.x + s.faceKey.x * k} y={front.y + (s.faceKey.y + 5.4) * k} textAnchor="middle">
          KEY1 · {s.faceKey.pin}
        </text>
        <text className={styles.label} x={side.x + d * k + 9} y={side.y + s.sideKey.y * k - 3}>KEY2</text>
        <text className={styles.label} x={side.x + d * k + 9} y={side.y + s.sideKey.y * k + 14}>{s.sideKey.pin}</text>
      </Zone>

      <Zone id="usb-relay" active={active}>
        <rect className={styles.body} x={end.x} y={end.y} width={w * k} height={d * k} rx={7} />
        <path className={styles.seam} d={`M${end.x} ${end.y + 5.2 * k}h${w * k}`} />
        {/* USB-C, then the Grove socket on the back half. */}
        <rect className={styles.port} x={end.x + (w / 2 - usb.w / 2) * k} y={end.y + (usb.fromFace - usb.h / 2) * k} width={usb.w * k} height={usb.h * k} rx={(usb.h / 2) * k} />
        <rect className={styles.port} x={end.x + (w / 2 - grove.w / 2) * k} y={end.y + (d - grove.fromBack - grove.h / 2) * k} width={grove.w * k} height={grove.h * k} rx={2} />
        <path className={styles.link} d={`M${end.x + w * k} ${end.y + 3.3 * k}H548V150`} />
        <text className={styles.label} x={end.x + (w / 2) * k} y={end.y + d * k + 17} textAnchor="middle">{zh ? "底端" : "bottom end"}</text>
        <text className={styles.label} x={494} y={end.y + 3.3 * k + 17} textAnchor="middle">USB</text>

        <rect className={styles.body} x={502} y={88} width={92} height={56} rx={5} />
        <path className={styles.body} d="M490 144h116l-7 9H497z" />
        <text className={styles.label} x={548} y={121} textAnchor="middle">{zh ? "电脑" : "PC"}</text>

        <path className={styles.linkDashed} d="M352 100V66a10 10 0 0 1 10 -10H376M456 56H538a10 10 0 0 1 10 10V88" />
        <rect className={styles.body} x={376} y={38} width={80} height={36} rx={18} />
        <text className={styles.label} x={416} y={60.5} textAnchor="middle">{zh ? "加密中继" : "Relay"}</text>
        <path className={styles.link} d="M344 112a11 11 0 0 1 16 0M339.500 106.500a17.500 17.500 0 0 1 25 0" />
        <circle className={styles.dot} cx={352} cy={117} r={2.4} />
        <text className={styles.label} x={352} y={137} textAnchor="middle">Wi-Fi</text>
      </Zone>
    </>
  );
}

/* ---------- MazeRunners: the plate from above, a cut through the box, the hand straps ---------- */

function MazeDrawing({ active, locale }: { active: HardwareZoneId | null; locale: Locale }) {
  const zh = locale === "zh";
  const k = 3.3;
  const c = MAZE.cell * k;
  const cx = 148;
  const cy = 154;
  const half = (side: number) => (side / 2) * k;
  const x0 = cx - half(MAZE.plate);
  const y0 = cy - half(MAZE.plate);
  const at = (ref: Parameters<typeof cellCentre>[0]) => {
    const [x, y] = cellCentre(ref);
    return [x0 + x * c, y0 + y * c] as const;
  };
  // The cut: box, frame, and the plate tipped about its middle.
  const s = { x: 316, w: MAZE.box * k, base: 154 };
  const mid = s.x + s.w / 2;
  const plateY = s.base - MAZE.plateHeight * k;
  const [bx, by] = at(MAZE_BALL);
  return (
    <>
      <Dim x={x0} y={20} w={MAZE.plate * k} text={zh ? "60 cm · 12 格" : "60 cm · 12 cells"} />

      <Zone id="tray" active={active}>
        <rect className={styles.box} x={cx - half(MAZE.box)} y={cy - half(MAZE.box)} width={s.w} height={s.w} rx={2} />
        <rect className={styles.clear} x={cx - half(MAZE.frame)} y={cy - half(MAZE.frame)} width={MAZE.frame * k} height={MAZE.frame * k} rx={2} />
        {/* LED strip along the clear frame. */}
        <rect className={styles.leds} x={cx - half(MAZE.frame) + 4.5} y={cy - half(MAZE.frame) + 4.5} width={MAZE.frame * k - 9} height={MAZE.frame * k - 9} rx={2} />
        <rect className={styles.body} x={x0} y={y0} width={MAZE.plate * k} height={MAZE.plate * k} rx={1} />
        <path className={styles.wall} d={MAZE_WALLS.map(([x1, y1, x2, y2]) => `M${x0 + x1 * c} ${y0 + y1 * c}L${x0 + x2 * c} ${y0 + y2 * c}`).join("")} />
        {[...MAZE_TELEPORTS, MAZE_TELEPORT_EXIT].map((ref) => {
          const [x, y] = at(ref);
          return <circle key={ref} className={styles.hole} cx={x} cy={y} r={MAZE.holeRadius * k * 0.8} />;
        })}
        <circle className={styles.ball} cx={bx} cy={by} r={MAZE.ballRadius * k} />
        {([[MAZE_START, zh ? "起" : "S"], [MAZE_FINISH, zh ? "终" : "F"]] as const).map(([ref, text]) => {
          const [x, y] = at(ref);
          return <text key={ref} className={styles.mark} x={x} y={y + 4} textAnchor="middle">{text}</text>;
        })}

        <path className={styles.box} d={`M${s.x} ${s.base}V${s.base - MAZE.boxHeight * k}M${s.x + s.w} ${s.base}V${s.base - MAZE.boxHeight * k}M${s.x} ${s.base}h${s.w}`} />
        <g transform={`rotate(-9 ${mid} ${plateY})`}>
          <rect className={styles.body} x={mid - half(MAZE.plate)} y={plateY} width={MAZE.plate * k} height={3} />
          <path className={styles.wall} d={[1, 2, 4, 5, 6, 8, 9, 10, 11].map((i) => `M${mid - half(MAZE.plate) + i * c} ${plateY}v${-MAZE.wallHeight * k * 0.9}`).join("")} />
          <circle className={styles.ball} cx={mid + 2.5 * c} cy={plateY - MAZE.ballRadius * k} r={MAZE.ballRadius * k} />
        </g>
        <path className={styles.dashed} d={`M${mid - half(MAZE.frame)} ${plateY + 1.5}h${MAZE.frame * k}`} />
        <text className={styles.label} x={s.x} y={26}>{zh ? "剖面" : "Cut"}</text>
        <text className={styles.label} x={s.x + s.w + 10} y={plateY + 5}>±{MAZE.maxTiltDeg}°</text>
      </Zone>

      <Zone id="ir-gate" active={active}>
        {MAZE_TRAPS.map((ref) => {
          const [x, y] = at(ref);
          return <path key={ref} className={styles.sensor} d={star(x, y, 6.4)} />;
        })}
        <g transform={`rotate(-9 ${mid} ${plateY})`}>
          {[2.5, 5.5, 8.5, 11.5].map((i) => (
            <rect key={i} className={styles.sensor} x={mid - half(MAZE.plate) + i * c - 5} y={plateY + 4} width={10} height={6} />
          ))}
        </g>
        <text className={styles.label} x={mid} y={s.base - 12} textAnchor="middle">{zh ? "红外 × 10 → Mega" : "10 × IR → Mega"}</text>
      </Zone>

      {/* Outer servo: middle of the top side. Inner servo: middle of the right side. */}
      <Zone id="wristband-a" active={active}>
        <rect className={styles.servo} x={cx - 13} y={cy - half(MAZE.frame) - 9} width={26} height={12} rx={2} />
        <HandStrap x={316} y={196} dotted={false} />
        <text className={styles.label} x={374} y={282} textAnchor="middle">{zh ? "D2–D5 → 外框 D12" : "D2–D5 → outer D12"}</text>
      </Zone>
      <Zone id="wristband-b" active={active}>
        <rect className={styles.servo} x={cx + half(MAZE.plate) + 0.5} y={cy - 13} width={12} height={26} rx={2} />
        <HandStrap x={464} y={196} dotted />
        <text className={styles.label} x={522} y={282} textAnchor="middle">{zh ? "D6–A1 → 内盘 D11" : "D6–A1 → inner D11"}</text>
      </Zone>
    </>
  );
}

/** Two players' palm straps meeting. Each strap has a contact pad; each index finger wears a sleeve that buzzes. */
function HandStrap({ x, y, dotted }: { x: number; y: number; dotted: boolean }) {
  const strap = (sx: number, flip: 1 | -1) => (
    <g transform={`translate(${sx} ${y}) scale(${flip} 1)`}>
      <path className={styles.body} d="M0 12c0 -9 7 -12 16 -12h12c9 0 14 4 14 12v26c0 9 -5 13 -14 13H16C7 51 0 47 0 38z" />
      <path className={styles.dashed} d="M9 14c0 -4 3 -6 8 -6h9c5 0 8 2 8 6v22c0 5 -3 7 -8 7h-9c-5 0 -8 -2 -8 -7z" />
      <rect className={styles.pad} x={42} y={14} width={10} height={23} rx={2} />
      {dotted && <circle className={styles.dot} cx={21} cy={25} r={3} />}
      <path className={styles.sleeve} d="M12 0c-2 -9 0 -15 4 -19h11c3 4 3 11 1 19" />
    </g>
  );
  return (
    <>
      {strap(x + 2, 1)}
      {strap(x + 114, -1)}
    </>
  );
}

/* ---------- On The Beat: a StickC Plus and a StickS3 on two wrists ---------- */

function Band({ spec, x, y, k }: { spec: StickSpec; x: number; y: number; k: number }) {
  // Worn with the long side along the arm, so the device is drawn turned a quarter.
  const { w, h, r } = spec.body;
  const W = h * k;
  const H = w * k;
  const sx = x + (spec.screen.y - spec.screen.h / 2) * k;
  const sy = y + (w / 2 - spec.screen.w / 2) * k;
  return (
    <>
      <path className={styles.strap} d={`M${x + W * STRAP.from} ${y}v-46h${W * (STRAP.to - STRAP.from)}v46M${x + W * STRAP.from} ${y + H}v46h${W * (STRAP.to - STRAP.from)}v-46`} />
      <rect className={styles.key} x={x + (spec.sideKey.y - spec.sideKey.h / 2) * k} y={y - 4} width={spec.sideKey.h * k} height={6} rx={1.5} />
      <rect className={styles.body} x={x} y={y} width={W} height={H} rx={r * k} />
      <rect className={styles.glass} x={sx} y={sy} width={spec.screen.h * k} height={spec.screen.w * k} rx={2.5} />
      <text className={styles.lcdWord} x={sx + (spec.screen.h * k) / 2} y={sy + 17} textAnchor="middle">MEET</text>
      <text className={styles.lcdNumber} x={sx + (spec.screen.h * k) / 2} y={sy + spec.screen.w * k - 9} textAnchor="middle">45</text>
      <rect
        className={styles.key}
        x={x + (spec.faceKey.y - spec.faceKey.h / 2) * k}
        y={y + (spec.faceKey.x - spec.faceKey.w / 2) * k}
        width={spec.faceKey.h * k}
        height={spec.faceKey.w * k}
        rx={spec.faceKey.r * k}
      />
      <text className={styles.label} x={x + W / 2} y={y + H + 66} textAnchor="middle">{spec.name}</text>
    </>
  );
}

function OnTheBeatDrawing({ active, locale }: { active: HardwareZoneId | null; locale: Locale }) {
  const zh = locale === "zh";
  const k = 4.1;
  const y = 96;
  return (
    <>
      <Zone id="rssi-ring" active={active}>
        {[0, 1, 2].map((i) => (
          <path key={i} className={styles.link} d={`M${250 + i * 13} ${126 - i * 9}q${14 + i * 4} ${19 + i * 9} 0 ${38 + i * 18}M${390 - i * 13} ${126 - i * 9}q${-14 - i * 4} ${19 + i * 9} 0 ${38 + i * 18}`} />
        ))}
        <text className={styles.label} x={320} y={78} textAnchor="middle">ESP-NOW</text>
        <text className={styles.label} x={320} y={214} textAnchor="middle">{zh ? "相碰 ≥ −45 dBm" : "knock ≥ −45 dBm"}</text>
        <text className={styles.label} x={320} y={232} textAnchor="middle">{zh ? "认出区域 ≥ −56 dBm" : "area ≥ −56 dBm"}</text>
      </Zone>
      <Zone id="band-a" active={active}>
        <Band spec={STICK_C_PLUS} x={32} y={y} k={k} />
      </Zone>
      <Zone id="band-b" active={active}>
        <Band spec={STICK_S3} x={608 - 48 * k} y={y} k={k} />
      </Zone>
    </>
  );
}

export function HardwareDrawing({
  slug,
  activeZoneId = null,
  faultState = "nominal",
  locale,
  testId = "hardware-twin-svg",
}: {
  slug: ReplayTrackSlug;
  /** Leave out to draw the hardware with nothing lit. */
  activeZoneId?: HardwareZoneId | null;
  faultState?: "nominal" | "fault" | "recovered";
  locale: Locale;
  testId?: string;
}) {
  const Drawing = slug === "walkie" ? WalkieDrawing : slug === "maze" ? MazeDrawing : OnTheBeatDrawing;
  return (
    <svg
      viewBox="0 0 640 300"
      className={styles.drawing}
      data-testid={testId}
      data-fault={faultState}
      aria-hidden="true"
    >
      <Drawing active={activeZoneId} locale={locale} />
    </svg>
  );
}
