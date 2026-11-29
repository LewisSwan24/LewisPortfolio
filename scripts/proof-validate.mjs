// `pnpm proof:validate`: the proof and case-registry suites, then the
// maintenance report. Part of `pnpm automation:check`.
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

export const VALIDATION_SUITES = [
  "tests/lib/proof-registry.test.ts",
  "tests/lib/proof-validation.test.ts",
  "tests/lib/case-registry.test.ts",
];

/** @param {string} label @param {string} command @returns {number} exit code, 0 on success */
function run(label, command) {
  console.log(`\n${label}`);
  const result = spawnSync(command, { cwd: root, stdio: "inherit", shell: true });
  if (result.error) {
    console.error(result.error.message);
    return 1;
  }
  return result.status ?? 1;
}

export function main() {
  console.log("Proof validation gate");
  // Call vitest directly rather than through `pnpm test --run`: pnpm 9 (which CI
  // pins) parses --run as its own option and aborts with "Unknown option: 'run'",
  // while pnpm 10 forwards it. Invoking the binary is version-agnostic.
  const tests = run("Running proof & unified case registry validation tests...", `vitest run ${VALIDATION_SUITES.join(" ")}`);
  if (tests !== 0) return tests;
  const report = run("Running proof maintenance report...", `${pnpm} proof:maintenance`);
  if (report !== 0) return report;
  console.log("\nProof validation passed");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
