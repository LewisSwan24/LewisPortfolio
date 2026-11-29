// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  FOLDER_BUDGET_BYTES,
  TOTAL_BUDGET_BYTES,
  budgetReport,
  ffmpegArgs,
  fmtKB,
  fmtMB,
  keepImageOutput,
  keepVideoOutput,
  needsImageOptimization,
  needsVideoOptimization,
} from "../../scripts/lib/media-budget.mjs";
import { main as mediaMain } from "../../scripts/optimize-media.mjs";
import {
  LOCALES,
  ROUTES,
  VIEWPORTS,
  VIGIL_ROUTES,
  buildJobs,
  isFailedRow,
  orderRows,
  pageUrl,
  parseVisualArgs,
  reportMarkdown,
  routeSlug,
  summarize,
  vigilStatusOk,
} from "../../scripts/lib/visual-verify-core.mjs";
import { bannedHitsIn } from "../../scripts/visual-verify.mjs";

const roots: string[] = [];

function makeRoot(files: Record<string, string | Buffer>) {
  const root = mkdtempSync(join(tmpdir(), "portfolio-media-"));
  roots.push(root);
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), body);
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const MB = 1024 * 1024;

describe("media budget rules", () => {
  it("formats sizes the way the report always has", () => {
    expect(fmtMB(3 * MB)).toBe("3.00 MB");
    expect(fmtKB(1536)).toBe("1.5 KB");
  });

  it("only touches images over 250 KB and videos over 1.5 MB", () => {
    expect(needsImageOptimization(250 * 1024 - 1)).toBe(false);
    expect(needsImageOptimization(250 * 1024)).toBe(true);
    expect(needsVideoOptimization(1.5 * MB - 1)).toBe(false);
    expect(needsVideoOptimization(1.5 * MB)).toBe(true);
  });

  it("keeps an output only when it saves at least 5% (images) or 10% (video)", () => {
    expect(keepImageOutput(1000, 950)).toBe(false);
    expect(keepImageOutput(1000, 949)).toBe(true);
    expect(keepVideoOutput(1000, 900)).toBe(false);
    expect(keepVideoOutput(1000, 899)).toBe(true);
  });

  it("encodes video at 854 px wide, 24 fps, faststart", () => {
    const args = ffmpegArgs("in.mp4", "in.mp4.opt.mp4");
    expect(args.slice(0, 3)).toEqual(["-y", "-i", "in.mp4"]);
    expect(args).toEqual(expect.arrayContaining(["-r", "24", "+faststart", "scale='min(854,iw)':-2"]));
    expect(args.at(-1)).toBe("in.mp4.opt.mp4");
  });

  it("reports each folder and the total, and names folders and totals over budget", () => {
    const report = budgetReport([
      { name: "walkie", sizes: [1 * MB, 1 * MB] },
      { name: "maze", sizes: [FOLDER_BUDGET_BYTES + 1] },
    ]);
    expect(report.total).toBe(2 * MB + FOLDER_BUDGET_BYTES + 1);
    expect(report.lines[0]).toBe("\n=== Project Media Asset Budgets ===");
    expect(report.lines[1]).toBe("  walkie         |  2 files |  2.00 MB | OK");
    expect(report.lines[2]).toMatch(/^ {2}maze {11}\| {2}1 files \| +3\.00 MB \| OVER$/);
    expect(report.violations).toEqual(["maze (3.00 MB > 3.00 MB)"]);

    const huge = budgetReport(Array.from({ length: 5 }, (_, i) => ({ name: `f${i}`, sizes: [2.9 * MB] })));
    expect(huge.total).toBeGreaterThan(TOTAL_BUDGET_BYTES);
    expect(huge.violations).toEqual(["TOTAL (14.50 MB > 12.00 MB)"]);
  });
});

describe("optimize-media main", () => {
  it("in --check mode measures public/projects and fails over budget", async () => {
    const root = makeRoot({
      "public/projects/walkie/a.png": Buffer.alloc(1024),
      "public/projects/maze/v.mp4": Buffer.alloc(FOLDER_BUDGET_BYTES + 10),
      "public/projects/readme.txt": "loose files are not a folder",
    });
    const lines: string[] = [];
    const errors: string[] = [];
    const code = await mediaMain({ root, checkOnly: true, log: (l: string) => lines.push(l), error: (l: string) => errors.push(l) });
    expect(code).toBe(1);
    expect(lines.join("\n")).toContain("walkie");
    expect(errors.join("\n")).toContain("maze (3.00 MB > 3.00 MB)");
  });

  it("leaves small images alone and passes", async () => {
    const root = makeRoot({ "public/projects/walkie/a.png": Buffer.alloc(2048) });
    const lines: string[] = [];
    expect(await mediaMain({ root, checkOnly: false, log: (l: string) => lines.push(l), error: () => {} })).toBe(0);
    expect(lines).toContain("Total saved: 0.00 MB");
    expect(lines.at(-1)).toBe("\nMedia budget check passed.");
  });

  it("the real project media are within budget", async () => {
    expect(await mediaMain({ root: process.cwd(), checkOnly: true, log: () => {}, error: () => {} })).toBe(0);
  });
});

describe("visual-verify core", () => {
  it("parses --base, --out and --concurrency with defaults", () => {
    expect(parseVisualArgs([], "/repo")).toEqual({ base: "http://localhost:3000", out: resolve("/repo", "output/visual-verify"), concurrency: 4 });
    expect(parseVisualArgs(["--base", "https://x.test/", "--concurrency", "2", "--out"], "/repo")).toMatchObject({
      base: "https://x.test",
      concurrency: 2,
      out: resolve("/repo", "output/visual-verify"),
    });
  });

  it("builds one job per locale, route and viewport, in that order", () => {
    const jobs = buildJobs();
    expect(jobs).toHaveLength(LOCALES.length * ROUTES.length * Object.keys(VIEWPORTS).length);
    expect(jobs[0]).toEqual(["en", "", "/", "desktop"]);
    expect(jobs[1]).toEqual(["en", "", "/", "mobile"]);
    expect(jobs.at(-1)![0]).toBe("zh");
  });

  it("makes URLs and file slugs for both locales", () => {
    expect(pageUrl("http://h", "", "/")).toBe("http://h/");
    expect(pageUrl("http://h", "/zh", "/")).toBe("http://h/zh");
    expect(pageUrl("http://h", "/zh", "/projects/maze")).toBe("http://h/zh/projects/maze");
    expect(routeSlug("/")).toBe("home");
    expect(routeSlug("/studio/replay")).toBe("studio-replay");
  });

  it("accepts a retired Vigil route only as gone or redirected", () => {
    expect(VIGIL_ROUTES).toEqual(["/projects/vigil", "/zh/projects/vigil"]);
    expect([404, 410, 301, 308].map(vigilStatusOk)).toEqual([true, true, true, true]);
    expect([200, 500, null].map(vigilStatusOk)).toEqual([false, false, false]);
  });

  const row = (over: Record<string, unknown> = {}) => ({
    locale: "en",
    route: "/",
    viewport: "desktop",
    url: "http://h/",
    file: "en-home-desktop.png",
    status: 200,
    title: "",
    overflow: false,
    brokenImages: [] as string[],
    consoleErrors: [] as string[],
    bannedHits: [] as Array<{ re: string; why: string; snippet: string }>,
    error: null as string | null,
    ...over,
  });

  it("fails a page on status, overflow, broken images, banned words or an error, but not console noise", () => {
    expect(isFailedRow(row())).toBe(false);
    expect(isFailedRow(row({ consoleErrors: ["x"] }))).toBe(false);
    expect(isFailedRow(row({ status: 404 }))).toBe(true);
    expect(isFailedRow(row({ status: null }))).toBe(true);
    expect(isFailedRow(row({ overflow: true }))).toBe(true);
    expect(isFailedRow(row({ brokenImages: ["a.png"] }))).toBe(true);
    expect(isFailedRow(row({ bannedHits: [{ re: "x", why: "y", snippet: "z" }] }))).toBe(true);
    expect(isFailedRow(row({ error: "timeout" }))).toBe(true);
  });

  it("puts finished rows back in job order", () => {
    const jobs = buildJobs();
    const rows = [row({ viewport: "mobile" }), row({ locale: "zh", route: "/about" }), row()];
    expect(orderRows(rows, jobs).map((r: { locale: string; viewport: string }) => `${r.locale}-${r.viewport}`)).toEqual([
      "en-desktop",
      "en-mobile",
      "zh-desktop",
    ]);
  });

  it("summarises and writes a Markdown report with pipes escaped", () => {
    const pages = [row(), row({ status: 500, consoleErrors: ["e"] }), row({ bannedHits: [{ re: "a|b", why: "w", snippet: "s" }] })];
    const vigil = [{ route: "/projects/vigil", status: 404, location: null, ok: true }];
    const summary = summarize(pages, vigil, { base: "http://h", seconds: 12, video: "walkthrough.webm" });
    expect(summary).toMatchObject({ pages: 3, failedPages: 2, status4xx5xx: 1, consoleErrors: 1, bannedHits: 1, vigilOk: true, video: "walkthrough.webm" });
    const md = reportMarkdown(summary, vigil, pages);
    expect(md).toContain("# Visual verify — http://h");
    expect(md).toContain("3 page checks in 12s. Failing: 2.");
    expect(md).toContain("| /projects/vigil | 404 |  | yes |");
    expect(md).toContain("`a\\|b`");
  });
});

describe("visual-verify script", () => {
  it("collects banned hits with a snippet for each rule that matches", () => {
    const rules = [
      { re: "Acme", why: "no", rx: /Acme/ },
      { re: "Zed", why: "no", rx: /Zed/ },
    ];
    expect(bannedHitsIn("we won Acme gold", rules)).toEqual([{ re: "Acme", why: "no", snippet: "we won Acme gold" }]);
  });
});
