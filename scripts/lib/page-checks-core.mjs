// v7.2 block 2: what counts as a problem on a page, decided from facts the
// browser measured (e2e/v72-page-checks.spec.ts collects them). Kept apart
// from the browser so every rule has a unit test.

/** A phone (iPhone 12 to 15 class) and a desktop. */
export const WIDTHS = [390, 1440];

/** Below this width a page is checked as a phone (text-field size applies). */
const PHONE_MAX = 767;
const MIN_INPUT_PX = 16;
const MIN_TARGET_PX = 24;
const MAX_SELECTORS = 5;

/**
 * Findings with the same detail become one, listing up to five selectors.
 * @param {string} check
 * @param {Array<{ detail: string, selector: string }>} items
 */
function grouped(check, items) {
  const byDetail = new Map();
  for (const { detail, selector } of items) {
    const list = byDetail.get(detail) ?? [];
    if (list.length < MAX_SELECTORS && !list.includes(selector)) list.push(selector);
    byDetail.set(detail, list);
  }
  return [...byDetail.entries()].map(([detail, selectors]) => ({ check, detail, selectors }));
}

/**
 * Sideways scroll on the page itself. Half a pixel is rounding, not overflow.
 * @param {{ viewportWidth: number, scrollWidth: number, widest: Array<{ selector: string, right: number }> }} facts
 */
export function overflowFindings({ viewportWidth, scrollWidth, widest }) {
  const extra = scrollWidth - viewportWidth;
  if (extra <= 1) return [];
  return [
    {
      check: "overflow",
      detail: `${Math.round(extra)}px wider than the viewport`,
      selectors: widest.slice(0, MAX_SELECTORS).map((w) => w.selector),
    },
  ];
}

/**
 * Text fields under 16px make iOS Safari zoom in on focus, so on a phone they
 * must be 16px or more.
 * @param {Array<{ selector: string, fontSize: number }>} inputs
 * @param {number} width
 */
export function inputFindings(inputs, width) {
  if (width > PHONE_MAX) return [];
  return grouped(
    "input-font",
    inputs
      .filter((i) => i.fontSize < MIN_INPUT_PX)
      .map((i) => ({ detail: `${i.fontSize}px text field (iOS zooms below 16px)`, selector: i.selector })),
  );
}

/** Distance from a point to the nearest edge of a rectangle (0 inside it). */
function distanceToRect(px, py, r) {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.width));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.height));
  return Math.hypot(dx, dy);
}

/**
 * WCAG 2.2 SC 2.5.8 (Target Size, Minimum): a target is at least 24 x 24, or
 * a 24px circle centred on it touches no other target and no other small
 * target's circle. Links inside a sentence are exempt.
 * @param {Array<{ selector: string, rect: { x: number, y: number, width: number, height: number }, inline: boolean }>} targets
 */
export function targetFindings(targets) {
  const shown = targets.filter((t) => t.rect.width > 0 && t.rect.height > 0);
  const centre = (t) => [t.rect.x + t.rect.width / 2, t.rect.y + t.rect.height / 2];
  const small = shown.filter((t) => !t.inline && (t.rect.width < MIN_TARGET_PX || t.rect.height < MIN_TARGET_PX));
  const smallSet = new Set(small);
  const radius = MIN_TARGET_PX / 2;

  const crowded = small.filter((t) => {
    const [cx, cy] = centre(t);
    return shown.some((other) => {
      if (other === t) return false;
      if (smallSet.has(other)) {
        const [ox, oy] = centre(other);
        return Math.hypot(cx - ox, cy - oy) < MIN_TARGET_PX;
      }
      return distanceToRect(cx, cy, other.rect) < radius;
    });
  });

  return grouped(
    "target-size",
    crowded.map((t) => ({
      detail: `${Math.round(t.rect.width)}x${Math.round(t.rect.height)}px, under 24px with no spacing`,
      selector: t.selector,
    })),
  );
}

/**
 * One h1, and no level skipped on the way down (h2 then h4). Going back up
 * any number of levels is fine.
 * @param {number[]} levels heading levels in document order
 */
export function headingFindings(levels) {
  const out = [];
  const h1s = levels.filter((l) => l === 1).length;
  if (h1s === 0) out.push({ check: "h1", detail: "no h1", selectors: [] });
  if (h1s > 1) out.push({ check: "h1", detail: `${h1s} h1 elements`, selectors: [] });

  const skips = [];
  for (let i = 1; i < levels.length; i += 1) {
    if (levels[i] > levels[i - 1] + 1) skips.push(`h${levels[i - 1]} then h${levels[i]}`);
  }
  if (skips.length > 0) out.push({ check: "heading-order", detail: [...new Set(skips)].join(", "), selectors: [] });
  return out;
}

/**
 * Every finding for one page at one width.
 * @param {string} path
 * @param {number} width
 * @param {{
 *   viewportWidth: number, scrollWidth: number,
 *   widest: Array<{ selector: string, right: number }>,
 *   inputs: Array<{ selector: string, fontSize: number }>,
 *   targets: Array<{ selector: string, rect: { x: number, y: number, width: number, height: number }, inline: boolean }>,
 *   headings: number[],
 * }} facts
 */
export function pageFindings(path, width, facts) {
  return [
    ...overflowFindings(facts),
    ...inputFindings(facts.inputs, width),
    ...targetFindings(facts.targets),
    ...headingFindings(facts.headings),
  ].map((f) => ({ path, width, ...f }));
}

/** Which of `count` shards a path belongs to; the same path always lands in the same one. */
export function shardOf(path, count) {
  let hash = 0;
  for (const ch of path) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return hash % count;
}
