// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it } from "vitest";
import {
  BUNDLE_BUDGETS,
  budgetFailures,
  budgetReportLines,
  isFontManifestCss,
  isThreeChunk,
  measureStaticDir,
  walkFiles,
} from "../../scripts/lib/bundle-stats.mjs";
import { main as budgetMain } from "../../scripts/check-bundle-budget.mjs";
import { buildManifest, main as telemetryMain } from "../../scripts/build-telemetry-manifest.mjs";

const roots: string[] = [];

function makeRoot(files: Record<string, string | Buffer>) {
  const root = mkdtempSync(join(tmpdir(), "portfolio-bundle-"));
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

/** Text that gzips to roughly `kb` kilobytes: random hex barely compresses. */
function incompressible(kb: number) {
  let out = "";
  let seed = 7;
  while (out.length < kb * 1024 * 2.2) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    out += seed.toString(16);
  }
  return out;
}

const gzKb = (text: string) => gzipSync(Buffer.from(text)).length / 1024;

const sink = () => {
  const lines: string[] = [];
  return { lines, log: (l: string) => lines.push(l) };
};

describe("chunk classification", () => {
  it("treats a stylesheet of only @font-face rules as the font manifest", () => {
    expect(isFontManifestCss("  @font-face{font-family:x}")).toBe(true);
    expect(isFontManifestCss("@font-face{font-family:x} /* tailwindcss */")).toBe(false);
    expect(isFontManifestCss(".a{color:red}")).toBe(false);
  });

  it("spots a three.js chunk only when both renderer and geometry are present", () => {
    expect(isThreeChunk("new WebGLRenderer(); new BufferGeometry()")).toBe(true);
    expect(isThreeChunk("WebGLRenderer only")).toBe(false);
  });

  it("walks nested folders and returns nothing for a missing one", () => {
    const root = makeRoot({ "a/b/c.js": "x", "a/d.css": "y" });
    expect(walkFiles(join(root, "a")).map((f) => f.slice(root.length).replace(/\\/g, "/")).sort()).toEqual([
      "/a/b/c.js",
      "/a/d.css",
    ]);
    expect(walkFiles(join(root, "missing"))).toEqual([]);
  });
});

describe("measureStaticDir", () => {
  it("separates standard, lazy 3D and app-route chunks, and app from font CSS", () => {
    const big = incompressible(12);
    const three = `WebGLRenderer BufferGeometry ${incompressible(20)}`;
    const route = incompressible(5);
    const root = makeRoot({
      "chunks/framework.js": big,
      "chunks/webgl.js": three,
      "chunks/app/[locale]/lab/page.js": route,
      "chunks/polyfills.js": incompressible(40),
      "css/app.css": ".a{color:red}".repeat(50),
      "css/font.css": "@font-face{font-family:x;src:url(a.woff2)}",
    });
    const stats = measureStaticDir(root);
    expect(stats.jsChunksCount).toBe(3);
    expect(stats.largestJs.file).toBe("chunks/framework.js");
    expect(stats.largestJs.gzKb).toBeCloseTo(gzKb(big), 5);
    expect(stats.largestLazy3d.file).toBe("chunks/webgl.js");
    expect(stats.largestAppRoute.file).toBe("chunks/app/[locale]/lab/page.js");
    expect(stats.threeLeakedIntoRoute).toBe(false);
    expect(stats.fontCssGzKb).toBeGreaterThan(0);
    expect(stats.totalCssGzKb).toBeCloseTo(stats.appCssGzKb + stats.fontCssGzKb, 5);
  });

  it("flags three.js inside an app-route chunk", () => {
    const root = makeRoot({ "chunks/app/page.js": "WebGLRenderer BufferGeometry" });
    expect(measureStaticDir(root).threeLeakedIntoRoute).toBe(true);
  });
});

describe("budgets", () => {
  const ok = {
    jsChunksCount: 3,
    largestJs: { file: "a.js", gzKb: 10 },
    largestLazy3d: { file: "", gzKb: 0 },
    largestAppRoute: { file: "chunks/app/p.js", gzKb: 5 },
    threeLeakedIntoRoute: false,
    appCssGzKb: 30,
    fontCssGzKb: 1,
    totalCssGzKb: 31,
    totalJsGzKb: 15,
    routes: { p: 5 },
  };

  it("keeps the ceilings the site has shipped with", () => {
    expect(BUNDLE_BUDGETS).toEqual({ standardJsGzKb: 70, lazy3dGzKb: 160, appRouteGzKb: 22, appCssGzKb: 68, totalCssGzKb: 98 });
  });

  it("passes within budget and names every breach", () => {
    expect(budgetFailures(ok)).toEqual([]);
    const bad = {
      ...ok,
      threeLeakedIntoRoute: true,
      largestJs: { file: "a.js", gzKb: 70.4 },
      largestAppRoute: { file: "r.js", gzKb: 22.6 },
      appCssGzKb: 69,
      totalCssGzKb: 99,
      largestLazy3d: { file: "w.js", gzKb: 161 },
    };
    expect(budgetFailures(bad)).toEqual([
      "Three.js WebGLRenderer leaked into initial App route chunk (must use dynamic ssr: false)",
      "Largest standard JS chunk 70.4 kB gz exceeds 70 kB",
      "Largest Lazy 3D chunk 161.0 kB gz exceeds 160 kB",
      "Largest App route chunk 22.6 kB gz exceeds 22 kB",
      "App/UI CSS 69.0 kB gz exceeds 68 kB",
      "Total CSS 99.0 kB gz exceeds 98 kB",
    ]);
  });

  it("prints a report that says 'none' when no 3D chunk exists", () => {
    const lines = budgetReportLines(ok);
    expect(lines[0]).toBe("=== Bundle Budget Report ===");
    expect(lines.join("\n")).toContain("Largest Lazy 3D chunk  : none (0.0 kB gz, budget <= 160 kB)");
    expect(lines.join("\n")).toContain("Largest App route chunk: chunks/app/p.js (5.0 kB gz, budget <= 22 kB)");
  });
});

describe("check-bundle-budget main", () => {
  it("fails when .next/static is missing", () => {
    const root = makeRoot({});
    const err = sink();
    expect(budgetMain({ root, log: () => {}, error: err.log })).toBe(1);
    expect(err.lines.join("\n")).toMatch(/run `pnpm build` before `pnpm budget:check`/);
  });

  it("passes a small build and fails one whose route chunk is over budget", () => {
    const small = makeRoot({ ".next/static/chunks/app/page.js": "console.log(1)" });
    const out = sink();
    expect(budgetMain({ root: small, log: out.log, error: () => {} })).toBe(0);
    expect(out.lines.at(-1)).toBe("\nBundle budget check passed.");

    const big = makeRoot({ ".next/static/chunks/app/page.js": incompressible(30) });
    const err = sink();
    expect(budgetMain({ root: big, log: () => {}, error: err.log })).toBe(1);
    expect(err.lines.join("\n")).toMatch(/Largest App route chunk .* exceeds 22 kB/);
  });
});

describe("build-telemetry-manifest", () => {
  const proofFiles = {
    "src/data/cases/walkie.ts": `export const x = { reviewedAt: "2026-11-21", nextReviewAt: "2027-02-21" };`,
    "src/data/cases/maze.ts": `export const y = { "reviewedAt": "2026-10-01", "nextReviewAt": "2027-01-10" };`,
    "src/data/cases/index.ts": `export const ignored = { reviewedAt: "2030-01-01" };`,
    "src/lib/proof/anchors.ts": `export const hiringRoleIds = [\n  "ux-product",\n  "ai-ux",\n] as const;`,
    "src/lib/proof/role-packets.ts":
      `proofClaims: [ { id: "c1" }, { id: "c2" } ], interviewQuestions: []\n` +
      `proofClaims: [ { id: "c2" }, { id: "c3" } ], interviewQuestions: []`,
    "content/blog/a.mdx": "---\npublished: true\n---\n",
    "content/blog/b.mdx": "---\npublished: false\n---\n",
    "src/styles/a.css": ".a{}",
    "src/data/ai/semantic-index.generated.json": JSON.stringify({ count: 12, entries: {} }),
  };

  it("measures a real build and fills maintenance and integrity from the sources", () => {
    const root = makeRoot({ ...proofFiles, ".next/static/chunks/app/page.js": "console.log(1)" });
    const m = buildManifest({ root, today: "2026-11-29" });
    expect(m.schemaVersion).toBe("v5.9");
    expect(m.generatedAt).toBe("2026-11-29");
    expect(m.budgets.source).toBe("next-build-static");
    expect(m.budgets.jsChunksCount).toBe(1);
    expect(m.budgets.largestAppRouteChunk).toBe("chunks/app/page.js");
    expect(m.budgets.ceilings).toEqual({ standardJsGzKb: 70, lazy3dGzKb: 160, appRouteGzKb: 22, appCssGzKb: 68, totalCssGzKb: 98 });
    expect(m.maintenance).toEqual({
      reviewedAt: "2026-11-21",
      nextReviewAt: "2027-01-10",
      trackedEntries: 3 + 2 * 21,
      missingReviewMetadata: 0,
    });
    expect(m.integrity.publishedEssaysPerLocale).toBe(1);
    expect(m.integrity.semanticChunks).toBe(12);
    expect(m.integrity.cssCompilerWarnings).toBe(0);
  });

  it("rounds measured sizes to one decimal", () => {
    const root = makeRoot({ ...proofFiles, ".next/static/chunks/a.js": incompressible(3) });
    const { budgets } = buildManifest({ root, today: "2026-11-29" });
    expect(budgets.largestStandardJsGzKb).toBe(Number(budgets.largestStandardJsGzKb.toFixed(1)));
    expect(budgets.appCssGzKb).toBe(0);
  });

  it("keeps the previous measurement when no build exists, and counts an anchored container query", () => {
    const previous = { budgets: { source: "next-build-static", jsChunksCount: 89, appCssGzKb: 39.6 } };
    const root = makeRoot({
      ...proofFiles,
      "src/styles/bad.css": "@container anchored(top) { .a{} }",
      "src/data/telemetry/bundle-manifest.generated.json": JSON.stringify(previous),
    });
    const m = buildManifest({ root, today: "2026-11-29" });
    expect(m.budgets.jsChunksCount).toBe(89);
    expect(m.budgets.appCssGzKb).toBe(39.6);
    expect(m.integrity.cssCompilerWarnings).toBe(1);
  });

  it("writes the manifest file and reports where", () => {
    const root = makeRoot({ ...proofFiles });
    const out = sink();
    telemetryMain({ root, today: "2026-11-29", log: out.log });
    const written = JSON.parse(readFileSync(join(root, "src/data/telemetry/bundle-manifest.generated.json"), "utf8"));
    expect(written.budgets.source).toBe("verified-v5-8-baseline");
    expect(out.lines[0]).toMatch(/^Telemetry manifest written to src[\\/]data[\\/]telemetry[\\/]bundle-manifest\.generated\.json/);
  });
});
