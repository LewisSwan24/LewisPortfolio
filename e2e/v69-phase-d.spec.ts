import { expect, test, type Page } from "@playwright/test";

/**
 * v6.9 phase D: the phone review on a real Android Chrome (2026-11-27).
 * Lewis's picks: D01–D04, and for D02 the chapter pill with a bottom sheet.
 */

const PHONE = { width: 390, height: 844 };

/**
 * Tap the pill where it is drawn. locator.click() first scrolls the element
 * into view, and for this position:fixed pill Chrome sometimes scrolled the
 * page to the very bottom (3 of 8 runs, 28 Nov 2026), behind the footer where
 * the pill hides. A finger tap never scrolls first.
 */
async function tapPill(page: Page) {
  const el = page.locator("[data-chapter-pill]");
  await expect(el).toBeVisible();
  // While the page-in animation (720ms) moves .page, this fixed pill is laid out
  // against the page instead of the screen, so its box is thousands of pixels down.
  await page.locator(".page").first().evaluate((page) => Promise.all(page.getAnimations().map((a) => a.finished)));
  // Wait for the pill to finish sliding in, as locator.click() would.
  let box = (await el.boundingBox())!;
  await expect
    .poll(async () => {
      const next = (await el.boundingBox())!;
      const same = next.x === box.x && next.y === box.y;
      box = next;
      return same;
    })
    .toBe(true);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** The scroll position once the document height has held still for two reads in a row. */
async function settledScrollY(page: Page): Promise<number> {
  const read = () => page.evaluate(() => `${document.documentElement.scrollHeight}:${Math.round(scrollY)}`);
  let last = await read();
  await expect
    .poll(async () => {
      const next = await read();
      const same = next === last;
      last = next;
      return same;
    }, { intervals: [250] })
    .toBe(true);
  return Number(last.split(":")[1]);
}

async function scrollToY(page: Page, y: number) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);
  await page.waitForTimeout(250);
}

/** Waits until no element around `selector` is still playing its page-in animation, which moves fixed bars with it. */
async function pageInFinished(page: Page, selector: string) {
  await page.waitForFunction((sel) => {
    let el = document.querySelector(sel)?.parentElement ?? null;
    if (!el) return false;
    for (; el; el = el.parentElement) if (el.getAnimations().some((a) => a.playState === "running")) return false;
    return true;
  }, selector);
}

test.describe("D01 fixed bars stay fixed while scrolling", () => {
  for (const viewport of [PHONE, { width: 1440, height: 900 }]) {
    test(`case progress bar at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/projects/walkie", { waitUntil: "load" });
      await pageInFinished(page, ".cs-scroll-progress");
      await scrollToY(page, 3000);
      const top = await page.locator(".cs-scroll-progress").evaluate((el) => el.getBoundingClientRect().top);
      expect(Math.abs(top)).toBeLessThan(2);
    });

    test(`blog progress bar at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/blog/ux-research-methods-guide", { waitUntil: "load" });
      await pageInFinished(page, ".reading-progress-fill");
      await scrollToY(page, 3000);
      const top = await page
        .locator(".reading-progress-fill")
        .evaluate((el) => el.parentElement!.getBoundingClientRect().top);
      expect(Math.abs(top)).toBeLessThan(2);
    });
  }
});

test.describe("D02 chapter pill and sheet on case pages", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(PHONE);
  });

  const pill = (page: Page) => page.locator("[data-chapter-pill]");
  const sheet = (page: Page) => page.getByRole("dialog");

  test("hidden at the top, shows the current chapter after the page's own list", async ({ page }) => {
    await page.goto("/zh/projects/walkie", { waitUntil: "load" });
    await expect(pill(page)).toBeHidden();

    await page.locator("#interactive-demo").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.waitForTimeout(400);
    await expect(pill(page)).toBeVisible();
    await expect(pill(page)).toContainText("3/6");
    await expect(pill(page)).toContainText("亲手试一试");
    const box = (await page.locator("[data-chapter-pill]").boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  });

  test("opens a sheet with every chapter, back to top and the next project", async ({ page }) => {
    await page.goto("/projects/walkie", { waitUntil: "load" });
    await page.locator("#design-decisions").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.waitForTimeout(400);
    await tapPill(page);

    const dialog = sheet(page);
    await expect(dialog).toBeVisible();
    const chapters = dialog.locator("ol a");
    await expect(chapters).toHaveCount(6);
    await expect(dialog.locator("ol a[aria-current='location']")).toHaveText(/Three decisions/);
    await expect(dialog.getByRole("button", { name: /Back to top/ })).toBeVisible();
    await expect(dialog.getByRole("link", { name: /Next project/ })).toHaveAttribute("href", /\/projects\/[a-z-]+$/);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");

    // Choosing a chapter closes the sheet and lands on it.
    await chapters.nth(4).click();
    await expect(dialog).toBeHidden();
    // A long smooth scroll, then a correction if sections above grew meanwhile.
    await expect
      .poll(() => page.locator("#outcome-limits").evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 8_000 })
      .toBeGreaterThanOrEqual(0);
    await expect
      .poll(() => page.locator("#outcome-limits").evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 8_000 })
      .toBeLessThan(260);
    await expect(pill(page)).toContainText("5/6");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe("hidden");
  });

  // Guards tapPill: opening and closing the sheet leaves the page where it was.
  test("opening and closing the sheet does not move the page", async ({ page }) => {
    await page.goto("/projects/walkie", { waitUntil: "load" });
    for (let i = 0; i < 6; i += 1) {
      await scrollToY(page, 3000);
      // Sections above mount and grow after load; in WebKit that moved the
      // first position by a pixel (3000 vs 2999) before the pill was touched.
      // Measure from where the page is once its height has stopped changing.
      const at = await settledScrollY(page);
      await tapPill(page);
      await expect(sheet(page)).toBeVisible();
      expect(await page.evaluate(() => Math.round(scrollY)), `open ${i}`).toBe(at);
      await page.keyboard.press("Escape");
      await expect(sheet(page)).toBeHidden();
      expect(await page.evaluate(() => Math.round(scrollY)), `closed ${i}`).toBe(at);
    }
  });

  test("Escape and the backdrop close it, and focus returns to the pill", async ({ page }) => {
    await page.goto("/projects/walkie", { waitUntil: "load" });
    await scrollToY(page, 3000);
    await tapPill(page);
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
    await expect(pill(page)).toBeFocused();

    await tapPill(page);
    await expect(sheet(page)).toBeVisible();
    await page.mouse.click(PHONE.width / 2, 40);
    await expect(sheet(page)).toBeHidden();
  });

  test("replaces back-to-top on case pages, and is gone by the footer and on desktop", async ({ page }) => {
    await page.goto("/projects/walkie", { waitUntil: "load" });
    await scrollToY(page, 4000);
    await scrollToY(page, 3000); // scrolling up is when back-to-top would show
    await expect(page.getByTestId("back-to-top")).toBeHidden();

    await page.evaluate(() => document.querySelector("footer")!.scrollIntoView({ behavior: "instant" }));
    await page.waitForTimeout(400);
    await expect(pill(page)).toBeHidden();

    await page.setViewportSize({ width: 1440, height: 900 });
    await scrollToY(page, 3000);
    await expect(pill(page)).toBeHidden();
  });
});

test.describe("D03 phone menu", () => {
  test("open shows a close icon and backdrop, locks the page, and closes on Escape or backdrop", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/zh/projects", { waitUntil: "load" });
    const toggle = page.locator(".pd-mobile-toggle");
    await expect(toggle).toHaveAttribute("aria-label", "打开菜单");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-label", "关闭菜单");
    const firstBar = toggle.locator("span").first();
    expect(await firstBar.evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
    const backdrop = page.locator(".pd-mobile-backdrop");
    await expect(backdrop).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");

    await page.keyboard.press("Escape");
    await expect(page.locator("#mobile-navigation")).toBeHidden();
    await expect(toggle).toBeFocused();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe("hidden");

    await toggle.click();
    await page.mouse.click(PHONE.width / 2, PHONE.height - 40);
    await expect(page.locator("#mobile-navigation")).toBeHidden();
  });
});

test.describe("D04 tap targets are at least 24px", () => {
  const cases: Array<[string, string]> = [
    ["/zh/projects/walkie", ".cs-links a"],
    ["/zh/lab", "input[type=range]"],
    ["/zh/lab", "a[class*='auditFoot'], [class*='auditFoot'] a"],
    ["/ai", "th a"],
    ["/zh/blog", ".idx-meta a"],
  ];
  for (const [path, selector] of cases) {
    test(`${path} ${selector}`, async ({ page }) => {
      await page.setViewportSize(PHONE);
      await page.goto(path, { waitUntil: "load" });
      const sizes = await page.locator(selector).evaluateAll((els) =>
        els
          .filter((el) => el.getBoundingClientRect().width > 0)
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { text: (el.textContent || "").trim().slice(0, 20), w: r.width, h: r.height };
          }),
      );
      expect(sizes.length).toBeGreaterThan(0);
      for (const s of sizes) {
        // 23.5: layout can land a hair under 24 (e.g. 23.9995) from sub-pixel rounding.
        expect(s.h, JSON.stringify(s)).toBeGreaterThanOrEqual(23.5);
        expect(s.w, JSON.stringify(s)).toBeGreaterThanOrEqual(23.5);
      }
    });
  }

  test("/zh/resume/compose checkboxes sit in a label row at least 24px tall", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/zh/resume/compose", { waitUntil: "load" });
    const rows = await page.locator("input[type=checkbox]").evaluateAll((els) =>
      els
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => {
          const label = el.closest("label")!;
          return { box: el.getBoundingClientRect().height, row: label.getBoundingClientRect().height };
        }),
    );
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      // 17.5: the same sub-pixel rounding as above (e.g. 17.9999).
      expect(r.box, JSON.stringify(r)).toBeGreaterThanOrEqual(17.5);
      expect(r.row, JSON.stringify(r)).toBeGreaterThanOrEqual(24);
    }
  });
});
