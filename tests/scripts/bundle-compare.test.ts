// @vitest-environment node
// v7.1 block 9: bundle sizes per route, saved by every CI build, and a PR's
// sizes compared with master's in the step summary. Reports only: the
// ceilings in bundle-stats.mjs stay the gate.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { bundleSnapshot, measureStaticDir, routeKey } from "../../scripts/lib/bundle-stats.mjs";
import { bundleCompareMarkdown, compareBundles } from "../../scripts/lib/bundle-compare.mjs";
import { main as compareMain } from "../../scripts/bundle-compare.mjs";
import { main as budgetMain } from "../../scripts/check-bundle-budget.mjs";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function tmp() {
  const d = mkdtempSync(path.join(tmpdir(), "bundle-compare-"));
  dirs.push(d);
  return d;
}

function makeStatic(files: Record<string, string>) {
  const root = tmp();
  for (const [rel, body] of Object.entries(files)) {
    const file = path.join(root, ".next", "static", rel);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, body);
  }
  return root;
}

function snap(routes: Record<string, number>, js = 300, css = 70) {
  return { version: 1, totalJsGzKb: js, totalCssGzKb: css, appCssGzKb: css - 1, routes };
}

describe("routeKey", () => {
  it("names an app chunk by its route, without the content hash", () => {
    expect(routeKey("chunks/app/[locale]/lab/page-0a1b2c3d4e5f6789.js")).toBe("[locale]/lab/page");
    expect(routeKey("chunks/app/layout-4b130333c01e3323.js")).toBe("layout");
    expect(routeKey("chunks/app/api/errors/route-555372076004cb2e.js")).toBe("api/errors/route");
    expect(routeKey("chunks/app/[locale]/page.js")).toBe("[locale]/page");
  });

  it("is null for chunks outside chunks/app", () => {
    expect(routeKey("chunks/framework-0a1b2c3d4e5f6789.js")).toBeNull();
    expect(routeKey("css/app-0a1b2c3d.css")).toBeNull();
  });
});

describe("measureStaticDir routes and totals", () => {
  it("records every app chunk by route and totals JS and CSS", () => {
    const root = makeStatic({
      "chunks/framework-aaaaaaaaaaaaaaaa.js": "x".repeat(4000),
      "chunks/app/[locale]/lab/page-bbbbbbbbbbbbbbbb.js": "y".repeat(3000),
      "chunks/app/layout-cccccccccccccccc.js": "z".repeat(2000),
      "css/app.css": ".a{color:red}",
    });
    const stats = measureStaticDir(path.join(root, ".next", "static"));
    expect(Object.keys(stats.routes).sort()).toEqual(["[locale]/lab/page", "layout"]);
    expect(stats.routes["layout"]).toBeGreaterThan(0);
    expect(stats.totalJsGzKb).toBeGreaterThan(stats.routes["layout"] + stats.routes["[locale]/lab/page"]);
  });

  it("snapshots to sorted keys rounded to 0.01 kB", () => {
    const s = bundleSnapshot({
      jsChunksCount: 2,
      largestJs: { file: "", gzKb: 0 },
      largestLazy3d: { file: "", gzKb: 0 },
      largestAppRoute: { file: "", gzKb: 0 },
      threeLeakedIntoRoute: false,
      appCssGzKb: 60.123,
      fontCssGzKb: 1,
      totalCssGzKb: 61.123,
      totalJsGzKb: 301.456,
      routes: { "z/page": 1.006, "a/page": 2.344 },
    });
    expect(s).toEqual({ version: 1, totalJsGzKb: 301.46, totalCssGzKb: 61.12, appCssGzKb: 60.12, routes: { "a/page": 2.34, "z/page": 1.01 } });
    expect(Object.keys(s.routes)).toEqual(["a/page", "z/page"]);
  });
});

describe("budget:check --json", () => {
  it("writes the snapshot and still prints the report", () => {
    const root = makeStatic({ "chunks/app/page-dddddddddddddddd.js": "console.log(1)" });
    const out = path.join(tmp(), "nested", "bundle-stats.json");
    const lines: string[] = [];
    expect(budgetMain({ root, argv: ["--json", out], log: (l: string) => lines.push(l), error: () => {} })).toBe(0);
    const written = JSON.parse(readFileSync(out, "utf8"));
    expect(written.version).toBe(1);
    expect(Object.keys(written.routes)).toEqual(["page"]);
    expect(lines.join("\n")).toContain("=== Bundle Budget Report ===");
  });

  it("writes the snapshot even when a ceiling fails, so the PR still has numbers", () => {
    let big = "";
    let seed = 7;
    while (big.length < 30 * 1024 * 2.2) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      big += seed.toString(16);
    }
    const root = makeStatic({ "chunks/app/page-eeeeeeeeeeeeeeee.js": big });
    const out = path.join(tmp(), "bundle-stats.json");
    expect(budgetMain({ root, argv: ["--json", out], log: () => {}, error: () => {} })).toBe(1);
    expect(JSON.parse(readFileSync(out, "utf8")).routes.page).toBeGreaterThan(22);
  });
});

describe("compareBundles", () => {
  it("lists changed routes by size of change, plus added and removed routes", () => {
    const cmp = compareBundles(
      snap({ "a/page": 10, "b/page": 5, "c/page": 3, gone: 1 }, 300, 70),
      snap({ "a/page": 10.05, "b/page": 4, "c/page": 4.5, fresh: 2 }, 301.2, 70),
    );
    expect(cmp.changed).toEqual([
      { route: "c/page", base: 3, head: 4.5, delta: 1.5 },
      { route: "b/page", base: 5, head: 4, delta: -1 },
    ]);
    expect(cmp.added).toEqual([{ route: "fresh", head: 2 }]);
    expect(cmp.removed).toEqual([{ route: "gone", base: 1 }]);
    expect(cmp.totals.js).toEqual({ base: 300, head: 301.2, delta: 1.2 });
    expect(cmp.totals.css).toEqual({ base: 70, head: 70, delta: 0 });
  });

  it("ignores changes under 0.1 kB", () => {
    expect(compareBundles(snap({ a: 1 }), snap({ a: 1.09 })).changed).toEqual([]);
    expect(compareBundles(snap({ a: 1 }), snap({ a: 1.1 })).changed).toHaveLength(1);
  });
});

describe("bundleCompareMarkdown", () => {
  it("prints totals and a table with signed changes", () => {
    const md = bundleCompareMarkdown(compareBundles(snap({ "c/page": 3, gone: 1 }), snap({ "c/page": 4.5, fresh: 2 }, 301.2)));
    expect(md).toContain("## Bundle size vs master");
    expect(md).toContain("Total JS: 300.00 → 301.20 kB gz (+1.20). Total CSS: 70.00 → 70.00 kB gz (0.00).");
    expect(md).toContain("| Route | master (kB gz) | this PR (kB gz) | Change |");
    expect(md).toContain("| c/page | 3.00 | 4.50 | +1.50 |");
    expect(md).toContain("| fresh | — | 2.00 | new |");
    expect(md).toContain("| gone | 1.00 | — | removed |");
  });

  it("says so when no route moved", () => {
    expect(bundleCompareMarkdown(compareBundles(snap({ a: 1 }), snap({ a: 1 })))).toContain("No route changed by 0.1 kB or more.");
  });
});

describe("bundle-compare main()", () => {
  function files(base: unknown, head: unknown) {
    const d = tmp();
    const b = path.join(d, "base.json");
    const h = path.join(d, "head.json");
    if (base) writeFileSync(b, JSON.stringify(base));
    if (head) writeFileSync(h, JSON.stringify(head));
    return ["--base", b, "--head", h];
  }

  it("prints the comparison and exits 0, even when a route grew", async () => {
    const lines: string[] = [];
    expect(await compareMain({ argv: files(snap({ a: 1 }), snap({ a: 9 })), log: (l: string) => lines.push(l) })).toBe(0);
    expect(lines.join("\n")).toContain("| a | 1.00 | 9.00 | +8.00 |");
  });

  it("says there is no master to compare with yet, and exits 0", async () => {
    const lines: string[] = [];
    expect(await compareMain({ argv: files(null, snap({ a: 1 })), log: (l: string) => lines.push(l) })).toBe(0);
    expect(lines.join("\n")).toContain("No master bundle stats to compare with yet.");
  });

  it("exits 2 when this build's stats are missing", async () => {
    expect(await compareMain({ argv: files(snap({ a: 1 }), null), log: () => {} })).toBe(2);
  });
});

describe("CI wiring", () => {
  const ci = readFileSync(path.join(process.cwd(), ".github", "workflows", "ci.yml"), "utf8");
  const quality = ci.slice(ci.indexOf("\n  quality:"), ci.indexOf("\n  e2e:"));

  it("saves this build's bundle stats for 90 days", () => {
    expect(quality).toContain("pnpm budget:check --json bundle-stats/bundle-stats.json");
    expect(quality).toMatch(/name: bundle-stats\s+path: bundle-stats\/\s+retention-days: 90/);
  });

  it("on a PR, fetches master's newest stats and writes the comparison to the step summary", () => {
    expect(quality).toMatch(/permissions:\s+contents: read\s+actions: read/);
    expect(quality).toContain("if: github.event_name == 'pull_request'");
    expect(quality).toMatch(/gh run list[^\n]*--branch master[^\n]*--status success/);
    expect(quality).toMatch(/gh run download "\$run_id"[^\n]*-n bundle-stats -D bundle-base/);
    expect(quality).toContain(
      'pnpm -s bundle:compare --base bundle-base/bundle-stats.json --head bundle-stats/bundle-stats.json >> "$GITHUB_STEP_SUMMARY"',
    );
  });
});
