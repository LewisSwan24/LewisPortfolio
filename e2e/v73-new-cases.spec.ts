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

test.describe("Primers", () => {
  for (const [path, seat, drive, total, han] of [
    ["/projects/primers", /Take the driver's seat/, "Drive", "Total", false],
    ["/zh/projects/primers", /坐进驾驶座/, "开车", "一共", true],
  ] as const) {
    test(`${path} tells the story and runs a real lesson on a phone`, async ({ page }) => {
      test.setTimeout(90_000);
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Primers");

      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(axe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);

      await page.locator(".case-sim-section").first().scrollIntoViewIfNeeded();
      await page.getByRole("button", { name: seat }).click();
      const lesson = page.frameLocator('iframe[src^="/demos/stopping/"]');
      const go = lesson.locator("button.hud-button.main").first();
      await expect(go).toHaveText(drive, { timeout: 60_000 });
      await expect(lesson.locator(".hud-table").first()).toContainText(total);
      // Nothing a reader sees in the English lesson is still in Chinese.
      expect(/[\u3400-\u9fff]/.test(await lesson.locator("body").innerText())).toBe(han);
      // The names that pop up over objects come from the model files.
      const names = await page.frame({ url: /\/demos\/stopping\// })!.evaluate(() => {
        const engine = (window as unknown as { __engine: { world: { meta: Record<string, { label?: string }> } } }).__engine;
        return Object.values(engine.world.meta).map((thing) => thing.label ?? "");
      });
      expect(names.length).toBeGreaterThan(5);
      expect(/[\u3400-\u9fff]/.test(names.join(" "))).toBe(han);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBe(0);
      expect(problems).toEqual([]);
    });
  }

  test("only this site may frame the lesson, and every other page still refuses", async ({ request }) => {
    const lesson = await request.get("/demos/stopping/en.html");
    expect(lesson.status()).toBe(200);
    expect(lesson.headers()["x-frame-options"]).toBe("SAMEORIGIN");
    expect(lesson.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
    expect(lesson.headers()["content-security-policy"]).not.toContain("http");
    const page = await request.get("/projects/primers");
    expect(page.headers()["x-frame-options"]).toBe("DENY");
    expect(page.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  });

  test("the rice cooker on the home page opens the case", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator('main section.hero a[href="/projects/primers"]').first().click();
    await expect(page).toHaveURL(/\/projects\/primers$/);
  });
});

test.describe("Clipyard", () => {
  for (const [path, after, remove] of [
    ["/projects/clipyard", "After the tests", "Delete…"],
    ["/zh/projects/clipyard", "测试后", "删除…"],
  ] as const) {
    test(`${path} tells the story, runs the demo and fits a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Clipyard");

      await page.locator(".case-sim-section").first().scrollIntoViewIfNeeded();
      const demo = page.getByTestId("clipyard-library");
      await expect(demo).toBeVisible();
      await expect(demo.getByRole("button", { name: remove })).toHaveCount(0);
      await demo.getByRole("button", { name: after }).click();
      await demo.getByRole("button", { name: remove }).click();
      await expect(demo.getByRole("radio")).toHaveCount(2);
      await expect(demo.getByRole("radio", { checked: true })).toHaveCount(0);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBe(0);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(axe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    });
  }

  test("the colour bars on the home page open the case", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator('main section.hero a[href="/projects/clipyard"]').first().click();
    await expect(page).toHaveURL(/\/projects\/clipyard$/);
  });
});
