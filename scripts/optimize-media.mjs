/**
 * Idempotent media optimization & budget gate for public/projects/**.
 *
 * Modes:
 *   node scripts/optimize-media.mjs          -> optimize oversized images & mp4 in-place
 *   node scripts/optimize-media.mjs --check  -> enforce per-folder & total size budgets
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { walkFiles } from "./lib/bundle-stats.mjs";
import {
  MAX_IMAGE_WIDTH,
  budgetReport,
  ffmpegArgs,
  fmtKB,
  fmtMB,
  keepImageOutput,
  keepVideoOutput,
  needsImageOptimization,
  needsVideoOptimization,
} from "./lib/media-budget.mjs";

/** @param {string} root @param {string} filePath @param {(l: string) => void} log */
async function optimizeImage(root, filePath, log) {
  const ext = path.extname(filePath).toLowerCase();
  const before = fs.statSync(filePath).size;
  if (!needsImageOptimization(before) || ![".png", ".jpg", ".jpeg"].includes(ext)) return 0;

  const { default: sharp } = await import("sharp");
  const input = fs.readFileSync(filePath);
  const meta = await sharp(input).metadata();
  const pipeline = sharp(input).rotate();
  if (meta.width && meta.width > MAX_IMAGE_WIDTH) pipeline.resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true });
  const output =
    ext === ".png"
      ? await pipeline.png({ compressionLevel: 9, palette: true, quality: 85, effort: 10 }).toBuffer()
      : await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();

  if (!keepImageOutput(before, output.length)) return 0;
  fs.writeFileSync(filePath, output);
  log(`  OPT IMAGE: ${path.relative(root, filePath).replace(/\\/g, "/")}  ${fmtKB(before)} -> ${fmtKB(output.length)}`);
  return before - output.length;
}

/** @param {string} root @param {string} filePath @param {(l: string) => void} log */
function optimizeVideo(root, filePath, log) {
  const before = fs.statSync(filePath).size;
  if (!needsVideoOptimization(before)) return 0;
  const tmp = `${filePath}.opt.mp4`;
  try {
    execFileSync("ffmpeg", ffmpegArgs(filePath, tmp), { stdio: "ignore" });
    const after = fs.statSync(tmp).size;
    if (keepVideoOutput(before, after)) {
      fs.renameSync(tmp, filePath);
      log(`  OPT VIDEO: ${path.relative(root, filePath).replace(/\\/g, "/")}  ${fmtKB(before)} -> ${fmtKB(after)}`);
      return before - after;
    }
    fs.unlinkSync(tmp);
  } catch (err) {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    console.warn(`  SKIP VIDEO (ffmpeg unavailable or failed): ${path.basename(filePath)} (${err instanceof Error ? err.message : err})`);
  }
  return 0;
}

/** @param {string} projectsDir */
function folderSizes(projectsDir) {
  return fs
    .readdirSync(projectsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .map((name) => ({ name, sizes: walkFiles(path.join(projectsDir, name)).map((f) => fs.statSync(f).size) }));
}

/**
 * @param {{ root?: string, checkOnly?: boolean, log?: (l: string) => void, error?: (l: string) => void }} [options]
 * @returns {Promise<number>} exit code
 */
export async function main({ root = process.cwd(), checkOnly = false, log = console.log, error = console.error } = {}) {
  const projectsDir = path.join(root, "public", "projects");
  if (!checkOnly) {
    log("Running media optimization pipeline...");
    let saved = 0;
    for (const file of walkFiles(projectsDir)) {
      const ext = path.extname(file).toLowerCase();
      if (ext === ".png" || ext === ".jpg" || ext === ".jpeg") saved += await optimizeImage(root, file, log);
      else if (ext === ".mp4") saved += optimizeVideo(root, file, log);
    }
    log(`Total saved: ${fmtMB(saved)}`);
  }

  const { lines, violations } = budgetReport(folderSizes(projectsDir));
  for (const line of lines) log(line);
  if (violations.length > 0) {
    error("\nMedia budget violations:\n - " + violations.join("\n - "));
    return 1;
  }
  log("\nMedia budget check passed.");
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main({ checkOnly: process.argv.includes("--check") });
}
