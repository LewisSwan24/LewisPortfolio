import { describe, expect, it } from "vitest";
import {
  getProofValidationReport,
  hiringRoleIds,
} from "@/lib/proof";

describe("proof validation report", () => {
  it("passes for the current proof registry", () => {
    const report = getProofValidationReport("2026-05-10");

    expect(report.ok).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.checkedLocales).toEqual(["en", "zh"]);
  });

  it("covers every role, packet and follow-through route", () => {
    const report = getProofValidationReport("2026-05-10");

    for (const role of hiringRoleIds) {
      expect(report.checkedRoutes).toContain(`/hire?role=${role}`);
      expect(report.checkedRoutes).toContain(`/contact?role=${role}`);
      expect(report.checkedRoutes).toContain(`/contact?role=${role}&intent=interview`);
    }
    expect(report.checkedAnchors).toBeGreaterThanOrEqual(20);
  });
});
