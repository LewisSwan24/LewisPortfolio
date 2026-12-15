// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { compileMDX } from "next-mdx-remote/rsc";
import { describe, expect, it } from "vitest";
import { getMdxComponents } from "@/components/mdx-components";
import { getBlogPost, getBlogSlugs } from "@/lib/blog";
import { articleMdxOptions } from "@/lib/mdx-options";

/** The line under a Markdown table's header: `| --- | :---: |`. */
const DELIMITER_ROW = /^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/gm;

async function renderPost(slug: string, locale: "en" | "zh") {
  const post = await getBlogPost(slug, locale);
  if (!post) throw new Error(`missing post: ${locale}/${slug}`);
  const { content } = await compileMDX({
    source: post.content,
    components: getMdxComponents(locale),
    options: articleMdxOptions,
  });
  return { source: post.content, html: renderToStaticMarkup(content) };
}

describe("Markdown tables in articles", () => {
  for (const locale of ["en", "zh"] as const) {
    it(`renders every ${locale} table as a real table`, async () => {
      // Unpublished essays too, so one that comes back does not bring this back.
      const slugs = getBlogSlugs().map((file) => file.replace(/\.mdx$/, ""));
      let tables = 0;

      for (const slug of slugs) {
        const { source, html } = await renderPost(slug, locale);
        const expected = source.match(DELIMITER_ROW)?.length ?? 0;
        tables += expected;

        expect(html.match(/<table/g)?.length ?? 0, `${locale}/${slug} tables`).toBe(expected);
        expect(html, `${locale}/${slug} shows raw table text`).not.toMatch(/\|\s*-{3,}\s*\|/);
      }

      // Guards the loop itself: no posts or no tables would pass it silently.
      expect(tables).toBeGreaterThan(0);
    });
  }

  it("keeps the header row and puts the table in a labelled, focusable scroll box", async () => {
    const en = (await renderPost("claude-code-manager-experience-teardown", "en")).html;
    const zh = (await renderPost("claude-code-manager-experience-teardown", "zh")).html;

    expect(en).toMatch(/<thead><tr><th scope="col">Stage<\/th>/);
    expect(zh).toMatch(/<thead><tr><th scope="col">阶段<\/th>/);
    expect(en).toMatch(/<div [^>]*role="group"[^>]*aria-label="Table, scrolls sideways[^"]*"[^>]*tabindex="0"[^>]*><table/);
    expect(zh).toMatch(/<div [^>]*role="group"[^>]*aria-label="表格[^"]*"[^>]*tabindex="0"[^>]*><table/);
  });
});
