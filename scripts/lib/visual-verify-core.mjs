// Routes, jobs and the report behind `pnpm verify:visual`. The browser work
// stays in scripts/visual-verify.mjs.
import path from "node:path";

export const ROUTES = [
  "/", "/projects",
  ...["walkie", "maze", "lamplight", "autofill", "onthebeat", "grassland"].map((s) => `/projects/${s}`),
  "/about", "/hire", "/interview", "/resume", "/contact", "/vault", "/studio/replay",
  "/patterns", "/ai", "/lab", "/blog",
  "/blog/shared-wristband-collaborative-friction",
];

/** [locale, URL prefix]: English is served without one. */
export const LOCALES = [["en", ""], ["zh", "/zh"]];

/** Vigil was retired; these must answer 404, 410 or a redirect. */
export const VIGIL_ROUTES = ["/projects/vigil", "/zh/projects/vigil"];

export const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true },
};

/** @param {string[]} argv @param {string} [cwd] */
export function parseVisualArgs(argv, cwd = process.cwd()) {
  const arg = (/** @type {string} */ name, /** @type {string} */ def) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
  };
  return {
    base: arg("base", "http://localhost:3000").replace(/\/$/, ""),
    out: path.resolve(cwd, arg("out", "output/visual-verify")),
    concurrency: Number(arg("concurrency", "4")),
  };
}

export const routeSlug = (/** @type {string} */ route) => (route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-"));

/** @param {string} base @param {string} prefix @param {string} route */
export function pageUrl(base, prefix, route) {
  return base + (prefix + (route === "/" ? "" : route) || "/");
}

/** @typedef {[string, string, string, string]} Job locale, prefix, route, viewport */

/** @returns {Job[]} */
export function buildJobs() {
  /** @type {Job[]} */
  const jobs = [];
  for (const [locale, prefix] of LOCALES)
    for (const route of ROUTES) for (const vp of Object.keys(VIEWPORTS)) jobs.push([locale, prefix, route, vp]);
  return jobs;
}

/** @param {number | null} status */
export function vigilStatusOk(status) {
  return status === 404 || status === 410 || (status != null && status >= 300 && status < 400);
}

/**
 * @typedef {{
 *   locale: string, route: string, viewport: string, url: string, file: string,
 *   status: number | null, title: string, overflow: boolean, scrollWidth?: number,
 *   brokenImages: string[], consoleErrors: string[],
 *   bannedHits: Array<{ re: string, why: string, snippet: string }>, error: string | null,
 * }} PageRow
 */

/** Console errors are reported, but on their own they do not fail a page. @param {PageRow} r */
export function isFailedRow(r) {
  return Boolean(r.error || r.status == null || r.status >= 400 || r.overflow || r.brokenImages.length || r.bannedHits.length);
}

/** Rows finish out of order under concurrency; put them back in job order. @param {PageRow[]} rows @param {Job[]} jobs */
export function orderRows(rows, jobs) {
  const index = (/** @type {PageRow} */ r) => jobs.findIndex((j) => j[0] === r.locale && j[2] === r.route && j[3] === r.viewport);
  return [...rows].sort((a, b) => index(a) - index(b));
}

/**
 * @param {PageRow[]} pages
 * @param {Array<{ route: string, status: number | null, location?: string | null, error?: string, ok: boolean }>} vigil
 * @param {{ base: string, seconds: number, video: string | null }} meta
 */
export function summarize(pages, vigil, { base, seconds, video }) {
  return {
    base,
    seconds,
    pages: pages.length,
    failedPages: pages.filter(isFailedRow).length,
    status4xx5xx: pages.filter((r) => r.status == null || r.status >= 400 || r.error).length,
    overflow: pages.filter((r) => r.overflow).length,
    brokenImages: pages.filter((r) => r.brokenImages.length).length,
    consoleErrors: pages.filter((r) => r.consoleErrors.length).length,
    bannedHits: pages.filter((r) => r.bannedHits.length).length,
    vigilOk: vigil.every((v) => v.ok),
    video,
  };
}

/**
 * @param {ReturnType<typeof summarize>} summary
 * @param {Parameters<typeof summarize>[1]} vigil
 * @param {PageRow[]} pages
 */
export function reportMarkdown(summary, vigil, pages) {
  return [
    `# Visual verify — ${summary.base}`, "",
    `${summary.pages} page checks in ${summary.seconds}s. Failing: ${summary.failedPages}. ` +
      `Status ≥400: ${summary.status4xx5xx}, overflow: ${summary.overflow}, broken images: ${summary.brokenImages}, ` +
      `console errors: ${summary.consoleErrors}, banned hits: ${summary.bannedHits}. Video: ${summary.video ?? "none"}.`, "",
    "| Vigil route | Status | Location | OK |", "|---|---|---|---|",
    ...vigil.map((v) => `| ${v.route} | ${v.status ?? v.error} | ${v.location ?? ""} | ${v.ok ? "yes" : "NO"} |`), "",
    "| Route | Viewport | Status | Overflow | Broken images | Console errors | Banned hits |",
    "|---|---|---|---|---|---|---|",
    ...pages.map(
      (r) =>
        `| ${r.locale === "zh" ? "/zh" : ""}${r.route} | ${r.viewport} | ${r.status ?? `ERR ${r.error ?? ""}`} | ${r.overflow ? "YES" : ""} | ${r.brokenImages.length || ""} | ${r.consoleErrors.length || ""} | ${r.bannedHits.map((h) => "`" + h.re.slice(0, 30).replace(/\|/g, "\\|") + "`").join(" ")} |`,
    ),
    "",
  ].join("\n");
}
