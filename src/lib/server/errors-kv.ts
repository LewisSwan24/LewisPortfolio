import { isKvConfigured, kvPipeline } from "./kv";
import { utcDay } from "@/lib/error-dashboard";
import {
  ERRORS_DAILY_CAP,
  windowStartDay,
  type ErrorGroup,
  type ErrorSnapshot,
  type StoredClientError,
} from "@/lib/error-store";

// v7.1 block 7: client error reports shared by every server instance, kept
// 31 days. Per UTC day there is one total (for the daily cap) and one counter
// per fingerprint; each fingerprint keeps one scrubbed sample (kind, message,
// frame, route group). An index set lists the counters so a summary reads only
// keys that exist.

const KEY_TTL_SECONDS = 31 * 24 * 60 * 60;
const INDEX_KEY = "err:v1:index";
const COUNT_KEY_PATTERN = /^err:v1:(\d{4}-\d{2}-\d{2}):count:([0-9a-f]{8})$/;

const totalKey = (day: string) => `err:v1:${day}:total`;
const countKey = (day: string, fingerprint: string) => `err:v1:${day}:count:${fingerprint}`;
const sampleKey = (fingerprint: string) => `err:v1:sample:${fingerprint}`;

/** "stored", "capped" past the daily cap, or null when Upstash is absent or failed. */
export async function kvRecordClientError(
  entry: StoredClientError,
  now: Date = new Date(),
): Promise<"stored" | "capped" | null> {
  if (!isKvConfigured()) return null;
  const day = utcDay(now);
  const totals = await kvPipeline([
    ["INCR", totalKey(day)],
    ["EXPIRE", totalKey(day), KEY_TTL_SECONDS],
  ]);
  if (!totals) return null;
  if (Number(totals[0]?.result) > ERRORS_DAILY_CAP) return "capped";

  const { fingerprint, ...sample } = entry;
  const count = countKey(day, fingerprint);
  const written = await kvPipeline([
    ["INCR", count],
    ["EXPIRE", count, KEY_TTL_SECONDS],
    ["SET", sampleKey(fingerprint), JSON.stringify(sample), "EX", KEY_TTL_SECONDS, "NX"],
    ["EXPIRE", sampleKey(fingerprint), KEY_TTL_SECONDS],
    ["SADD", INDEX_KEY, count],
    ["EXPIRE", INDEX_KEY, KEY_TTL_SECONDS],
  ]);
  return written ? "stored" : null;
}

export async function kvReadClientErrors(now: Date = new Date()): Promise<ErrorSnapshot | null> {
  if (!isKvConfigured()) return null;
  const index = await kvPipeline([["SMEMBERS", INDEX_KEY]]);
  if (!index) return null;
  const members = Array.isArray(index[0]?.result) ? (index[0].result as unknown[]).map(String) : [];

  const start = windowStartDay(now);
  const live: Array<{ key: string; day: string; fingerprint: string }> = [];
  const stale: string[] = [];
  for (const key of members) {
    const match = COUNT_KEY_PATTERN.exec(key);
    if (!match || match[1] < start) stale.push(key);
    else live.push({ key, day: match[1], fingerprint: match[2] });
  }
  if (stale.length) await kvPipeline([["SREM", INDEX_KEY, ...stale]]);
  if (!live.length) return { groups: [] };

  const fingerprints = [...new Set(live.map((l) => l.fingerprint))];
  const values = await kvPipeline([
    ...live.map((l) => ["GET", l.key]),
    ...fingerprints.map((fp) => ["GET", sampleKey(fp)]),
  ]);
  if (!values) return null;

  const samples = new Map<string, Omit<ErrorGroup, "day" | "fingerprint" | "count">>();
  fingerprints.forEach((fp, i) => {
    const raw = values[live.length + i]?.result;
    if (typeof raw !== "string") return;
    try {
      samples.set(fp, JSON.parse(raw));
    } catch {
      // a corrupt sample leaves that error out rather than breaking the panel
    }
  });

  const groups: ErrorGroup[] = [];
  live.forEach((l, i) => {
    const count = Number(values[i]?.result ?? 0);
    const sample = samples.get(l.fingerprint);
    if (count > 0 && sample) groups.push({ ...sample, day: l.day, fingerprint: l.fingerprint, count });
  });
  return { groups };
}
