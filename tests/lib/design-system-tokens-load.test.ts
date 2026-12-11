// v7.2 block 6a: the real stylesheet through the extractor. These tests pin
// facts of tokens.css itself, so a token added without a home on /lab/system,
// or a theme block that stops parsing, fails here before it reaches the page.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { colorRows, contrastRatio } from "@/lib/design-system/tokens-core";
import { loadDesignTokens, TOKENS_SOURCE } from "@/lib/design-system/tokens-load";

const model = loadDesignTokens();
const byName = new Map(model.tokens.map((t) => [t.name, t]));

describe("loadDesignTokens on src/styles/v4/tokens.css", () => {
  it("reads the file the page says it reads", () => {
    expect(TOKENS_SOURCE).toBe("src/styles/v4/tokens.css");
    expect(model.source).toBe(TOKENS_SOURCE);
  });

  it("finds every custom property declared in the :root block", () => {
    const css = fs.readFileSync(path.join(process.cwd(), TOKENS_SOURCE), "utf8");
    const rootBlock = css.slice(css.indexOf(":root {"), css.indexOf(':root[data-theme="light"]'));
    const declared = [...rootBlock.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]);
    expect(declared.length).toBeGreaterThan(80);
    expect(model.tokens.map((t) => t.name)).toEqual(expect.arrayContaining(declared));
  });

  it("puts every token in a section; nothing is left in other", () => {
    expect(model.tokens.filter((t) => t.group === "other").map((t) => t.name)).toEqual([]);
  });

  it("leaves no colour token unresolved in either theme, except next/font names", () => {
    for (const t of model.tokens) {
      for (const theme of ["light", "dark"] as const) {
        const v = t[theme];
        expect(v.cycle, `${t.name} ${theme}`).toBe(false);
        for (const name of v.unresolved) expect(name, `${t.name} ${theme}`).toMatch(/^--font-/);
      }
    }
  });

  it("resolves the dark focus ring through the dark accent", () => {
    expect(byName.get("--focus")!.dark.resolved).toBe(byName.get("--accent")!.dark.resolved);
    expect(byName.get("--focus")!.dark.overridden).toBe(false);
  });

  it("matches the 1.25 scale only where the CSS actually does", () => {
    expect(byName.get("--t-base")!.light.resolved).toBe("16px");
    expect(byName.get("--t-md")!.light.resolved).toBe("20px");
  });

  it("flags --r-lg as the same value as --r-md", () => {
    expect(byName.get("--r-lg")!.sameAs).toBe("--r-md");
  });

  it("names the legacy aliases' targets", () => {
    expect(byName.get("--text-primary")!.aliasOf).toBe("--text");
    expect(byName.get("--border-warm")!.aliasOf).toBe("--border-strong");
  });
});

describe("contrast on the real tokens", () => {
  const rows = colorRows(model);
  const row = (name: string) => rows.find((r) => r.token.name === name)!;

  it("has body text at AAA on every surface in both themes", () => {
    for (const p of row("--text").pairs) expect(p.level, `${p.theme} ${p.against}`).toBe("AAA");
  });

  it("computes the light accent on the page background from the CSS, not a copied number", () => {
    const accent = byName.get("--accent")!.light.resolved;
    const bg = byName.get("--bg")!.light.resolved;
    const pair = row("--accent").pairs.find((p) => p.theme === "light" && p.against === "--bg")!;
    expect(pair.ratio).toBeCloseTo(contrastRatio(accent, bg)!, 6);
    expect(pair.level).not.toBe("fail");
  });

  it("measures diagram pill text on the pill, and grades diagram lines as lines", () => {
    expect(row("--svg-pill-fg").pairs.map((p) => p.against)).toEqual(["--svg-pill-bg", "--svg-pill-bg"]);
    expect(row("--svg-pill-fg").kind).toBe("text");
    expect(row("--svg-border").kind).toBe("non-text");
    expect(row("--svg-hairline").kind).toBe("decorative");
    expect(row("--svg-ink").kind).toBe("text");
  });

  it("does not grade palette steps, which are ingredients rather than pairs", () => {
    expect(row("--paper-500").kind).toBe("reference");
    expect(row("--paper-500").pairs.every((p) => p.level === "n/a" && p.ratio !== null)).toBe(true);
  });

  it("gives every semantic, palette and diagram colour a ratio", () => {
    for (const r of rows) {
      if (r.kind === "surface") continue;
      for (const p of r.pairs) expect(p.ratio, `${r.token.name} ${p.theme} ${p.against}`).not.toBeNull();
    }
  });
});
