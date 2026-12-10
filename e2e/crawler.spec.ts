import { test, expect } from "@playwright/test";

// The six published essays since 2026-12-07.
const BLOG_SLUGS = [
  "claude-code-manager-experience-teardown",
  "cognitive-sovereignty-and-default-refusal",
  "fencepost-data-layer-ai-revocation",
  "withdrawing-interfaces-in-social-spaces",
  "honest-limits-as-design-rigor",
  "ux-research-methods-guide",
];

const PUBLIC_ROUTES = [
  "/en",
  "/zh",
  "/en/projects",
  "/zh/projects",
  "/en/patterns",
  "/zh/patterns",
  "/en/about",
  "/zh/about",
  "/en/lab",
  "/zh/lab",
  "/en/ai",
  "/zh/ai",
  "/en/hire",
  "/zh/hire",
  "/en/interview",
  "/zh/interview",
  "/en/resume",
  "/zh/resume",
  "/en/contact",
  "/zh/contact",
  "/en/blog",
  "/zh/blog",
  ...BLOG_SLUGS.flatMap((slug) => [`/en/blog/${slug}`, `/zh/blog/${slug}`]),
  "/en/projects/maze",
  "/en/projects/walkie",
  "/en/projects/lamplight",
  "/en/projects/autofill",
  "/en/projects/grassland",
  "/en/projects/onthebeat",
];

const UNLISTED_SLUGS = [
  "vigil",
  "spectra",
  "gapmapper",
  "rules",
  "fencepost",
  "connect",
  "hoop",
  "pricewise",
];

// /resume carries the resume Lewis sends word for word, and that resume links the UQ
// Connect case. Lewis chose on 2026-11-25 to keep that link on /resume only; every other
// public page still must not link an unlisted case.
const ALLOWED_UNLISTED_BY_ROUTE: Record<string, readonly string[]> = {
  "/en/resume": ["connect"],
  "/zh/resume": ["connect"],
};

test.describe("Site-Wide Crawler, Interactive Dialog & Endpoints", () => {
  // Playwright's WebKit aborts page.goto with "Service Worker context closed"
  // partway through this crawl. v60 tests the worker itself.
  test.use({ serviceWorkers: async ({ browserName }, provide) => provide(browserName === "webkit" ? "block" : "allow") });
  test("crawls all public routes with zero console/page errors, valid anchors, and no unlisted or retired leaks", async ({
    page,
    browserName,
    baseURL,
  }) => {
    test.setTimeout(360_000);
    // WebKit logs a fetch that a navigation cancelled as a console error: Next's
    // RSC prefetches ("Load failed") and lazy chunks still loading when page.goto
    // moves on. A chunk that is really missing still fails the 4xx/5xx check below.
    const cancelledByNavigation = (text: string) =>
      browserName === "webkit" &&
      (/Failed to fetch RSC payload .* TypeError: Load failed/.test(text) || /ChunkLoadError: Loading chunk \d+ failed/.test(text));

    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const failedSameOriginResponses: string[] = [];
    const anchorsByPath = new Map<string, Set<string>>();
    const crossPageHashLinks: Array<{ source: string; href: string }> = [];

    page.on("pageerror", (err) => {
      // A same-origin fetch cut off by the next goto, which WebKit reports as a page
      // error "… due to access control checks" even when the page catches it: an
      // RSC prefetch, or the inline case SVG that AdaptiveCaseMedia fetches. A file
      // that is really missing still fails the 4xx/5xx check below.
      if (
        browserName === "webkit" &&
        baseURL &&
        err.message.includes(new URL(baseURL).host) &&
        /due to access control checks/.test(err.message)
      ) {
        return;
      }
      pageErrors.push(err.message);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error" && !cancelledByNavigation(msg.text())) {
        consoleErrors.push(msg.text());
      }
    });
    page.on("response", (res) => {
      const url = res.url();
      if (baseURL && url.startsWith(baseURL) && res.status() >= 400) {
        failedSameOriginResponses.push(`${res.status()} ${url}`);
      }
    });

    for (const route of PUBLIC_ROUTES) {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), `HTTP status on ${route}`).toBe(200);
      await expect(page.locator("#main-content")).toBeVisible();

      const idsOnPage = await page.evaluate(() =>
        Array.from(document.querySelectorAll("[id]")).map((el) => el.id).filter(Boolean)
      );
      anchorsByPath.set(route, new Set(idsOnPage));
      if (route.startsWith("/en")) {
        anchorsByPath.set(route.replace(/^\/en(?=\/|$)/, "") || "/", new Set(idsOnPage));
      }

      const mainHrefs = await page.locator("main a[href^='/']").evaluateAll((els) =>
        els.map((el) => el.getAttribute("href") || "")
      );
      const headerHrefs = await page.locator("header a[href^='/']").evaluateAll((els) =>
        els.map((el) => el.getAttribute("href") || "")
      );

      for (const href of [...mainHrefs, ...headerHrefs]) {
        for (const hidden of UNLISTED_SLUGS) {
          if (ALLOWED_UNLISTED_BY_ROUTE[route]?.includes(hidden)) continue;
          expect(href, `Unlisted leak (${hidden}) found on ${route}`).not.toContain(
            `/projects/${hidden}`
          );
        }
        expect(href, `Retired /hire/* link found on ${route}`).not.toMatch(/^\/(?:en\/|zh\/)?hire\//);
        const hashIdx = href.indexOf("#");
        if (hashIdx > 0) {
          crossPageHashLinks.push({ source: route, href });
        }
      }

      if (route.startsWith("/zh/blog/")) {
        for (const href of mainHrefs) {
          const pathOnly = href.split(/[?#]/)[0];
          if (pathOnly.startsWith("/projects/") || pathOnly.startsWith("/blog/")) {
            throw new Error(`Cross-locale unprefixed link "${href}" inside ${route}`);
          }
        }
      }

      // Check local fragment jump links on the current route resolve to real element IDs
      const hashTargets = await page.locator("main a[href^='#']").evaluateAll((els) =>
        els.map((el) => decodeURIComponent((el.getAttribute("href") || "").slice(1))).filter(Boolean)
      );
      for (const id of hashTargets) {
        const exists = await page.evaluate((targetId) => Boolean(document.getElementById(targetId)), id);
        expect(exists, `Missing anchor #${id} on ${route}`).toBe(true);
      }
    }

    for (const { source, href } of crossPageHashLinks) {
      const [rawPath, rawHash] = href.split("#");
      const targetPath = rawPath.split("?")[0];
      const targetId = decodeURIComponent(rawHash || "");
      if (!targetId) continue;
      let targetIds = anchorsByPath.get(targetPath);
      if (!targetIds) {
        await page.goto(targetPath, { waitUntil: "domcontentloaded" });
        const ids = await page.evaluate(() =>
          Array.from(document.querySelectorAll("[id]")).map((el) => el.id).filter(Boolean)
        );
        targetIds = new Set(ids);
        anchorsByPath.set(targetPath, targetIds);
      }
      expect(
        targetIds.has(targetId),
        `Broken cross-page anchor "${href}" linked from ${source}`
      ).toBe(true);
    }

    expect(pageErrors, "Uncaught page errors").toEqual([]);
    expect(consoleErrors, "Console errors").toEqual([]);
    expect(failedSameOriginResponses, "Same-origin 4xx/5xx responses").toEqual([]);
  });

  test("/llms.txt and static /search-index/{en,zh} endpoints serve clean data", async ({
    page,
  }) => {
    const llmsRes = await page.request.get("/llms.txt");
    expect(llmsRes.status()).toBe(200);
    const llmsBody = await llmsRes.text();
    expect(llmsBody).toContain("# Lewis Dong");
    expect(llmsBody).toContain("/en/projects/walkie");
    expect(llmsBody).toContain("/en/projects/lamplight");
    for (const hidden of UNLISTED_SLUGS) {
      expect(llmsBody).not.toContain(`/projects/${hidden}`);
    }

    for (const locale of ["en", "zh"] as const) {
      const searchRes = await page.request.get(`/search-index/${locale}`);
      expect(searchRes.status(), locale).toBe(200);
      const items = (await searchRes.json()) as Array<{ type: string; slug: string }>;
      expect(items.filter((i) => i.type === "project").length).toBe(6);
      expect(items.some((i) => i.type === "blog")).toBe(true);
    }
  });

  test("native <dialog> lightbox opens, navigates with keyboard arrows, and closes on Esc", async ({
    page,
  }) => {
    await page.goto("/en/projects/fencepost", { waitUntil: "networkidle" });
    const trigger = page.locator(".case-build-trigger").first();
    await expect(trigger).toBeVisible();
    await trigger.click();

    const dialog = page.locator("dialog.case-lightbox");
    await expect(dialog).toHaveAttribute("open", "");
    await expect(dialog).toContainText("01 / 03");

    await page.keyboard.press("ArrowRight");
    await expect(dialog).toContainText("02 / 03");

    await page.keyboard.press("Escape");
    await expect(dialog).not.toHaveAttribute("open", "");
  });

  test("case invariant card links cleanly into /lab?demo=walkie and Lamplight loads companion embed", async ({
    page,
  }) => {
    await page.goto("/en/projects/walkie", { waitUntil: "networkidle" });
    const labLink = page.getByRole("link", { name: /Inspect Walkie in \/lab/i });
    await expect(labLink).toBeVisible();
    await labLink.click();

    await expect(page).toHaveURL(/\/lab\?demo=walkie/);
    const walkieTab = page.getByRole("tab", { name: /Walkie/i });
    await expect(walkieTab).toHaveAttribute("aria-selected", "true");

    // v6.6: the companion site is a text link under "Try it yourself", not a second embed.
    await page.goto("/en/projects/lamplight", { waitUntil: "networkidle" });
    await expect(
      page.locator("#interactive-demo a[href='https://lamplight.lewisdong.com/']")
    ).toBeVisible();
  });
});
