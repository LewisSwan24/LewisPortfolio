import type { CaseRecord } from "@/lib/cases/schema";
import caseDomains from "@/data/case-domains.json";
import { siteConfig } from "@/lib/site";

/** A project's own address: one of the subdomains of lewisdong.com. */
function ownAddress(href: string | undefined): string | null {
  if (!href?.startsWith("https://")) return null;
  const { origin, hostname } = new URL(href);
  return hostname.endsWith(".lewisdong.com") && hostname !== "www.lewisdong.com" ? origin : null;
}

/**
 * Where to send someone who wants the project itself: its own site when it has
 * one. Otherwise its subdomain, which next.config.js points at the case page.
 */
export function getCaseLiveUrl(
  record: CaseRecord,
  locale: "en" | "zh",
): { url: string; ownSite: boolean } {
  for (const href of [...record.links.map((l) => l.href), record.demo?.src]) {
    const url = ownAddress(href);
    if (url) return { url, ownSite: true };
  }
  if (caseDomains.some(({ slug }) => slug === record.slug)) {
    const path = locale === "zh" ? "/zh" : "";
    return { url: `https://${record.slug}.lewisdong.com${path}`, ownSite: false };
  }
  const section = record.interactiveDemo ? "interactive-demo" : "design-decisions";
  return { url: `${siteConfig.url}/${locale}/projects/${record.slug}#${section}`, ownSite: false };
}
