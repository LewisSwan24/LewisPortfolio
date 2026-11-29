// Thresholds and the budget report behind `pnpm media:optimize` and
// `pnpm media:check` (public/projects/**).

export const IMAGE_THRESHOLD_BYTES = 250 * 1024;
export const VIDEO_THRESHOLD_BYTES = 1.5 * 1024 * 1024;
export const MAX_IMAGE_WIDTH = 1600;
export const FOLDER_BUDGET_BYTES = 3.0 * 1024 * 1024;
export const TOTAL_BUDGET_BYTES = 12.0 * 1024 * 1024;

export const fmtMB = (/** @type {number} */ bytes) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
export const fmtKB = (/** @type {number} */ bytes) => `${(bytes / 1024).toFixed(1)} KB`;

export const needsImageOptimization = (/** @type {number} */ bytes) => bytes >= IMAGE_THRESHOLD_BYTES;
export const needsVideoOptimization = (/** @type {number} */ bytes) => bytes >= VIDEO_THRESHOLD_BYTES;

/** A re-encode is kept only when it saves at least 5%. */
export const keepImageOutput = (/** @type {number} */ before, /** @type {number} */ after) => after < before * 0.95;
/** A video re-encode is kept only when it saves at least 10%. */
export const keepVideoOutput = (/** @type {number} */ before, /** @type {number} */ after) => after < before * 0.9;

/** H.264 at CRF 32 capped at 420 kbit/s, 24 fps, at most 854 px wide, AAC 64k. */
export function ffmpegArgs(/** @type {string} */ input, /** @type {string} */ output) {
  return [
    "-y", "-i", input,
    "-c:v", "libx264", "-crf", "32", "-maxrate", "420k", "-bufsize", "840k", "-preset", "slow",
    "-r", "24", "-pix_fmt", "yuv420p", "-vf", "scale='min(854,iw)':-2", "-movflags", "+faststart",
    "-c:a", "aac", "-b:a", "64k",
    output,
  ];
}

/**
 * @param {Array<{ name: string, sizes: number[] }>} folders one per case folder, sorted by name
 * @returns {{ lines: string[], violations: string[], total: number }}
 */
export function budgetReport(folders) {
  let total = 0;
  const lines = ["\n=== Project Media Asset Budgets ==="];
  const violations = [];
  for (const { name, sizes } of folders) {
    const bytes = sizes.reduce((sum, s) => sum + s, 0);
    total += bytes;
    const over = bytes > FOLDER_BUDGET_BYTES;
    lines.push(`  ${name.padEnd(14)} | ${String(sizes.length).padStart(2)} files | ${fmtMB(bytes).padStart(8)} | ${over ? "OVER" : "OK"}`);
    if (over) violations.push(`${name} (${fmtMB(bytes)} > ${fmtMB(FOLDER_BUDGET_BYTES)})`);
  }
  lines.push(`  TOTAL          | ${fmtMB(total)} (budget: ${fmtMB(TOTAL_BUDGET_BYTES)})`);
  if (total > TOTAL_BUDGET_BYTES) violations.push(`TOTAL (${fmtMB(total)} > ${fmtMB(TOTAL_BUDGET_BYTES)})`);
  return { lines, violations, total };
}
