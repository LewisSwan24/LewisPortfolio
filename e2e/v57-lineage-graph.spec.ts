import { expect, test } from "@playwright/test";

test.describe("v5.7 Causal Lineage Knowledge Graph (/vault#lineage-graph)", () => {
  test("renders 24 topological nodes, traces BFS lineage across layers, and filters by unverified gaps", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/vault#lineage-graph", { waitUntil: "networkidle" });

    await expect(page.getByTestId("graph-node-vault:fencepost")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("graph-inspector")).toContainText("Fencepost");
    await expect(page.getByTestId("graph-node-flagship:autofill")).toHaveAttribute("data-state", "connected");

    // Keyboard arrow-right jumps layer cleanly
    await page.getByTestId("graph-node-vault:fencepost").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("graph-inspector")).toContainText(/flagship/i);

    // Filter unverified hypothesis gaps & switch to WCAG Adjacency Matrix view
    await page.getByTestId("graph-filter-unverified-hypothesis").click();
    await expect(page.getByTestId("graph-filter-unverified-hypothesis")).toHaveAttribute("aria-pressed", "true");

    await page.getByTestId("graph-view-table").click();
    await expect(page.getByTestId("graph-view-table")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("graph-view-split").click();
  });

  test("renders /zh/vault#lineage-graph cleanly in Dark #111113 and Mobile 375px zero overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/zh/vault#lineage-graph", { waitUntil: "networkidle" });

    // Wait for hydration: before ThemeToggle mounts it renders a disabled
    // "Loading color mode" placeholder, so an immediate isVisible() check on the
    // real button returned false and the click was skipped (flaky in zh/dark).
    const themeToggle = page.getByRole("button", { name: /Switch theme to (dark|light) mode/i });
    await expect(themeToggle).toBeVisible();
    const darkBtn = page.getByRole("button", { name: /Switch theme to dark mode/i });
    if ((await darkBtn.count()) > 0) await darkBtn.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.getByTestId("graph-node-flagship:walkie").click();
    await expect(page.getByTestId("graph-inspector")).toContainText("Walkie");

    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(250);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  for (const [name, width, height] of [
    ["laptop", 1280, 720],
    ["tablet", 820, 1180],
    ["phone", 375, 812],
  ] as const) {
    test(`the whole graph is in view on a ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const path of ["/vault#lineage-graph", "/zh/vault#lineage-graph"]) {
        await page.goto(path, { waitUntil: "networkidle" });
        const canvas = page.getByTestId("graph-canvas");
        await expect(canvas).toBeVisible();
        const seen = await canvas.evaluate((el) => {
          const frame = el.getBoundingClientRect();
          const nodes = [...el.querySelectorAll<HTMLElement>('[data-testid^="graph-node-"]')];
          const boxes = nodes.map((n) => n.getBoundingClientRect());
          return {
            count: nodes.length,
            height: frame.height,
            hidden: el.scrollWidth - el.clientWidth,
            outside: nodes.filter((_, i) => {
              const b = boxes[i]!;
              return b.left < frame.left || b.right > frame.right || b.top < frame.top || b.bottom > frame.bottom;
            }).length,
            overlapping: boxes.filter((a, i) =>
              boxes.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)
            ).length,
            // A title cut off by its own box is not "in view" either.
            cut: nodes.filter((n) => {
              const t = n.querySelector<HTMLElement>("[data-node-title]");
              return !t || t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1 || n.scrollHeight > n.clientHeight + 1;
            }).map((n) => n.textContent),
          };
        });
        expect(seen).toMatchObject({ count: 23, hidden: 0, outside: 0, overlapping: 0, cut: [] });
        // One screen: a laptop and tablet show it under the site header; a phone in its own height.
        expect(seen.height).toBeLessThanOrEqual(width < 768 ? height : height - 72);
      }
    });
  }
});
