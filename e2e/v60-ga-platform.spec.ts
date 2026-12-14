import { expect, test } from "@playwright/test";
import { isWebKitCutOffFetch } from "./webkit-noise";

test.describe("v6.0 GA Platform Capabilities", () => {
  test("lists all 6 published bilingual monographs and mounts GPU-composited reading progress", async ({
    page,
    browserName,
    baseURL,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      if (isWebKitCutOffFetch(browserName, baseURL, err.message)) return;
      errors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/blog", { waitUntil: "networkidle" });
    await expect(page.locator(".idx-flag")).toHaveCount(6);

    await page.goto("/zh/blog", { waitUntil: "networkidle" });
    await expect(page.locator(".idx-flag")).toHaveCount(6);

    // Open a long monograph and verify ReadingProgress
    await page.goto("/en/blog/claude-code-manager-experience-teardown", {
      waitUntil: "networkidle",
    });
    const fillBar = page.locator(".reading-progress-fill");
    await expect(fillBar).toBeAttached();

    expect(errors).toEqual([]);
  });

  test("registers /sw.js under worker-src CSP and never stores /api/* or /brief/* in CacheStorage", async ({
    page,
    browserName,
    baseURL,
  }) => {
    const cspErrors: string[] = [];
    page.on("pageerror", (err) => {
      if (!isWebKitCutOffFetch(browserName, baseURL, err.message)) cspErrors.push(err.message);
    });

    await page.goto("/en", { waitUntil: "networkidle" });

    // Wait briefly for ServiceWorker registration when supported in context
    const swStatus = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return { supported: false };
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        return { supported: true, scope: reg.scope };
      } catch (err) {
        return { supported: true, error: String(err) };
      }
    });
    if (swStatus.supported) {
      expect(swStatus.error).toBeUndefined();
      expect(swStatus.scope).toContain("/");
    }

    // Trigger private/API fetches and verify CacheStorage does not contain /api/ or /brief/ keys
    await page.goto("/en/brief/print", { waitUntil: "networkidle" });
    await page.evaluate(() => fetch("/.well-known/mcp.json").catch(() => null));

    const cachedUrls = await page.evaluate(async () => {
      const names = await caches.keys();
      const urls: string[] = [];
      for (const name of names) {
        const cache = await caches.open(name);
        const reqs = await cache.keys();
        urls.push(...reqs.map((r) => r.url));
      }
      return urls;
    });

    for (const url of cachedUrls) {
      expect(url).not.toContain("/api/");
      expect(url).not.toContain("/brief/");
    }

    expect(cspErrors).toEqual([]);
  });

  test("preserves 0px mobile horizontal overflow in dark mode across new v6.0 essay routes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript(() => localStorage.setItem("portfolio-theme", "dark"));

    await page.goto("/zh/blog/cognitive-sovereignty-and-default-refusal", {
      waitUntil: "networkidle",
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

/**
 * A second list of the same chapters, drawn as dots on the right, used to sit
 * on top of the article's edge at 1280px. The list on the left is the only one.
 */
for (const { path, label } of [
  { path: "/blog/claude-code-manager-experience-teardown", label: "On this page" },
  { path: "/zh/blog/claude-code-manager-experience-teardown", label: "本页目录" },
]) {
  test(`${path} lists its chapters once, and a chapter link works`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto(path, { waitUntil: "load" });

    const links = page.getByRole("navigation", { name: label }).getByRole("link");
    const hrefs = await links.evaluateAll((els) => els.map((el) => el.getAttribute("href")!));
    expect(hrefs.length).toBeGreaterThan(3);
    for (const href of hrefs) {
      await expect(page.locator(`nav a[href="${href}"]:visible`), href).toHaveCount(1);
    }

    await links.nth(3).click();
    const heading = page.locator(`[id="${decodeURIComponent(hrefs[3].slice(1))}"]`);
    await expect(heading).toBeInViewport();
    const header = await page.locator("header").first().boundingBox();
    await expect
      .poll(async () => (await heading.boundingBox())!.y, "the heading is clear of the fixed header")
      .toBeGreaterThanOrEqual(header!.y + header!.height);
    await expect(links.nth(3)).toHaveAttribute("aria-current", "location");

    // A jump past several headings, and reading back up into the chapter before.
    const readInto = (index: number) =>
      page.evaluate(
        (id) => {
          const top = document.getElementById(id)!.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top: top - window.innerHeight / 2, behavior: "instant" });
        },
        decodeURIComponent(hrefs[index + 1].slice(1)),
      );
    for (const index of [4, 2, 1]) {
      await readInto(index);
      await expect(links.nth(index)).toHaveAttribute("aria-current", "location");
      await expect(page.locator('nav a[aria-current="location"]:visible')).toHaveCount(1);
    }
  });
}
