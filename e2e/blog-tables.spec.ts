import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Markdown tables in articles used to show as raw text with pipes. Every
 * article is compiled in tests/lib/article-tables.test.tsx; this checks what
 * only a browser can: the box scrolls, the page does not, and both themes read.
 */
const SLUG = "claude-code-manager-experience-teardown";
const PAGES = [
  { path: `/blog/${SLUG}`, header: "Stage" },
  { path: `/zh/blog/${SLUG}`, header: "阶段" },
] as const;

for (const { path, header } of PAGES) {
  for (const theme of ["light", "dark"] as const) {
    test(`${path} shows real tables on a phone in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await page.goto(path, { waitUntil: "load" });
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      const article = page.locator(".blog-article");
      await expect(article.getByRole("table")).toHaveCount(2);
      await expect(article.getByRole("columnheader", { name: header, exact: true })).toBeVisible();
      await expect(article).not.toContainText("| --- |");

      const box = article.locator("[role=group]:has(> table)").first();
      await box.scrollIntoViewIfNeeded();
      const size = await box.evaluate((el) => ({
        scrolls: el.scrollWidth > el.clientWidth,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      expect(size.scrolls, "the table scrolls inside its own box").toBe(true);
      expect(size.pageOverflow, "the page does not scroll sideways").toBeLessThanOrEqual(0);

      // Chinese can break between any two characters, so a short column used to
      // shrink to one character per line.
      const headerLines = await box
        .getByRole("columnheader")
        .first()
        .evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return new Set(Array.from(range.getClientRects(), (r) => Math.round(r.top))).size;
        });
      expect(headerLines, "a short column header stays on one line").toBe(1);

      // A keyboard can reach the box and scroll it.
      await box.focus();
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => box.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);

      const { violations } = await new AxeBuilder({ page })
        .include(".blog-article")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    });
  }
}
