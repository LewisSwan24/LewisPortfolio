// pnpm bundle:compare --base <json> --head <json> — prints, as Markdown, how
// this build's per-route bundle sizes differ from master's (v7.1 block 9).
// Both files come from `pnpm budget:check --json <file>`. Always exits 0 when
// this build's file exists: the ceilings in budget:check are the gate.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundleCompareMarkdown, compareBundles, NO_BASE_MARKDOWN } from "./lib/bundle-compare.mjs";

/**
 * @param {{ argv?: string[], log?: (line: string) => void }} [options]
 * @returns {Promise<number>} the exit code
 */
export async function main({ argv = process.argv.slice(2), log = console.log } = {}) {
  let base = "";
  let head = "";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--base") base = argv[++i];
    else if (argv[i] === "--head") head = argv[++i];
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  if (!head || !existsSync(head)) {
    log(`No bundle stats for this build at ${head || "(no --head given)"}; run \`pnpm budget:check --json <file>\` first.`);
    return 2;
  }
  if (!base || !existsSync(base)) {
    log(NO_BASE_MARKDOWN);
    return 0;
  }
  const read = (/** @type {string} */ f) => JSON.parse(readFileSync(f, "utf8"));
  log(bundleCompareMarkdown(compareBundles(read(base), read(head))));
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
