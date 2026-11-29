/**
 * Guards authored CSS against unparseable experimental LightningCSS syntax
 * (such as `@container anchored(...)`) (`pnpm css:check`).
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findCssOffenders } from "./lib/css-guard.mjs";

/** @returns {number} exit code */
export function main({ root = process.cwd(), log = console.log, error = console.error } = {}) {
  const { files, offenders } = findCssOffenders(root);
  if (offenders.length > 0) {
    error("CSS compiler warning guard failed:");
    for (const line of offenders) error(`  - ${line}`);
    return 1;
  }
  log(`CSS zero-warning guard passed (${files} stylesheets inspected).`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
