// @vitest-environment node
// The build must not fetch fonts from Google: twice on 29 Nov 2026 Vercel's
// builder got font URLs without a file extension, and next/font/google's
// loader crashed on them (`Cannot read properties of null (reading '1')`),
// failing every deploy. The layout faces are committed instead.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { getAllBlogPosts } from "@/lib/blog";
import { getCaseCard } from "@/lib/cases/registry";
import { CURRENT_PROJECT_SLUGS } from "@/lib/project-routes";
import { getInterviewDecisionRoom } from "@/lib/proof/interview-room";
import { getProofUiLabels } from "@/lib/proof/locale";
import zh from "@/messages/zh.json";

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

  it("ships the four faces as WOFF2 files with their OFL licence", () => {
    const files = { "lexend-latin.woff2": 80, "shantell-sans-bold-latin.woff2": 80, "zcool-kuaile-titles.woff2": 120, "geist-mono.woff2": 60 };
    for (const [file, maxKb] of Object.entries(files)) {
      const buf = readFileSync(join(FONT_DIR, file));
      expect(buf.subarray(0, 4).toString("ascii"), file).toBe("wOF2");
      expect(buf.length, file).toBeLessThan(maxKb * 1024);
    }
    const licence = readFileSync(join(FONT_DIR, "OFL.txt"), "utf8");
    expect(licence).toContain("SIL OPEN FONT LICENSE Version 1.1");
    for (const name of ["Lexend", "Shantell Sans", "ZCOOL KuaiLe", "Geist Mono"]) expect(licence).toContain(name);
  });

  it("the root layout loads them locally under the CSS variables the tokens use", () => {
    const layout = readFileSync(join(root, "app", "layout.tsx"), "utf8");
    expect(layout).toMatch(/from "next\/font\/local"/);
    const tokens = readFileSync(join(root, "src", "styles", "v4", "tokens.css"), "utf8");
    const faces = {
      "--font-sans": "lexend-latin.woff2",
      "--font-title-latin": "shantell-sans-bold-latin.woff2",
      "--font-title-zh": "zcool-kuaile-titles.woff2",
      "--font-geist-mono": "geist-mono.woff2",
    };
    for (const [variable, file] of Object.entries(faces)) {
      expect(layout).toContain(`"./fonts/${file}"`);
      expect(layout).toContain(`variable: "${variable}"`);
      expect(tokens).toContain(`var(${variable})`);
    }
  });

  // The Chinese title face is a subset. A title with a character outside it
  // would show that one character in another font.
  it("has every character the Chinese page titles use", async () => {
    const titles: string[] = [];
    for (const file of [...sourceFiles(join(root, "app")), ...sourceFiles(join(root, "src"))]) {
      titles.push(...(readFileSync(file, "utf8").match(/<h1[\s\S]*?<\/h1>/g) ?? []));
    }
    titles.push(...(await getAllBlogPosts("zh")).map((p) => p.title));
    titles.push(...CURRENT_PROJECT_SLUGS.map((slug) => getCaseCard(slug, "zh").title));
    titles.push(getInterviewDecisionRoom("zh").brief.headline, getProofUiLabels("zh").proofMaintenance);
    titles.push(zh.hero.headline.a, zh.hero.headline.b, zh.hero.headline.c, zh.notFound.title, zh.resume.headline, zh.labSystem.title, zh.labSystemComponents.title);
    // The example page inside the Pencil & Rule demo.
    titles.push("这一周");

    const han = new Set(titles.join("").match(/[\u3400-\u9fff]/g) ?? []);
    expect(han.size).toBeGreaterThan(100);
    const shipped = new Set(readFileSync(join(FONT_DIR, "zcool-kuaile-titles.txt"), "utf8"));
    expect([...han].filter((c) => !shipped.has(c))).toEqual([]);
  });
});
