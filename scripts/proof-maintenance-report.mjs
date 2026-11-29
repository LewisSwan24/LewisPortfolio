// `pnpm proof:maintenance`: how many proof entries are due for review, read
// from the case files' reviewedAt / nextReviewAt.
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { maintenanceReportLines, readProofInputs } from "./lib/proof-sources.mjs";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

/** @returns {string} the report text */
export function report({ root = repoRoot, generatedAt = new Date().toISOString().slice(0, 10) } = {}) {
  return maintenanceReportLines({ ...readProofInputs(root), generatedAt }).join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(report());
}
