// pnpm a11y:report — axe on every public page of a running server, in light
// and dark (v7.1 block 8). Pages come from the server's own /sitemap.xml, so
// a new page is checked without editing a list.
//
//   --base <url>         server to check (default http://127.0.0.1:3000)
//   --out <dir>          where report.json and report.md go (default output/a11y)
//   --concurrency <n>    pages checked at once (default 4)
//
// Exits 1 on any serious or critical violation, or a page that fails to load;
// 2 when the sitemap cannot be read.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { A11Y_TAGS, blocking, parseA11yArgs, parseSitemap, reportMarkdown, summarize, VIEWS } from "./lib/a11y-core.mjs";

/** Playwright + axe, loaded only when the script really runs. */
async function playwrightRunner() {
  const { chromium } = await import("@playwright/test");
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const browser = await chromium.launch();
  return {
    async runPage(url, theme, width) {
      const phone = width < 768;
      const context = await browser.newContext({
        colorScheme: theme,
        reducedMotion: "reduce",
        viewport: { width, height: phone ? 844 : 900 },
        ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : {}),
      });
      // next-themes reads its choice from localStorage before first paint.
      await context.addInitScript((t) => {
        try {
          localStorage.setItem("theme", t);
          localStorage.setItem("theme-manual", "1");
        } catch {}
      }, theme);
      const page = await context.newPage();
      try {
        const res = await page.goto(url, { waitUntil: "load", timeout: 45000 });
        if (!res || res.status() >= 400) throw new Error(`HTTP ${res ? res.status() : "no response"}`);
        const type = res.headers()["content-type"] ?? "";
        if (!type.includes("text/html")) return { skipped: type.split(";")[0] || "unknown" };
        await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
        return await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
      } finally {
        await context.close();
      }
    },
    close: () => browser.close(),
  };
}

/**
 * @param {{
 *   argv?: string[],
 *   fetchImpl?: (url: string) => Promise<Response>,
 *   runPage?: (url: string, theme: string, width: number) => Promise<{ violations?: any[], skipped?: string }>,
 *   log?: (line: string) => void,
 * }} [options]
 * @returns {Promise<number>} the exit code
 */
export async function main({ argv = process.argv.slice(2), fetchImpl = fetch, runPage, log = console.log } = {}) {
  const args = parseA11yArgs(argv);
  let paths;
  try {
    const res = await fetchImpl(`${args.base}/sitemap.xml`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    paths = parseSitemap(await res.text());
  } catch (err) {
    log(`Could not read ${args.base}/sitemap.xml: ${err.message ?? err}`);
    return 2;
  }
  if (!paths.length) {
    log(`No pages in ${args.base}/sitemap.xml`);
    return 2;
  }

  const runner = runPage ? { runPage, close: async () => {} } : await playwrightRunner();
  const jobs = paths.flatMap((p) => VIEWS.map((view) => ({ path: p, ...view })));
  const rows = new Array(jobs.length);
  let next = 0;
  try {
    await Promise.all(
      Array.from({ length: Math.min(args.concurrency, jobs.length) }, async () => {
        while (next < jobs.length) {
          const i = next++;
          const { path: p, theme, width } = jobs[i];
          try {
            rows[i] = summarize(p, theme, await runner.runPage(`${args.base}${p}`, theme, width), undefined, width);
          } catch (err) {
            rows[i] = summarize(p, theme, null, String(err?.message ?? err).split("\n")[0], width);
          }
        }
      }),
    );
  } finally {
    await runner.close();
  }

  const blocked = blocking(rows);
  const md = reportMarkdown(rows, { base: args.base });
  mkdirSync(args.out, { recursive: true });
  const summary = {
    base: args.base,
    checks: rows.length,
    clean: rows.filter((r) => !r.error && !r.skipped && !r.rules.length).length,
    skipped: rows.filter((r) => r.skipped).length,
    blocking: blocked.length,
  };
  writeFileSync(path.join(args.out, "report.json"), `${JSON.stringify({ summary, blocking: blocked, rows }, null, 2)}\n`);
  writeFileSync(path.join(args.out, "report.md"), md);
  log(md);
  return blocked.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
