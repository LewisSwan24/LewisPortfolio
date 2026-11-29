/**
 * Build-output JS & CSS bundle budget gate (`pnpm budget:check`).
 * Reads `.next/static` after `next build` and fails if shared/vendor chunks,
 * per-route app chunks (`chunks/app/`), authored App/UI CSS, or total CSS
 * regress past performance budgets. The measuring lives in lib/bundle-stats.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { budgetFailures, budgetReportLines, measureStaticDir } from "./lib/bundle-stats.mjs";

/** @returns {number} exit code */
export function main({ root = process.cwd(), log = console.log, error = console.error } = {}) {
  const staticDir = path.join(root, ".next", "static");
  if (!fs.existsSync(staticDir)) {
    error("Missing .next/static — run `pnpm build` before `pnpm budget:check`.");
    return 1;
  }
  const stats = measureStaticDir(staticDir);
  for (const line of budgetReportLines(stats)) log(line);
  const failures = budgetFailures(stats);
  if (failures.length > 0) {
    error("\nBundle budget violations:\n - " + failures.join("\n - "));
    return 1;
  }
  log("\nBundle budget check passed.");
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
