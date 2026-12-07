// v7.1 block 9: a PR's bundle sizes against master's, per route, for the CI
// step summary. Reports only; the ceilings in bundle-stats.mjs are the gate.

/** Changes smaller than this (kB gz) are noise from hashing and minifier order. */
const THRESHOLD_KB = 0.1;

/** @typedef {{ version: number, totalJsGzKb: number, totalCssGzKb: number, appCssGzKb: number, routes: Record<string, number> }} BundleSnapshot */

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** @param {number} base @param {number} head */
const total = (base, head) => ({ base, head, delta: r2(head - base) });

/** @param {BundleSnapshot} base @param {BundleSnapshot} head */
export function compareBundles(base, head) {
  const b = base.routes ?? {};
  const h = head.routes ?? {};
  const changed = [];
  const added = [];
  const removed = [];
  for (const route of Object.keys(h).sort()) {
    if (!(route in b)) {
      added.push({ route, head: h[route] });
      continue;
    }
    const delta = r2(h[route] - b[route]);
    if (Math.abs(delta) >= THRESHOLD_KB) changed.push({ route, base: b[route], head: h[route], delta });
  }
  for (const route of Object.keys(b).sort()) {
    if (!(route in h)) removed.push({ route, base: b[route] });
  }
  changed.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta) || x.route.localeCompare(y.route));
  return {
    changed,
    added,
    removed,
    totals: { js: total(base.totalJsGzKb, head.totalJsGzKb), css: total(base.totalCssGzKb, head.totalCssGzKb) },
  };
}

const kb = (/** @type {number} */ v) => v.toFixed(2);
const signed = (/** @type {number} */ v) => (v > 0 ? `+${kb(v)}` : kb(v));

export const NO_BASE_MARKDOWN = "## Bundle size vs master\n\nNo master bundle stats to compare with yet.\n";

/** @param {ReturnType<typeof compareBundles>} cmp */
export function bundleCompareMarkdown(cmp) {
  const { js, css } = cmp.totals;
  const lines = [
    "## Bundle size vs master",
    "",
    `Total JS: ${kb(js.base)} → ${kb(js.head)} kB gz (${signed(js.delta)}). Total CSS: ${kb(css.base)} → ${kb(css.head)} kB gz (${signed(css.delta)}).`,
    "",
  ];
  if (!cmp.changed.length && !cmp.added.length && !cmp.removed.length) {
    lines.push(`No route changed by ${THRESHOLD_KB} kB or more.`, "");
    return lines.join("\n");
  }
  lines.push("| Route | master (kB gz) | this PR (kB gz) | Change |", "|---|---|---|---|");
  for (const c of cmp.changed) lines.push(`| ${c.route} | ${kb(c.base)} | ${kb(c.head)} | ${signed(c.delta)} |`);
  for (const a of cmp.added) lines.push(`| ${a.route} | — | ${kb(a.head)} | new |`);
  for (const r of cmp.removed) lines.push(`| ${r.route} | ${kb(r.base)} | — | removed |`);
  lines.push("");
  return lines.join("\n");
}
