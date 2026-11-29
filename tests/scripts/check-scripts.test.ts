// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  ARCHIVED_PROJECT_SLUGS,
  backdatedHit,
  blogDateOf,
  compileRules,
  firstBannedSnippet,
  htmlToText,
  scanText,
  urlScanPaths,
} from "../../scripts/lib/banned-claims-core.mjs";
import { main as claimsMain } from "../../scripts/check-banned-claims.mjs";
import { anchoredContainerProblem, findCssOffenders } from "../../scripts/lib/css-guard.mjs";
import { main as cssMain } from "../../scripts/check-css-warnings.mjs";
import {
  REQUIRED_ROUTES,
  UNLISTED_CASE_SLUGS,
  bypassesDottedEndpoints,
  leakedUnlistedKeys,
  staticProblems,
} from "../../scripts/lib/agent-readiness-core.mjs";
import { main as agentMain, READINESS_SUITES } from "../../scripts/check-agent-readiness.mjs";

const roots: string[] = [];

function makeRoot(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "portfolio-checks-"));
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

const sink = () => {
  const lines: string[] = [];
  return { lines, log: (l: string) => lines.push(l) };
};

const patterns = { patterns: [{ re: "\\bAcme Award\\b", why: "never won" }, { re: "100x faster", why: "not measured" }] };

describe("banned-claims core", () => {
  const rules = compileRules(patterns.patterns);

  it("reports file, line, the matched words and the reason", () => {
    expect(scanText("src/a.ts", "ok\nWe won the Acme Award.\r\nand 100x faster", rules)).toEqual([
      'src/a.ts:2  "Acme Award"  (never won)',
      'src/a.ts:3  "100x faster"  (not measured)',
    ]);
    expect(scanText("x", "Acme Awards", rules)).toEqual([]);
  });

  it("gives a snippet around the first hit for the visual report", () => {
    const hit = firstBannedSnippet(`${"a".repeat(60)} the Acme Award   was ${"b".repeat(80)}`, rules[0]);
    expect(hit).toMatch(/^a+ the Acme Award was b+$/);
    expect(hit!.length).toBeLessThanOrEqual(100);
    expect(firstBannedSnippet("clean", rules[0])).toBeNull();
  });

  it("reads a post's front-matter date and flags only a date before its first commit", () => {
    expect(blogDateOf('---\ntitle: x\ndate: "2026-03-01"\n---')).toBe("2026-03-01");
    expect(blogDateOf("no date")).toBeNull();
    expect(backdatedHit("content/blog/a.mdx", "2026-03-01", "2026-03-05")).toBe(
      "content/blog/a.mdx  date 2026-03-01 is earlier than first commit 2026-03-05 (back-dated)",
    );
    expect(backdatedHit("content/blog/a.mdx", "2026-03-05", "2026-03-05")).toBeNull();
    expect(backdatedHit("content/blog/a.mdx", "2026-03-01", "")).toBeNull();
  });

  it("scans the sitemap, the archived case pages in both locales and the llms files", () => {
    const xml = "<urlset><url><loc>https://x.com/</loc></url><url><loc>https://x.com/about</loc></url><url><loc>https://x.com/about</loc></url></urlset>";
    const paths = urlScanPaths(xml);
    expect(paths.slice(0, 2)).toEqual(["/", "/about"]);
    expect(paths).toContain("/zh/projects/vigil");
    expect(paths.slice(-2)).toEqual(["/llms.txt", "/llms-full.txt"]);
    expect(paths).toHaveLength(2 + ARCHIVED_PROJECT_SLUGS.length * 2 + 2);
  });

  it("turns HTML into text without scripts or styles", () => {
    const lines = htmlToText("<p>Tom &amp; Jerry&#39;s</p><script>Acme Award</script><style>.a{}</style>").split("\n");
    expect(lines.map((l) => l.trim()).filter(Boolean)).toEqual([
      "Tom & Jerry's",
    ]);
  });
});

describe("check-banned-claims main", () => {
  const files = {
    "scripts/banned-claims.json": JSON.stringify(patterns),
    "scripts/check-banned-claims.mjs": "// mentions Acme Award on purpose",
    "src/ok.ts": "export const a = 1;",
    "app/page.tsx": "<p>Acme Award</p>",
    "public/x.svg": "<svg>100x faster</svg>",
    "public/x.png": "Acme Award",
    "src/node_modules/y.ts": "Acme Award",
    "content/blog/old.mdx": "---\ndate: 2026-01-01\n---",
  };

  it("finds hits in source and back-dated posts, and skips itself, binaries and node_modules", async () => {
    const root = makeRoot(files);
    const result = await claimsMain({ root, firstCommitDate: () => "2026-02-01", log: () => {}, error: () => {} });
    expect(result.hits).toEqual([
      'app/page.tsx:1  "Acme Award"  (never won)',
      'public/x.svg:1  "100x faster"  (not measured)',
      "content/blog/old.mdx  date 2026-01-01 is earlier than first commit 2026-02-01 (back-dated)",
    ]);
    expect(result.code).toBe(1);
  });

  it("says clean when nothing matches", async () => {
    const root = makeRoot({ "scripts/banned-claims.json": JSON.stringify(patterns), "src/a.ts": "fine" });
    const out = sink();
    expect((await claimsMain({ root, firstCommitDate: () => "", log: out.log, error: () => {} })).code).toBe(0);
    expect(out.lines).toEqual(["check-banned-claims: clean (source)"]);
  });

  it("in URL mode reads rendered pages, allows a removed archive page and reports other errors", async () => {
    const root = makeRoot({ "scripts/banned-claims.json": JSON.stringify(patterns) });
    const pages: Record<string, { status: number; body?: string }> = {
      "/sitemap.xml": { status: 200, body: "<loc>https://site.test/</loc><loc>https://site.test/hire</loc>" },
      "/": { status: 200, body: "<h1>Acme Award</h1>" },
      "/hire": { status: 500 },
    };
    const fetchImpl = async (url: string) => {
      const page = pages[new URL(url).pathname] ?? { status: 404 };
      return { ok: page.status < 400, status: page.status, text: async () => page.body ?? "" };
    };
    const result = await claimsMain({ root, base: "https://site.test/", fetchImpl, log: () => {}, error: () => {} });
    // Each tag becomes a line break, so the <h1> text sits on line 2.
    expect(result.hits).toEqual(['/:2  "Acme Award"  (never won)', "/hire  HTTP 500", "/llms.txt  HTTP 404", "/llms-full.txt  HTTP 404"]);
  });
});

describe("css guard", () => {
  it("rejects anchored container queries in either spelling", () => {
    expect(anchoredContainerProblem("@container anchored(top) {}")).toBe(true);
    expect(anchoredContainerProblem(".a { container-type: anchored; }")).toBe(true);
    expect(anchoredContainerProblem("@container card (min-width: 20rem) {}")).toBe(false);
  });

  it("walks src for stylesheets and names offenders", () => {
    const root = makeRoot({ "src/a.css": ".a{}", "src/deep/b.css": "@CONTAINER anchored(x){}", "src/c.ts": "@container anchored(" });
    expect(findCssOffenders(root)).toEqual({
      files: 2,
      offenders: ["src/deep/b.css: disallowed experimental anchored container query (breaks LightningCSS without warnings)"],
    });
  });

  it("main passes or fails with the same messages as before", () => {
    const good = makeRoot({ "src/a.css": ".a{}" });
    const out = sink();
    expect(cssMain({ root: good, log: out.log, error: () => {} })).toBe(0);
    expect(out.lines).toEqual(["CSS zero-warning guard passed (1 stylesheets inspected)."]);
    const bad = makeRoot({ "src/a.css": "@container anchored(x){}" });
    const err = sink();
    expect(cssMain({ root: bad, log: () => {}, error: err.log })).toBe(1);
    expect(err.lines[0]).toBe("CSS compiler warning guard failed:");
  });

  it("the real stylesheets pass", () => {
    expect(findCssOffenders(process.cwd()).offenders).toEqual([]);
  });
});

describe("agent readiness", () => {
  const dotted = "source: '/((?!api|.*\\\\..*).*)'";
  const routeFiles = Object.fromEntries(REQUIRED_ROUTES.map((r: string) => [r, "export {}"]));
  const good: Record<string, string> = {
    ...routeFiles,
    "next.config.js": dotted,
    "middleware.ts": dotted,
    "src/data/ai/semantic-index.generated.json": JSON.stringify({ entries: { "walkie:1": [], "maze:2": [] } }),
  };

  it("checks the dotted-path bypass in both files", () => {
    expect(bypassesDottedEndpoints(dotted, dotted)).toBe(true);
    expect(bypassesDottedEndpoints(dotted, "matcher: ['/((?!api).*)']")).toBe(false);
  });

  it("names unlisted case slugs that leak into the semantic index", () => {
    expect(UNLISTED_CASE_SLUGS).toContain("fencepost");
    expect(leakedUnlistedKeys({ entries: { "walkie:1": 1, "fencepost:2": 2, "hoop:x": 3 } })).toEqual(["fencepost:2", "hoop:x"]);
    expect(leakedUnlistedKeys({})).toEqual([]);
  });

  it("reports the first static problem, in the order the gate checks them", () => {
    expect(staticProblems(makeRoot(good))).toEqual([]);
    const { "app/robots.ts": _r, ...noRobots } = good;
    expect(staticProblems(makeRoot(noRobots))).toEqual(["Missing agentic readiness route: app/robots.ts"]);
    expect(staticProblems(makeRoot({ ...good, "middleware.ts": "x" }))[0]).toMatch(/must bypass locale rewrites/);
    const { "src/data/ai/semantic-index.generated.json": _s, ...noIndex } = good;
    expect(staticProblems(makeRoot(noIndex))[0]).toMatch(/run `pnpm semantic:build`/);
    const leaky = { ...good, "src/data/ai/semantic-index.generated.json": JSON.stringify({ entries: { "rules:1": [] } }) };
    expect(staticProblems(makeRoot(leaky))).toEqual(["Unlisted case slug leaked into semantic-index.generated.json: rules:1"]);
  });

  it("the real repository passes the static checks", () => {
    expect(staticProblems(process.cwd())).toEqual([]);
  });

  it("main runs the MCP and llms suites only after the static checks pass", () => {
    const calls: string[][] = [];
    const runSuites = (suites: string[]) => {
      calls.push(suites);
      return 0;
    };
    const out = sink();
    expect(agentMain({ root: makeRoot(good), runSuites, log: out.log, error: () => {} })).toBe(0);
    expect(calls).toEqual([READINESS_SUITES]);
    expect(out.lines.at(-1)).toBe("Agent readiness check passed (2 semantic chunks, 0 leaks, MCP/LLMs contracts verified).");

    calls.length = 0;
    expect(agentMain({ root: makeRoot({ ...good, "next.config.js": "" }), runSuites, log: () => {}, error: () => {} })).toBe(1);
    expect(calls).toEqual([]);
    expect(agentMain({ root: makeRoot(good), runSuites: () => 3, log: () => {}, error: () => {} })).toBe(3);
  });

  it("names suites that exist", () => {
    for (const suite of READINESS_SUITES) expect(() => readFileSync(join(process.cwd(), suite))).not.toThrow();
  });
});
