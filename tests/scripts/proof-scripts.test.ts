// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { getProofHandoffExport, hiringRoleIds } from "@/lib/proof";
import {
  HIRE_VIEWS,
  bundleManifest,
  countMaintenance,
  countProofAnchors,
  exportMarkdownLines,
  extractCaseReviewWindow,
  extractClaimIds,
  extractHandoffMarkdown,
  extractRoleIds,
  handoffLines,
  maintenanceReportLines,
  readProofInputs,
  reviewStatus,
} from "../../scripts/lib/proof-sources.mjs";
import { VALIDATION_SUITES } from "../../scripts/proof-validate.mjs";
import { report as maintenanceReport } from "../../scripts/proof-maintenance-report.mjs";
import { manifest as handoffManifest } from "../../scripts/proof-handoff.mjs";
import { markdown as exportMarkdown } from "../../scripts/proof-export.mjs";
import { writeBundle } from "../../scripts/proof-bundle.mjs";

const roots: string[] = [];

function makeRoot(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "portfolio-proof-"));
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

const fixture = {
  "src/lib/proof/anchors.ts": `export const hiringRoleIds = [\n  "ux-product",\n  "ai-ux",\n] as const;`,
  "src/lib/proof/role-packets.ts":
    `{ proofClaims: [ { id: "c1", href: "/projects/walkie#a" }, { id: "c2" } ], interviewQuestions: [] }\n` +
    `{ proofClaims: [ { id: "c2" } ], interviewQuestions: [] }`,
  "src/lib/proof/application-packets.ts": `"/projects/maze#b" "/projects/maze#c" "/about"`,
  "src/lib/proof/follow-through.ts": `"/projects/walkie#d"`,
  "src/data/cases/walkie.ts": `reviewedAt: "2026-11-21", nextReviewAt: "2027-02-21"`,
  "src/data/cases/maze.ts": `"reviewedAt": "2026-09-01", "nextReviewAt": "2026-12-10"`,
};

describe("source extraction", () => {
  it("reads role ids, de-duplicated claim ids and the case review window", () => {
    expect(extractRoleIds(fixture["src/lib/proof/anchors.ts"])).toEqual(["ux-product", "ai-ux"]);
    expect([...extractClaimIds(fixture["src/lib/proof/role-packets.ts"])]).toEqual(["c1", "c2"]);
    expect(extractCaseReviewWindow([fixture["src/data/cases/walkie.ts"], fixture["src/data/cases/maze.ts"], "no dates"])).toEqual({
      reviewedAt: "2026-11-21",
      nextReviewAt: "2026-12-10",
    });
    expect(extractRoleIds("nothing here")).toEqual([]);
  });

  it("counts /projects/... anchors across the proof sources", () => {
    expect(countProofAnchors([fixture["src/lib/proof/role-packets.ts"], fixture["src/lib/proof/application-packets.ts"]])).toBe(3);
  });

  it("matches what the site's own proof library reports", () => {
    const inputs = readProofInputs(process.cwd());
    expect(inputs.roleIds).toEqual([...hiringRoleIds]);
    const counts = countMaintenance({ ...inputs, generatedAt: "2026-11-29" });
    expect(getProofHandoffExport("2026-11-29").content).toContain(`Maintenance: ${counts.tracked} total`);
  });
});

describe("reviewStatus / countMaintenance", () => {
  it("is fresh beyond 30 days, watch within, stale after, and stale when the date is missing", () => {
    expect(reviewStatus("2027-02-21", "2026-11-29")).toBe("fresh");
    expect(reviewStatus("2026-12-29", "2026-11-29")).toBe("watch");
    expect(reviewStatus("2026-11-29", "2026-11-29")).toBe("watch");
    expect(reviewStatus("2026-11-28", "2026-11-29")).toBe("stale");
    expect(reviewStatus("", "2026-11-29")).toBe("stale");
  });

  it("puts every tracked entry in the one bucket the window falls into", () => {
    const base = { roleIds: ["a", "b"], claimIds: new Set(["c1", "c2", "c3"]) };
    expect(countMaintenance({ ...base, reviewWindow: { reviewedAt: "2026-11-21", nextReviewAt: "2027-02-21" }, generatedAt: "2026-11-29" })).toEqual({
      tracked: 45,
      fresh: 45,
      watch: 0,
      stale: 0,
      missing: 0,
      status: "fresh",
    });
    expect(countMaintenance({ ...base, reviewWindow: { reviewedAt: "", nextReviewAt: "" }, generatedAt: "2026-11-29" })).toMatchObject({
      stale: 45,
      missing: 45,
      status: "stale",
    });
  });
});

describe("report text", () => {
  const inputs = { roleIds: ["ux-product", "ai-ux"], claimIds: new Set(["c1", "c2"]), reviewWindow: { reviewedAt: "2026-11-21", nextReviewAt: "2026-12-10" } };

  it("maintenance report keeps its line order and names the lanes", () => {
    const lines = maintenanceReportLines({ ...inputs, generatedAt: "2026-11-29" });
    expect(lines.slice(0, 7)).toEqual([
      "Proof maintenance report",
      "Generated: 2026-11-29",
      "Tracked entries: 44",
      "Fresh: 0",
      "Watch: 44",
      "Stale: 0",
      "Missing review metadata: 0",
    ]);
    expect(lines).toContain("Hiring tracker lanes: 2");
    expect(lines.at(-1)).toBe("Next review: 2026-12-10");
  });

  it("handoff states the real maintenance split and the review dates from the case files", () => {
    const lines = handoffLines({ ...inputs, generatedAt: "2026-11-29" });
    expect(lines).toContain("Maintenance: 44 total, 0 fresh, 44 watch, 0 stale");
    expect(lines).toContain("Last reviewed: 2026-11-21");
    expect(lines).toContain("Routes: 25");
    expect(lines).toContain("Role routes: /hire?role=ux-product, /hire?role=ai-ux");
    expect(lines.filter((l) => l.includes("/hire?view="))).toHaveLength(18);
  });

  it("export Markdown lists every shared view, then one section per role", () => {
    const md = exportMarkdownLines({ ...inputs, generatedAt: "2026-11-29" }).join("\n");
    expect(md.startsWith("# Proof Handoff Manifest\n\nGenerated: 2026-11-29\nStatus: ready")).toBe(true);
    expect(md).toContain("Maintenance: 44 total, 0 fresh, 44 watch, 0 stale");
    for (const view of HIRE_VIEWS) expect(md).toContain(`/hire?view=${view}\``);
    expect(md).toContain("- Review route: `/hire?view=review`");
    expect(md).toContain("### ai-ux\n\n- Role route: `/hire?role=ai-ux`");
    expect(md).toContain("- Follow-through route: `/contact?role=ai-ux&intent=interview`");
  });

  it("export counts a lapsed window as stale, and is blocked only when review dates are missing (as src/lib/proof/handoff.ts)", () => {
    const lapsed = exportMarkdownLines({ ...inputs, generatedAt: "2027-01-01" }).join("\n");
    expect(lapsed).toContain("Status: ready");
    expect(lapsed).toContain("Maintenance: 44 total, 0 fresh, 0 watch, 44 stale");
    const missing = exportMarkdownLines({ ...inputs, reviewWindow: { reviewedAt: "", nextReviewAt: "" }, generatedAt: "2026-11-29" }).join("\n");
    expect(missing).toContain("Status: blocked");
    expect(missing).toContain("- Missing review metadata: 44");
  });
});

describe("bundle", () => {
  it("finds the Markdown in export output, or returns null", () => {
    expect(extractHandoffMarkdown("noise\n# Proof Handoff Manifest\nbody  \n\n")).toBe("# Proof Handoff Manifest\nbody\n");
    expect(extractHandoffMarkdown("nothing")).toBeNull();
  });

  it("records its own byte size in the manifest it writes", () => {
    const { manifest, json } = bundleManifest({ generatedAt: "2026-11-29", markdown: "# Proof Handoff Manifest\n", roleIds: ["a"], claimIds: new Set(["c"]), anchors: 4 });
    expect(manifest.label).toBe("proof-release-2026-11-29");
    expect(manifest.outputDir).toBe("docs/proof-release/2026-11-29");
    expect(manifest.summary).toEqual({ roles: 1, routes: 22, anchors: 4, maintenanceEntries: 22 });
    expect(manifest.artifacts[0]).toMatchObject({ filename: "proof-handoff-2026-11-29.md", bytes: 25 });
    expect(manifest.artifacts[1].bytes).toBe(Buffer.byteLength(json, "utf8"));
  });
});

describe("proof CLI scripts", () => {
  it("validate runs the three proof suites", () => {
    expect(VALIDATION_SUITES).toEqual([
      "tests/lib/proof-registry.test.ts",
      "tests/lib/proof-validation.test.ts",
      "tests/lib/case-registry.test.ts",
    ]);
  });

  it("maintenance, handoff and export read a project root", () => {
    const root = makeRoot(fixture);
    expect(maintenanceReport({ root, generatedAt: "2026-11-29" })).toContain("Tracked entries: 44");
    expect(handoffManifest({ root, generatedAt: "2026-11-29" })).toContain("Roles: 2");
    expect(exportMarkdown({ root, generatedAt: "2026-11-29" })).toContain("### ux-product");
  });

  it("bundle writes the Markdown and its manifest under docs/proof-release/<date>", async () => {
    const root = makeRoot(fixture);
    const { readFileSync } = await import("node:fs");
    const written = writeBundle({ root, exportOutput: "Running...\n# Proof Handoff Manifest\n\nGenerated: 2026-11-29\n" });
    expect(written).toEqual([
      "docs/proof-release/2026-11-29/proof-handoff-2026-11-29.md",
      "docs/proof-release/2026-11-29/proof-release-2026-11-29.json",
    ]);
    const manifest = JSON.parse(readFileSync(join(root, written[1]), "utf8"));
    expect(manifest.summary.anchors).toBe(4);
    expect(() => writeBundle({ root, exportOutput: "no markdown" })).toThrow(/Could not find proof handoff Markdown/);
  });
});
