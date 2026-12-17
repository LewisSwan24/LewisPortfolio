// When the case files were last reviewed, for the telemetry manifest that /lab shows.
import fs from "node:fs";
import path from "node:path";

const DATE = (/** @type {string} */ key) => new RegExp(`${key}["']?\\s*:\\s*["'](\\d{4}-\\d{2}-\\d{2})["']`);

/**
 * Latest reviewedAt and earliest nextReviewAt across the case files, how many
 * files carry both dates and how many lack one.
 * @param {string[]} sources
 */
export function caseReviewCoverage(sources) {
  const dates = sources.map((src) => ({
    reviewedAt: src.match(DATE("reviewedAt"))?.[1] ?? "",
    nextReviewAt: src.match(DATE("nextReviewAt"))?.[1] ?? "",
  }));
  const complete = dates.filter((d) => d.reviewedAt && d.nextReviewAt);
  return {
    reviewedAt: complete.map((d) => d.reviewedAt).sort().at(-1) ?? "",
    nextReviewAt: complete.map((d) => d.nextReviewAt).sort()[0] ?? "",
    trackedEntries: complete.length,
    missingReviewMetadata: dates.length - complete.length,
  };
}

/** @param {string} root */
export function readCaseReviewCoverage(root) {
  const dir = path.join(root, "src", "data", "cases");
  return caseReviewCoverage(
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".ts") && f !== "index.ts")
      .map((f) => fs.readFileSync(path.join(dir, f), "utf8")),
  );
}
