import "@/lib/zod-jitless";
import { z } from "zod";
import { utcDay, type ErrorKind, type ErrorSummary, type ErrorTopRow } from "./error-dashboard";
import { ROUTE_GROUPS, type RouteGroup } from "./route-group";

// v7.1 block 7: what /api/errors accepts, the in-memory fallback used when
// Upstash is not configured, and the 30-day summary the /lab panel shows.
// Nothing here is tied to a person: no IP, user agent, URL or id is kept.

export const ERRORS_WINDOW_DAYS = 30;
/** Past this many stored reports in a UTC day, new ones are acknowledged but dropped. */
export const ERRORS_DAILY_CAP = 1000;
export const MAX_BEACON_BYTES = 4096;
const TOP_LIMIT = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

export const ErrorBeaconSchema = z
  .object({
    kind: z.enum(["error", "unhandledrejection", "boundary"]),
    message: z.string().trim().min(1).max(500),
    frame: z.string().max(200).optional(),
    routeGroup: z.enum(ROUTE_GROUPS),
  })
  .strict();

export interface StoredClientError {
  kind: ErrorKind;
  message: string;
  frame?: string;
  routeGroup: RouteGroup;
  fingerprint: string;
}

export interface ErrorGroup extends Omit<StoredClientError, "fingerprint"> {
  day: string;
  fingerprint: string;
  count: number;
}

export interface ErrorSnapshot {
  groups: ErrorGroup[];
}

export function windowStartDay(now: Date): string {
  return utcDay(new Date(now.getTime() - (ERRORS_WINDOW_DAYS - 1) * DAY_MS));
}

const memoryGroups = new Map<string, ErrorGroup>();
const memoryDayTotals = new Map<string, number>();

export function resetErrorsForTests(): void {
  memoryGroups.clear();
  memoryDayTotals.clear();
}

/** Returns false when the day's cap is reached and the report was dropped. */
export function recordClientErrorInMemory(entry: StoredClientError, now: Date = new Date()): boolean {
  const day = utcDay(now);
  const start = windowStartDay(now);
  for (const [key, group] of memoryGroups) if (group.day < start) memoryGroups.delete(key);
  for (const d of memoryDayTotals.keys()) if (d < start) memoryDayTotals.delete(d);

  const total = memoryDayTotals.get(day) ?? 0;
  if (total >= ERRORS_DAILY_CAP) return false;
  memoryDayTotals.set(day, total + 1);
  const key = `${day}|${entry.fingerprint}`;
  const group = memoryGroups.get(key);
  if (group) group.count += 1;
  else memoryGroups.set(key, { ...entry, day, count: 1 });
  return true;
}

export function getMemoryErrorSnapshot(): ErrorSnapshot {
  return { groups: [...memoryGroups.values()].map((g) => ({ ...g })) };
}

export function summarizeErrors(snapshot: ErrorSnapshot, source: "kv" | "memory", now: Date = new Date()): ErrorSummary {
  const start = windowStartDay(now);
  const end = utcDay(now);
  const inWindow = snapshot.groups.filter((g) => g.day >= start && g.day <= end && g.count > 0);

  const perDay = new Map<string, number>();
  const merged = new Map<string, ErrorTopRow>();
  let total = 0;
  for (const g of inWindow) {
    total += g.count;
    perDay.set(g.day, (perDay.get(g.day) ?? 0) + g.count);
    const row = merged.get(g.fingerprint);
    if (row) {
      row.count += g.count;
      if (g.day < row.firstSeen) row.firstSeen = g.day;
      if (g.day > row.lastSeen) row.lastSeen = g.day;
    } else {
      merged.set(g.fingerprint, {
        fingerprint: g.fingerprint,
        kind: g.kind,
        message: g.message,
        ...(g.frame ? { frame: g.frame } : {}),
        routeGroup: g.routeGroup,
        count: g.count,
        firstSeen: g.day,
        lastSeen: g.day,
      });
    }
  }

  const daily = [...perDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, count]) => ({ day, count }));
  const top = [...merged.values()]
    .sort(
      (a, b) =>
        b.count - a.count || b.lastSeen.localeCompare(a.lastSeen) || a.fingerprint.localeCompare(b.fingerprint),
    )
    .slice(0, TOP_LIMIT);

  return { source, windowDays: ERRORS_WINDOW_DAYS, total, daily, top };
}
