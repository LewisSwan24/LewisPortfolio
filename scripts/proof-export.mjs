// `pnpm proof:export`: runs proof:handoff, then prints the handoff as Markdown
// (proof:bundle reads it from this script's output).
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { exportMarkdownLines, readProofInputs } from "./lib/proof-sources.mjs";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

/** @returns {string} the Markdown */
export function markdown({ root = repoRoot, generatedAt = new Date().toISOString().slice(0, 10) } = {}) {
  return exportMarkdownLines({ ...readProofInputs(root), generatedAt }).join("\n");
}

function main() {
  console.log("Running proof handoff before export...");
  const result = spawnSync(`${pnpm} proof:handoff`, { cwd: repoRoot, stdio: "inherit", shell: true });
  if (result.error) {
    console.error(result.error.message);
    return 1;
  }
  if (result.status !== 0) return result.status ?? 1;
  console.log(`\n${markdown()}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
