/**
 * `pnpm agent:check`: self-audit of the agent-facing surface.
 * - Machine-readable endpoints exist (/llms.txt, /llms-full.txt, /.well-known/mcp.json, /api/mcp)
 * - Next.js rewrites and middleware exclude dotted discovery endpoints (.*\\..*)
 * - Unlisted case slugs never leak into semantic index ids
 * - The MCP and search/llms Vitest suites pass
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { staticProblems } from "./lib/agent-readiness-core.mjs";

export const READINESS_SUITES = ["tests/lib/search-and-llms.test.ts", "tests/lib/mcp-protocol-invariants.test.ts"];

/** @param {string} root @returns {(suites: string[]) => number} */
const vitestRunner = (root) => (suites) => {
  const vitestBin = path.join(root, "node_modules", "vitest", "vitest.mjs");
  const result = spawnSync(process.execPath, [vitestBin, "run", ...suites], { cwd: root, stdio: "inherit" });
  return result.status ?? 1;
};

/**
 * @param {{ root?: string, runSuites?: (suites: string[]) => number, log?: (l: string) => void, error?: (l: string) => void }} [options]
 * @returns {number} exit code
 */
export function main({ root = process.cwd(), runSuites, log = console.log, error = console.error } = {}) {
  const problems = staticProblems(root);
  if (problems.length) {
    for (const p of problems) error(p);
    return 1;
  }
  const status = (runSuites ?? vitestRunner(root))(READINESS_SUITES);
  if (status !== 0) return status;
  const sem = JSON.parse(fs.readFileSync(path.join(root, "src/data/ai/semantic-index.generated.json"), "utf8"));
  log(`Agent readiness check passed (${Object.keys(sem.entries || {}).length} semantic chunks, 0 leaks, MCP/LLMs contracts verified).`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
