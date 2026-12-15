// v7.1 block 8: pure helpers behind `pnpm a11y:report` — which pages to check
// (every public URL in the sitemap), how one axe result is summarised, what
// blocks (serious or critical), and the Markdown the CI step summary shows.

export const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
export const THEMES = ["light", "dark"];
/** The desktop width every row has unless it says otherwise. */
export const DESKTOP_WIDTH = 1280;
/**
 * Each page is checked in both themes on a desktop, and in light on a phone
 * (v7.2 block 2): axe reports target size and reflow problems that only show
 * at 390px.
 */
export const VIEWS = [
  { theme: "light", width: DESKTOP_WIDTH },
  { theme: "dark", width: DESKTOP_WIDTH },
  { theme: "light", width: 390 },
];
export const IMPACTS = ["critical", "serious", "moderate", "minor"];
const BLOCKING = new Set(["critical", "serious"]);
const MAX_TARGETS = 5;

function decodeXml(text) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/** Every path in a sitemap, from `<loc>` and `hreflang` alternates, origin dropped, sorted. */
export function parseSitemap(xml) {
  const urls = [
    ...[...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]),
    ...[...xml.matchAll(/<xhtml:link\b[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]),
  ];
  const paths = new Set();
  for (const raw of urls) {
    try {
      paths.add(new URL(decodeXml(raw)).pathname.replace(/(.)\/$/, "$1") || "/");
    } catch {
      // not an absolute URL: skip it
    }
  }
  return [...paths].sort();
}

/** One page × view: violation counts by impact and the rules behind them. A phone row carries its width. */
export function summarize(path, theme, axeResult, error, width = DESKTOP_WIDTH) {
  const counts = Object.fromEntries(IMPACTS.map((i) => [i, 0]));
  const rules = [];
  for (const v of axeResult?.violations ?? []) {
    const impact = IMPACTS.includes(v.impact) ? v.impact : "minor";
    counts[impact] += 1;
    rules.push({
      id: v.id,
      impact,
      nodes: v.nodes.length,
      help: v.help,
      targets: v.nodes.slice(0, MAX_TARGETS).map((n) => [].concat(n.target).join(" ")),
    });
  }
  const row = { path, theme, ...(width !== DESKTOP_WIDTH ? { width } : {}), counts, rules };
  if (error) row.error = String(error);
  // The sitemap also lists feeds; they are not pages, so axe does not apply.
  if (axeResult?.skipped) row.skipped = String(axeResult.skipped);
  return row;
}

/** Serious and critical rules, plus pages that could not be checked at all. */
export function blocking(rows) {
  const out = [];
  for (const row of rows) {
    const where = { path: row.path, theme: row.theme, ...(row.width ? { width: row.width } : {}) };
    if (row.error) out.push({ ...where, id: "page-error", impact: "critical", nodes: 0 });
    for (const r of row.rules) {
      if (BLOCKING.has(r.impact)) out.push({ ...where, id: r.id, impact: r.impact, nodes: r.nodes });
    }
  }
  return out;
}

function worstFirst(a, b) {
  for (const i of IMPACTS) if (a.counts[i] !== b.counts[i]) return b.counts[i] - a.counts[i];
  return (
    a.path.localeCompare(b.path) ||
    THEMES.indexOf(a.theme) - THEMES.indexOf(b.theme) ||
    (a.width ?? DESKTOP_WIDTH) - (b.width ?? DESKTOP_WIDTH)
  );
}

export function reportMarkdown(rows, { base }) {
  const flagged = rows.filter((r) => r.error || r.rules.length).sort(worstFirst);
  const skipped = rows.filter((r) => r.skipped).length;
  const clean = rows.length - flagged.length - skipped;
  const lines = [
    "# Accessibility report",
    "",
    `axe (WCAG 2.2 AA) on every sitemap page of ${base}.`,
    "",
    `${rows.length} page checks (light and dark on a desktop, light on a phone), ${clean} clean${skipped ? `, ${skipped} skipped (not HTML)` : ""}. Serious or critical: ${blocking(rows).length}.`,
    "",
  ];
  if (!flagged.length) {
    lines.push("No violations.", "");
    return lines.join("\n");
  }
  lines.push("| Page | Theme | Critical | Serious | Moderate | Minor | Rules (nodes) |", "|---|---|---|---|---|---|---|");
  for (const r of flagged) {
    const rules = r.error ? `error: ${r.error.replace(/\|/g, "\\|")}` : r.rules.map((x) => `${x.id} (${x.nodes})`).join(", ");
    const view = r.width ? `${r.theme}, ${r.width}px` : r.theme;
    lines.push(`| ${r.path} | ${view} | ${IMPACTS.map((i) => r.counts[i]).join(" | ")} | ${rules} |`);
  }
  lines.push("");
  return lines.join("\n");
}

export function parseA11yArgs(argv) {
  const args = { base: "http://127.0.0.1:3000", out: "output/a11y", concurrency: 4 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--base") args.base = String(argv[++i]).replace(/\/+$/, "");
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--concurrency") args.concurrency = Math.max(1, Number(argv[++i]) || 1);
    else throw new Error(`Unknown argument: ${a}`);
  }
  return args;
}
