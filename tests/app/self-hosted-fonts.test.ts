// @vitest-environment node
// The build must not fetch fonts from Google: twice on 29 Nov 2026 Vercel's
// builder got font URLs without a file extension, and next/font/google's
// loader crashed on them (`Cannot read properties of null (reading '1')`),
// failing every deploy. The two layout faces are committed instead.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const FONT_DIR = join(root, "app", "fonts");

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sourceFiles(p, out);
    else if ([".ts", ".tsx"].includes(extname(name))) out.push(p);
  }
  return out;
}

describe("self-hosted fonts", () => {
  it("nothing in app/ or src/ loads fonts through next/font/google", () => {
    const offenders = [...sourceFiles(join(root, "app")), ...sourceFiles(join(root, "src"))].filter((f) =>
      /from\s+["']next\/font\/google["']/.test(readFileSync(f, "utf8")),
    );
    expect(offenders).toEqual([]);
  });

  it("ships Inter and Space Grotesk as WOFF2 files with their OFL licence", () => {
    for (const file of ["inter-latin.woff2", "space-grotesk-latin.woff2"]) {
      const buf = readFileSync(join(FONT_DIR, file));
      expect(buf.subarray(0, 4).toString("ascii"), file).toBe("wOF2");
      expect(buf.length, file).toBeLessThan(80 * 1024);
    }
    const licence = readFileSync(join(FONT_DIR, "OFL.txt"), "utf8");
    expect(licence).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(licence).toContain("Inter");
    expect(licence).toContain("Space Grotesk");
  });

  it("the root layout loads both faces locally under the CSS variables the tokens use", () => {
    const layout = readFileSync(join(root, "app", "layout.tsx"), "utf8");
    expect(layout).toMatch(/from "next\/font\/local"/);
    expect(layout).toContain('"./fonts/inter-latin.woff2"');
    expect(layout).toContain('"./fonts/space-grotesk-latin.woff2"');
    expect(layout).toContain('variable: "--font-sans"');
    expect(layout).toContain('variable: "--font-display-face"');
    const tokens = readFileSync(join(root, "src", "styles", "v4", "tokens.css"), "utf8");
    expect(tokens).toContain("var(--font-sans)");
    expect(tokens).toContain("var(--font-display-face)");
  });
});
