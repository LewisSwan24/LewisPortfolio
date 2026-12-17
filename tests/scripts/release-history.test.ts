import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// From v7.1.0 on, every release saves two records next to its version stamp:
// effective lines (scripts/loc-history) and per-route bundle sizes (scripts/bundle-history).
// A version bump without them fails here, so the numbers cannot be skipped at release time.
const ROOT = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")) as { version: string };
const V = `v${pkg.version}`;
const [major, minor] = pkg.version.split(".").map(Number);
const recordsRequired = major > 7 || (major === 7 && minor >= 1);

const readJson = (...p: string[]) => JSON.parse(fs.readFileSync(path.join(ROOT, ...p), "utf8"));

describe.runIf(recordsRequired)(`release records for ${V}`, () => {
  it("saves the effective-line count, measured with coverage and knip", () => {
    const loc = readJson("scripts", "loc-history", `${V}.json`);
    expect(loc.ref).toBe(V);
    expect(loc.coverage).toBe(true);
    expect(loc.knip).toBe(true);
    expect(loc.totals.effective).toBeGreaterThan(0);
    expect(loc.unitLineCoverage.covered).toBeGreaterThan(0);
    expect(loc.files, "save the totals only; delete the per-file list").toBeUndefined();
  });

  it("saves the effective-line table beside it", () => {
    const md = fs.readFileSync(path.join(ROOT, "scripts", "loc-history", `${V}.md`), "utf8");
    expect(md.split(/\r?\n/)[0]).toBe(`# Effective lines of code at ${V}`);
  });

  it("says in the loc-history README when the release was measured", () => {
    const readme = fs.readFileSync(path.join(ROOT, "scripts", "loc-history", "README.md"), "utf8");
    expect(readme).toContain(`\`${V}.json\``);
  });

  it("saves the per-route bundle snapshot", () => {
    const bundle = readJson("scripts", "bundle-history", `${V}.json`);
    expect(bundle.version).toBe(1);
    expect(bundle.totalJsGzKb).toBeGreaterThan(0);
    expect(bundle.appCssGzKb).toBeGreaterThan(0);
    expect(Object.keys(bundle.routes).length).toBeGreaterThan(0);
  });

  it("explains the bundle-history folder", () => {
    expect(fs.existsSync(path.join(ROOT, "scripts", "bundle-history", "README.md"))).toBe(true);
  });
});
