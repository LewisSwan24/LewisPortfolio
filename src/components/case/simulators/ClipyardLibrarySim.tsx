"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { addCrop, addCut, clipStatus, type Clip, type ClipStatus, type Crop } from "@/lib/cases/clipyard-library";
import { ClipyardScene, cropBox } from "./ClipyardScene";
import type { SimulatorProps } from "./types";
import styles from "./clipyard-library-sim.module.css";

type Mode = "before" | "after";
type Place = "app" | "both";
type Text = { en: string; zh: string };
/** The short move drawn over the big picture after an action. */
type Move = { kind: "crop"; crop: Crop } | { kind: "cut"; cut: number } | { kind: "archive" | "restore" } | { kind: "app" | "both"; clip: Clip };

const NAMES: Record<string, Text> = {
  pasta: { en: "Lemon pasta, close-up", zh: "柠檬意面特写" },
  market: { en: "Morning market walk", zh: "早市逛一圈" },
  intro: { en: "Opening titles", zh: "片头动画" },
  roof: { en: "Rooftop at sunset", zh: "天台日落" },
  oven: { en: "Bread in the oven", zh: "烤箱里的面包" },
  host: { en: "Host interview", zh: "主持人采访" },
};

const START: readonly Clip[] = [
  { id: "pasta", latest: 3, crops: { 2: ["9:16"] }, openComments: 0, archived: false, fileMissing: false },
  { id: "market", latest: 2, crops: {}, openComments: 1, archived: false, fileMissing: false },
  { id: "intro", latest: 1, crops: {}, openComments: 0, archived: false, fileMissing: true },
  { id: "roof", latest: 1, crops: { 1: ["1:1"] }, openComments: 0, archived: false, fileMissing: false },
  { id: "oven", latest: 1, crops: {}, openComments: 0, archived: true, fileMissing: false },
  { id: "host", latest: 2, crops: {}, openComments: 0, archived: false, fileMissing: false },
];

const STATUS: Record<ClipStatus, Text> = {
  usable: { en: "Usable", zh: "可用" },
  review: { en: "In review: 1 open comment", zh: "审阅中：还有 1 条批注" },
  obsolete: { en: "Obsolete", zh: "已过时" },
  archived: { en: "Unusable: archived", zh: "不可用：已归档" },
  missing: { en: "Unusable: file missing", zh: "不可用：文件丢失" },
};

const COPY = {
  en: {
    mode: "How a clip can be removed",
    before: "My first rule",
    after: "After the tests",
    list: "Clips",
    playing: "Pause the clips",
    paused: "Play the clips",
    people: "Five people tested it. Three of them went looking for Delete.",
    empty: "No clips left. Press Reset to bring them back.",
    versions: "Versions and crops",
    current: "latest cut",
    newCut: "Upload a new cut",
    vertical: "Add a 9:16 crop",
    square: "Add a 1:1 crop",
    archive: "Archive",
    restore: "Restore",
    remove: "Delete…",
    where: "Where should this be deleted from?",
    app: "Only from the app. The files stay in Google Drive.",
    both: "From the app and Google Drive. This can't be undone.",
    confirm: "Delete",
    cancel: "Cancel",
    byTeammate: "A teammate built Delete after the usability tests.",
    kept: "Deleted from the app, still in Google Drive:",
    toBefore: "My first rule: Archive and nothing else. Pick a clip and try to delete it.",
    toAfter: "Delete is here now, next to Archive. Nothing is chosen for you.",
    cut: (name: string, n: number) => `${name} is now at v${n}. The older cuts and their crops are obsolete.`,
    crop: (n: number, crop: Crop) => `Added “v${n}, ${crop}”. The card still says v${n}, because a crop isn't a new cut.`,
    refused: (n: number, crop: Crop) => `Refused: v${n} already has a ${crop} crop.`,
    archived: (name: string) => `${name} is archived. Its files are in Google Drive's trash and can be restored for 30 days.`,
    restored: (name: string, status: string) => `${name} is back. The status was worked out again: ${status}.`,
    asked: "Pick one of the two. The Delete button waits until you do.",
    goneApp: (name: string) => `${name} left the app. Its files are still in Google Drive.`,
    goneBoth: (name: string) => `${name} is gone from the app and from Google Drive.`,
  },
  zh: {
    mode: "素材怎么移除",
    before: "我起初的规则",
    after: "测试后",
    list: "素材",
    playing: "暂停画面",
    paused: "播放画面",
    people: "5 个人参加测试，有 3 个人在找「删除」。",
    empty: "素材都删完了，按「重置」就能找回来。",
    versions: "版本和裁切",
    current: "最新一版",
    newCut: "上传新的一版",
    vertical: "加一个 9:16 裁切",
    square: "加一个 1:1 裁切",
    archive: "归档",
    restore: "恢复",
    remove: "删除…",
    where: "从哪里删？",
    app: "只从应用里删，文件留在 Google Drive。",
    both: "连 Google Drive 里的文件一起删，无法撤回。",
    confirm: "删除",
    cancel: "取消",
    byTeammate: "可用性测试以后，组员加上了删除。",
    kept: "已从应用里删掉，文件还在 Google Drive：",
    toBefore: "我起初定的规则：只能归档。选一条素材，试着删掉。",
    toAfter: "删除有了，就在归档旁边。两个选项都没有替你选好。",
    cut: (name: string, n: number) => `「${name}」到了 v${n}，旧的剪辑和裁切都已过时。`,
    crop: (n: number, crop: Crop) => `加上了「v${n}, ${crop}」。卡片上还是 v${n}，因为裁切不算新的一版。`,
    refused: (n: number, crop: Crop) => `没有加上：v${n} 已经有一个 ${crop} 裁切。`,
    archived: (name: string) => `「${name}」已归档，文件在 Google Drive 回收站，30 天内可以恢复。`,
    restored: (name: string, status: string) => `「${name}」回来了，状态重新算过：${status}。`,
    asked: "两个里面选一个，选好以后才能按删除。",
    goneApp: (name: string) => `「${name}」已从应用里删掉，文件还在 Google Drive。`,
    goneBoth: (name: string) => `「${name}」已从应用和 Google Drive 里删掉。`,
  },
} as const;

export function ClipyardLibrarySim({ locale, onStatusChange }: SimulatorProps) {
  const copy = COPY[locale];
  const [mode, setMode] = useState<Mode>("before");
  const [clips, setClips] = useState<readonly Clip[]>(START);
  const [selectedId, setSelectedId] = useState("pasta");
  const [kept, setKept] = useState<readonly string[]>([]);
  const [asking, setAsking] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [playing, setPlaying] = useState(true);
  const [move, setMove] = useState<{ key: number; value: Move } | null>(null);
  // The clips rest while the demo is off the screen.
  const [onScreen, setOnScreen] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  const heading = useRef<HTMLHeadingElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);

  const selected = clips.find((clip) => clip.id === selectedId) ?? clips[0];
  const say = (message: string) => onStatusChange?.(message);
  const nameOf = (id: string) => NAMES[id][locale];

  const show = (value: Move) => setMove((last) => ({ key: (last?.key ?? 0) + 1, value }));

  const stopAsking = () => {
    setAsking(false);
    setPlace(null);
  };
  const update = (next: Clip) => setClips(clips.map((clip) => (clip.id === next.id ? next : clip)));

  const changeMode = (next: Mode) => {
    setMode(next);
    stopAsking();
    say(next === "before" ? copy.toBefore : copy.toAfter);
  };

  const crop = (kind: Crop) => {
    const next = addCrop(selected, kind);
    if (next) {
      update(next);
      show({ kind: "crop", crop: kind });
    }
    say(next ? copy.crop(selected.latest, kind) : copy.refused(selected.latest, kind));
  };

  const newCut = () => {
    const next = addCut(selected);
    update(next);
    show({ kind: "cut", cut: next.latest });
    say(copy.cut(nameOf(next.id), next.latest));
  };

  const toggleArchive = () => {
    const next = { ...selected, archived: !selected.archived };
    update(next);
    show({ kind: next.archived ? "archive" : "restore" });
    stopAsking();
    say(next.archived ? copy.archived(nameOf(next.id)) : copy.restored(nameOf(next.id), STATUS[clipStatus(next)][locale]));
  };

  const remove = () => {
    const { id } = selected;
    const rest = clips.filter((clip) => clip.id !== id);
    setClips(rest);
    setSelectedId(rest[0]?.id ?? "");
    show({ kind: place === "app" ? "app" : "both", clip: selected });
    if (place === "app") setKept([...kept, id]);
    say(place === "app" ? copy.goneApp(nameOf(id)) : copy.goneBoth(nameOf(id)));
    stopAsking();
    heading.current?.focus();
  };

  const cuts = selected ? Array.from({ length: selected.latest }, (_, i) => selected.latest - i) : [];
  const blocked = selected ? selected.archived || selected.fileMissing : true;

  const running = playing && onScreen;
  const plays = (clip: Clip) => running && !clip.archived && !clip.fileMissing;

  // On the wall the clips take turns, and the one under the pointer always plays.
  // All of them at once kept a third of the main thread busy.
  const [turn, setTurn] = useState(0);
  const [pointed, setPointed] = useState<string | null>(null);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setTurn((last) => last + 1), 2400);
    return () => clearInterval(timer);
  }, [running]);
  const waiting = clips.filter((clip) => plays(clip) && clip.id !== selected?.id);
  const onStage = waiting.length ? waiting[turn % waiting.length].id : null;

  return (
    <div ref={root} className={styles.root} data-testid="clipyard-library">
      <fieldset className={styles.mode}>
        <legend>{copy.mode}</legend>
        <div className="sim-segmented">
          {(["before", "after"] as const).map((value) => (
            <button key={value} type="button" className="sim-seg-btn" aria-pressed={mode === value} onClick={() => changeMode(value)}>
              {copy[value]}
            </button>
          ))}
        </div>
        <div className={styles.testers} data-looking={mode === "before" && running}>
          <Testers />
          <p>{copy.people}</p>
        </div>
      </fieldset>

      <div className={styles.columns}>
        <ul className={styles.list} aria-label={copy.list}>
          {clips.map((clip) => (
            <li key={clip.id}>
              <button
                type="button"
                className={styles.clip}
                data-status={clipStatus(clip)}
                aria-pressed={clip.id === selected?.id}
                onPointerEnter={() => setPointed(clip.id)}
                onPointerLeave={() => setPointed(null)}
                onClick={() => {
                  setSelectedId(clip.id);
                  setMove(null);
                  stopAsking();
                }}
              >
                <span className={styles.thumb}>
                  <ClipyardScene id={clip.id} cut={clip.latest} playing={plays(clip) && (clip.id === onStage || clip.id === pointed)} />
                  <span key={clip.latest} className={styles.version}>v{clip.latest}</span>
                </span>
                <span className={styles.name}>{nameOf(clip.id)}</span>
                <span className={styles.status}>{STATUS[clipStatus(clip)][locale]}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className={styles.detail}>
          <div className={styles.stage} data-status={selected ? clipStatus(selected) : "empty"}>
            {selected && (
              <div key={`${selected.id}-${selected.latest}-${selected.archived}`} className={styles.screen} data-move={move?.value.kind}>
                <ClipyardScene id={selected.id} cut={selected.latest} playing={plays(selected)} />
              </div>
            )}
            {selected?.archived && <ArchiveBox />}
            {move && <MoveLayer key={move.key} move={move.value} id={selected?.id} />}
            {selected && !blocked && (
              <span className={styles.progress} data-playing={running} aria-hidden="true">
                <span key={`${selected.id}-${selected.latest}`} />
              </span>
            )}
            {selected && !blocked && (
              <button type="button" className={styles.play} aria-label={playing ? copy.playing : copy.paused} onClick={() => setPlaying(!playing)}>
                <Icon name={playing ? "pause" : "play"} size={20} />
              </button>
            )}
          </div>
          <h4 ref={heading} tabIndex={-1} className={styles.heading}>
            {selected ? nameOf(selected.id) : copy.empty}
          </h4>
          {selected && (
            <>
              <p className={styles.state}>{STATUS[clipStatus(selected)][locale]}</p>
              <div className={styles.actions}>
                <button type="button" className={styles.button} disabled={blocked} onClick={newCut}>
                  {copy.newCut}
                </button>
                <button type="button" className={styles.button} disabled={blocked} onClick={() => crop("9:16")}>
                  {copy.vertical}
                </button>
                <button type="button" className={styles.button} disabled={blocked} onClick={() => crop("1:1")}>
                  {copy.square}
                </button>
                <button type="button" className={styles.button} onClick={toggleArchive}>
                  {selected.archived ? copy.restore : copy.archive}
                </button>
                {mode === "after" && (
                  <button
                    ref={removeButton}
                    type="button"
                    className={styles.button}
                    aria-expanded={asking}
                    onClick={() => {
                      if (asking) return stopAsking();
                      setAsking(true);
                      say(copy.asked);
                    }}
                  >
                    {copy.remove}
                  </button>
                )}
              </div>

              {asking && (
                <fieldset className={styles.ask}>
                  <legend>{copy.where}</legend>
                  {(["app", "both"] as const).map((value) => (
                    <label key={value}>
                      <input type="radio" name="clipyard-place" checked={place === value} onChange={() => setPlace(value)} />
                      <span>{copy[value]}</span>
                    </label>
                  ))}
                  <div className={styles.actions}>
                    <button type="button" className={styles.button} disabled={place === null} onClick={remove}>
                      {copy.confirm}
                    </button>
                    <button
                      type="button"
                      className={styles.button}
                      onClick={() => {
                        stopAsking();
                        removeButton.current?.focus();
                      }}
                    >
                      {copy.cancel}
                    </button>
                  </div>
                </fieldset>
              )}
              {mode === "after" && <p className={styles.note}>{copy.byTeammate}</p>}
              <ul className={styles.cuts} aria-label={copy.versions}>
                {cuts.map((n) => (
                  <li key={`${selected.id}-${n}`} data-old={n !== selected.latest}>
                    <span className={styles.cut}>
                      <span className={styles.wide}>
                        <ClipyardScene id={selected.id} cut={n} />
                      </span>
                      <span>
                        <strong>v{n}</strong> {n === selected.latest ? copy.current : STATUS.obsolete[locale]}
                      </span>
                    </span>
                    {(selected.crops[n] ?? []).map((kind) => (
                      <span key={kind} className={styles.crop}>
                        <span className={kind === "9:16" ? styles.tall : styles.square}>
                          <ClipyardScene id={selected.id} cut={n} frame={kind} />
                        </span>
                        <span>
                          v{n}, {kind}
                        </span>
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </>
          )}
          {kept.length > 0 && (
            <div className={styles.kept}>
              <p className={styles.note}>
                {copy.kept} {kept.map(nameOf).join(locale === "zh" ? "、" : ", ")}
              </p>
              <div className={styles.shelf}>
                {kept.map((id) => (
                  <span key={id} className={styles.wide}>
                    <ClipyardScene id={id} cut={1} />
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** What an action looks like, drawn once over the big picture and then gone. */
function MoveLayer({ move, id }: { move: Move; id: string | undefined }) {
  if (move.kind === "crop" && id) {
    const { x, width } = cropBox(id, move.crop);
    const frame = { "--x": `${(x / 160) * 100}%`, "--w": `${(width / 160) * 100}%` } as CSSProperties;
    return (
      <span className={styles.frame} style={frame} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <b>{move.crop}</b>
      </span>
    );
  }
  if (move.kind === "cut") {
    return (
      <svg viewBox="0 0 80 68" className={styles.clapper} aria-hidden="true">
        <path d="M4 27h72v35a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#2b2f36" />
        <path d="M4 27h72v4H4z" fill="#1c1c1f" />
        <path d="M10 47h60M32 34v13M52 34v13" stroke="#868e96" strokeWidth="1" />
        <path d="M36 38h11M36 42h7M56 38h12M56 42h8M10 53h26M10 58h18" stroke="#dee2e6" strokeWidth="1.8" strokeLinecap="round" />
        <text x="20.5" y="44" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffd23f">
          v{move.cut}
        </text>
        <circle cx="62" cy="56" r="4" fill="#e5383b" />
        <path d="M4 17h72v10H4z" fill="#fff" />
        <path d="M4 17h9l-7 10H4zM24 17h11l-7 10H17zM46 17h11l-7 10H39zM68 17h8v3l-5 7H61z" fill="#1c1c1f" />
        <g className={styles.clap}>
          <path d="M4 6h72v10H4z" fill="#fff" />
          <path d="M4 6h2l7 10H4zM17 6h11l7 10H24zM39 6h11l7 10H46zM61 6h11l4 6v4h-8z" fill="#1c1c1f" />
        </g>
        <circle cx="8" cy="16.5" r="2.2" fill="#ced4da" stroke="#495057" strokeWidth=".8" />
        <path className={styles.spark} d="M78 14l4-5M79 18h6M77 10l1-7" stroke="#ffd23f" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (move.kind === "app") {
    return (
      <span className={styles.leaving} data-to="app" aria-hidden="true">
        <ClipyardScene id={move.clip.id} cut={move.clip.latest} />
      </span>
    );
  }
  if (move.kind === "both") {
    // Torn in two: this one can't be undone.
    return (["left", "right"] as const).map((half) => (
      <span key={half} className={styles.leaving} data-to="both" data-half={half} aria-hidden="true">
        <ClipyardScene id={move.clip.id} cut={move.clip.latest} />
      </span>
    ));
  }
  return null;
}

/** The box an archived clip waits in. */
function ArchiveBox() {
  return (
    <svg viewBox="0 0 160 90" className={styles.box} aria-hidden="true">
      <ellipse cx="80" cy="83" rx="58" ry="4" fill="#1c1c1f" opacity=".14" />
      <path d="M32 42h84v41H32z" fill="#cf9560" />
      <path d="M116 42h14v36l-14 5z" fill="#a8703f" />
      <path d="M32 42h84v5H32zM116 42h14v4.5l-14 .5z" fill="#8a5a34" opacity=".45" />
      <path d="M69 42h10v14l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z" fill="#f3dcb8" />
      <path d="M84 60h26v17H84z" fill="#fff" />
      <path d="M87 64h13M87 67.5h9" stroke="#868e96" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M88 71v4M90 71v4M92.5 71v4M94 71v4M96.5 71v4M98.5 71v4M100 71v4M103 71v4M105 71v4" stroke="#1c1c1f" strokeWidth=".9" />
      <path d="M41 78v-9M38 72l3-3 3 3M51 78v-9M48 72l3-3 3 3" fill="none" stroke="#8a5a34" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <g className={styles.lid}>
        <path d="M27 31h91v12H27z" fill="#e0ab78" />
        <path d="M118 31h16v9l-16 3z" fill="#bd8350" />
        <path d="M27 31l8-5h99v5z" fill="#edc293" />
        <path d="M69 31h10v12H69zM69 31l5-5h10l-5 5z" fill="#fbeace" />
      </g>
      <g className={styles.dust} fill="#d9c3a5">
        <circle cx="24" cy="80" r="3" />
        <circle cx="17" cy="82" r="2" />
        <circle cx="138" cy="79" r="3" />
        <circle cx="146" cy="82" r="2" />
      </g>
    </svg>
  );
}

/** The five people of the usability test; the three on the left looked for Delete. */
function Testers() {
  const people = [
    ["#ffd23f", "#4a2618", "#f3b991"],
    ["#ff8fa3", "#4a5578", "#8d5a3b"],
    ["#7bdff2", "#8a4b2a", "#f8d0b0"],
    ["#b8f2c9", "#4a2618", "#c98a5e"],
    ["#d9dcff", "#4a5578", "#f3b991"],
  ] as const;
  return (
    <svg viewBox="0 0 200 40" className={styles.faces} aria-hidden="true">
      {people.map(([shirt, hair, skin], i) => (
        <g key={shirt} transform={`translate(${i * 40} 0)`}>
          <g className={i < 3 ? styles.looking : undefined}>
            <path d="M6 40c0-10 6-12 14-12s14 2 14 12z" fill={shirt} />
            <circle cx="20" cy="18" r="11" fill={skin} />
            <path d="M9 17C7 1 33 1 31 17c-6-1-8-5-9-6-4 4-9 4-13 6z" fill={hair} />
            <g className={styles.eyes}>
              <circle cx="16" cy="20" r="1.8" fill="#1c1c1f" />
              <circle cx="24" cy="20" r="1.8" fill="#1c1c1f" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}
