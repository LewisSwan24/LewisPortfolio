import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// v7.1 block 6: web-vitals attribution end to end. The e2e server has no
// Upstash, so beacons land in its memory. Playwright exposes no body for a
// sendBeacon Blob, so what a page sent is read back from GET /api/vitals.

const LCP_ATTR = { target: "img.e2e-cover", ttfb: 400, resourceLoadDelay: 100, resourceLoadDuration: 1900, elementRenderDelay: 1000 };
const INP_ATTR = {
  target: "button.e2e-play",
  type: "pointer",
  inputDelay: 10,
  processingDuration: 200,
  presentationDelay: 60,
  script: { invoker: "BUTTON.e2e-play.onclick", source: "lewisdong.dev/_next/static/chunks/e2e.js", duration: 180 },
};

test("a real visitor's LCP beacon carries its element and phases", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false, configurable: true });
    // Without sendBeacon the page falls back to fetch, whose body and answer
    // Playwright can read. WebKit sent the beacon late or not at all, and the
    // test used to read it back from the summary, after it had timed out.
    Object.defineProperty(Navigator.prototype, "sendBeacon", { value: undefined, configurable: true });
  });
  const lcp = page.waitForResponse(
    (res) =>
      res.url().endsWith("/api/vitals") &&
      res.request().method() === "POST" &&
      res.request().postDataJSON()?.metric === "LCP",
    { timeout: 15_000 },
  );
  await page.goto("/projects/walkie", { waitUntil: "networkidle" });
  // web-vitals finalises LCP at the first input, so the input must come after the
  // browser has an LCP entry.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        new PerformanceObserver((list, observer) => {
          if (list.getEntries().length > 0) {
            observer.disconnect();
            resolve();
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );
  await page.keyboard.press("Shift");
  await page.waitForTimeout(1000);
  // Then it reports it when the page is hidden.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const res = await lcp;
  expect(await res.json()).toMatchObject({ ok: true, stored: true });
  const body = res.request().postDataJSON();
  expect(body).toMatchObject({ metric: "LCP", routeGroup: "case" });
  for (const key of ["ttfb", "resourceLoadDelay", "resourceLoadDuration", "elementRenderDelay"]) {
    expect(typeof body.attribution[key], key).toBe("number");
  }
  expect(String(body.attribution.target ?? "").length).toBeGreaterThan(0);
});

async function openLab(page: Page, request: APIRequestContext, path: string) {
  await expect(async () => {
    for (let i = 0; i < 12; i++) {
      await request.post("/api/vitals", { data: { metric: "LCP", value: 3400, routeGroup: "case", attribution: LCP_ATTR } });
    }
    await request.post("/api/vitals", { data: { metric: "INP", value: 280, routeGroup: "case", attribution: INP_ATTR } });
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByRole("region", { name: /Why LCP is slow|LCP 慢在哪里/ })).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 90000 });
}

test("/lab explains LCP and INP from attribution and passes axe in light and dark", async ({ page, request }) => {
  await openLab(page, request, "/en/lab");
  const lcp = page.getByRole("region", { name: "Why LCP is slow" });
  await expect(lcp.getByRole("table", { name: /LCP phases/ })).toContainText("Case pages");
  await expect(lcp.getByRole("table", { name: "Slowest LCP elements" })).toContainText("img.e2e-cover");

  await page.getByRole("button", { name: "INP", exact: true }).click();
  const inp = page.getByRole("region", { name: "Why INP is slow" });
  await expect(inp.getByRole("table", { name: "Slowest interactions" })).toContainText("button.e2e-play");
  await expect(inp.getByRole("table", { name: /Longest scripts/ })).toContainText("BUTTON.e2e-play.onclick");

  for (const theme of ["light", "dark"] as const) {
    if (theme === "dark") {
      await page.getByRole("button", { name: "Switch theme to dark mode" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    }
    const results = await new AxeBuilder({ page })
      .include('section[aria-labelledby="lab-rum-heading"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const blocking = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(blocking, `${theme}: ${blocking.map((v) => `${v.id}: ${v.help}`).join("\n")}`).toEqual([]);
  }
});

test("the /zh/lab explanation is in Chinese and does not overflow at 390px", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openLab(page, request, "/zh/lab");
  const lcp = page.getByRole("region", { name: "LCP 慢在哪里" });
  await expect(lcp.getByRole("table", { name: /LCP 各阶段/ })).toContainText("案例页");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
