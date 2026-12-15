import { expect, test, type Page } from "@playwright/test";

/**
 * v7.2 block 4: visual regression. Twelve pages, each in light and dark, on a
 * phone and a desktop: 48 screenshots compared with baselines committed in
 * `e2e/v72-visual.spec.ts-snapshots/`.
 *
 * Screenshots differ between operating systems, so the baselines are Linux
 * ones made on CI by `.github/workflows/visual.yml` (run it by hand with
 * `update` ticked) and reach master only through a PR. This spec runs only in
 * the `visual` project; the other projects ignore it.
 *
 * Each shot is the first screen of the page, not the full length: below the
 * fold, lazy images and scroll-driven reveals make a full-page shot change
 * from run to run without anything being wrong.
 */
const VISUAL_PAGES = [
  "/",
  "/zh",
  "/projects",
  "/projects/walkie",
  "/zh/projects/autofill",
  "/patterns",
  "/lab",
  "/ai",
  "/hire",
  "/resume",
  "/blog",
  "/blog/honest-limits-as-design-rigor",
] as const;

const VISUAL_VIEWS = [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

const THEMES = ["light", "dark"] as const;

/** "/zh/projects/autofill" -> "zh-projects-autofill"; "/" -> "home". */
function shotName(path: string, theme: string, view: string): string {
  const slug = path.replace(/^\/+|\/+$/g, "").replace(/\//g, "-") || "home";
  return `${slug}-${theme}-${view}.png`;
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 5_000))]),
  );
  // Images in the first screen finish decoding before the shot.
  // Capped at 5 s: on /projects/walkie at 1440 wide one image never settled
  // on CI, and the wait used up the whole test budget. The screenshot's own
  // retry until two shots match covers anything still arriving.
  await page.evaluate(async () => {
    const pending = Array.from(document.images).filter((img) => {
      const r = img.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight && r.width > 0 && !img.complete;
    });
    const decoded = Promise.all(pending.map((img) => img.decode().catch(() => undefined)));
    await Promise.race([decoded, new Promise((resolve) => setTimeout(resolve, 5_000))]);
  });
}

for (const path of VISUAL_PAGES) {
  for (const theme of THEMES) {
    for (const view of VISUAL_VIEWS) {
      test(`${path} looks the same, ${theme}, ${view.name}`, async ({ page }) => {
        await page.setViewportSize({ width: view.width, height: view.height });
        await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
        // next-themes reads the choice from localStorage before first paint.
        await page.addInitScript((t) => {
          localStorage.setItem("theme", t);
          localStorage.setItem("theme-manual", "1");
        }, theme);

        await page.goto(path, { waitUntil: "networkidle" });
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await settle(page);

        await expect(page).toHaveScreenshot(shotName(path, theme, view.name), {
          animations: "disabled",
          caret: "hide",
          // Anti-aliasing moves a few pixels between runs; a real change moves far more.
          maxDiffPixelRatio: 0.01,
        });
      });
    }
  }
}
