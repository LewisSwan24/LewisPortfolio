import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("v5.4+ Monograph Library & Cluster Filtering", () => {
  // 2026-12-07: six flagship essays; bilingual-systems has none, so its chip is gone.
  test("displays all 6 published essays and filters by Monograph Cluster in EN and ZH", async ({
    page,
  }) => {
    await page.goto("/en/blog", { waitUntil: "networkidle" });
    await expect(page.locator(".idx-flag")).toHaveCount(6);
    await expect(page.getByTestId("blog-cluster-all")).toContainText("All 6");
    await expect(page.getByTestId("blog-cluster-bilingual-systems")).toHaveCount(0);

    await page.getByTestId("blog-cluster-ai-safety").click();
    await expect(page.locator(".idx-flag")).toHaveCount(3);

    await page.getByTestId("blog-cluster-physical-computing").click();
    await expect(page.locator(".idx-flag")).toHaveCount(1);

    await page.getByTestId("blog-cluster-all").click();
    await expect(page.locator(".idx-flag")).toHaveCount(6);

    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(axe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual(
      []
    );
  });

  test("renders new Chinese monographs, Dark #141413, and Mobile 375px zero overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/zh/blog", { waitUntil: "networkidle" });
    await expect(page.locator(".idx-flag")).toHaveCount(6);
    await page.getByTestId("blog-cluster-ai-safety").click();
    await expect(page.locator(".idx-flag")).toHaveCount(3);

    // Open one monograph
    await page.goto("/zh/blog/claude-code-manager-experience-teardown", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Claude Code");

    // Wait for the hydrated toggle; a one-shot isVisible() raced its placeholder.
    const toggle = page.getByRole("button", { name: /Switch theme to (dark|light) mode/i }).first();
    await expect(toggle).toBeVisible();
    if ((await toggle.getAttribute("aria-label"))?.includes("dark")) await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
