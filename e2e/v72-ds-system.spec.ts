import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { loadDesignTokens } from "../src/lib/design-system/tokens-load";

// v7.2 block 6a: /lab/system, the design tokens read from the stylesheet. The
// expected token list is computed here in node from the same CSS, so the page
// is checked against the source, not against a copied list. v72-page-checks
// also covers it through the sitemap (overflow, targets, headings).

const model = loadDesignTokens();

async function open(page: Page, path: string) {
  await expect(async () => {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 90000 });
}

async function expectNoSeriousAxe(page: Page) {
  const results = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const blocking = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(blocking, blocking.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`).join("\n")).toEqual([]);
}

for (const [path, h1, colourHeading] of [
  ["/en/lab/system", "Design tokens, read from the stylesheet", "Colour"],
  ["/zh/lab/system", "直接从样式表读出的设计令牌", "颜色"],
] as const) {
  test(`${path} loads and lists every token in the stylesheet`, async ({ page }) => {
    await open(page, path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.getByRole("heading", { level: 2, name: colourHeading })).toBeVisible();
    await expect(page.getByTestId("system-summary")).toContainText(String(model.tokens.length));
    const text = (await page.locator("main").textContent()) ?? "";
    const missing = model.tokens.map((t) => t.name).filter((name) => !text.includes(name));
    expect(missing).toEqual([]);
  });
}

test("/lab links to /lab/system", async ({ page }) => {
  await open(page, "/en/lab");
  await page.getByRole("link", { name: "Design tokens →" }).click();
  await expect(page).toHaveURL(/\/lab\/system$/);
});

for (const width of [390, 1440]) {
  test(`/lab/system passes axe in light and dark at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "/en/lab/system");
    await expectNoSeriousAxe(page);
    await page.getByRole("button", { name: "Switch theme to dark mode" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expectNoSeriousAxe(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
