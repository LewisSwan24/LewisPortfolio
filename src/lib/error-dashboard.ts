// v7.1 block 7: the shape /api/errors returns, and the pure helpers the /lab
// errors panel draws with. Client-safe: no zod, no server imports.
import type { RouteGroup } from "./route-group";

export type ErrorKind = "error" | "unhandledrejection" | "boundary";

export interface ErrorTopRow {
  fingerprint: string;
  kind: ErrorKind;
  message: string;
  frame?: string;
  routeGroup: RouteGroup;
  count: number;
  firstSeen: string;
  lastSeen: string;
}

export interface ErrorSummary {
  source: "kv" | "memory";
  windowDays: number;
  total: number;
  daily: Array<{ day: string; count: number }>;
  top: ErrorTopRow[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** One entry per day of the window ending on `endDay`, zero where nothing was reported. */
export function buildErrorDailySeries(
  daily: Array<{ day: string; count: number }>,
  endDay: string,
  windowDays: number,
): Array<{ day: string; count: number }> {
  const counts = new Map(daily.map((d) => [d.day, d.count]));
  const end = Date.parse(`${endDay}T00:00:00Z`);
  return Array.from({ length: windowDays }, (_, i) => {
    const day = utcDay(new Date(end - (windowDays - 1 - i) * DAY_MS));
    return { day, count: counts.get(day) ?? 0 };
  });
}

/** Bars scaled to the busiest day, each slot leaving `gap` pixels to its neighbour. */
export function errorBarGeometry(
  series: Array<{ day: string; count: number }>,
  { width, height, gap }: { width: number; height: number; gap: number },
): Array<{ day: string; count: number; x: number; y: number; width: number; height: number }> {
  const max = Math.max(0, ...series.map((s) => s.count));
  const slot = series.length ? width / series.length : width;
  return series.map((s, i) => {
    const h = max > 0 ? (s.count / max) * height : 0;
    return { day: s.day, count: s.count, x: i * slot, y: height - h, width: Math.max(1, slot - gap), height: h };
  });
}
