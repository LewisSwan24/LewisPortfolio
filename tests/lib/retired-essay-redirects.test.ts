// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import matter from "gray-matter";
import { describe, expect, it } from "vitest";

// 2026-12-07: the blog went from 30 essays to six. The 25 unpublished slugs
// had been public, so each one now answers a permanent redirect: to the essay
// that absorbed it, or to the blog index when it was cut outright.
// designing-for-ai was taken down earlier (2026-09-28) and stays a 404.

type Redirect = { source: string; destination: string; permanent?: boolean };

const BLOG_DIR = path.join(process.cwd(), "content", "blog");
const PREFIXES = ["", "/en", "/zh"] as const;
const STAYS_404 = new Set(["designing-for-ai"]);

function essays() {
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const raw = fs.readFileSync(path.join(BLOG_DIR, f), "utf8");
      const note = raw.match(/^# Unpublished [\d-]+: (.*)$/m)?.[1] ?? "";
      return {
        slug: f.replace(/\.mdx$/, ""),
        published: matter(raw).data.published !== false,
        foldedInto: note.match(/^folded into ([a-z0-9-]+)/)?.[1] ?? null,
      };
    });
}

async function loadRedirects(): Promise<Redirect[]> {
  const require = createRequire(import.meta.url);
  const config = require(path.join(process.cwd(), "next.config.js"));
  return config.redirects();
}

describe("resume composer redirect", () => {
  it("sends the old address to the resume in the same language", async () => {
    const hits = (await loadRedirects()).filter((r) => r.source.endsWith("/resume/compose"));
    expect(hits).toEqual([
      { source: "/resume/compose", destination: "/resume", permanent: true },
      { source: "/en/resume/compose", destination: "/resume", permanent: true },
      { source: "/zh/resume/compose", destination: "/zh/resume", permanent: true },
    ]);
  });
});

describe("retired essay redirects", () => {
  it("sends every unpublished essay to the essay that absorbed it, or to the blog index", async () => {
    const all = essays();
    const published = new Set(all.filter((e) => e.published).map((e) => e.slug));
    const retired = all.filter((e) => !e.published && !STAYS_404.has(e.slug));
    expect(retired).toHaveLength(25);

    const redirects = await loadRedirects();
    for (const essay of retired) {
      for (const prefix of PREFIXES) {
        const source = `${prefix}/blog/${essay.slug}`;
        const hit = redirects.filter((r) => r.source === source);
        expect(hit, source).toHaveLength(1);
        expect(hit[0].permanent, source).toBe(true);

        // English pages are unprefixed, so English sources skip /en and its
        // second redirect.
        const localePrefix = prefix === "/zh" ? "/zh" : "";
        const expected = essay.foldedInto
          ? `${localePrefix}/blog/${essay.foldedInto}`
          : `${localePrefix}/blog`;
        expect(hit[0].destination, source).toBe(expected);
        if (essay.foldedInto) expect(published.has(essay.foldedInto), essay.foldedInto).toBe(true);
      }
    }
  });

  it("leaves published essays and designing-for-ai unredirected", async () => {
    const redirects = await loadRedirects();
    const sources = new Set(redirects.map((r) => r.source));
    for (const essay of essays()) {
      if (!essay.published && !STAYS_404.has(essay.slug)) continue;
      for (const prefix of PREFIXES) {
        expect(sources.has(`${prefix}/blog/${essay.slug}`), essay.slug).toBe(false);
      }
    }
  });
});
