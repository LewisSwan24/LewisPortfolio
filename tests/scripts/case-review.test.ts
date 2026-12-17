// @vitest-environment node
import { describe, expect, it } from "vitest";
import { caseReviewCoverage, readCaseReviewCoverage } from "../../scripts/lib/case-review.mjs";

describe("case review coverage", () => {
  it("takes the latest review, the earliest next one, and counts files without both dates", () => {
    expect(
      caseReviewCoverage([
        `reviewedAt: "2026-11-21", nextReviewAt: "2027-02-21"`,
        `"reviewedAt": "2026-10-01", "nextReviewAt": "2027-01-10"`,
        `reviewedAt: "2026-12-01"`,
      ]),
    ).toEqual({ reviewedAt: "2026-11-21", nextReviewAt: "2027-01-10", trackedEntries: 2, missingReviewMetadata: 1 });
    expect(caseReviewCoverage([])).toEqual({ reviewedAt: "", nextReviewAt: "", trackedEntries: 0, missingReviewMetadata: 0 });
  });

  it("finds both dates in every case file of this site", () => {
    const coverage = readCaseReviewCoverage(process.cwd());
    expect(coverage.missingReviewMetadata).toBe(0);
    expect(coverage.trackedEntries).toBeGreaterThanOrEqual(16);
  });
});
