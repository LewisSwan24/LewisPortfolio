// pnpm lighthouse:ci — Lighthouse on the agreed pages of a running server
// (v7.1 block 4). Mobile defaults, N runs per page, median kept.
//
//   --base <url>       server to measure (default http://127.0.0.1:3100)
//   --runs <n>         measured runs per page (default 3), after one warm-up run
//   --out <dir>        where reports and the summary go (default lighthouse-report)
//   --baseline <file>  committed baseline (default scripts/lighthouse-baseline.json);
//                      while it does not exist the run only reports
//
// Exits 1 only when a baseline exists and a page regressed beyond tolerance.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  compareToBaseline,
  extractMetrics,
  LIGHTHOUSE_PAGES,
  summarizeRuns,
  toMarkdown,
} from "./lib/lighthouse-core.mjs";

export function parseArgs(argv) {
  const args = {
    base: "http://127.0.0.1:3100",
    runs: 3,
    out: "lighthouse-report",
    baseline: "scripts/lighthouse-baseline.json",
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--base") args.base = argv[++i];
    else if (a === "--runs") args.runs = Number(argv[++i]);
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--baseline") args.baseline = argv[++i];
    else throw new Error(`Unknown argument: ${a}`);
  }
  return args;
}

export function slugFor(page) {
  return page.replace(/^\/+/, "").replace(/[^a-z0-9]+/gi, "-") || "root";
}

function runLighthouse(url, outFile) {
  // Run the CLI file with this Node, not the .bin shim: no shell, so the
  // space inside --chrome-flags reaches Lighthouse intact on every platform.
  const cli = path.join(process.cwd(), "node_modules", "lighthouse", "cli", "index.js");
  const result = spawnSync(
    process.execPath,
    [
      cli,
      url,
      "--only-categories=performance",
      "--output=json",
      `--output-path=${outFile}`,
      "--chrome-flags=--headless=new --no-sandbox",
      "--quiet",
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0) throw new Error(`Lighthouse failed on ${url} (exit ${result.status})`);
  return JSON.parse(readFileSync(outFile, "utf8"));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  mkdirSync(args.out, { recursive: true });
  const results = {};
  for (const page of LIGHTHOUSE_PAGES) {
    const url = new URL(page, args.base).toString();
    // One unmeasured run first: a fresh `next start` encodes each optimised
    // image size on its first request, which the measured runs should not pay.
    runLighthouse(url, path.join(args.out, `${slugFor(page)}-warmup.json`));
    const runs = [];
    for (let n = 1; n <= args.runs; n++) {
      const file = path.join(args.out, `${slugFor(page)}-${n}.json`);
      runs.push(extractMetrics(runLighthouse(url, file)));
    }
    results[page] = summarizeRuns(runs);
  }
  const baseline = existsSync(args.baseline) ? JSON.parse(readFileSync(args.baseline, "utf8")) : null;
  const comparison = compareToBaseline(results, baseline);
  const md = toMarkdown(results, comparison);
  writeFileSync(path.join(args.out, "summary.json"), `${JSON.stringify({ results, comparison }, null, 2)}\n`);
  writeFileSync(path.join(args.out, "summary.md"), md);
  process.stdout.write(md);
  if (comparison.status === "fail") process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
