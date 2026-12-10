// @vitest-environment node
// v7.1 block 8: a whole-page axe pass over every public page in the sitemap,
// in light and dark, with a per-route report. Serious or critical fails.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  A11Y_TAGS,
  blocking,
  parseA11yArgs,
  parseSitemap,
  reportMarkdown,
  summarize,
  THEMES,
  VIEWS,
} from "../../scripts/lib/a11y-core.mjs";
import { main } from "../../scripts/a11y-report.mjs";

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url>
<loc>https://lewisdong.dev</loc>
<xhtml:link rel="alternate" hreflang="en" href="https://lewisdong.dev" />
<xhtml:link rel="alternate" hreflang="zh" href="https://lewisdong.dev/zh" />
<xhtml:link rel="alternate" hreflang="x-default" href="https://lewisdong.dev" />
</url>
<url>
<loc>https://lewisdong.dev/projects/walkie</loc>
<xhtml:link rel="alternate" hreflang="zh" href="https://lewisdong.dev/zh/projects/walkie" />
</url>
<url>
<loc>https://lewisdong.dev/blog/a&amp;b?x=1</loc>
</url>
</urlset>`;

function axeResult(violations: Array<{ id: string; impact: string | null; nodes: number }>) {
  return {
    violations: violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: `${v.id} help`,
      helpUrl: `https://dequeuniversity.com/rules/axe/4.10/${v.id}`,
      nodes: Array.from({ length: v.nodes }, (_, i) => ({ target: [`#n${i}`] })),
    })),
  };
}

describe("parseSitemap", () => {
  it("collects every locale's path from loc and alternate links, once each, origin dropped", () => {
    expect(parseSitemap(SITEMAP)).toEqual(["/", "/blog/a&b", "/projects/walkie", "/zh", "/zh/projects/walkie"]);
  });

  it("is empty for a document with no URLs", () => {
    expect(parseSitemap("<urlset></urlset>")).toEqual([]);
  });
});

describe("summarize", () => {
  it("counts violations by impact and keeps rule ids, node counts and help links", () => {
    const row = summarize("/zh", "dark", axeResult([
      { id: "color-contrast", impact: "serious", nodes: 3 },
      { id: "region", impact: "moderate", nodes: 1 },
      { id: "odd", impact: null, nodes: 1 },
    ]));
    expect(row).toEqual({
      path: "/zh",
      theme: "dark",
      counts: { critical: 0, serious: 1, moderate: 1, minor: 1 },
      rules: [
        { id: "color-contrast", impact: "serious", nodes: 3, help: "color-contrast help", targets: ["#n0", "#n1", "#n2"] },
        { id: "region", impact: "moderate", nodes: 1, help: "region help", targets: ["#n0"] },
        { id: "odd", impact: "minor", nodes: 1, help: "odd help", targets: ["#n0"] },
      ],
    });
  });

  it("keeps at most 5 example targets per rule", () => {
    const row = summarize("/", "light", axeResult([{ id: "x", impact: "minor", nodes: 9 }]));
    expect(row.rules[0].targets).toHaveLength(5);
    expect(row.rules[0].nodes).toBe(9);
  });

  it("records a page that could not be checked", () => {
    expect(summarize("/broken", "light", null, "net::ERR_ABORTED")).toMatchObject({
      path: "/broken",
      error: "net::ERR_ABORTED",
      counts: { critical: 0, serious: 0, moderate: 0, minor: 0 },
      rules: [],
    });
  });
});

describe("documents that are not HTML", () => {
  it("are recorded as skipped, never blocking, and counted apart in the report", () => {
    const rows = [
      summarize("/", "light", axeResult([])),
      summarize("/feed.xml", "light", { skipped: "application/rss+xml" }),
    ];
    expect(rows[1]).toEqual({
      path: "/feed.xml",
      theme: "light",
      counts: { critical: 0, serious: 0, moderate: 0, minor: 0 },
      rules: [],
      skipped: "application/rss+xml",
    });
    expect(blocking(rows)).toEqual([]);
    expect(reportMarkdown(rows, { base: "x" })).toContain(
      "2 page checks (light and dark on a desktop, light on a phone), 1 clean, 1 skipped (not HTML). Serious or critical: 0.",
    );
  });
});

describe("blocking", () => {
  it("returns serious and critical rules, and pages that could not be checked", () => {
    const rows = [
      summarize("/", "light", axeResult([{ id: "region", impact: "moderate", nodes: 1 }])),
      summarize("/a", "dark", axeResult([{ id: "color-contrast", impact: "serious", nodes: 2 }])),
      summarize("/b", "light", axeResult([{ id: "aria-hidden-focus", impact: "critical", nodes: 1 }])),
      summarize("/c", "light", null, "Timeout"),
    ];
    expect(blocking(rows)).toEqual([
      { path: "/a", theme: "dark", id: "color-contrast", impact: "serious", nodes: 2 },
      { path: "/b", theme: "light", id: "aria-hidden-focus", impact: "critical", nodes: 1 },
      { path: "/c", theme: "light", id: "page-error", impact: "critical", nodes: 0 },
    ]);
  });
});

describe("reportMarkdown", () => {
  it("totals the run and lists pages worst first, clean pages left out of the table", () => {
    const rows = [
      summarize("/", "light", axeResult([])),
      summarize("/a", "light", axeResult([{ id: "region", impact: "moderate", nodes: 1 }])),
      summarize("/b", "dark", axeResult([{ id: "color-contrast", impact: "serious", nodes: 2 }])),
    ];
    const md = reportMarkdown(rows, { base: "http://127.0.0.1:3000" });
    expect(md).toContain("# Accessibility report");
    expect(md).toContain("3 page checks (light and dark on a desktop, light on a phone), 1 clean. Serious or critical: 1.");
    const tableLines = md.split("\n").filter((l) => l.startsWith("| /"));
    expect(tableLines[0]).toMatch(/^\| \/b \| dark \| 0 \| 1 \| 0 \| 0 \| color-contrast \(2\) \|$/);
    expect(tableLines[1]).toMatch(/^\| \/a \| light \| 0 \| 0 \| 1 \| 0 \| region \(1\) \|$/);
    expect(md).not.toMatch(/^\| \/ \|/m);
  });

  it("says so when every page is clean", () => {
    expect(reportMarkdown([summarize("/", "light", axeResult([]))], { base: "x" })).toContain("No violations.");
  });
});

describe("parseA11yArgs", () => {
  it("has defaults and reads flags", () => {
    expect(parseA11yArgs([])).toEqual({ base: "http://127.0.0.1:3000", out: "output/a11y", concurrency: 4 });
    expect(parseA11yArgs(["--base", "http://x:1/", "--out", "o", "--concurrency", "2"])).toEqual({
      base: "http://x:1",
      out: "o",
      concurrency: 2,
    });
    expect(() => parseA11yArgs(["--nope"])).toThrow(/Unknown argument/);
  });

  it("checks WCAG 2.2 AA in both themes", () => {
    expect(A11Y_TAGS).toEqual(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);
    expect(THEMES).toEqual(["light", "dark"]);
  });

  it("checks light and dark on a desktop, and light on a phone (v7.2 block 2)", () => {
    expect(VIEWS).toEqual([
      { theme: "light", width: 1280 },
      { theme: "dark", width: 1280 },
      { theme: "light", width: 390 },
    ]);
  });

  it("marks a phone row with its width, in the row, the blocking list and the table", () => {
    const rows = [
      summarize("/", "light", axeResult([{ id: "target-size", impact: "serious", nodes: 3 }]), undefined, 390),
      summarize("/", "light", axeResult([])),
    ];
    expect(rows[0].width).toBe(390);
    expect(rows[1]).not.toHaveProperty("width");
    expect(blocking(rows)).toEqual([{ path: "/", theme: "light", width: 390, id: "target-size", impact: "serious", nodes: 3 }]);
    expect(reportMarkdown(rows, { base: "x" })).toContain("| / | light, 390px |");
  });
});

describe("a11y-report main()", () => {
  let out = "";
  afterEach(() => {
    if (out) rmSync(out, { recursive: true, force: true });
  });

  function deps(results: Record<string, ReturnType<typeof axeResult> | Error>) {
    const visited: string[] = [];
    return {
      visited,
      fetchImpl: async (url: string) => {
        expect(url).toBe("http://srv:9/sitemap.xml");
        return new Response(SITEMAP, { status: 200 });
      },
      runPage: async (url: string, theme: string, width = 1280) => {
        const view = width === 390 ? "phone" : theme;
        visited.push(`${view} ${url}`);
        const r = results[`${view} ${new URL(url).pathname}`];
        if (r instanceof Error) throw r;
        return r ?? axeResult([]);
      },
    };
  }

  it("checks every sitemap path in both themes and on a phone, writes the report and exits 0 when nothing blocks", async () => {
    out = mkdtempSync(path.join(tmpdir(), "a11y-"));
    const d = deps({ "dark /zh": axeResult([{ id: "region", impact: "moderate", nodes: 1 }]) });
    const code = await main({ argv: ["--base", "http://srv:9", "--out", out], fetchImpl: d.fetchImpl, runPage: d.runPage, log: () => {} });
    expect(code).toBe(0);
    expect(d.visited).toHaveLength(15);
    expect(d.visited).toContain("dark http://srv:9/zh/projects/walkie");
    expect(d.visited).toContain("phone http://srv:9/zh/projects/walkie");
    const report = JSON.parse(readFileSync(path.join(out, "report.json"), "utf8"));
    expect(report.summary).toMatchObject({ checks: 15, clean: 14, blocking: 0 });
    expect(readFileSync(path.join(out, "report.md"), "utf8")).toContain("| /zh | dark |");
  });

  it("exits 1 on a serious violation or a page that fails to load", async () => {
    out = mkdtempSync(path.join(tmpdir(), "a11y-"));
    const d = deps({
      "light /projects/walkie": axeResult([{ id: "color-contrast", impact: "serious", nodes: 1 }]),
      "dark /": new Error("Timeout 30000ms exceeded"),
      "phone /zh": axeResult([{ id: "target-size", impact: "serious", nodes: 2 }]),
    });
    const code = await main({ argv: ["--base", "http://srv:9", "--out", out], fetchImpl: d.fetchImpl, runPage: d.runPage, log: () => {} });
    expect(code).toBe(1);
    const report = JSON.parse(readFileSync(path.join(out, "report.json"), "utf8"));
    expect(report.summary.blocking).toBe(3);
    expect(report.blocking).toContainEqual({ path: "/zh", theme: "light", width: 390, id: "target-size", impact: "serious", nodes: 2 });
  });

  it("skips a document that is not HTML and still exits 0", async () => {
    out = mkdtempSync(path.join(tmpdir(), "a11y-"));
    const d = deps({});
    const runPage = async (url: string, theme: string, width?: number) =>
      new URL(url).pathname === "/blog/a&b" ? { skipped: "application/rss+xml" } : d.runPage(url, theme, width);
    const code = await main({ argv: ["--base", "http://srv:9", "--out", out], fetchImpl: d.fetchImpl, runPage, log: () => {} });
    expect(code).toBe(0);
    const report = JSON.parse(readFileSync(path.join(out, "report.json"), "utf8"));
    expect(report.summary).toMatchObject({ checks: 15, clean: 12, skipped: 3, blocking: 0 });
  });

  it("exits 2 when the sitemap cannot be read", async () => {
    out = mkdtempSync(path.join(tmpdir(), "a11y-"));
    const code = await main({
      argv: ["--base", "http://srv:9", "--out", out],
      fetchImpl: async () => new Response("nope", { status: 500 }),
      runPage: async () => axeResult([]),
      log: () => {},
    });
    expect(code).toBe(2);
  });
});

describe("CI wiring", () => {
  it("runs the report in the e2e job on its own server, fails on its exit code, and keeps the report", () => {
    const ci = readFileSync(path.join(process.cwd(), ".github", "workflows", "ci.yml"), "utf8");
    const e2e = ci.slice(ci.indexOf("\n  e2e:"), ci.indexOf("\n  lighthouse:"));
    expect(e2e).toContain("pnpm a11y:report --base http://127.0.0.1:3300 --out a11y-report");
    expect(e2e).toMatch(/cat a11y-report\/report\.md >> "\$GITHUB_STEP_SUMMARY"/);
    expect(e2e).toMatch(/exit \$code/);
    expect(e2e).toMatch(/name: a11y-report\s+path: a11y-report\/\s+retention-days: 30/);
  });
});
