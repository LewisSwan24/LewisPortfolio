import { describe, expect, it } from "vitest";
import {
  compareToBaseline,
  extractMetrics,
  LIGHTHOUSE_PAGES,
  median,
  summarizeRuns,
  toMarkdown,
} from "../../scripts/lib/lighthouse-core.mjs";
import { parseArgs, slugFor } from "../../scripts/lighthouse-ci.mjs";

function lhr({ score = 0.9, lcp = 2000, tbt = 150, cls = 0.01, total = 800_000, js = 300_000 } = {}) {
  return {
    categories: { performance: { score } },
    audits: {
      "largest-contentful-paint": { numericValue: lcp },
      "total-blocking-time": { numericValue: tbt },
      "cumulative-layout-shift": { numericValue: cls },
      "total-byte-weight": { numericValue: total },
      "resource-summary": {
        details: {
          items: [
            { resourceType: "total", transferSize: total },
            { resourceType: "script", transferSize: js },
          ],
        },
      },
    },
  };
}

describe("pages", () => {
  it("measures the six agreed pages at their canonical URLs (English has no /en prefix)", () => {
    expect(LIGHTHOUSE_PAGES).toEqual(["/", "/projects", "/projects/walkie", "/zh/projects/maze", "/lab", "/hire"]);
  });
});

describe("extractMetrics", () => {
  it("reads score (0–100), LCP, TBT, CLS, total and JS transfer bytes", () => {
    expect(extractMetrics(lhr({ score: 0.77 }))).toEqual({
      score: 77,
      lcp: 2000,
      tbt: 150,
      cls: 0.01,
      totalBytes: 800_000,
      jsBytes: 300_000,
    });
  });

  it("treats a missing performance score as null rather than zero", () => {
    const report = lhr();
    (report.categories.performance as { score: number | null }).score = null;
    expect(extractMetrics(report).score).toBeNull();
  });
});

describe("median / summarizeRuns", () => {
  it("takes the middle value, or the mean of the two middle ones", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it("gives the median and the spread (max − min) per metric", () => {
    const runs = [lhr({ lcp: 2000, score: 0.9 }), lhr({ lcp: 2600, score: 0.8 }), lhr({ lcp: 2200, score: 0.85 })].map(
      extractMetrics,
    );
    const summary = summarizeRuns(runs);
    expect(summary.median.lcp).toBe(2200);
    expect(summary.median.score).toBe(85);
    expect(summary.spread.lcp).toBe(600);
    expect(summary.spread.score).toBe(10);
    expect(summary.runs).toBe(3);
  });
});

describe("compareToBaseline", () => {
  const results = {
    "/en": summarizeRuns([extractMetrics(lhr({ lcp: 2500, tbt: 400, score: 0.8 }))]),
    "/en/lab": summarizeRuns([extractMetrics(lhr())]),
  };

  it("only warns when there is no baseline yet", () => {
    const c = compareToBaseline(results, null);
    expect(c.status).toBe("warn-only");
    expect(c.regressions).toEqual([]);
  });

  it("passes when every metric is within its page's tolerance", () => {
    const baseline = {
      pages: {
        "/en": {
          metrics: { score: 82, lcp: 2400, tbt: 380, cls: 0.01, totalBytes: 800_000, jsBytes: 300_000 },
          tolerance: { score: 5, lcp: 300, tbt: 100, cls: 0.02, totalBytes: 20_000, jsBytes: 10_000 },
        },
      },
    };
    expect(compareToBaseline(results, baseline)).toMatchObject({ status: "pass", regressions: [] });
  });

  it("fails on a regression beyond tolerance and names the page and metric", () => {
    const baseline = {
      pages: {
        "/en": {
          metrics: { score: 90, lcp: 2000, tbt: 380, cls: 0.01, totalBytes: 800_000, jsBytes: 300_000 },
          tolerance: { score: 5, lcp: 300, tbt: 100, cls: 0.02, totalBytes: 20_000, jsBytes: 10_000 },
        },
      },
    };
    const c = compareToBaseline(results, baseline);
    expect(c.status).toBe("fail");
    expect(c.regressions).toEqual([
      { page: "/en", metric: "score", baseline: 90, current: 80, tolerance: 5 },
      { page: "/en", metric: "lcp", baseline: 2000, current: 2500, tolerance: 300 },
    ]);
  });

  it("does not fail a page the baseline does not cover, but lists it", () => {
    const c = compareToBaseline(results, { pages: {} });
    expect(c.status).toBe("pass");
    expect(c.unbaselined).toEqual(["/en", "/en/lab"]);
  });
});

describe("toMarkdown", () => {
  it("prints a row per page and says when it only warns", () => {
    const results = { "/en": summarizeRuns([extractMetrics(lhr({ lcp: 2430, tbt: 180, total: 1_234_567 }))]) };
    const md = toMarkdown(results, compareToBaseline(results, null));
    expect(md).toContain("| Page | Score | LCP | TBT | CLS | Transfer | JS |");
    expect(md).toContain("| /en | 90 | 2.43 s | 180 ms | 0.010 | 1206 KiB | 293 KiB |");
    expect(md).toMatch(/No baseline yet: this run only reports/);
  });

  it("lists regressions when it fails", () => {
    const results = { "/en": summarizeRuns([extractMetrics(lhr({ lcp: 4000 }))]) };
    const md = toMarkdown(
      results,
      compareToBaseline(results, {
        pages: {
          "/en": {
            metrics: { score: 90, lcp: 2000, tbt: 150, cls: 0.01, totalBytes: 800_000, jsBytes: 300_000 },
            tolerance: { score: 5, lcp: 300, tbt: 100, cls: 0.02, totalBytes: 20_000, jsBytes: 10_000 },
          },
        },
      }),
    );
    expect(md).toContain("Regressions beyond tolerance");
    expect(md).toContain("/en: lcp 2000 → 4000 (tolerance 300)");
  });
});

describe("lighthouse-ci CLI helpers", () => {
  it("parses its flags with defaults", () => {
    expect(parseArgs([])).toEqual({ base: "http://127.0.0.1:3100", runs: 3, out: "lighthouse-report", baseline: "scripts/lighthouse-baseline.json" });
    expect(parseArgs(["--base", "http://x:1", "--runs", "1", "--out", "o"])).toMatchObject({ base: "http://x:1", runs: 1, out: "o" });
    expect(() => parseArgs(["--nope"])).toThrow("Unknown argument: --nope");
  });

  it("turns a page path into a file-safe slug", () => {
    expect(slugFor("/")).toBe("root");
    expect(slugFor("/en")).toBe("en");
    expect(slugFor("/zh/projects/maze")).toBe("zh-projects-maze");
  });
});
