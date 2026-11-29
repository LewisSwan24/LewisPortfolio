// Visual verification: walks every public route in a real browser (desktop + mobile),
// takes full-page screenshots, records status / overflow / broken images / console errors /
// banned-claim hits, records a short walkthrough video, and writes report.json + report.md.
//
// Usage: node scripts/visual-verify.mjs [--base http://localhost:3000] [--out output/visual-verify]
// Exit 1 when any page has status >= 400, horizontal overflow, broken images or banned hits,
// or when /projects/vigil still answers 2xx.
import { mkdir, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { firstBannedSnippet, loadRules } from "./lib/banned-claims-core.mjs";
import {
  VIEWPORTS,
  VIGIL_ROUTES,
  buildJobs,
  orderRows,
  pageUrl,
  parseVisualArgs,
  reportMarkdown,
  routeSlug,
  summarize,
  vigilStatusOk,
} from "./lib/visual-verify-core.mjs";

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));

/**
 * @param {string} text rendered page text
 * @param {Array<{ re: string, why: string, rx: RegExp }>} rules
 */
export function bannedHitsIn(text, rules) {
  return rules.flatMap((rule) => {
    const snippet = firstBannedSnippet(text, rule);
    return snippet == null ? [] : [{ re: rule.re, why: rule.why, snippet }];
  });
}

/** @param {any} page */
async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await sleep(1500);
}

/** Scroll to the bottom in steps so lazy images and in-view reveals fire, then return to top. @param {any} page */
async function primeLazy(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await sleep(500);
}

/** @param {any} browser @param {{ base: string, out: string, rules: any[] }} ctx @param {import("./lib/visual-verify-core.mjs").Job} job */
async function checkPage(browser, { base, out, rules }, [locale, prefix, route, vpName]) {
  const url = pageUrl(base, prefix, route);
  const context = await browser.newContext({ .../** @type {any} */ (VIEWPORTS)[vpName], reducedMotion: "reduce" });
  const page = await context.newPage();
  /** @type {string[]} */
  const consoleErrors = [];
  page.on("console", (/** @type {any} */ m) => {
    if (m.type() === "error") consoleErrors.push(m.text().slice(0, 300));
  });
  page.on("pageerror", (/** @type {Error} */ e) => consoleErrors.push(`pageerror: ${String(e.message).slice(0, 300)}`));
  const file = `${locale}-${routeSlug(route)}-${vpName}.png`;
  /** @type {import("./lib/visual-verify-core.mjs").PageRow} */
  const row = { locale, route, viewport: vpName, url, file, status: null, title: "", overflow: false, brokenImages: [], consoleErrors, bannedHits: [], error: null };
  try {
    const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    row.status = res ? res.status() : null;
    await settle(page);
    await primeLazy(page);
    const m = await page.evaluate(() => ({
      title: document.title,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      scrollWidth: document.documentElement.scrollWidth,
      broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src || "(no src)"),
      text: document.body ? document.body.innerText : "",
    }));
    row.title = m.title;
    row.overflow = m.overflow;
    row.scrollWidth = m.scrollWidth;
    row.brokenImages = m.broken;
    row.bannedHits = bannedHitsIn(m.text, rules);
    await page.screenshot({ path: path.join(out, file), fullPage: true });
  } catch (e) {
    row.error = String(/** @type {Error} */ (e).message || e).split("\n")[0];
  }
  await context.close();
  return row;
}

/** @param {any} browser @param {string} base */
async function checkVigil(browser, base) {
  const context = await browser.newContext();
  const out = [];
  for (const route of VIGIL_ROUTES) {
    try {
      const res = await context.request.get(base + route, { maxRedirects: 0, timeout: 30000 });
      const status = res.status();
      out.push({ route, status, location: res.headers().location || null, ok: vigilStatusOk(status) });
    } catch (e) {
      out.push({ route, status: null, error: String(/** @type {Error} */ (e).message || e).split("\n")[0], ok: false });
    }
  }
  await context.close();
  return out;
}

/** @param {any} browser @param {string} base @param {string} out */
async function walkthrough(browser, base, out) {
  const videoDir = path.join(out, ".video-tmp");
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
    recordVideo: { dir: videoDir, size: { width: 1280, height: 800 } },
  });
  const page = await context.newPage();
  const go = async (/** @type {string} */ p) => {
    await page.goto(base + p, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(() => {});
    await settle(page);
  };
  const scroll = async (/** @type {number} */ steps, dy = 400, pause = 600) => {
    for (let i = 0; i < steps; i++) {
      await page.mouse.wheel(0, dy);
      await sleep(pause);
    }
  };
  await page.mouse.move(640, 400);
  await go("/");
  await sleep(1500);
  await scroll(10, 450, 700); // featured cases
  await go("/projects/walkie");
  await scroll(14, 500, 550);
  await go("/projects/maze");
  await scroll(6, 500, 600);
  await go("/vault");
  await scroll(4, 400, 600);
  await go("/zh");
  await scroll(5, 450, 600);
  await go("/zh/projects/onthebeat");
  await scroll(8, 500, 600);
  const video = page.video();
  await context.close();
  const target = path.join(out, "walkthrough.webm");
  await rm(target, { force: true });
  if (video) await rename(await video.path(), target);
  await rm(videoDir, { recursive: true, force: true });
  return target;
}

async function main() {
  const { base, out, concurrency } = parseVisualArgs(process.argv.slice(2));
  const rules = loadRules(repoRoot);
  const started = Date.now();
  await mkdir(out, { recursive: true });
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch();
  const jobs = buildJobs();

  /** @type {import("./lib/visual-verify-core.mjs").PageRow[]} */
  const pages = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (next < jobs.length) {
        const row = await checkPage(browser, { base, out, rules }, jobs[next++]);
        pages.push(row);
        console.log(
          `${row.status ?? "ERR"} ${row.viewport.padEnd(7)} ${row.url}${row.bannedHits.length ? `  banned:${row.bannedHits.length}` : ""}${row.overflow ? "  OVERFLOW" : ""}${row.brokenImages.length ? `  broken:${row.brokenImages.length}` : ""}`,
        );
      }
    }),
  );
  const ordered = orderRows(pages, jobs);

  const vigil = await checkVigil(browser, base);
  let video = null;
  try {
    video = await walkthrough(browser, base, out);
  } catch (e) {
    console.error("walkthrough failed:", /** @type {Error} */ (e).message);
  }
  await browser.close();

  const summary = summarize(ordered, vigil, { base, seconds: Math.round((Date.now() - started) / 1000), video: video ? path.basename(video) : null });
  await writeFile(path.join(out, "report.json"), JSON.stringify({ summary, vigil, pages: ordered }, null, 2));
  await writeFile(path.join(out, "report.md"), reportMarkdown(summary, vigil, ordered));

  const pngs = (await readdir(out)).filter((f) => f.endsWith(".png")).length;
  console.log(`\n${JSON.stringify(summary)}\n${pngs} PNGs in ${out}`);
  return summary.failedPages || !summary.vigilOk ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
