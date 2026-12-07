// v7.1 block 9: builds scripts/lighthouse-baseline.json from the summary.json
// files the CI `lighthouse` job uploads. Metrics come from the newest run;
// each tolerance is twice the range of a page's medians across runs, never
// below a floor, and never below what the previous baseline allowed, so
// regenerating from one fresh run cannot tighten the gate by accident.
import { METRIC_KEYS } from "./lighthouse-core.mjs";

/**
 * Smallest tolerance per metric. Score, LCP, TBT and CLS are absolute; the
 * two byte counts are a share of the page's own weight.
 */
export const TOLERANCE_FLOORS = Object.freeze({ score: 3, lcp: 250, tbt: 50, cls: 0.02, totalBytes: 0.03, jsBytes: 0.02 });

const RELATIVE = new Set(["totalBytes", "jsBytes"]);

/** @param {string} key @param {number} v */
function roundFor(key, v) {
  return key === "cls" ? Math.round(v * 10000) / 10000 : Math.round(v);
}

/** @param {string} key @param {number} metric */
function floorFor(key, metric) {
  const f = /** @type {Record<string, number>} */ (TOLERANCE_FLOORS)[key];
  return RELATIVE.has(key) ? metric * f : f;
}

/**
 * @param {Array<any>} summaries oldest first; each a summary.json or its `results`
 * @param {{ previous?: any }} [options]
 * @returns {import("./lighthouse-core.mjs").Baseline & { regenerate: string, runs: number }}
 */
export function buildBaseline(summaries, { previous } = {}) {
  const runs = summaries.map((s) => s?.results ?? s ?? {});
  const pages = [...new Set(runs.flatMap((r) => Object.keys(r)))].sort();
  /** @type {any} */
  const out = {};
  for (const page of pages) {
    const measured = runs.map((r) => r[page]).filter(Boolean);
    const newest = measured[measured.length - 1];
    /** @type {Record<string, number | null>} */ const metrics = {};
    /** @type {Record<string, number | null>} */ const tolerance = {};
    for (const key of METRIC_KEYS) {
      const current = newest.median?.[key];
      if (typeof current !== "number") {
        metrics[key] = null;
        tolerance[key] = null;
        continue;
      }
      const medians = measured.map((m) => m.median?.[key]).filter((v) => typeof v === "number");
      const range = Math.max(...medians) - Math.min(...medians);
      const before = previous?.pages?.[page]?.tolerance?.[key];
      metrics[key] = roundFor(key, current);
      tolerance[key] = roundFor(key, Math.max(floorFor(key, current), 2 * range, typeof before === "number" ? before : 0));
    }
    out[page] = { metrics, tolerance };
  }
  return {
    regenerate: "pnpm lighthouse:baseline --from <folder of downloaded lighthouse-report artifacts>",
    runs: runs.length,
    pages: out,
  };
}
