/** The rules behind the Clipyard demo: how a clip is numbered and what status it has. */
export type Crop = "9:16" | "1:1";
export type ClipStatus = "usable" | "review" | "obsolete" | "archived" | "missing";

export interface Clip {
  id: string;
  /** Number of the newest cut. */
  latest: number;
  /** Crops, by the number of the cut they came from. */
  crops: Readonly<Record<number, readonly Crop[]>>;
  openComments: number;
  archived: boolean;
  fileMissing: boolean;
}

/** The first rule that applies wins. Nothing here is ever stored. */
export function clipStatus(clip: Clip, cut: number = clip.latest): ClipStatus {
  if (clip.archived) return "archived";
  if (clip.fileMissing) return "missing";
  if (cut < clip.latest) return "obsolete";
  if (clip.openComments > 0) return "review";
  return "usable";
}

/** A crop keeps the number of the cut it came from; a second one of the same shape is refused. */
export function addCrop(clip: Clip, crop: Crop): Clip | null {
  const existing = clip.crops[clip.latest] ?? [];
  if (existing.includes(crop)) return null;
  return { ...clip, crops: { ...clip.crops, [clip.latest]: [...existing, crop] } };
}

/** Only a new edit counts as a new version. */
export function addCut(clip: Clip): Clip {
  return { ...clip, latest: clip.latest + 1 };
}

/** An open comment keeps the clip in review until someone resolves it. */
export function toggleComment(clip: Clip): Clip {
  return { ...clip, openComments: clip.openComments > 0 ? 0 : 1 };
}
