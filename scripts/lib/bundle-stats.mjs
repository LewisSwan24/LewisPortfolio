// Measures the JS and CSS that `next build` writes to .next/static. Shared by
// the budget gate (scripts/check-bundle-budget.mjs) and the telemetry
// manifest (scripts/build-telemetry-manifest.mjs), which used to carry their
// own copies of this logic.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

/** Gzipped ceilings in kB. The /lab route chunk sits close to its 22 kB. */
export const BUNDLE_BUDGETS = Object.freeze({
  standardJsGzKb: 70,
  lazy3dGzKb: 160,
  appRouteGzKb: 22,
  appCssGzKb: 68,
  totalCssGzKb: 98,
});

/** @typedef {{ file: string, gzKb: number }} Chunk */
/**
 * @typedef {{
 *   jsChunksCount: number,
 *   largestJs: Chunk,
 *   largestLazy3d: Chunk,
 *   largestAppRoute: Chunk,
 *   threeLeakedIntoRoute: boolean,
 *   appCssGzKb: number,
 *   fontCssGzKb: number,
 *   totalCssGzKb: number,
 *   totalJsGzKb: number,
 *   routes: Record<string, number>,
 * }} BundleStats
 */

/**
 * The route an app chunk belongs to, without its content hash:
 * `chunks/app/[locale]/lab/page-0a1b2c3d4e5f6789.js` → `[locale]/lab/page`.
 * Null for chunks outside `chunks/app/`. Hashes change on every build, so
 * builds can only be compared by route.
 * @param {string} rel path relative to .next/static, forward slashes
 */
export function routeKey(rel) {
  if (!rel.startsWith("chunks/app/") || !rel.endsWith(".js")) return null;
  return rel.slice("chunks/app/".length).replace(/(-[0-9a-f]{8,})?\.js$/, "");
}

/** @param {string} dir @param {string[]} [out] @returns {string[]} absolute paths */
export function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

/** next/font emits a stylesheet of only @font-face rules; it is not app CSS. */
export function isFontManifestCss(/** @type {string} */ content) {
  const trimmed = content.trim();
  return trimmed.startsWith("@font-face{") && !trimmed.includes("tailwindcss");
}

export function isThreeChunk(/** @type {string} */ content) {
  return content.includes("WebGLRenderer") && content.includes("BufferGeometry");
}

const gzKbOf = (/** @type {Buffer} */ buf) => zlib.gzipSync(buf).length / 1024;

/**
 * Polyfills are excluded: Next ships them only to old browsers.
 * @param {string} staticDir usually <root>/.next/static
 * @returns {BundleStats}
 */
export function measureStaticDir(staticDir) {
  const files = walkFiles(staticDir);
  const jsChunks = files.filter((f) => f.endsWith(".js") && !f.includes("polyfills"));
  const cssFiles = files.filter((f) => f.endsWith(".css"));

  /** @type {BundleStats} */
  const stats = {
    jsChunksCount: jsChunks.length,
    largestJs: { file: "", gzKb: 0 },
    largestLazy3d: { file: "", gzKb: 0 },
    largestAppRoute: { file: "", gzKb: 0 },
    threeLeakedIntoRoute: false,
    appCssGzKb: 0,
    fontCssGzKb: 0,
    totalCssGzKb: 0,
    totalJsGzKb: 0,
    routes: {},
  };

  for (const file of jsChunks) {
    const buf = fs.readFileSync(file);
    const gz = gzKbOf(buf);
    const rel = path.relative(staticDir, file).replace(/\\/g, "/");
    const three = isThreeChunk(buf.toString("utf8"));
    stats.totalJsGzKb += gz;
    const route = routeKey(rel);
    if (route) stats.routes[route] = (stats.routes[route] ?? 0) + gz;
    if (rel.startsWith("chunks/app/")) {
      if (three) stats.threeLeakedIntoRoute = true;
      if (gz > stats.largestAppRoute.gzKb) stats.largestAppRoute = { file: rel, gzKb: gz };
    }
    if (three) {
      if (gz > stats.largestLazy3d.gzKb) stats.largestLazy3d = { file: rel, gzKb: gz };
    } else if (gz > stats.largestJs.gzKb) {
      stats.largestJs = { file: rel, gzKb: gz };
    }
  }

  for (const file of cssFiles) {
    const buf = fs.readFileSync(file);
    if (isFontManifestCss(buf.toString("utf8"))) stats.fontCssGzKb += gzKbOf(buf);
    else stats.appCssGzKb += gzKbOf(buf);
  }
  stats.totalCssGzKb = stats.appCssGzKb + stats.fontCssGzKb;
  return stats;
}

const kb = (/** @type {number} */ v) => v.toFixed(1);

/** @param {BundleStats} stats @param {typeof BUNDLE_BUDGETS} [budgets] @returns {string[]} */
export function budgetFailures(stats, budgets = BUNDLE_BUDGETS) {
  const failures = [];
  if (stats.threeLeakedIntoRoute) {
    failures.push("Three.js WebGLRenderer leaked into initial App route chunk (must use dynamic ssr: false)");
  }
  if (stats.largestJs.gzKb > budgets.standardJsGzKb) {
    failures.push(`Largest standard JS chunk ${kb(stats.largestJs.gzKb)} kB gz exceeds ${budgets.standardJsGzKb} kB`);
  }
  if (stats.largestLazy3d.gzKb > budgets.lazy3dGzKb) {
    failures.push(`Largest Lazy 3D chunk ${kb(stats.largestLazy3d.gzKb)} kB gz exceeds ${budgets.lazy3dGzKb} kB`);
  }
  if (stats.largestAppRoute.gzKb > budgets.appRouteGzKb) {
    failures.push(`Largest App route chunk ${kb(stats.largestAppRoute.gzKb)} kB gz exceeds ${budgets.appRouteGzKb} kB`);
  }
  if (stats.appCssGzKb > budgets.appCssGzKb) {
    failures.push(`App/UI CSS ${kb(stats.appCssGzKb)} kB gz exceeds ${budgets.appCssGzKb} kB`);
  }
  if (stats.totalCssGzKb > budgets.totalCssGzKb) {
    failures.push(`Total CSS ${kb(stats.totalCssGzKb)} kB gz exceeds ${budgets.totalCssGzKb} kB`);
  }
  return failures;
}

/** @param {BundleStats} stats @param {typeof BUNDLE_BUDGETS} [budgets] @returns {string[]} */
export function budgetReportLines(stats, budgets = BUNDLE_BUDGETS) {
  return [
    "=== Bundle Budget Report ===",
    `  JS chunks analyzed     : ${stats.jsChunksCount}`,
    `  Largest standard JS    : ${stats.largestJs.file} (${kb(stats.largestJs.gzKb)} kB gz, budget <= ${budgets.standardJsGzKb} kB)`,
    `  Largest Lazy 3D chunk  : ${stats.largestLazy3d.file || "none"} (${kb(stats.largestLazy3d.gzKb)} kB gz, budget <= ${budgets.lazy3dGzKb} kB)`,
    `  Largest App route chunk: ${stats.largestAppRoute.file} (${kb(stats.largestAppRoute.gzKb)} kB gz, budget <= ${budgets.appRouteGzKb} kB)`,
    `  App/UI CSS gzipped     : ${kb(stats.appCssGzKb)} kB gz (budget <= ${budgets.appCssGzKb} kB)`,
    `  Font manifest CSS      : ${kb(stats.fontCssGzKb)} kB gz`,
    `  Total CSS gzipped      : ${kb(stats.totalCssGzKb)} kB gz (budget <= ${budgets.totalCssGzKb} kB)`,
  ];
}


const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/**
 * What `budget:check --json` writes and `bundle:compare` reads: totals and
 * every route's gzipped size, in kB to 0.01, keys sorted so files diff cleanly.
 * @param {BundleStats} stats
 */
export function bundleSnapshot(stats) {
  return {
    version: 1,
    totalJsGzKb: r2(stats.totalJsGzKb),
    totalCssGzKb: r2(stats.totalCssGzKb),
    appCssGzKb: r2(stats.appCssGzKb),
    routes: Object.fromEntries(
      Object.keys(stats.routes)
        .sort()
        .map((k) => [k, r2(stats.routes[k])]),
    ),
  };
}
