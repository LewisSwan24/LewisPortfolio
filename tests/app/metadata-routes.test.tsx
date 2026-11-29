// @vitest-environment node
import { isValidElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import robots from "../../app/robots";
import manifest from "../../app/manifest";
import { siteConfig } from "@/lib/site";
import { CURRENT_PROJECT_SLUGS, PROJECT_OG_COPY } from "@/lib/project-routes";
import { getCaseMood } from "@/lib/cases/mood";
import { getAllBlogPosts } from "@/lib/blog";

vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(
      public element: ReactNode,
      public options: Record<string, unknown>,
    ) {}
  },
}));

type Captured = { element: ReactNode; options: { width: number; height: number; fonts?: unknown[] } };

function textOf(node: ReactNode): string[] {
  if (node == null || typeof node === "boolean") return [];
  if (typeof node === "string" || typeof node === "number") return [String(node)];
  if (Array.isArray(node)) return node.flatMap(textOf);
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
  return [];
}

function stylesOf(node: ReactNode): Array<Record<string, unknown>> {
  if (Array.isArray(node)) return node.flatMap(stylesOf);
  if (!isValidElement(node)) return [];
  const props = node.props as { style?: Record<string, unknown>; children?: ReactNode };
  return [...(props.style ? [props.style] : []), ...stylesOf(props.children)];
}

const host = siteConfig.url.replace(/^https?:\/\//, "");

describe("robots.txt", () => {
  const r = robots();
  const rules = Array.isArray(r.rules) ? r.rules : [r.rules];

  it("points crawlers at the sitemap on the site's own host", () => {
    expect(r.sitemap).toBe(`${siteConfig.url.replace(/\/$/, "")}/sitemap.xml`);
    expect(r.host).toBe(siteConfig.url.replace(/\/$/, ""));
  });

  it("keeps recruiter briefs and the maintenance dashboard out of every locale's index", () => {
    const everyone = rules.find((rule) => rule.userAgent === "*")!;
    for (const path of ["/brief", "/en/brief", "/zh/brief", "/maintenance", "/zh/maintenance", "/api/"]) {
      expect(everyone.disallow).toContain(path);
    }
    const google = rules.find((rule) => rule.userAgent === "Googlebot")!;
    expect(google.allow).toEqual(["/", "/zh/"]);
    expect(google.disallow).toContain("/zh/brief");
    expect(google.disallow).not.toContain("/_next/");
  });

  it("blocks the two AI training crawlers from everything", () => {
    for (const bot of ["GPTBot", "CCBot"]) {
      expect(rules.find((rule) => rule.userAgent === bot)).toEqual({ userAgent: bot, disallow: ["/"] });
    }
  });
});

describe("web app manifest", () => {
  it("names the site from siteConfig and uses the SVG favicon", () => {
    const m = manifest();
    expect(m.name).toBe(`${siteConfig.name} - Portfolio`);
    expect(m.short_name).toBe(siteConfig.name);
    expect(m.description).toBe(siteConfig.description);
    expect(m).toMatchObject({ start_url: "/", display: "standalone" });
    expect(m.icons).toEqual([{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }]);
  });
});

describe("Open Graph images", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("offline in tests");
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("project image: 1200×630 PNG, one per current case", async () => {
    const mod = await import("../../app/[locale]/projects/[slug]/opengraph-image");
    expect(mod.size).toEqual({ width: 1200, height: 630 });
    expect(mod.contentType).toBe("image/png");
    expect(mod.generateStaticParams()).toEqual(CURRENT_PROJECT_SLUGS.map((slug) => ({ slug })));
  });

  it("project image carries the case title, one-liner, mood colour and URL, and still renders without fonts", async () => {
    const { default: Image } = await import("../../app/[locale]/projects/[slug]/opengraph-image");
    const slug = CURRENT_PROJECT_SLUGS[0];
    const res = (await Image({ params: Promise.resolve({ slug }) })) as unknown as Captured;
    const text = textOf(res.element);
    expect(text).toContain(PROJECT_OG_COPY[slug].title);
    expect(text).toContain(PROJECT_OG_COPY[slug].oneLiner);
    expect(text).toContain(`CASE STUDY · ${slug.toUpperCase()}`);
    expect(text).toContain(`${host}/projects/${slug}`);
    expect(stylesOf(res.element)[0].borderTop).toBe(`8px solid ${getCaseMood(slug).light}`);
    expect(res.options).toMatchObject({ width: 1200, height: 630, fonts: undefined });
  });

  it("project image falls back for an unknown slug", async () => {
    const { default: Image } = await import("../../app/[locale]/projects/[slug]/opengraph-image");
    const res = (await Image({ params: Promise.resolve({ slug: "nope" }) })) as unknown as Captured;
    expect(textOf(res.element)).toContain("Project");
    expect(stylesOf(res.element)[0].borderTop).toBe("8px solid #A63F2A");
  });

  it("blog image: one per post, with the post's title and excerpt", async () => {
    const mod = await import("../../app/[locale]/blog/[slug]/opengraph-image");
    const posts = await getAllBlogPosts();
    expect(await mod.generateStaticParams()).toEqual(posts.map((p) => ({ slug: p.slug })));
    const post = posts[0];
    const res = (await mod.default({ params: Promise.resolve({ slug: post.slug }) })) as unknown as Captured;
    const text = textOf(res.element);
    expect(text).toContain(post.title);
    expect(text).toContain(post.excerpt);
    expect(text).toContain("WRITING · STUDIO LOG");
    expect(text).toContain(`${host}/blog/${post.slug}`);
  });

  it("blog image says 'Writing' for a slug that is not a published post", async () => {
    const { default: Image } = await import("../../app/[locale]/blog/[slug]/opengraph-image");
    const res = (await Image({ params: Promise.resolve({ slug: "no-such-post" }) })) as unknown as Captured;
    expect(textOf(res.element)).toContain("Writing");
  });
});
