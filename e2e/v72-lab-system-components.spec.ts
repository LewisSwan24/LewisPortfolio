import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import manifest from "../src/data/design-system/component-props.generated.json";

// v7.2 block 6b: the component gallery. Each component is the real one, so the
// page must load in both languages, open its interactive states, and stay clean
// under axe in light and dark. The per-page checks (overflow, targets, headings)
// come from v72-page-checks.spec.ts through the sitemap.

const PAGES = [
  { path: "/lab/system/components", h1: "Every shared component, in each of its states", showAll: /Show all/ },
  { path: "/zh/lab/system/components", h1: "共用组件，逐个状态展示", showAll: /显示全部/ },
];

async function useTheme(page: Page, theme: "light" | "dark") {
  await page.addInitScript((t) => {
    localStorage.setItem("theme", t);
    localStorage.setItem("theme-manual", "1");
  }, theme);
}

for (const { path, h1, showAll } of PAGES) {
  test(`${path} shows every component with its props table`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    for (const c of manifest.components) {
      const section = page.locator(`section[data-component="${c.id}"]`);
      await expect(section.getByRole("heading", { level: 2, name: c.name })).toBeVisible();
      if (c.props.length > 0) {
        await expect(section.locator("table[data-props-table]").first().locator("tbody tr")).toHaveCount(
          c.props.length
        );
      }
    }
  });

  test(`${path}: the folded module and the anchor note open`, async ({ page }) => {
    await page.goto(path);
    const fold = page.getByTestId("gallery-foldable-long");
    await expect(fold).toHaveAttribute("data-folded", "true");
    await fold.getByRole("button", { name: showAll }).click();
    await expect(fold).toHaveAttribute("data-folded", "false");

    const note = page.locator('section[data-component="anchor-note"] .anchor-note-trigger').first();
    await note.click();
    await expect(page.locator('section[data-component="anchor-note"] [role="note"]').first()).toBeVisible();
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`the gallery has no serious axe violations in ${theme}`, async ({ page }) => {
    await useTheme(page, theme);
    await page.goto("/lab/system/components");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const blocking = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(blocking, blocking.map((v) => `${v.id}: ${v.help}`).join("\n")).toEqual([]);
  });
}
