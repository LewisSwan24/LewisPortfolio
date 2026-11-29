// @vitest-environment node
// v7.1 block 9: the committed Lighthouse baseline. Metrics come from the
// newest CI run; each tolerance is twice the spread seen across runs, never
// below a floor, and never below what the previous baseline allowed.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { compareToBaseline, toMarkdown } from "../../scripts/lib/lighthouse-core.mjs";
import { buildBaseline, TOLERANCE_FLOORS } from "../../scripts/lib/lighthouse-baseline.mjs";
import { main } from "../../scripts/lighthouse-baseline.mjs";

type M = { score: number; lcp: number; tbt: number; cls: number; totalBytes: number; jsBytes: number };

function metrics(over: Partial<M> = {}): M {
  return { score: 90, lcp: 3000, tbt: 40, cls: 0, totalBytes: 500_000, jsBytes: 200_000, ...over };
}

function summary(pages: Record<string, Partial<M>>) {
  return {
    results: Object.fromEntries(
      Object.entries(pages).map(([p, m]) => [p, { median: metrics(m), spread: metrics({ score: 0, lcp: 0 }), runs: 3 }]),
    ),
    comparison: { status: "warn-only", regressions: [], unbaselined: Object.keys(pages) },
  };
}

describe("buildBaseline", () => {
  it("takes each page's metrics from the newest run that measured it", () => {
    const b = buildBaseline([summary({ "/": { lcp: 3500.7 } }), summary({ "/": { lcp: 3871.4, score: 88 } })]);
    expect(b.pages["/"].metrics).toEqual({ score: 88, lcp: 3871, tbt: 40, cls: 0, totalBytes: 500_000, jsBytes: 200_000 });
  });

  it("sets each tolerance to twice the range of the medians across runs", () => {
    const b = buildBaseline([
      summary({ "/": { lcp: 3600, tbt: 20, score: 80 } }),
      summary({ "/": { lcp: 4400, tbt: 160, score: 92 } }),
      summary({ "/": { lcp: 4000, tbt: 40, score: 88 } }),
    ]);
    expect(b.pages["/"].tolerance.lcp).toBe(1600);
    expect(b.pages["/"].tolerance.tbt).toBe(280);
    expect(b.pages["/"].tolerance.score).toBe(24);
  });

  it("never goes below the floors, bytes as a share of the page's own weight", () => {
    const b = buildBaseline([summary({ "/": {} }), summary({ "/": {} })]);
    expect(TOLERANCE_FLOORS).toEqual({ score: 3, lcp: 250, tbt: 50, cls: 0.02, totalBytes: 0.03, jsBytes: 0.02 });
    expect(b.pages["/"].tolerance).toEqual({ score: 3, lcp: 250, tbt: 50, cls: 0.02, totalBytes: 15_000, jsBytes: 4_000 });
  });

  it("keeps a previous baseline's wider tolerance, so one fresh run cannot tighten it", () => {
    const previous = buildBaseline([summary({ "/": { lcp: 3000 } }), summary({ "/": { lcp: 3400 } })]);
    expect(previous.pages["/"].tolerance.lcp).toBe(800);
    const next = buildBaseline([summary({ "/": { lcp: 3900 } })], { previous });
    expect(next.pages["/"].metrics.lcp).toBe(3900);
    expect(next.pages["/"].tolerance.lcp).toBe(800);
  });

  it("includes a page measured in only some runs, and keeps a null metric as null", () => {
    const newest = summary({ "/": {}, "/lab": {} });
    (newest.results["/lab"].median as Record<string, number | null>).jsBytes = null;
    const b = buildBaseline([summary({ "/": {} }), newest]);
    expect(Object.keys(b.pages)).toEqual(["/", "/lab"]);
    expect(b.pages["/lab"].metrics.jsBytes).toBeNull();
    expect(b.pages["/lab"].tolerance.jsBytes).toBeNull();
  });

  it("writes the same bytes for the same input, pages sorted, CLS rounded", () => {
    const runs = [summary({ "/zh": { cls: 0.123456 }, "/": {} }), summary({ "/": {}, "/zh": { cls: 0.1 } })];
    const a = JSON.stringify(buildBaseline(runs));
    expect(JSON.stringify(buildBaseline(runs))).toBe(a);
    const b = buildBaseline(runs);
    expect(Object.keys(b.pages)).toEqual(["/", "/zh"]);
    expect(b.pages["/zh"].metrics.cls).toBe(0.1);
    expect(b.pages["/zh"].tolerance.cls).toBe(0.0469);
    expect(b.runs).toBe(2);
  });

  it("produces a file compareToBaseline gates on: inside tolerance passes, beyond fails", () => {
    const baseline = buildBaseline([summary({ "/": { lcp: 3000 } }), summary({ "/": { lcp: 3200 } })]);
    const at = (lcp: number) => ({ "/": { median: metrics({ lcp }), spread: metrics(), runs: 3 } });
    expect(compareToBaseline(at(3500), baseline).status).toBe("pass");
    expect(compareToBaseline(at(3700), baseline)).toMatchObject({
      status: "fail",
      regressions: [{ page: "/", metric: "lcp", baseline: 3200, current: 3700, tolerance: 400 }],
    });
  });
});

describe("a failing run says how to accept an intended change", () => {
  it("points at regenerating the baseline in the same PR", () => {
    const baseline = buildBaseline([summary({ "/": {} })]);
    const results = { "/": { median: metrics({ lcp: 9000 }), spread: metrics(), runs: 3 } };
    const md = toMarkdown(results, compareToBaseline(results, baseline));
    expect(md).toContain("If the change is intended, regenerate the baseline in this PR");
    expect(md).toContain("pnpm lighthouse:baseline --from");
  });
});

describe("lighthouse-baseline main()", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function tmp() {
    const d = mkdtempSync(path.join(tmpdir(), "lh-baseline-"));
    dirs.push(d);
    return d;
  }

  it("reads every summary.json under --from, oldest run id first, and writes --out", async () => {
    const from = tmp();
    // Run ids are the folder names `gh run download -D <from>/<id>` makes.
    for (const [id, lcp] of [["46269241055", 3900], ["46244302956", 3100], ["9", 9999]] as const) {
      mkdirSync(path.join(from, id, "lighthouse-report"), { recursive: true });
      writeFileSync(path.join(from, id, "lighthouse-report", "summary.json"), JSON.stringify(summary({ "/": { lcp } })));
    }
    const out = path.join(tmp(), "baseline.json");
    const lines: string[] = [];
    const code = await main({ argv: ["--from", from, "--out", out, "--fresh"], log: (l: string) => lines.push(l) });
    expect(code).toBe(0);
    const written = JSON.parse(readFileSync(out, "utf8"));
    expect(written.pages["/"].metrics.lcp).toBe(3900);
    expect(written.pages["/"].tolerance.lcp).toBe(2 * (9999 - 3100));
    expect(lines.join("\n")).toContain("3 runs");
  });

  it("keeps the existing file's tolerances unless --fresh", async () => {
    const from = tmp();
    mkdirSync(path.join(from, "1"), { recursive: true });
    writeFileSync(path.join(from, "1", "summary.json"), JSON.stringify(summary({ "/": { lcp: 4000 } })));
    const out = path.join(tmp(), "baseline.json");
    writeFileSync(out, JSON.stringify(buildBaseline([summary({ "/": { lcp: 3000 } }), summary({ "/": { lcp: 3500 } })])));
    expect(await main({ argv: ["--from", from, "--out", out], log: () => {} })).toBe(0);
    expect(JSON.parse(readFileSync(out, "utf8")).pages["/"].tolerance.lcp).toBe(1000);
  });

  it("exits 2 when there is nothing to build from", async () => {
    expect(await main({ argv: ["--from", tmp(), "--out", path.join(tmp(), "b.json")], log: () => {} })).toBe(2);
  });
});

describe("the committed baseline", () => {
  it("exists and covers the six measured pages, so the lighthouse job gates", async () => {
    const { LIGHTHOUSE_PAGES } = await import("../../scripts/lib/lighthouse-core.mjs");
    const file = JSON.parse(readFileSync(path.join(process.cwd(), "scripts", "lighthouse-baseline.json"), "utf8"));
    expect(Object.keys(file.pages).sort()).toEqual([...LIGHTHOUSE_PAGES].sort());
    for (const page of LIGHTHOUSE_PAGES) {
      expect(file.pages[page].metrics.lcp).toBeGreaterThan(0);
      expect(file.pages[page].tolerance.lcp).toBeGreaterThanOrEqual(250);
    }
  });
});
