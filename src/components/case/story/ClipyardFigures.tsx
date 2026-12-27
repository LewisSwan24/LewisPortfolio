import type { ReactNode } from "react";
import type { StoryLocale } from "@/data/cases/story/types";
import { ClipyardPerson, PEOPLE } from "@/components/case/simulators/ClipyardPerson";
import { cropBox } from "@/components/case/simulators/ClipyardScene";
import { PlayOnScreen } from "./PlayOnScreen";
import styles from "./clipyard-figures.module.css";

/** Pictures for the Clipyard story. The clips are the ones from the demo, drawn once and used again. */

const COPY = {
  en: {
    problem: { alt: "A person at a laptop looks from one copy of a video to the next: final, final-2 and final-NEW. A pile of folders is on one side, a phone full of messages on the other.", notes: ["Three copies of one clip. Which is the latest?"] },
    archive: { alt: "On the left a clip goes into a box and comes out again. On the right a clip goes through a shredder.", notes: ["Archive: 30 days to take it back", "Delete from both: gone for good"] },
    crops: { alt: "The third cut of a video, with a vertical and a square crop cut out of it. All three are labelled v3. Older cuts lie behind it in grey.", notes: ["Three files, one number"] },
    status: { alt: "Clips ride through a scanner on a belt. They come out labelled usable, in review, obsolete or unusable.", notes: ["Checked again each time a clip is read"], tags: ["Usable", "In review", "Obsolete", "Unusable"] },
    routes: { alt: "Two roads from a browser to Google Drive. On the upper one a parcel passes through the app. On the lower one it goes straight there and the app only looks at it.", notes: ["Above: the app passes the file on", "Below: straight to Drive, and the app checks it"] },
    criteria: { alt: "A strip of film with 15 frames. 13 are filled and ticked, 2 are half filled.", notes: ["15 criteria: 13 met, 2 in part"] },
  },
  zh: {
    problem: { alt: "一个人坐在笔记本电脑前，在同一条视频的三份拷贝之间来回看：final、final-2、final-NEW。一边堆着文件夹，另一边的手机里全是消息。", notes: ["同一条素材有三份，哪份是最新的？"] },
    archive: { alt: "左边，素材装进纸箱又拿了出来；右边，素材进了碎纸机。", notes: ["归档：30 天内拿得回来", "连 Drive 一起删：找不回来"] },
    crops: { alt: "第三版剪辑，旁边是从里面裁出来的竖屏和方形，三个都标着 v3。更早的剪辑压在后面，是灰色的。", notes: ["三个文件，一个编号"] },
    status: { alt: "素材在传送带上经过扫描门，出来时贴上了可用、审阅中、已过时或不可用。", notes: ["每次打开素材，都重新查一遍"], tags: ["可用", "审阅中", "已过时", "不可用"] },
    routes: { alt: "从浏览器到 Google Drive 有两条路。上面一条，包裹先经过应用；下面一条直接送到，应用只看一眼。", notes: ["上面：由应用转交", "下面：直接传给 Drive，应用来核对"] },
    criteria: { alt: "一条 15 格的胶片，13 格填满并打了勾，2 格填了一半。", notes: ["15 项标准：13 项达成，2 项部分达成"] },
  },
} as const;

type Name = keyof (typeof COPY)["en"];
const s = styles;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const RIDERS = ["pasta", "host", "roof", "oven"] as const;

/**
 * The clips as one still picture, two in a row, with grey copies of three of them below.
 * Drawn as SVG they were painted again on every frame of a figure.
 */
export const CLIP_SHEET = "/projects/clipyard/06-clips.webp";
const TILE = { pasta: 0, host: 1, roof: 2, oven: 3 } as const;
const GREY_TILE = { pasta: 4, roof: 5, oven: 6 } as const;

/** Part of a clip, measured in its own 160 by 90 picture. A hair is left out so the next tile can't show. */
function Clip({ tile, x = 0, part = 160, width, height }: { tile: number; x?: number; part?: number; width: number; height: number }) {
  return (
    <svg width={width} height={height} viewBox={`${(tile % 2) * 160 + x + 0.4} ${Math.floor(tile / 2) * 90 + 0.4} ${part - 0.8} 89.2`} preserveAspectRatio="none">
      <image href={CLIP_SHEET} width="320" height="360" />
    </svg>
  );
}

function Card({ id, width, grey }: { id: keyof typeof TILE; width: number; grey?: boolean }) {
  const height = (width * 9) / 16;
  return (
    <>
      <rect x="-3" y="-3" width={width + 6} height={height + 6} rx="4" fill="#fff" />
      <Clip tile={grey && id !== "host" ? GREY_TILE[id] : TILE[id]} width={width} height={height} />
    </>
  );
}

function Label({ x, y, children, fill = "#fff", ink = "#1c1c1f", width }: { x: number; y: number; children: string; fill?: string; ink?: string; width: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-width / 2} y="-9" width={width} height="18" rx="5" fill={fill} />
      <text y="4.2" textAnchor="middle" fontSize="12" fontWeight="600" fill={ink}>
        {children}
      </text>
    </g>
  );
}

function Problem() {
  return (
    <>
      <clipPath id="fig-phone">
        <path d="M245 106h42v46h-42z" />
      </clipPath>
      <path d="M0 0h320v180H0z" fill="#bfe3ff" />
      <path d="M0 0h320v12H0z" fill="#a6d5f7" />
      <path d="M22 0v40M107 0v40M213 0v40M298 0v40" stroke="#a6d5f7" strokeWidth="1.5" />
      {/* A shelf of tapes */}
      <path d="M8 104h84v4H8zM238 88h70v3h-70z" fill="#8a5a34" />
      <path d="M246 82h22v6h-22z" fill="#e5383b" />
      <path d="M249 77h20v5h-20z" fill="#4f7fd1" />
      <path d="M278 76h16v12h-16z" fill="#fff" />
      <circle cx="286" cy="82" r="4" fill="#ffd23f" />
      {/* Three copies of one clip */}
      {[[24, "final", 46], [122, "final-2", 58], [220, "final-NEW", 72]].map(([x, name, width], i) => (
        <g key={name} transform={`translate(${x} 14)`}>
          <g className={`${s.sway} ${[s.a, s.b, s.c][i]}`}>
            <path d="M38 -14v12" stroke="#5b7f9c" strokeWidth="1" />
            <path d="M34 -5h8v5h-8z" fill="#e5383b" />
            <Card id="pasta" width={76} />
            <Label x={38} y={47} width={Number(width)}>
              {String(name)}
            </Label>
          </g>
        </g>
      ))}
      {/* Folders */}
      <g>
        <path d="M14 94h22l4 5h38v0H14z" fill="#d99a1f" />
        <path d="M14 82h20l4 4h36v18H14z" fill="#e0a526" />
        <path d="M20 78h40v20H20z" fill="#fff" />
        <path d="M24 83h22M24 87h28" stroke="#adb5bd" strokeWidth="1.5" />
        <path d="M12 88h66l-4 16H14z" fill="#ffd23f" />
      </g>
      <path d="M0 150h320v30H0z" fill="#a8703f" />
      <path d="M0 150h320v3H0z" fill="#c98d5b" />
      <path d="M30 162h60M130 170h80M232 161h54" stroke="#935f33" strokeWidth="1.5" strokeLinecap="round" />
      {/* Papers and a mug */}
      <path d="M18 142l44-6 3 12-46 4z" fill="#fff" />
      <path d="M24 144l30-4M25 148l24-2.5" stroke="#adb5bd" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M78 134h14v17H78z" fill="#ff6b6b" />
      <path d="M92 138q7 0 6 5t-6 5" fill="none" stroke="#ff6b6b" strokeWidth="2.5" />
      <path className={s.steam} d="M85 130c-4-4 4-6 0-11" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      {/* The person */}
      <g transform="translate(124 74) scale(1.8)">
        <g className={s.wonder}>
          <ClipyardPerson {...PEOPLE[2]} eyesClass={s.eyes} />
        </g>
      </g>
      {/* The laptop, from behind */}
      <path d="M120 122h80a4 4 0 0 1 4 4v26h-88v-26a4 4 0 0 1 4-4z" fill="#ced4da" />
      <path d="M108 150h104l4 5H104z" fill="#868e96" />
      <path d="M150 131h20v13h-20z" fill="#fff" />
      <path d="M150 127.5h20v3h-20z" fill="#1c1c1f" />
      <path d="m157 134 7 3.5-7 3.5z" fill="#e5383b" />
      <path d="M182 127h16v12h-16z" fill="#ffd23f" />
      <path d="M185 131h10M185 135h6" stroke="#b98a00" strokeWidth="1.2" strokeLinecap="round" />
      {[[108, 96, s.a], [204, 88, s.b], [214, 108, s.c]].map(([x, y, delay]) => (
        <text key={String(x)} x={x} y={y} className={`${s.ask} ${delay}`} fontSize="20" fontWeight="700" fill="#0b4a86" textAnchor="middle">
          ?
        </text>
      ))}
      {/* The phone and its messages */}
      <path d="M246 100h40a5 5 0 0 1 5 5v47h-50v-47a5 5 0 0 1 5-5z" fill="#1c1c1f" />
      <path d="M245 106h42v46h-42z" fill="#eef3ff" />
      <g clipPath="url(#fig-phone)">
        <g className={s.chat}>
          <rect x="248" y="110" width="24" height="8" rx="4" fill="#fff" />
          <rect x="258" y="121" width="26" height="8" rx="4" fill="#5b8def" />
          <rect x="248" y="132" width="30" height="8" rx="4" fill="#fff" />
          <rect x="264" y="143" width="20" height="8" rx="4" fill="#5b8def" />
          <rect x="248" y="154" width="24" height="8" rx="4" fill="#fff" />
          <rect x="258" y="165" width="26" height="8" rx="4" fill="#5b8def" />
        </g>
      </g>
      <path d="M238 152h56v3h-56z" fill="#8a5a34" />
      <path d="M241 155h50v25h-50z" fill="#a8703f" />
      <circle cx="289" cy="101" r="8" fill="#e5383b" />
      <path d="M289 97.5v4M289 104.5h.1" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function Archive() {
  return (
    <>
      <clipPath id="fig-above-slot">
        <path d="M160 0h160v71H160z" />
      </clipPath>
      <clipPath id="fig-strips">
        {range(9).map((i) => (
          <rect key={i} x={207 + i * 7.6} y="104" width="5.4" height="48" />
        ))}
      </clipPath>
      <path d="M0 0h160v180H0z" fill="#d3f2dc" />
      <path d="M160 0h160v180H160z" fill="#ffd9d4" />
      <path d="M0 150h160v30H0z" fill="#a5dcb6" />
      <path d="M160 150h160v30H160z" fill="#f2b3ab" />
      {/* A calendar of 30 days */}
      <g transform="translate(112 16)">
        <rect width="38" height="40" rx="4" fill="#fff" />
        <path d="M0 11V4a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v7z" fill="#2f9e44" />
        <path d="M10-3v7M28-3v7" stroke="#1c1c1f" strokeWidth="2" strokeLinecap="round" />
        <text x="19" y="32" textAnchor="middle" fontSize="18" fontWeight="700" fill="#1c1c1f">
          30
        </text>
        <path className={s.page} d="M1 12h36v24a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" fill="#f1f3f5" />
      </g>
      {/* Into the box and out again */}
      <ellipse cx="72" cy="158" rx="58" ry="5" fill="#1c1c1f" opacity=".14" />
      <path d="M24 104h84l14-9H38z" fill="#7a4b28" />
      <g className={s.boxed}>
        <g transform="translate(36 56)">
          <Card id="roof" width={62} />
        </g>
      </g>
      <path d="M24 104h84v52H24z" fill="#cf9560" />
      <path d="M108 104l14-9v50l-14 11z" fill="#a8703f" />
      <path d="M24 104h84v5H24z" fill="#8a5a34" opacity=".45" />
      <path d="M61 104h10v16l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z" fill="#f3dcb8" />
      <path d="M76 126h26v20H76z" fill="#fff" />
      <path d="M80 131h13M80 135h9" stroke="#868e96" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M81 139v4M83.5 139v4M86 139v4M88 139v4M91 139v4M93 139v4M96 139v4" stroke="#1c1c1f" strokeWidth="1" />
      <path d="M34 149v-11M31 141l3-3 3 3M45 149v-11M42 141l3-3 3 3" fill="none" stroke="#8a5a34" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <g className={s.lid}>
        <path d="M19 92h93v13H19z" fill="#e0ab78" />
        <path d="M112 92l14-6v10l-14 9z" fill="#bd8350" />
        <path d="M19 92l14-6h93l-14 6z" fill="#edc293" />
        <path d="M61 92h10v13H61zM61 92l14-6h10l-14 6z" fill="#fbeace" />
      </g>
      <path className={s.back} d="M22 80C8 62 12 38 28 28M21 27l8 .5-2 8" fill="none" stroke="#2f9e44" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* The shredder */}
      <ellipse cx="240" cy="160" rx="52" ry="5" fill="#1c1c1f" opacity=".14" />
      <path d="M198 100h84l-5 58h-74z" fill="#fff" opacity=".75" />
      <g clipPath="url(#fig-strips)">
        <g className={s.fed}>
          <g transform="translate(209 33)">
            <Card id="pasta" width={62} />
          </g>
        </g>
      </g>
      <g strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M209 153q8-7 14 0M236 154q-7-8 5-9M262 153q6-9 10-3" stroke="#8fe3f3" />
        <path d="M216 154q6-10 12-2M246 153q8-9 13 0" stroke="#f7b733" />
        <path d="M226 153q9-4 14 1M254 155q2-9 10-8" stroke="#fff" />
        <path d="M212 148q6 3 9-2M240 148q8 4 12-2" stroke="#e5383b" />
      </g>
      <path d="M198 100h84l-5 58h-74z" fill="none" stroke="#c98d86" strokeWidth="1.5" />
      <g clipPath="url(#fig-above-slot)">
        <g className={s.fed}>
          <g transform="translate(209 33)">
            <Card id="pasta" width={62} />
          </g>
        </g>
      </g>
      <g className={s.shake}>
        <path d="M194 71h92a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6h-92a6 6 0 0 1-6-6V77a6 6 0 0 1 6-6z" fill="#4a5059" />
        <path d="M188 92h104v7a6 6 0 0 1-6 6h-92a6 6 0 0 1-6-6z" fill="#3b4048" />
        <path d="M202 71h76v3.5h-76z" fill="#1c1c1f" />
        <circle className={s.lamp} cx="280" cy="83" r="3.2" fill="#ff3b3b" />
        <path d="M198 82h22M198 86.5h14" stroke="#868e96" strokeWidth="2" strokeLinecap="round" />
      </g>
    </>
  );
}

function CropOf({ frame, x, y, height }: { frame: "9:16" | "1:1"; x: number; y: number; height: number }) {
  const box = cropBox("pasta", frame);
  const width = (box.width / 90) * height;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-3" y="-3" width={width + 6} height={height + 6} rx="4" fill="#fff" />
      <Clip tile={TILE.pasta} x={box.x} part={box.width} width={width} height={height} />
    </g>
  );
}

function Crops() {
  const tall = cropBox("pasta", "9:16");
  return (
    <>
      <path d="M0 0h320v180H0z" fill="#e3dcff" />
      {/* A cutting mat */}
      <path d="M8 8h304v164H8z" fill="#cfc4fb" />
      <path d={`${range(14).map((i) => `M${30 + i * 20} 8v164`).join("")}${range(8).map((i) => `M8 ${28 + i * 19}h304`).join("")}`} stroke="#bdaff5" strokeWidth=".8" />
      <g transform="rotate(-9 100 130) translate(20 38)">
        <Card id="pasta" width={150} grey />
      </g>
      <g transform="rotate(-4.5 100 130) translate(20 38)">
        <Card id="pasta" width={150} grey />
      </g>
      <g transform="translate(22 40)">
        <Card id="pasta" width={150} />
        <rect className={s.marquee} x={(tall.x / 160) * 150} y="1" width={(tall.width / 160) * 150} height="82" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="6 4" />
        <g transform={`translate(${((tall.x + tall.width) / 160) * 150} 84)`}>
          <g className={s.scissors}>
            <path d="M0 0-3.5-20M0 0 3.5-20" stroke="#868e96" strokeWidth="3" strokeLinecap="round" />
            <circle cx="-4.5" cy="6" r="4" fill="none" stroke="#e5383b" strokeWidth="3" />
            <circle cx="4.5" cy="6" r="4" fill="none" stroke="#e5383b" strokeWidth="3" />
            <circle r="1.5" fill="#1c1c1f" />
          </g>
        </g>
      </g>
      <g className={`${s.lift} ${s.a}`}>
        <CropOf frame="9:16" x={188} y={40} height={84.4} />
      </g>
      <g className={`${s.lift} ${s.b}`}>
        <CropOf frame="1:1" x={246} y={68} height={56} />
      </g>
      <Label x={97} y={146} width={34} fill="#ffd23f">
        v3
      </Label>
      <Label x={211.7} y={146} width={56} fill="#ffd23f">
        v3, 9:16
      </Label>
      <Label x={274} y={146} width={50} fill="#ffd23f">
        v3, 1:1
      </Label>
      <path d="M97 157v7h177v-7M211.7 157v7" fill="none" stroke="#5b3df5" strokeWidth="1.5" />
    </>
  );
}

const TAGS = [["#2b8a3e", "#fff"], ["#ffd23f", "#1c1c1f"], ["#5c6470", "#fff"], ["#c92a2a", "#fff"]] as const;
const STEP = 112;

function Status({ tags }: { tags: readonly string[] }) {
  // Two rounds of the same four clips, so the belt never runs empty.
  const ride = (done: boolean) =>
    range(8).map((i) => (
      <g key={i} transform={`translate(${i * STEP - 388} 66)`}>
        <Card id={RIDERS[i % 4]} width={84} grey={done && i % 4 > 1} />
        {done && (
          <Label x={42} y={-14} width={64} fill={TAGS[i % 4][0]} ink={TAGS[i % 4][1]}>
            {tags[i % 4]}
          </Label>
        )}
      </g>
    ));
  return (
    <>
      <clipPath id="fig-before-scan">
        <path d="M0 0h160v180H0z" />
      </clipPath>
      <clipPath id="fig-after-scan">
        <path d="M160 0h160v180H160z" />
      </clipPath>
      <path d="M0 0h320v180H0z" fill="#d2f1f4" />
      <path d="M0 26h320M0 52h320M0 78h320M0 104h320M40 0v26M120 0v26M200 0v26M280 0v26M80 26v26M160 26v26M240 26v26M40 52v26M120 52v26M200 52v26M280 52v26M80 78v26M240 78v26" stroke="#b9e3e8" strokeWidth="1.3" />
      <path d="M0 140h320v40H0z" fill="#9fd3da" />
      {/* The belt */}
      <path d="M24 134v34M100 134v34M220 134v34M296 134v34" stroke="#5c6470" strokeWidth="5" />
      <path d="M0 117h320v18H0z" fill="#343a40" />
      <path d="M0 117h320v3H0z" fill="#5c6470" />
      {range(11).map((i) => (
        <g key={i} transform={`translate(${i * 32} 127)`}>
          <circle r="5" fill="#868e96" />
          <g className={s.roll}>
            <circle r="5" fill="none" />
            <path d="M-3 0h6" stroke="#343a40" strokeWidth="1.5" />
          </g>
        </g>
      ))}
      <g clipPath="url(#fig-before-scan)">
        <g className={s.belt}>{ride(false)}</g>
      </g>
      <g clipPath="url(#fig-after-scan)">
        <g className={s.belt}>{ride(true)}</g>
      </g>
      {/* The scanner */}
      <path d="M146 40h28v96h-28z" fill="#5b8def" />
      <path d="M146 40h9v96h-9z" fill="#4577de" />
      <path d="M134 24h52a6 6 0 0 1 6 6v18h-64V30a6 6 0 0 1 6-6z" fill="#2c5fc9" />
      <path d="M137 30h46v12h-46z" fill="#12151a" />
      <path className={s.wave} d="M140 36h8l3-4 4 8 4-6 3 2h18" fill="none" stroke="#5cf2b8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle className={s.lamp} cx="160" cy="18" r="5" fill="#ffd23f" />
      <path d="M154 22h12v3h-12z" fill="#1c1c1f" />
      <path d="M161 52h6v78h-6z" fill="#cfe0ff" />
      <path className={s.beam} d="M157 56h14v5h-14z" fill="#ff5d5d" />
      <path d="M140 134h40v6h-40z" fill="#2c5fc9" />
    </>
  );
}

function Parcel({ id }: { id: "host" | "roof" }) {
  return (
    <g transform="translate(-17 -22)">
      <Card id={id} width={34} />
      <circle cx="7" cy="24" r="3" fill="#1c1c1f" />
      <circle cx="27" cy="24" r="3" fill="#1c1c1f" />
    </g>
  );
}

function Routes() {
  return (
    <>
      <path d="M0 0h320v180H0z" fill="#e2f5c8" />
      <path d="M0 26q40-18 90-4t110-6 120 6V0H0z" fill="#c4ebff" />
      <path className={s.drift} d="M92 14a5 5 0 0 1 9-2 4 4 0 0 1 7 3 3 3 0 0 1-1 5H92a3 3 0 0 1 0-6z" fill="#fff" />
      {/* The roads */}
      <path d="M56 66h208v14H56zM56 138h208v14H56z" fill="#8b95a1" />
      <path d="M60 73h200M60 145h200" stroke="#fff" strokeWidth="1.5" strokeDasharray="8 7" />
      <g fill="#7cc36b">
        <circle cx="84" cy="106" r="8" />
        <circle cx="236" cy="108" r="9" />
        <circle cx="246" cy="101" r="7" />
        <circle cx="94" cy="110" r="6" />
      </g>
      <path d="M84 110v10M238 112v9" stroke="#8a5a34" strokeWidth="3" strokeLinecap="round" />
      {/* The same app, checking what goes by below */}
      <g transform="translate(144 103) scale(.8)">
        <ClipyardPerson {...PEOPLE[1]} eyesClass={s.eyes} />
      </g>
      <g transform="translate(0 70)">
        <g className={s.upper}>
          <Parcel id="host" />
        </g>
      </g>
      <g transform="translate(0 142)">
        <g className={s.lower}>
          <Parcel id="roof" />
        </g>
      </g>
      {/* The app: a sorting office on the upper road */}
      <path d="M130 44h60v38h-60z" fill="#fff" />
      <path d="M124 44l36-20 36 20z" fill="#e5383b" />
      <path d="M150 58h20v24h-20z" fill="#5b8def" />
      <path d="M135 52h10v9h-10zM175 52h10v9h-10z" fill="#bfe3ff" />
      <path d="M152 33h16v9h-16z" fill="#fff" />
      <path d="M152 30.5h16v3h-16z" fill="#1c1c1f" />
      <path d="m158 35 5 2.5-5 2.5z" fill="#e5383b" />
      <g className={s.lens}>
        <path d="M181 121l8 8" stroke="#8a5a34" strokeWidth="4" strokeLinecap="round" />
        <circle cx="175" cy="115" r="9" fill="#e7f5ff" opacity=".85" />
        <circle cx="175" cy="115" r="9" fill="none" stroke="#1c1c1f" strokeWidth="2.5" />
        <path d="m171 115 3 3 5-6" fill="none" stroke="#2f9e44" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* The browser and the drive */}
      <path d="M10 46h50a5 5 0 0 1 5 5v104H5V51a5 5 0 0 1 5-5z" fill="#fff" />
      <path d="M10 46h50a5 5 0 0 1 5 5v8H5v-8a5 5 0 0 1 5-5z" fill="#4a5059" />
      <path d="M12 52.5h.1M18 52.5h.1M24 52.5h.1" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" />
      <path d="M12 88h46v34H12z" fill="none" stroke="#5b8def" strokeWidth="2" strokeDasharray="5 4" />
      <path className={s.hop} d="M35 116V96M27 103l8-8 8 8" fill="none" stroke="#5b8def" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M255 46h60v109h-60z" fill="#e0a526" />
      <path d="M255 46h60v5h-60z" fill="#ffd23f" />
      {[56, 90, 124].map((y) => (
        <g key={y}>
          <path d={`M260 ${y}h50v28h-50z`} fill="#ffd23f" />
          <path d={`M277 ${y + 9}h16v7h-16z`} fill="#fff" />
          <path d={`M279 ${y + 21}h12`} stroke="#8a6100" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      <path d="M267 40a9 9 0 0 1 14-9 11 11 0 0 1 19 4 7 7 0 0 1 2 11h-31a6 6 0 0 1-4-6z" fill="#fff" />
      <path d="M0 155h320v25H0z" fill="#a9d98c" />
    </>
  );
}

function Criteria() {
  return (
    <>
      <path d="M0 0h320v64H0z" fill="#2b2f36" />
      {range(32).map((i) => (
        <path key={i} d={`M${i * 10 + 2.5} 5h5v6h-5zM${i * 10 + 2.5} 53h5v6h-5z`} fill="#e9ecef" />
      ))}
      {range(15).map((i) => {
        const x = 5.5 + i * 20.7;
        const met = i < 13;
        return (
          <g key={i}>
            <path d={`M${x} 17h19v30h-19z`} fill="#e9ecef" />
            <path d={met ? `M${x} 17h19v30h-19z` : `M${x} 32h19v15h-19z`} fill={met ? ["#8ce99a", "#ffd23f", "#7bdff2", "#ff9fb0"][i % 4] : "#ced4da"} />
            <g className={s.tick} style={{ animationDelay: `${i * 90}ms` }}>
              <path d={met ? `m${x + 5} 32 3.5 4 6-8` : `M${x + 5.5} 32h8`} fill="none" stroke="#1c1c1f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        );
      })}
    </>
  );
}

function Figure({ name, locale, children, height = 180 }: { name: Name; locale: StoryLocale; children: ReactNode; height?: number }) {
  const { alt, notes } = COPY[locale][name];
  return (
    <PlayOnScreen className={s.figure}>
      <svg viewBox={`0 0 320 ${height}`} role="img" aria-label={alt} className={s.picture}>
        {children}
      </svg>
      <figcaption className={s.notes}>
        {notes.map((note) => (
          <span key={note}>{note}</span>
        ))}
      </figcaption>
    </PlayOnScreen>
  );
}

export function clipyardFigures(locale: StoryLocale) {
  return {
    problem: (
      <Figure name="problem" locale={locale}>
        <Problem />
      </Figure>
    ),
    decisions: {
      "decision-archive": (
        <Figure name="archive" locale={locale}>
          <Archive />
        </Figure>
      ),
      "decision-crops": (
        <Figure name="crops" locale={locale}>
          <Crops />
        </Figure>
      ),
      "decision-status": (
        <Figure name="status" locale={locale}>
          <Status tags={COPY[locale].status.tags} />
        </Figure>
      ),
    } as Readonly<Record<string, ReactNode>>,
    built: (
      <Figure name="routes" locale={locale}>
        <Routes />
      </Figure>
    ),
    outcome: (
      <Figure name="criteria" locale={locale} height={64}>
        <Criteria />
      </Figure>
    ),
  };
}
