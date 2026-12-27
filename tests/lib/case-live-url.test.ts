// @vitest-environment node
import { describe, expect, it } from "vitest";
import caseDomains from "@/data/case-domains.json";
import { ALL_CASE_RECORDS } from "@/data/cases";
import { getCaseLiveUrl } from "@/lib/cases/live-url";

const recordOf = (slug: string) => {
  const record = ALL_CASE_RECORDS.find((c) => c.slug === slug);
  if (!record) throw new Error(`no case ${slug}`);
  return record;
};

interface Redirect {
  source: string;
  destination: string;
  permanent: boolean;
  has?: Array<{ type: string; value: string }>;
}

describe("getCaseLiveUrl", () => {
  it.each([
    ["maze", "https://maze.lewisdong.com"],
    ["lamplight", "https://lamplight.lewisdong.com"],
    ["onthebeat", "https://onthebeat.lewisdong.com"],
    ["grassland", "https://irontide.lewisdong.com"],
  ])("gives %s its own site", (slug, url) => {
    expect(getCaseLiveUrl(recordOf(slug), "zh")).toEqual({ url, ownSite: true });
  });

  it("gives every case an address under lewisdong.com", () => {
    for (const record of ALL_CASE_RECORDS) {
      expect(new URL(getCaseLiveUrl(record, "en").url).hostname).toMatch(/^([a-z-]+\.)?lewisdong\.com$/);
    }
  });

  it("sends a case without its own site to the subdomain, in the reader's language", () => {
    expect(getCaseLiveUrl(recordOf("walkie"), "en")).toEqual({ url: "https://walkie.lewisdong.com", ownSite: false });
    expect(getCaseLiveUrl(recordOf("walkie"), "zh")).toEqual({ url: "https://walkie.lewisdong.com/zh", ownSite: false });
  });
});

describe("case subdomains", () => {
  it("open the case page at the part that shows the project working", async () => {
    const redirects: Redirect[] = await require("../../next.config.js").redirects();
    for (const { slug, section } of caseDomains) {
      const record = recordOf(slug);
      // Only listed cases have these two sections on their page.
      const expected = record.interactiveDemo ? "interactive-demo" : "design-decisions";
      expect(section).toBe(record.status === "listed" ? expected : "");
      const hash = section && `#${section}`;
      const own = redirects.filter((r) => r.has?.some((h) => h.type === "host" && h.value === `${slug}.lewisdong.com`));
      expect(own.map((r) => [r.source, r.destination, r.permanent])).toEqual([
        ["/zh/:path*", `https://lewisdong.com/zh/projects/${slug}${hash}`, false],
        ["/:path*", `https://lewisdong.com/projects/${slug}${hash}`, false],
      ]);
    }
  });
});
