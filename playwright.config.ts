import { defineConfig, devices } from "@playwright/test";

const e2ePort = process.env.E2E_PORT ?? "3100";
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${e2ePort}`;

/**
 * E2E_PROD=1 serves an existing `next build` with `next start` (run the build
 * first; CI does). Production compiles nothing on demand, so files run in
 * parallel. Measured 27 Nov 2026: 445 chromium tests in 5.7 min at 4 workers,
 * no retries, against ~25 min for `next dev` at 1 worker on CI.
 * Without it, tests run against `next dev` at 1 worker, for local iteration.
 */
const prod = process.env.E2E_PROD === "1";

/** Screenshot comparison runs only in the `visual` project. */
const VISUAL_SPEC = /v72-visual\.spec\.ts/;
const workers = Number(process.env.E2E_WORKERS ?? (prod ? 4 : 1));

/**
 * Playwright configuration for Portfolio E2E tests
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
    testDir: "./e2e",
    /* Keep Next dev route compilation stable during local flow tests. */
    fullyParallel: false,
    /* Fail the build on CI if you accidentally left test.only in the source code. */
    forbidOnly: !!process.env.CI,
    /* Retry on CI only */
    retries: process.env.CI ? 2 : 0,
    /* Next dev can race while compiling routes on demand, especially on Windows. */
    workers,
    /* Reporter to use. See https://playwright.dev/docs/test-reporters */
    reporter: "html",
    /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
    use: {
        /* Base URL to use in actions like `await page.goto('/')`. */
        baseURL,

        /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
        trace: "on-first-retry",

        /* Screenshot on failure */
        screenshot: "only-on-failure",
    },

    /* Configure projects for major browsers */
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
            testIgnore: VISUAL_SPEC,
        },
        {
            name: "firefox",
            use: { ...devices["Desktop Firefox"] },
            testIgnore: VISUAL_SPEC,
        },
        {
            name: "webkit",
            use: { ...devices["Desktop Safari"] },
            testIgnore: VISUAL_SPEC,
        },
        /* Test against mobile viewports. */
        {
            name: "Mobile Chrome",
            use: { ...devices["Pixel 5"] },
            testIgnore: VISUAL_SPEC,
        },
        {
            name: "Mobile Safari",
            use: { ...devices["iPhone 12"] },
            testIgnore: VISUAL_SPEC,
        },
        /*
         * v7.2 block 4: screenshot comparison, Chromium on Linux only, run by
         * .github/workflows/visual.yml. Baselines differ by OS, so a run on
         * Windows or macOS has no baseline to compare with.
         */
        {
            name: "visual",
            testMatch: VISUAL_SPEC,
            use: { ...devices["Desktop Chrome"], deviceScaleFactor: 1 },
        },
    ],

    /* Run your local dev server before starting the tests */
    webServer: process.env.PLAYWRIGHT_BASE_URL
        ? undefined
        : prod
          ? {
              command: `pnpm start --hostname localhost --port ${e2ePort}`,
              url: baseURL,
              reuseExistingServer: process.env.E2E_REUSE_SERVER === "1",
              timeout: 60 * 1000,
          }
          : {
              command: `pnpm dev --hostname localhost --port ${e2ePort}`,
              url: baseURL,
              reuseExistingServer: process.env.E2E_REUSE_SERVER === "1",
              // `next dev` encodes `_next/image` on demand, and in CI some of
              // those requests never answered (maze, onthebeat), so the page
              // never reached networkidle. No test checks the optimizer itself.
              env: { E2E_UNOPTIMIZED_IMAGES: "1" },
              timeout: 120 * 1000,
          },
});
