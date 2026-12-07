// Pure logic behind `pnpm lighthouse:ci` (v7.1 block 4): read Lighthouse
// results, take medians, compare with a committed baseline. The runner that
// launches Lighthouse is scripts/lighthouse-ci.mjs.

/**
 * The six pages agreed for v7.1 (answers row 78), at the URLs visitors land
 * on: English is served without a prefix, and /en/... answers with a 307 that
 * would add a redirect to every English measurement.
 */
export const LIGHTHOUSE_PAGES = ["/", "/projects", "/projects/walkie", "/zh/projects/maze", "/lab", "/hire"];

/** @typedef {{ score: number | null, lcp: number | null, tbt: number | null, cls: number | null, totalBytes: number | null, jsBytes: number | null }} Metrics */
/** @typedef {{ median: Metrics, spread: Metrics, runs: number }} PageResult */
/** @typedef {{ pages: Record<string, { metrics: Metrics, tolerance: Metrics }> }} Baseline */

export const METRIC_KEYS = /** @type {const} */ (["score", "lcp", "tbt", "cls", "totalBytes", "jsBytes"]);

/** @param {any} lhr a Lighthouse result (the JSON the CLI writes) @returns {Metrics} */
export function extractMetrics(lhr) {
  const audit = (id) => {
    const v = lhr?.audits?.[id]?.numericValue;
    return typeof v === "number" ? v : null;
  };
  const score = lhr?.categories?.performance?.score;
  const items = lhr?.audits?.["resource-summary"]?.details?.items ?? [];
  const script = items.find((i) => i.resourceType === "script");
  return {
    score: typeof score === "number" ? Math.round(score * 100) : null,
    lcp: audit("largest-contentful-paint"),
    tbt: audit("total-blocking-time"),
    cls: audit("cumulative-layout-shift"),
    totalBytes: audit("total-byte-weight"),
    jsBytes: typeof script?.transferSize === "number" ? script.transferSize : null,
  };
}

/** @param {number[]} values @returns {number | null} */
export function median(values) {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** @param {Metrics[]} runs @returns {PageResult} */
export function summarizeRuns(runs) {
  /** @type {any} */ const med = {};
  /** @type {any} */ const spread = {};
  for (const key of METRIC_KEYS) {
    const values = runs.map((r) => r[key]).filter((v) => typeof v === "number");
    med[key] = median(values);
    spread[key] = values.length ? Math.max(...values) - Math.min(...values) : null;
  }
  return { median: med, spread, runs: runs.length };
}

/**
 * Lower is better for everything except the score. A page fails only when it
 * is worse than its baseline by more than that page's tolerance.
 * @param {Record<string, PageResult>} results
 * @param {Baseline | null} baseline
 */
export function compareToBaseline(results, baseline) {
  /** @type {Array<{ page: string, metric: string, baseline: number, current: number, tolerance: number }>} */
  const regressions = [];
  /** @type {string[]} */
  const unbaselined = [];
  if (!baseline) return { status: "warn-only", regressions, unbaselined: Object.keys(results) };
  for (const [page, result] of Object.entries(results)) {
    const base = baseline.pages?.[page];
    if (!base) {
      unbaselined.push(page);
      continue;
    }
    for (const key of METRIC_KEYS) {
      const current = result.median[key];
      const was = base.metrics?.[key];
      const tol = base.tolerance?.[key] ?? 0;
      if (typeof current !== "number" || typeof was !== "number") continue;
      const worse = key === "score" ? current < was - tol : current > was + tol;
      if (worse) regressions.push({ page, metric: key, baseline: was, current, tolerance: tol });
    }
  }
  return { status: regressions.length ? "fail" : "pass", regressions, unbaselined };
}

const fmt = {
  score: (v) => String(Math.round(v)),
  lcp: (v) => `${(v / 1000).toFixed(2)} s`,
  tbt: (v) => `${Math.round(v)} ms`,
  cls: (v) => v.toFixed(3),
  totalBytes: (v) => `${Math.round(v / 1024)} KiB`,
  jsBytes: (v) => `${Math.round(v / 1024)} KiB`,
};

/**
 * @param {Record<string, PageResult>} results
 * @param {ReturnType<typeof compareToBaseline>} comparison
 */
export function toMarkdown(results, comparison) {
  const cell = (key, v) => (typeof v === "number" ? fmt[key](v) : "–");
  const rows = Object.entries(results).map(
    ([page, r]) => `| ${page} | ${METRIC_KEYS.map((k) => cell(k, r.median[k])).join(" | ")} |`,
  );
  const runs = Object.values(results)[0]?.runs ?? 0;
  const lines = [
    "# Lighthouse (mobile, CI runner)",
    "",
    `Median of ${runs} run${runs === 1 ? "" : "s"} per page, on this job's own \`next start\`. Lab data, not field data.`,
    "",
    "| Page | Score | LCP | TBT | CLS | Transfer | JS |",
    "|---|---|---|---|---|---|---|",
    ...rows,
    "",
  ];
  if (comparison.status === "warn-only") {
    lines.push("No baseline yet: this run only reports, it cannot fail.");
  } else if (comparison.status === "pass") {
    lines.push("Every page is within its baseline tolerance.");
  } else {
    lines.push("Regressions beyond tolerance:", "");
    for (const r of comparison.regressions) {
      lines.push(`- ${r.page}: ${r.metric} ${r.baseline} → ${r.current} (tolerance ${r.tolerance})`);
    }
    lines.push(
      "",
      "If the change is intended, regenerate the baseline in this PR: download this run's `lighthouse-report` artifact into a folder named after the run id, then `pnpm lighthouse:baseline --from <folder>` and commit `scripts/lighthouse-baseline.json`.",
    );
  }
  if (comparison.status !== "warn-only" && comparison.unbaselined.length) {
    lines.push("", `Not in the baseline yet: ${comparison.unbaselined.join(", ")}.`);
  }
  return `${lines.join("\n")}\n`;
}
