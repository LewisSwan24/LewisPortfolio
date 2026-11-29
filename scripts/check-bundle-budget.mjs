/**
 * Build-output JS & CSS bundle budget gate (`pnpm budget:check`).
 * Reads `.next/static` after `next build` and fails if shared/vendor chunks,
 * per-route app chunks (`chunks/app/`), authored App/UI CSS, or total CSS
 * regress past performance budgets. The measuring lives in lib/bundle-stats.mjs.
 *
 *   --json <file>   also write the per-route snapshot that `pnpm bundle:compare`
 *                   reads (v7.1 block 9), even when a budget fails
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { budgetFailures, budgetReportLines, bundleSnapshot, measureStaticDir } from "./lib/bundle-stats.mjs";

/**
 * @param {{ root?: string, argv?: string[], log?: (line: string) => void, error?: (line: string) => void }} [options]
 * @returns {number} exit code
 */
export function main({ root = process.cwd(), argv = [], log = console.log, error = console.error } = {}) {
  let jsonOut = "";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--json") jsonOut = argv[++i];
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  const staticDir = path.join(root, ".next", "static");
  if (!fs.existsSync(staticDir)) {
    error("Missing .next/static — run `pnpm build` before `pnpm budget:check`.");
    return 1;
  }
  const stats = measureStaticDir(staticDir);
  for (const line of budgetReportLines(stats)) log(line);
  if (jsonOut) {
    fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
    fs.writeFileSync(jsonOut, `${JSON.stringify(bundleSnapshot(stats), null, 2)}
`);
  }
  const failures = budgetFailures(stats);
  if (failures.length > 0) {
    error("\nBundle budget violations:\n - " + failures.join("\n - "));
    return 1;
  }
  log("\nBundle budget check passed.");
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main({ argv: process.argv.slice(2) });
}
