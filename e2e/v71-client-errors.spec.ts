import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// v7.1 block 7: client error reporting end to end. The e2e server has no
// Upstash, so reports land in the server's memory. Automated browsers set
// navigator.webdriver and send nothing, so the reporting tests make the page
// look like a real visitor first, as v70-review does for INP.

function asVisitor(page: Page) {
  return page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false, configurable: true });
  });
}

function tag() {
  return Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 8) || "tagless";
}

// Each report is read from its own request and the server's answer to it. The
// summary from GET /api/errors lists only the top ten rows, and a new row
// (count 1) dropped out of it once a long run had stored more than ten.
// sendBeacon is switched off so the reporter falls back to fetch, whose body
// Playwright can read; WebKit also did not always report the beacon at all.
function withoutBeacon(page: Page) {
  return page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "sendBeacon", { value: undefined, configurable: true });
  });
}

function reports(page: Page) {
  const sent: Array<{ body: Record<string, unknown>; stored: unknown }> = [];
  page.on("response", async (res) => {
    if (!res.url().endsWith("/api/errors") || res.request().method() !== "POST") return;
    sent.push({ body: res.request().postDataJSON(), stored: (await res.json()).stored });
  });
  return sent;
}

// The page is thrown at again until the reporter is listening: on a slow
// runner WebKit can still be hydrating after networkidle, and before v7.2 the
// listener was attached only once hydration had finished. The reporter sends
// one error once per page, so repeating it must still give exactly one report.
async function untilReported(mine: () => unknown[], fire: () => Promise<unknown>, seen: () => unknown[]) {
  try {
    await expect
      .poll(
        async () => {
          if (mine().length === 0) await fire();
          return mine().length;
        },
        { timeout: 15_000 },
      )
      .toBe(1);
  } catch (error) {
    // Say what did arrive, for example if the per-page cap was already used.
    throw new Error(`${(error as Error).message}\nreports seen on this page: ${JSON.stringify(seen())}`);
  }
}

test("an uncaught error on a page is reported once, scrubbed, under its route group", async ({ page }) => {
  await asVisitor(page);
  await withoutBeacon(page);
  const sent = reports(page);
  await page.goto("/projects/walkie", { waitUntil: "networkidle" });
  const id = tag();
  const mine = () => sent.filter((r) => String(r.body.message).includes(`e2e ${id}`));
  const fire = () =>
    page.evaluate((word) => {
      setTimeout(() => {
        throw new Error(`e2e ${word} for jane@example.com at https://lewisdong.dev/x?token=abc`);
      }, 0);
    }, id);
  await untilReported(mine, fire, () => sent);
  expect(mine()[0]).toMatchObject({
    body: { kind: "error", message: `Error: e2e ${id} for [email] at https://lewisdong.dev/x`, routeGroup: "case" },
    stored: true,
  });
  // Once: the same error thrown again sends nothing more.
  await fire();
  await page.waitForTimeout(1000);
  expect(mine()).toHaveLength(1);
});

test("an unhandled rejection is reported with its kind", async ({ page }) => {
  await asVisitor(page);
  await withoutBeacon(page);
  const sent = reports(page);
  await page.goto("/hire", { waitUntil: "networkidle" });
  const id = tag();
  const mine = () => sent.filter((r) => r.body.message === `Error: e2e rejection ${id}`);
  const fire = () =>
    page.evaluate((word) => {
      void Promise.reject(new Error(`e2e rejection ${word}`));
    }, id);
  await untilReported(mine, fire, () => sent);
  expect(mine()[0]).toMatchObject({ body: { kind: "unhandledrejection", routeGroup: "hire" }, stored: true });
});

test("an automated browser sends no error reports", async ({ page }) => {
  await page.goto("/projects/walkie", { waitUntil: "networkidle" });
  let sent = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/errors")) sent += 1;
  });
  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error("e2e automation should stay silent");
    }, 0);
  });
  await page.waitForTimeout(1500);
  expect(sent).toBe(0);
});

async function openLabWithError(page: Page, request: APIRequestContext, path: string, message: string) {
  await expect(async () => {
    await request.post("/api/errors", { data: { kind: "error", message, routeGroup: "case" } });
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("section[aria-label]").filter({ has: page.getByRole("table") }).getByText(message)).toBeVisible({
      timeout: 5000,
    });
  }).toPass({ timeout: 90000 });
}

test("the /lab panel lists reported errors and passes axe in light and dark", async ({ page, request }) => {
  const message = `TypeError: e2e lab ${tag()}`;
  await openLabWithError(page, request, "/en/lab", message);
  const section = page.getByRole("region", { name: "Client errors", exact: true });
  await expect(section.getByRole("img", { name: /Client errors per day, last 30 days/ })).toBeVisible();
  const row = section.getByRole("row").filter({ hasText: message });
  await expect(row).toContainText("Uncaught error");
  await expect(row).toContainText("Case pages");
  await expect(section).toContainText(/Last 30 days · \d+ reports? · this server only/);

  for (const theme of ["light", "dark"] as const) {
    if (theme === "dark") {
      await page.getByRole("button", { name: "Switch theme to dark mode" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    }
    const results = await new AxeBuilder({ page })
      .include('section[aria-label="Client errors"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const blocking = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(blocking, `${theme}: ${blocking.map((v) => `${v.id}: ${v.help}`).join("\n")}`).toEqual([]);
  }
});

test("the /zh/lab panel is in Chinese and does not overflow at 390px", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const message = `TypeError: e2e zh ${tag()}`;
  await openLabWithError(page, request, "/zh/lab", message);
  const section = page.getByRole("region", { name: "前端错误", exact: true });
  await expect(section.getByRole("row").filter({ hasText: message })).toContainText("未捕获错误");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
