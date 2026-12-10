import { expect, test, type Page } from "@playwright/test";
import { parseSitemap } from "../scripts/lib/a11y-core.mjs";
import { pageFindings, shardOf, WIDTHS } from "../scripts/lib/page-checks-core.mjs";

// v7.2 block 2: every page in the server's own /sitemap.xml, at a phone and a
// desktop width, checked for sideways scroll, text fields under 16px, tap
// targets under 24px (WCAG 2.5.8) and the heading outline. A new page is
// checked without editing a list. The rules live in page-checks-core.mjs;
// this file only measures.

const SHARDS = 6;

/** Runs in the page: measurements only, no judgement. Must not close over anything. */
function collectFacts() {
  const describe = (el: Element) => {
    const id = el.id ? `#${el.id}` : "";
    const raw = typeof el.className === "string" ? el.className.trim() : "";
    const cls = raw ? `.${raw.split(/\s+/).slice(0, 2).join(".")}` : "";
    return `${el.tagName.toLowerCase()}${id}${cls}`;
  };
  // Shown to someone, including visually hidden text a screen reader reads.
  const rendered = (el: Element) => el.getClientRects().length > 0 && !el.closest('[aria-hidden="true"], [inert]');

  const viewportWidth = document.documentElement.clientWidth;
  const widest = [...document.querySelectorAll("body *")]
    .filter((el) => {
      const right = el.getBoundingClientRect().right;
      const parentRight = el.parentElement?.getBoundingClientRect().right ?? 0;
      return right > viewportWidth + 1 && parentRight <= viewportWidth + 1;
    })
    .map((el) => ({ selector: describe(el), right: Math.round(el.getBoundingClientRect().right) }))
    .sort((a, b) => b.right - a.right);

  const textFields = 'input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="tel"], input[type="url"], input[type="password"], input[type="number"], textarea, select';
  const inputs = [...document.querySelectorAll(textFields)]
    .filter(rendered)
    .map((el) => ({ selector: describe(el), fontSize: parseFloat(getComputedStyle(el).fontSize) }));

  const interactive =
    'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="tab"], [role="checkbox"], [role="switch"], [role="menuitem"]';
  const targets = [...document.querySelectorAll(interactive)]
    .filter(rendered)
    .map((el) => {
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const ownText = (el.textContent ?? "").trim().length;
      const parentText = (el.parentElement?.textContent ?? "").trim().length;
      return {
        selector: describe(el),
        rect: { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height },
        // A link in a sentence is exempt from 2.5.8.
        inline: el.tagName === "A" && style.display === "inline" && parentText > ownText,
      };
    })
    // Visually hidden until focused (skip links): 1px boxes off to the side.
    .filter((t) => t.rect.width > 1 && t.rect.height > 1);

  const headings = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")]
    .filter(rendered)
    .map((el) => Number(el.tagName.slice(1)));

  return { viewportWidth, scrollWidth: document.documentElement.scrollWidth, widest, inputs, targets, headings };
}

type Finding = ReturnType<typeof pageFindings>[number];

function report(findings: Finding[]) {
  return findings
    .map((f) => `${f.path} @${f.width}: ${f.check}, ${f.detail}${f.selectors.length ? ` (${f.selectors.join(", ")})` : ""}`)
    .join("\n");
}

async function check(page: Page, path: string, width: number): Promise<Finding[]> {
  const res = await page.goto(path, { waitUntil: "load" });
  // The sitemap also lists feeds; only HTML pages are checked.
  if (!res || !(res.headers()["content-type"] ?? "").includes("text/html")) return [];
  expect(res.status(), `HTTP status of ${path}`).toBeLessThan(400);
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  return pageFindings(path, width, await page.evaluate(collectFacts));
}

// The live pages pass, so this proves the measuring side can fail: one page
// with one problem of each kind.
// The viewport meta matters: without it a phone lays the page out 980px wide
// and nothing overflows (as the site's own pages all have it).
const BROKEN_PAGE = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0">
  <h2>No h1 here</h2><h4>Skips h3</h4>
  <div style="width:460px;height:10px">too wide</div>
  <input id="q" style="font-size:13px">
  <a href="#a" style="display:inline-block;width:16px;height:16px">a</a><a href="#b" style="display:inline-block;width:16px;height:16px">b</a>
  <p>A sentence with <a href="#c">an inline link</a> in it.</p>
</body></html>`;

test("the checks catch each kind of problem on a page built to fail them", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(BROKEN_PAGE);
  const findings = pageFindings("/broken", 390, await page.evaluate(collectFacts));
  expect(findings.map((f) => f.check).sort()).toEqual(["h1", "heading-order", "input-font", "overflow", "target-size"]);
  expect(findings.find((f) => f.check === "target-size")?.detail).toBe("16x16px, under 24px with no spacing");
  expect(findings.find((f) => f.check === "input-font")?.selectors).toEqual(["input#q"]);
  // The link inside the sentence is exempt, so it is the only target not reported.
  expect(findings.filter((f) => f.check === "target-size")).toHaveLength(1);
});

for (let shard = 0; shard < SHARDS; shard += 1) {
  test(`sitemap pages pass overflow, text-field, target-size and heading checks (part ${shard + 1} of ${SHARDS})`, async ({
    page,
    request,
    isMobile,
  }) => {
    test.setTimeout(300_000);
    const paths = parseSitemap(await (await request.get("/sitemap.xml")).text()).filter(
      (p) => shardOf(p, SHARDS) === shard,
    );
    expect(paths.length, "pages in this part").toBeGreaterThan(0);

    // An emulated phone cannot be made 1440px wide; it is checked at its own size.
    const widths = isMobile ? [page.viewportSize()?.width ?? WIDTHS[0]] : WIDTHS;
    const findings: Finding[] = [];
    for (const width of widths) {
      if (!isMobile) await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      for (const path of paths) findings.push(...(await check(page, path, width)));
    }
    expect(findings, report(findings)).toEqual([]);
  });
}
