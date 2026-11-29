// `pnpm check:claims`: fails when the site says something Lewis's records rule out.
// Source mode (default): scans src/, app/, content/, public/ text files, and checks that
// no blog post's date is earlier than the day its file first entered git.
// URL mode: `--url https://host` fetches every sitemap route (plus unlisted /projects/*
// archive pages) and scans the rendered text, so it also sees what the build produced.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { backdatedHit, blogDateOf, htmlToText, loadRules, scanText, urlScanPaths, walkTextFiles } from "./lib/banned-claims-core.mjs";

const SELF = new Set(["scripts/banned-claims.json", "scripts/check-banned-claims.mjs"]);

/** @param {string} root @param {string} rel */
function gitFirstCommitDate(root, rel) {
  try {
    return execFileSync("git", ["log", "--diff-filter=A", "--follow", "--format=%ad", "--date=short", "--", rel], {
      cwd: root,
      encoding: "utf8",
    })
      .trim()
      .split("\n")
      .pop();
  } catch {
    return ""; // untracked
  }
}

/**
 * @param {{
 *   root?: string,
 *   base?: string | null,
 *   fetchImpl?: (url: string) => Promise<{ ok: boolean, status: number, text: () => Promise<string> }>,
 *   firstCommitDate?: (rel: string) => string | undefined,
 *   log?: (line: string) => void,
 *   error?: (line: string) => void,
 * }} [options]
 * @returns {Promise<{ hits: string[], code: number }>}
 */
export async function main({
  root = process.cwd(),
  base = null,
  fetchImpl = fetch,
  firstCommitDate = (rel) => gitFirstCommitDate(root, rel),
  log = console.log,
  error = console.error,
} = {}) {
  const rules = loadRules(root);
  const origin = base ? base.replace(/\/$/, "") : null;
  /** @type {string[]} */
  const hits = [];

  if (origin) {
    const xml = await (await fetchImpl(`${origin}/sitemap.xml`)).text();
    for (const p of urlScanPaths(xml)) {
      const res = await fetchImpl(origin + p);
      if (res.status === 404 && p.includes("/projects/")) continue; // archived page removed: fine
      if (!res.ok) {
        hits.push(`${p}  HTTP ${res.status}`);
        continue;
      }
      hits.push(...scanText(p, htmlToText(await res.text()), rules));
    }
  } else {
    for (const dir of ["src", "app", "content", "public"]) {
      for (const file of walkTextFiles(join(root, dir))) {
        const rel = relative(root, file).replace(/\\/g, "/");
        if (!SELF.has(rel)) hits.push(...scanText(rel, readFileSync(file, "utf8"), rules));
      }
    }
    for (const dir of ["content/blog", "content/blog/zh"]) {
      let posts = [];
      try {
        posts = readdirSync(join(root, dir)).filter((f) => f.endsWith(".mdx"));
      } catch {
        continue;
      }
      for (const post of posts) {
        const rel = `${dir}/${post}`;
        const date = blogDateOf(readFileSync(join(root, rel), "utf8"));
        const hit = date && backdatedHit(rel, date, firstCommitDate(rel) ?? "");
        if (hit) hits.push(hit);
      }
    }
  }

  if (hits.length) {
    error(`check-banned-claims: ${hits.length} hit(s)\n` + hits.join("\n"));
    return { hits, code: 1 };
  }
  log(`check-banned-claims: clean (${origin ?? "source"})`);
  return { hits, code: 0 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const urlIdx = args.indexOf("--url");
  const { code } = await main({ base: urlIdx >= 0 ? args[urlIdx + 1] : null });
  process.exitCode = code;
}
