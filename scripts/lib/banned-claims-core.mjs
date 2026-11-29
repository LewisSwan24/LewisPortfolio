// Rules and text handling behind `pnpm check:claims` and the banned-word
// column of `pnpm verify:visual`. The patterns live in scripts/banned-claims.json.
import fs from "node:fs";
import path from "node:path";

export const TEXT_EXTENSIONS = new Set([".svg", ".ts", ".tsx", ".js", ".mjs", ".json", ".md", ".mdx", ".txt", ".xml", ".css"]);

/** Case pages that were taken down: in URL mode a 404 for these is the expected answer. */
export const ARCHIVED_PROJECT_SLUGS = ["connect", "fencepost", "gapmapper", "hoop", "pricewise", "rules", "spectra", "vigil"];

/** @typedef {{ re: string, why: string, rx: RegExp }} Rule */

/** @param {Array<{ re: string, why: string }>} patterns @returns {Rule[]} */
export function compileRules(patterns) {
  return patterns.map((p) => ({ ...p, rx: new RegExp(p.re) }));
}

/** @param {string} root @returns {Rule[]} */
export function loadRules(root) {
  const { patterns } = JSON.parse(fs.readFileSync(path.join(root, "scripts", "banned-claims.json"), "utf8"));
  return compileRules(patterns);
}

/**
 * One hit per rule per line, rule by rule.
 * @param {string} label @param {string} text @param {Rule[]} rules @returns {string[]}
 */
export function scanText(label, text, rules) {
  const lines = text.split(/\r?\n/);
  const hits = [];
  for (const r of rules) {
    lines.forEach((line, i) => {
      const m = line.match(r.rx);
      if (m) hits.push(`${label}:${i + 1}  "${m[0]}"  (${r.why})`);
    });
  }
  return hits;
}

/**
 * The words around a rule's first match in rendered page text, for the
 * visual report. Null when the rule does not match.
 * @param {string} text @param {Rule} rule @returns {string | null}
 */
export function firstBannedSnippet(text, rule) {
  const hit = text.match(rule.rx);
  if (!hit) return null;
  const i = hit.index ?? 0;
  return text.slice(Math.max(0, i - 40), i + 60).replace(/\s+/g, " ");
}

/** Text files under dir, skipping node_modules and dot folders. @param {string} dir @returns {string[]} */
export function walkTextFiles(dir, out = /** @type {string[]} */ ([])) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walkTextFiles(p, out);
    else if (TEXT_EXTENSIONS.has(path.extname(name))) out.push(p);
  }
  return out;
}

/** @param {string} mdx @returns {string | null} YYYY-MM-DD from the front matter */
export function blogDateOf(mdx) {
  return mdx.match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})/m)?.[1] ?? null;
}

/**
 * A post may not claim a date before it existed in git.
 * @param {string} rel @param {string} date @param {string} firstCommit "" when untracked
 */
export function backdatedHit(rel, date, firstCommit) {
  return firstCommit && date < firstCommit ? `${rel}  date ${date} is earlier than first commit ${firstCommit} (back-dated)` : null;
}

/** Sitemap pages, every archived case page in both locales, and the llms files. @param {string} xml */
export function urlScanPaths(xml) {
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  for (const slug of ARCHIVED_PROJECT_SLUGS) paths.push(`/projects/${slug}`, `/zh/projects/${slug}`);
  paths.push("/llms.txt", "/llms-full.txt");
  return [...new Set(paths)];
}

/** Rendered HTML to the text a reader sees: no scripts, styles or tags. @param {string} html */
export function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"');
}
