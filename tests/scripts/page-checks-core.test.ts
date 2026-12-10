import { describe, expect, it } from "vitest";
import {
  headingFindings,
  inputFindings,
  overflowFindings,
  pageFindings,
  shardOf,
  targetFindings,
  WIDTHS,
} from "../../scripts/lib/page-checks-core.mjs";

const rect = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });
const target = (selector: string, r: ReturnType<typeof rect>, inline = false) => ({ selector, rect: r, inline });

describe("WIDTHS", () => {
  it("checks a phone and a desktop", () => {
    expect(WIDTHS).toEqual([390, 1440]);
  });
});

describe("overflowFindings", () => {
  it("passes a page no wider than the viewport", () => {
    expect(overflowFindings({ viewportWidth: 390, scrollWidth: 390, widest: [] })).toEqual([]);
  });

  it("reports sideways scroll with the elements that stick out", () => {
    const [finding] = overflowFindings({
      viewportWidth: 390,
      scrollWidth: 412,
      widest: [{ selector: "pre.code", right: 412 }],
    });
    expect(finding).toMatchObject({ check: "overflow", detail: "22px wider than the viewport" });
    expect(finding.selectors).toEqual(["pre.code"]);
  });

  it("ignores a sub-pixel rounding difference", () => {
    expect(overflowFindings({ viewportWidth: 390, scrollWidth: 390.5, widest: [] })).toEqual([]);
  });
});

describe("inputFindings", () => {
  it("reports a text field under 16px on a phone", () => {
    expect(inputFindings([{ selector: "#q", fontSize: 14 }], 390)).toEqual([
      { check: "input-font", detail: "14px text field (iOS zooms below 16px)", selectors: ["#q"] },
    ]);
  });

  it("passes 16px and up", () => {
    expect(inputFindings([{ selector: "#q", fontSize: 16 }], 390)).toEqual([]);
  });

  it("only applies at phone width", () => {
    expect(inputFindings([{ selector: "#q", fontSize: 14 }], 1440)).toEqual([]);
  });

  it("groups fields of the same size", () => {
    const out = inputFindings(
      [
        { selector: "#a", fontSize: 13 },
        { selector: "#b", fontSize: 13 },
      ],
      390,
    );
    expect(out).toHaveLength(1);
    expect(out[0].selectors).toEqual(["#a", "#b"]);
  });
});

describe("targetFindings", () => {
  it("passes a 24 x 24 target", () => {
    expect(targetFindings([target("button.ok", rect(0, 0, 24, 24))])).toEqual([]);
  });

  it("exempts links inside a sentence", () => {
    expect(targetFindings([target("p a", rect(0, 0, 40, 18), true)])).toEqual([]);
  });

  it("passes a small target with room around it (the spacing exception)", () => {
    expect(
      targetFindings([target("a.icon", rect(100, 100, 16, 16)), target("a.far", rect(200, 100, 24, 24))]),
    ).toEqual([]);
  });

  it("reports a small target crowded by another target", () => {
    const out = targetFindings([target("a.tiny", rect(100, 100, 16, 16)), target("a.next", rect(118, 100, 24, 24))]);
    expect(out).toEqual([{ check: "target-size", detail: "16x16px, under 24px with no spacing", selectors: ["a.tiny"] }]);
  });

  it("reports two small targets whose 24px circles overlap", () => {
    const out = targetFindings([target("a.one", rect(0, 0, 12, 12)), target("a.two", rect(14, 0, 12, 12))]);
    expect(out).toHaveLength(1);
    expect(out[0].selectors).toEqual(["a.one", "a.two"]);
  });

  it("ignores targets with no size (hidden ones)", () => {
    expect(targetFindings([target("a.hidden", rect(0, 0, 0, 0)), target("a.next", rect(2, 0, 24, 24))])).toEqual([]);
  });
});

describe("headingFindings", () => {
  it("passes one h1 and no skipped level", () => {
    expect(headingFindings([1, 2, 3, 2, 3, 3, 2])).toEqual([]);
  });

  it("reports a page with no h1", () => {
    expect(headingFindings([2, 3])).toEqual([{ check: "h1", detail: "no h1", selectors: [] }]);
  });

  it("reports more than one h1", () => {
    expect(headingFindings([1, 2, 1])).toEqual([{ check: "h1", detail: "2 h1 elements", selectors: [] }]);
  });

  it("reports a skipped level once per jump", () => {
    expect(headingFindings([1, 3, 4, 2, 4])).toEqual([
      { check: "heading-order", detail: "h1 then h3, h2 then h4", selectors: [] },
    ]);
  });

  it("allows going back up any number of levels", () => {
    expect(headingFindings([1, 2, 3, 4, 2])).toEqual([]);
  });
});

describe("pageFindings", () => {
  it("collects every check and tags it with the path and width", () => {
    const out = pageFindings("/x", 390, {
      viewportWidth: 390,
      scrollWidth: 400,
      widest: [{ selector: "div.wide", right: 400 }],
      inputs: [{ selector: "#q", fontSize: 12 }],
      targets: [],
      headings: [2],
    });
    expect(out.map((f) => f.check)).toEqual(["overflow", "input-font", "h1"]);
    expect(out.every((f) => f.path === "/x" && f.width === 390)).toBe(true);
  });
});

describe("shardOf", () => {
  it("spreads paths across shards and always puts a path in the same one", () => {
    const paths = ["/", "/ai", "/lab", "/zh", "/zh/lab", "/projects/walkie"];
    const shards = paths.map((p) => shardOf(p, 4));
    expect(shards.every((s) => s >= 0 && s < 4)).toBe(true);
    expect(paths.map((p) => shardOf(p, 4))).toEqual(shards);
    expect(new Set(shards).size).toBeGreaterThan(1);
  });
});
