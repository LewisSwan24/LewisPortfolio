import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Cases added from December 2026 on. */
test.describe("Pencil & Rule", () => {
  for (const [path, title, dark] of [
    ["/projects/pencil-and-rule", "Pencil & Rule", "Dark"],
    ["/zh/projects/pencil-and-rule", "笔与尺", "深色"],
  ] as const) {
    test(`${path} tells the story, runs the demo and fits a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { level: 1 })).toContainText(title);

      const demo = page.getByTestId("pencil-rule-page");
      // The demo mounts by itself once it is near the viewport.
      await page.locator(".case-sim-section").first().scrollIntoViewIfNeeded();
      await expect(demo).toBeVisible();
      const before = await demo.evaluate((el) => getComputedStyle(el).backgroundColor);
      await page.getByRole("button", { name: dark, exact: true }).first().click();
      await expect(demo).toHaveAttribute("data-look", "dark");
      expect(await demo.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(before);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBe(0);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(axe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    });
  }

  test("the pencil block on the home page opens the case", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator('main section.hero a[href="/projects/pencil-and-rule"]').first().click();
    await expect(page).toHaveURL(/\/projects\/pencil-and-rule$/);
  });
});

test.describe("Going Straight", () => {
  for (const [path, title, heading, clip] of [
    ["/projects/going-straight", "Going Straight", "Watch it play", "05-play.mp4"],
    ["/zh/projects/going-straight", "金盆洗手", "看一段实际画面", "05-play.zh.mp4"],
  ] as const) {
    test(`${path} tells the story, plays its clip and fits a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { level: 1 })).toContainText(title);
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();

      const video = page.locator("video");
      await expect(video).toHaveCount(1);
      await expect(video).toHaveAttribute("src", new RegExp(`${clip}$`));
      // Ask the browser to load it: the file exists and is a clip of about 25 seconds.
      const seconds = await video.evaluate(
        (el: HTMLVideoElement) =>
          new Promise<number>((resolve, reject) => {
            el.onloadedmetadata = () => resolve(el.duration);
            el.onerror = () => reject(new Error(el.error?.message));
            el.preload = "metadata";
            el.load();
          })
      );
      expect(Math.round(seconds)).toBe(25);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBe(0);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(axe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    });
  }

  test("the parachute block on the home page opens the case", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator('main section.hero a[href="/projects/going-straight"]').first().click();
    await expect(page).toHaveURL(/\/projects\/going-straight$/);
  });
});
