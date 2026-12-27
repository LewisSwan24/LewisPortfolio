"use client";

import { useRef, useState } from "react";
import { addCrop, addCut, clipStatus, type Clip, type ClipStatus, type Crop } from "@/lib/cases/clipyard-library";
import type { SimulatorProps } from "./types";
import styles from "./clipyard-library-sim.module.css";

type Mode = "before" | "after";
type Place = "app" | "both";
type Text = { en: string; zh: string };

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
    empty: "No clips left. Press Reset to bring them back.",
    versions: "Versions and crops",
    current: "latest cut",
    cropOf: "crop",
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
    empty: "素材都删完了，按「重置」就能找回来。",
    versions: "版本和裁切",
    current: "最新一版",
    cropOf: "裁切",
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
  const heading = useRef<HTMLHeadingElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);

  const selected = clips.find((clip) => clip.id === selectedId) ?? clips[0];
  const say = (message: string) => onStatusChange?.(message);
  const nameOf = (id: string) => NAMES[id][locale];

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
    if (next) update(next);
    say(next ? copy.crop(selected.latest, kind) : copy.refused(selected.latest, kind));
  };

  const newCut = () => {
    const next = addCut(selected);
    update(next);
    say(copy.cut(nameOf(next.id), next.latest));
  };

  const toggleArchive = () => {
    const next = { ...selected, archived: !selected.archived };
    update(next);
    stopAsking();
    say(next.archived ? copy.archived(nameOf(next.id)) : copy.restored(nameOf(next.id), STATUS[clipStatus(next)][locale]));
  };

  const remove = () => {
    const { id } = selected;
    const rest = clips.filter((clip) => clip.id !== id);
    setClips(rest);
    setSelectedId(rest[0]?.id ?? "");
    if (place === "app") setKept([...kept, id]);
    say(place === "app" ? copy.goneApp(nameOf(id)) : copy.goneBoth(nameOf(id)));
    stopAsking();
    heading.current?.focus();
  };

  const cuts = selected ? Array.from({ length: selected.latest }, (_, i) => selected.latest - i) : [];
  const blocked = selected ? selected.archived || selected.fileMissing : true;

  return (
    <div className={styles.root} data-testid="clipyard-library">
      <fieldset className={styles.mode}>
        <legend>{copy.mode}</legend>
        <div className="sim-segmented">
          {(["before", "after"] as const).map((value) => (
            <button key={value} type="button" className="sim-seg-btn" aria-pressed={mode === value} onClick={() => changeMode(value)}>
              {copy[value]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={styles.columns}>
        <ul className={styles.list} aria-label={copy.list}>
          {clips.map((clip) => (
            <li key={clip.id}>
              <button
                type="button"
                className={styles.clip}
                aria-pressed={clip.id === selected?.id}
                onClick={() => {
                  setSelectedId(clip.id);
                  stopAsking();
                }}
              >
                <span className={styles.name}>{nameOf(clip.id)}</span>
                <span className={styles.version}>v{clip.latest}</span>
                <span className={styles.status}>{STATUS[clipStatus(clip)][locale]}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className={styles.detail}>
          <h4 ref={heading} tabIndex={-1} className={styles.heading}>
            {selected ? nameOf(selected.id) : copy.empty}
          </h4>
          {selected && (
            <>
              <p className={styles.state}>{STATUS[clipStatus(selected)][locale]}</p>
              <ul className={styles.cuts} aria-label={copy.versions}>
                {cuts.map((n) => (
                  <li key={n}>
                    <span className={styles.cut}>
                      <strong>v{n}</strong>
                      <span>{n === selected.latest ? copy.current : STATUS.obsolete[locale]}</span>
                    </span>
                    {(selected.crops[n] ?? []).map((kind) => (
                      <span key={kind} className={styles.crop}>
                        v{n}, {kind} <span>{copy.cropOf}</span>
                      </span>
                    ))}
                  </li>
                ))}
              </ul>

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
            </>
          )}
          {kept.length > 0 && (
            <p className={styles.note}>
              {copy.kept} {kept.map(nameOf).join(locale === "zh" ? "、" : ", ")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
