// Static half of `pnpm agent:check`: the machine-readable endpoints exist,
// dotted discovery paths skip the locale rewrite, and no unlisted case leaks
// into the semantic index that /api/mcp and /ai search over.
import fs from "node:fs";
import path from "node:path";

export const REQUIRED_ROUTES = [
  "app/llms.txt/route.ts",
  "app/llms-full.txt/route.ts",
  "app/.well-known/mcp.json/route.ts",
  "app/api/mcp/route.ts",
  "app/robots.ts",
  "app/sitemap.ts",
];

/** Cases kept off every public surface, so they must not be searchable either. */
export const UNLISTED_CASE_SLUGS = ["fencepost", "connect", "spectra", "rules", "gapmapper", "hoop", "pricewise"];

/** The `.*\\..*` exclusion has to appear in both files' matchers. */
export function bypassesDottedEndpoints(/** @type {string} */ nextConfig, /** @type {string} */ middleware) {
  const marker = ".*\\\\..*";
  return nextConfig.includes(marker) && middleware.includes(marker);
}

/** @param {{ entries?: Record<string, unknown> }} semIndex @returns {string[]} */
export function leakedUnlistedKeys(semIndex) {
  return Object.keys(semIndex.entries || {}).filter((key) => UNLISTED_CASE_SLUGS.includes(key.split(":")[0] || ""));
}

const readIfExists = (/** @type {string} */ file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "");

/**
 * Problems in the order the gate checks them; it stops at the first kind found.
 * @param {string} root @returns {string[]}
 */
export function staticProblems(root) {
  const missing = REQUIRED_ROUTES.filter((rel) => !fs.existsSync(path.join(root, rel)));
  if (missing.length) return missing.map((rel) => `Missing agentic readiness route: ${rel}`);

  if (!bypassesDottedEndpoints(readIfExists(path.join(root, "next.config.js")), readIfExists(path.join(root, "middleware.ts")))) {
    return ["next.config.js or middleware.ts must bypass locale rewrites for dotted machine-readable endpoints."];
  }

  const semPath = path.join(root, "src/data/ai/semantic-index.generated.json");
  if (!fs.existsSync(semPath)) {
    return ["Missing src/data/ai/semantic-index.generated.json — run `pnpm semantic:build`."];
  }
  return leakedUnlistedKeys(JSON.parse(fs.readFileSync(semPath, "utf8"))).map(
    (key) => `Unlisted case slug leaked into semantic-index.generated.json: ${key}`,
  );
}
