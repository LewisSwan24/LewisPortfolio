// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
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
