// `pnpm proof:bundle`: runs proof:export and writes its Markdown plus a
// release manifest to docs/proof-release/<date>/.
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleManifest, extractHandoffMarkdown, readProofInputs } from "./lib/proof-sources.mjs";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

/**
 * @param {{ root?: string, exportOutput: string }} input
 * @returns {string[]} the two written paths, relative to root
 */
export function writeBundle({ root = repoRoot, exportOutput }) {
  const markdown = extractHandoffMarkdown(exportOutput);
  if (!markdown) throw new Error("Could not find proof handoff Markdown in proof:export output.");
  const generatedAt = markdown.match(/^Generated: ([^\n]+)$/m)?.[1] ?? new Date().toISOString().slice(0, 10);
  const { roleIds, claimIds, anchors } = readProofInputs(root);
  const { manifest, json } = bundleManifest({ generatedAt, markdown, roleIds, claimIds, anchors });
  mkdirSync(join(root, manifest.outputDir), { recursive: true });
  const written = [
    `${manifest.outputDir}/${manifest.artifacts[0].filename}`,
    `${manifest.outputDir}/${manifest.artifacts[1].filename}`,
  ];
  writeFileSync(join(root, written[0]), markdown, "utf8");
  writeFileSync(join(root, written[1]), json, "utf8");
  return written;
}

function main() {
  console.log("Proof release bundle");
  console.log("Running proof export before bundle...");
  const result = spawnSync(`${pnpm} proof:export`, { cwd: repoRoot, encoding: "utf8", shell: true });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) {
    console.error(result.error.message);
    return 1;
  }
  if (result.status !== 0) return result.status ?? 1;
  try {
    const written = writeBundle({ exportOutput: result.stdout });
    console.log("\nProof release bundle written");
    for (const file of written) console.log(`- ${file}`);
    return 0;
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
