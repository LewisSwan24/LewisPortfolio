// v7.2 block 6a: the extractor behind /lab/system. Everything the page shows
// about tokens comes from these functions reading the CSS, so a token edit in
// the stylesheet changes the page without editing the page.
import { describe, expect, it } from "vitest";
import {
  buildDesignTokenModel,
  classifyToken,
  colorRows,
  contrastRatio,
  cubicBezierCurve,
  parseColor,
  parseCustomPropertyBlocks,
  parseDurationMs,
  parseLengthPx,
  relativeLuminance,
  resolveTheme,
  stepRatios,
  themeDeclarations,
  wcagLevel,
} from "@/lib/design-system/tokens-core";

const FIXTURE = `
@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --color-bg: var(--bg);
}

/* --commented-out: #000; */
@layer base {
  :root {
    color-scheme: light;
    --paper-100: #F6F4EF;
    --paper-900: #151412;
    --blue-600: #0066CC;
    --bg: var(--paper-100);
    --surface: #FCFBF8;
    --surface-2: #ECE8DF;
    --bg-alt: var(--surface);
    --text: var(--paper-900);
    --accent: var(--blue-600);
    --on-accent: var(--surface);
    --selected: #E6F0FA;
    --on-selected: #004C99;
    --focus: var(--accent);
    --border: #9E9689;
    --rule: #DBD5C9;
    --text-primary: var(--text);
    --font-ui: var(--font-sans), "Noto Sans SC", sans-serif;
    --t-sm: 14px;
    --t-base: 16px;
    --t-md: 20px;
    --s-1: 4px;
    --r-md: 10px;
    --r-lg: 10px;
    --sh-1: none;
    --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
    --dur-1: 120ms;
    --grid-max: 1360px;
    --svg-surface: #FCFBF8;
    --svg-ink: #151412;
    --loop-a: var(--loop-b);
    --loop-b: var(--loop-a);
    --with-fallback: var(--missing, 12px);
  }

  :root[data-theme="light"] {
    --svg-ink: #151413;
  }

  :root[data-theme="dark"],
  .dark {
    color-scheme: dark;
    --bg: #111110;
    --surface: #181816;
    --surface-2: #222220;
    --text: #F4F2ED;
    --accent: #F4F2ED;
    --on-accent: #111110 !important;
    --svg-ink: #EFECE6;
  }

  :root[lang="zh"] body :where(*) { letter-spacing: normal !important; }
}

@media (forced-colors: active) {
  :root { --bg: Canvas; }
}

:root[data-theme="dark"] .case-adaptive-svg {
  --svg-ink: #000000;
}
`;

describe("parseCustomPropertyBlocks", () => {
  const blocks = parseCustomPropertyBlocks(FIXTURE);

  it("finds style rules nested in @layer and records their at-rule context", () => {
    const root = blocks.find((b) => b.selectors.join(",") === ":root" && b.atRules.join() === "@layer base");
    expect(root).toBeDefined();
    expect(root!.declarations.find((d) => d.name === "--bg")?.value).toBe("var(--paper-100)");
  });

  it("splits selector lists and keeps declaration order", () => {
    const dark = blocks.find((b) => b.selectors.includes(".dark"));
    expect(dark!.selectors).toEqual([':root[data-theme="dark"]', ".dark"]);
    expect(dark!.declarations.map((d) => d.name).slice(0, 3)).toEqual(["--bg", "--surface", "--surface-2"]);
  });

  it("ignores comments, non-custom properties and strips !important", () => {
    const all = blocks.flatMap((b) => b.declarations.map((d) => d.name));
    expect(all).not.toContain("--commented-out");
    expect(all).not.toContain("color-scheme");
    const dark = blocks.find((b) => b.selectors.includes(".dark"))!;
    expect(dark.declarations.find((d) => d.name === "--on-accent")?.value).toBe("#111110");
  });

  it("records @media and @theme blocks with their at-rule so callers can skip them", () => {
    expect(blocks.some((b) => b.atRules[0]?.startsWith("@media"))).toBe(true);
    expect(blocks.some((b) => b.atRules[0]?.startsWith("@theme"))).toBe(true);
  });

  it("copes with values that contain semicolons inside quotes and parentheses", () => {
    const css = `:root { --a: "x;y"; --b: url(data:image/svg+xml;utf8,abc); --c: 1px }`;
    const [b] = parseCustomPropertyBlocks(css);
    expect(b.declarations).toEqual([
      { name: "--a", value: '"x;y"' },
      { name: "--b", value: "url(data:image/svg+xml;utf8,abc)" },
      { name: "--c", value: "1px" },
    ]);
  });
});

describe("themeDeclarations", () => {
  const themes = themeDeclarations(parseCustomPropertyBlocks(FIXTURE));

  it("light is :root plus the light override, outside @media and @theme", () => {
    expect(themes.light.get("--bg")).toBe("var(--paper-100)");
    expect(themes.light.get("--svg-ink")).toBe("#151413");
    expect(themes.light.has("--color-bg")).toBe(false);
  });

  it("dark starts from :root and applies the dark block on top", () => {
    expect(themes.dark.get("--bg")).toBe("#111110");
    expect(themes.dark.get("--paper-100")).toBe("#F6F4EF");
    expect(themes.dark.get("--svg-ink")).toBe("#EFECE6");
  });

  it("does not let a descendant selector such as .case-adaptive-svg leak into a theme", () => {
    expect(themes.dark.get("--svg-ink")).not.toBe("#000000");
  });

  it("remembers which names a theme block itself declares", () => {
    expect(themes.overrides.dark.has("--bg")).toBe(true);
    expect(themes.overrides.dark.has("--focus")).toBe(false);
    expect(themes.overrides.light.has("--svg-ink")).toBe(true);
  });
});

describe("resolveTheme", () => {
  const themes = themeDeclarations(parseCustomPropertyBlocks(FIXTURE));
  const light = resolveTheme(themes.light);
  const dark = resolveTheme(themes.dark);

  it("follows var() chains and records the chain", () => {
    expect(light.get("--bg")).toMatchObject({ resolved: "#F6F4EF", refs: ["--paper-100"] });
    expect(light.get("--text-primary")).toMatchObject({ resolved: "#151412", refs: ["--text", "--paper-900"] });
  });

  it("resolves inside the theme, so a dark alias follows the dark target", () => {
    expect(dark.get("--focus")!.resolved).toBe("#F4F2ED");
    expect(light.get("--focus")!.resolved).toBe("#0066CC");
  });

  it("keeps a name nothing in the CSS defines, such as a next/font variable", () => {
    const font = light.get("--font-ui")!;
    expect(font.resolved).toBe('var(--font-sans), "Noto Sans SC", sans-serif');
    expect(font.unresolved).toEqual(["--font-sans"]);
  });

  it("uses the fallback of a missing variable", () => {
    expect(light.get("--with-fallback")).toMatchObject({ resolved: "12px", unresolved: [] });
  });

  it("stops at a cycle instead of looping", () => {
    const loop = light.get("--loop-a")!;
    expect(loop.cycle).toBe(true);
    expect(loop.resolved).toContain("var(--loop-");
  });
});

describe("colour maths", () => {
  it("parses hex in 3, 4, 6 and 8 digits and rgb()", () => {
    expect(parseColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("#0008")).toEqual({ r: 0, g: 0, b: 0, a: 0x88 / 255 });
    expect(parseColor("#0066CC")).toEqual({ r: 0, g: 102, b: 204, a: 1 });
    expect(parseColor("#0066CC80")!.a).toBeCloseTo(128 / 255);
    expect(parseColor("rgb(10, 20, 30)")).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(parseColor("rgba(10 20 30 / 0.5)")).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
  });

  it("returns null for anything that is not a plain colour", () => {
    for (const v of ["none", "12px", "var(--x)", "color-mix(in oklab, red, blue)", "#12", "Canvas"]) {
      expect(parseColor(v)).toBeNull();
    }
  });

  it("computes WCAG relative luminance", () => {
    expect(relativeLuminance({ r: 255, g: 255, b: 255, a: 1 })).toBeCloseTo(1, 6);
    expect(relativeLuminance({ r: 0, g: 0, b: 0, a: 1 })).toBe(0);
    expect(relativeLuminance(parseColor("#808080")!)).toBeCloseTo(0.2158605, 6);
  });

  it("computes contrast ratios that match the WCAG reference values", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 6);
    expect(contrastRatio("#fff", "#fff")).toBeCloseTo(1, 6);
    expect(contrastRatio("#767676", "#fff")).toBeCloseTo(4.54, 2);
    expect(contrastRatio("#fff", "#767676")).toBeCloseTo(4.54, 2);
  });

  it("composites a translucent foreground over the background first", () => {
    expect(contrastRatio("#00000080", "#ffffff")).toBeCloseTo(contrastRatio("#7f7f7f", "#ffffff")!, 1);
  });

  it("returns null when either side is not a plain colour", () => {
    expect(contrastRatio("var(--x)", "#fff")).toBeNull();
    expect(contrastRatio("#fff", "#ffffff80")).toBeNull();
  });

  it("grades text, non-text and decorative pairs", () => {
    expect(wcagLevel(7.2, "text")).toBe("AAA");
    expect(wcagLevel(4.5, "text")).toBe("AA");
    expect(wcagLevel(3.2, "text")).toBe("AA-large");
    expect(wcagLevel(2.9, "text")).toBe("fail");
    expect(wcagLevel(3, "non-text")).toBe("pass");
    expect(wcagLevel(2.99, "non-text")).toBe("fail");
    expect(wcagLevel(1.2, "decorative")).toBe("n/a");
    expect(wcagLevel(null, "text")).toBe("unknown");
  });
});

describe("classifyToken", () => {
  it.each([
    ["--paper-100", "#F6F4EF", "color-palette"],
    ["--blue-600", "#0066CC", "color-palette"],
    ["--svg-ink", "#151412", "color-diagram"],
    ["--bg", "#F6F4EF", "color-semantic"],
    ["--on-accent", "#FCFBF8", "color-semantic"],
    ["--rule", "#DBD5C9", "color-semantic"],
    ["--text-primary", "#151412", "color-alias"],
    ["--font-ui", "var(--font-sans), sans-serif", "font"],
    ["--t-lg", "25px", "type"],
    ["--s-4", "16px", "space"],
    ["--r-pill", "999px", "radius"],
    ["--sh-2", "none", "shadow"],
    ["--dur-3", "420ms", "duration"],
    ["--ease-spring", "cubic-bezier(0.34, 1.56, 0.64, 1)", "easing"],
    ["--grid-gutter", "24px", "layout"],
    ["--mystery", "#123456", "other"],
    ["--mystery-size", "3px", "other"],
  ])("%s is %s", (name, resolved, group) => {
    const declared = group === "color-alias" ? "var(--text)" : resolved;
    expect(classifyToken(name, declared, resolved)).toBe(group);
  });
});

describe("numbers", () => {
  it("reads lengths in px and rem", () => {
    expect(parseLengthPx("24px")).toBe(24);
    expect(parseLengthPx("1.5rem")).toBe(24);
    expect(parseLengthPx("0")).toBe(0);
    expect(parseLengthPx("auto")).toBeNull();
  });

  it("reads durations in ms and s", () => {
    expect(parseDurationMs("120ms")).toBe(120);
    expect(parseDurationMs("0.4s")).toBe(400);
    expect(parseDurationMs("fast")).toBeNull();
  });

  it("measures each step of a scale rather than assuming one ratio", () => {
    expect(stepRatios([12, 14, 16, 20, 25])).toEqual([14 / 12, 16 / 14, 1.25, 1.25]);
    expect(stepRatios([16])).toEqual([]);
  });
});

describe("cubicBezierCurve", () => {
  it("plots a cubic-bezier with y pointing up", () => {
    const c = cubicBezierCurve("cubic-bezier(0.22, 1, 0.36, 1)", 100)!;
    expect(c.points).toEqual([0.22, 1, 0.36, 1]);
    expect(c.path).toBe("M 0 100 C 22 0, 36 0, 100 0");
    expect(c.viewBox).toBe("0 0 100 100");
  });

  it("grows the box for a curve that overshoots", () => {
    const c = cubicBezierCurve("cubic-bezier(0.34, 1.56, 0.64, 1)", 100)!;
    expect(c.overshoot).toBe(true);
    expect(c.viewBox).toBe("0 -56 100 156");
  });

  it("knows the CSS keyword curves", () => {
    expect(cubicBezierCurve("ease-out", 100)!.points).toEqual([0, 0, 0.58, 1]);
    expect(cubicBezierCurve("linear", 100)!.points).toEqual([0, 0, 1, 1]);
  });

  it("returns null for anything else", () => {
    expect(cubicBezierCurve("steps(4)", 100)).toBeNull();
    expect(cubicBezierCurve("cubic-bezier(1, 2)", 100)).toBeNull();
  });
});

describe("buildDesignTokenModel", () => {
  const model = buildDesignTokenModel(FIXTURE, "fixture.css");
  const byName = new Map(model.tokens.map((t) => [t.name, t]));

  it("lists every custom property once, in source order", () => {
    const names = model.tokens.map((t) => t.name);
    expect(names[0]).toBe("--paper-100");
    expect(new Set(names).size).toBe(names.length);
    expect(names).not.toContain("--color-bg");
  });

  it("gives each token its light and dark value and whether dark overrides it", () => {
    const bg = byName.get("--bg")!;
    expect(bg.light.resolved).toBe("#F6F4EF");
    expect(bg.dark.resolved).toBe("#111110");
    expect(bg.dark.overridden).toBe(true);
    expect(byName.get("--t-sm")!.dark.overridden).toBe(false);
  });

  it("names the target of an alias", () => {
    expect(byName.get("--text-primary")!.aliasOf).toBe("--text");
    expect(byName.get("--bg")!.aliasOf).toBeUndefined();
  });

  it("marks a value that repeats an earlier token in the same group", () => {
    expect(byName.get("--r-lg")!.sameAs).toBe("--r-md");
    expect(byName.get("--r-md")!.sameAs).toBeUndefined();
  });

  it("counts tokens per group", () => {
    expect(model.counts["radius"]).toBe(2);
    expect(model.counts["other"]).toBe(3); // the two loop tokens and --with-fallback
  });

  it("records the source path", () => {
    expect(model.source).toBe("fixture.css");
  });
});

describe("colorRows", () => {
  const model = buildDesignTokenModel(FIXTURE, "fixture.css");
  const rows = colorRows(model);
  const row = (name: string) => rows.find((r) => r.token.name === name)!;

  it("pairs text colours with every surface in both themes", () => {
    const text = row("--text");
    expect(text.kind).toBe("text");
    expect(text.pairs.map((p) => `${p.theme}:${p.against}`)).toEqual([
      "light:--bg",
      "light:--bg-alt",
      "light:--surface",
      "light:--surface-2",
      "dark:--bg",
      "dark:--bg-alt",
      "dark:--surface",
      "dark:--surface-2",
    ]);
    const lightBg = text.pairs[0];
    expect(lightBg.ratio).toBeCloseTo(contrastRatio("#151412", "#F6F4EF")!, 6);
    expect(lightBg.level).toBe("AAA");
  });

  it("pairs --on-accent with --accent only", () => {
    const onAccent = row("--on-accent");
    expect(onAccent.pairs.map((p) => p.against)).toEqual(["--accent", "--accent"]);
    expect(onAccent.pairs[1].ratio).toBeCloseTo(contrastRatio("#111110", "#F4F2ED")!, 6);
  });

  it("pairs --on-selected with --selected only, and shows --selected as a surface", () => {
    expect(row("--selected").kind).toBe("surface");
    expect(row("--on-selected").pairs.map((p) => p.against)).toEqual(["--selected", "--selected"]);
  });

  it("grades borders and focus as non-text and the rule as decorative", () => {
    expect(row("--border").kind).toBe("non-text");
    expect(row("--focus").kind).toBe("non-text");
    expect(row("--rule").kind).toBe("decorative");
    expect(row("--rule").pairs.every((p) => p.level === "n/a")).toBe(true);
  });

  it("shows surfaces without pairing them with themselves", () => {
    expect(row("--surface").kind).toBe("surface");
    expect(row("--surface").pairs).toEqual([]);
  });

  it("compares palette ramps with --bg and the diagram palette with --svg-surface", () => {
    expect(row("--blue-600").pairs.map((p) => p.against)).toEqual(["--bg", "--bg"]);
    expect(row("--svg-ink").pairs.map((p) => p.against)).toEqual(["--svg-surface", "--svg-surface"]);
    expect(row("--blue-600").pairs[1].ratio).toBeCloseTo(contrastRatio("#0066CC", "#111110")!, 6);
  });

  it("leaves aliases out, because they share their target's row", () => {
    expect(rows.find((r) => r.token.name === "--text-primary")).toBeUndefined();
  });

  it("does not invent a ratio for a value that is not a plain colour", () => {
    const css = `:root { --bg: #fff; --surface: #fff; --surface-2: #fff; --bg-alt: #fff; --text: color-mix(in oklab, red, blue); }`;
    const r = colorRows(buildDesignTokenModel(css, "x.css")).find((x) => x.token.name === "--text");
    expect(r?.pairs.every((p) => p.ratio === null && p.level === "unknown")).toBe(true);
  });
});
