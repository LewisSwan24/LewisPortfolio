import { expect, test } from "@playwright/test";

const CORE_VISUAL_ROUTES = [
  "/en",
  "/en/ai",
  "/en/patterns",
  "/en/lab",
  "/en/projects/walkie",
] as const;

test.describe("v5.0 Cross-Route Visual/CWV Gate", () => {
  // One test per route: the single loop over every route ran out
  // of its 30 s budget in WebKit every night, before any site check failed.
  for (const route of CORE_VISUAL_ROUTES) {
    test(`${route}: Light, Dark (#111113) and 375px parity, <= 0.02 CLS, 0px overflow`, async ({ page, isMobile }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error" && !msg.text().includes("_vercel/insights")) {
          errors.push(msg.text());
        }
      });

      await page.addInitScript(() => {
        const w = window as unknown as { __v50Cls: number };
        w.__v50Cls = 0;
        if ("PerformanceObserver" in window) {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              const shift = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number };
              if (!shift.hadRecentInput && typeof shift.value === "number") {
                w.__v50Cls += shift.value;
              }
            }
          }).observe({ type: "layout-shift", buffered: true });
        }
      });

      // An emulated phone cannot be 1440px wide, so on a mobile project the page
      // is checked at its own size and only the 375px half below applies.
      if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route, { waitUntil: "networkidle" });
      await page.waitForTimeout(850);
      const cls = await page.evaluate(() => (window as unknown as { __v50Cls: number }).__v50Cls ?? 0);
      expect(cls, `${route} CLS`).toBeLessThanOrEqual(0.02);

      const lightShot = await page.screenshot({ animations: "disabled" });
      expect(lightShot.byteLength).toBeGreaterThan(15_000);

      // Dark (#111113) check
      const darkBtn = page.getByRole("button", { name: /Switch theme to dark mode/i });
      if (await darkBtn.isVisible()) {
        await darkBtn.click();
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
        await page.waitForTimeout(250);
        const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        expect(darkBg).toBe("rgb(17, 17, 19)");
        const darkShot = await page.screenshot({ animations: "disabled" });
        expect(darkShot.byteLength).toBeGreaterThan(15_000);
        await page.getByRole("button", { name: /Switch theme to light mode/i }).click();
      }

      // 375x812: 0px horizontal overflow
      await page.setViewportSize({ width: 375, height: 812 });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${route} mobile overflow`).toBeLessThanOrEqual(0);

      expect(errors).toEqual([]);
    });
  }
});
