// pnpm lighthouse:baseline — writes scripts/lighthouse-baseline.json from the
// summary.json files of CI `lighthouse` runs (v7.1 block 9).
//
//   --from <dir>   folder holding the downloaded artifacts, one sub-folder per
//                  run id, e.g. for each run:
//                    gh run download <run-id> -n lighthouse-report -D <dir>/<run-id>
//   --out <file>   default scripts/lighthouse-baseline.json
//   --fresh        ignore the existing file's tolerances (otherwise kept as a minimum)
//
// Runs are ordered by folder path with numbers compared as numbers, so run ids
// sort oldest first and the newest run supplies the metrics.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildBaseline } from "./lib/lighthouse-baseline.mjs";

/** @param {string[]} argv */
function parseArgs(argv) {
  const args = { from: "", out: "scripts/lighthouse-baseline.json", fresh: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--from") args.from = argv[++i];
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--fresh") args.fresh = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return args;
}

/** @param {string} dir @returns {string[]} */
function findSummaries(dir) {
  if (!dir || !existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name === "summary.json")
    .map((e) => path.join(e.parentPath, e.name))
    .sort((a, b) => path.relative(dir, a).localeCompare(path.relative(dir, b), "en", { numeric: true }));
}

/**
 * @param {{ argv?: string[], log?: (line: string) => void }} [options]
 * @returns {Promise<number>} the exit code
 */
export async function main({ argv = process.argv.slice(2), log = console.log } = {}) {
  const args = parseArgs(argv);
  const files = findSummaries(args.from);
  if (!files.length) {
    log(`No summary.json under ${args.from || "(no --from given)"}.`);
    return 2;
  }
  const previous = !args.fresh && existsSync(args.out) ? JSON.parse(readFileSync(args.out, "utf8")) : undefined;
  const baseline = buildBaseline(
    files.map((f) => JSON.parse(readFileSync(f, "utf8"))),
    { previous },
  );
  mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
  writeFileSync(args.out, `${JSON.stringify(baseline, null, 2)}\n`);
  log(`Wrote ${args.out} from ${files.length} runs (newest: ${path.relative(args.from, files[files.length - 1])}).`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
