// `pnpm proof:handoff`: runs proof:validate, then prints the handoff manifest.
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { handoffLines, readProofInputs } from "./lib/proof-sources.mjs";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

/** @returns {string} the manifest text */
export function manifest({ root = repoRoot, generatedAt = new Date().toISOString().slice(0, 10) } = {}) {
  return handoffLines({ ...readProofInputs(root), generatedAt }).join("\n");
}

function main() {
  console.log("Proof handoff manifest");
  console.log("Running validation gate before handoff...");
  const result = spawnSync(`${pnpm} proof:validate`, { cwd: repoRoot, stdio: "inherit", shell: true });
  if (result.error) {
    console.error(result.error.message);
    return 1;
  }
  if (result.status !== 0) return result.status ?? 1;
  console.log(`\n${manifest()}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
