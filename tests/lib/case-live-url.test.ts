import { describe, expect, it } from "vitest";
import { getCaseLiveUrl } from "@/lib/cases/live-url";
import { getListedCases } from "@/lib/cases/registry";

const liveUrlOf = (slug: string) => {
  const record = getListedCases().find((c) => c.slug === slug);
  if (!record) throw new Error(`no listed case ${slug}`);
  return getCaseLiveUrl(record, "zh");
};

describe("getCaseLiveUrl", () => {
  it.each([
    ["maze", "https://maze.lewisdong.com"],
    ["lamplight", "https://lamplight.lewisdong.com"],
    ["onthebeat", "https://onthebeat.lewisdong.com"],
    ["grassland", "https://irontide.lewisdong.com"],
  ])("gives %s its own address", (slug, url) => {
    expect(liveUrlOf(slug)).toEqual({ url, ownSite: true });
  });

  it("falls back to the case page when the project has no address of its own", () => {
    for (const slug of ["walkie", "autofill"]) {
      const { url, ownSite } = liveUrlOf(slug);
      expect(ownSite).toBe(false);
      expect(url).toMatch(new RegExp(`/zh/projects/${slug}#(interactive-demo|design-decisions)$`));
    }
  });

  it("never hands out a source-code link as the project's address", () => {
    for (const record of getListedCases()) {
      expect(getCaseLiveUrl(record, "en").url).not.toContain("github.com");
    }
  });
});
