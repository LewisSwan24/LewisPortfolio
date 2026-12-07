import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh.json";
import { BLOG_CLUSTERS } from "@/lib/blog-clusters";
import { getAllBlogPosts } from "@/lib/blog";
import { auditTranslationese } from "@/lib/i18n/editorial-voice";
import { buildLlmsFullTxt, buildLlmsTxt } from "@/lib/llms";
import { buildMcpManifest } from "@/lib/mcp/server";
import { UNLISTED_PROJECT_SLUGS } from "@/lib/project-routes";
import telemetryManifest from "@/data/telemetry/bundle-manifest.generated.json";

const ROOT = process.cwd();

function collectShapeKeys(obj: unknown, prefix = ""): string[] {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return [prefix];
  }
  return Object.keys(obj as Record<string, unknown>)
    .sort()
    .flatMap((key) =>
      collectShapeKeys(
        (obj as Record<string, unknown>)[key],
        prefix ? `${prefix}.${key}` : key
      )
    );
}

describe("v6.0 Platform GA Release Invariants", () => {
  // 2026-12-07: cut from 30 essays to six flagship essays. The other 25 slugs
  // keep their .mdx files with published: false so they can be restored.
  it("publishes exactly the six flagship essays in both locales, each in a known cluster, with zero translationese", async () => {
    const [enPosts, zhPosts] = await Promise.all([
      getAllBlogPosts("en"),
      getAllBlogPosts("zh"),
    ]);

    const flagship = [
      "claude-code-manager-experience-teardown",
      "cognitive-sovereignty-and-default-refusal",
      "fencepost-data-layer-ai-revocation",
      "honest-limits-as-design-rigor",
      "ux-research-methods-guide",
      "withdrawing-interfaces-in-social-spaces",
    ];
    expect(enPosts.map((p) => p.slug).sort()).toEqual(flagship);
    expect(zhPosts.map((p) => p.slug).sort()).toEqual(flagship);

    for (const post of enPosts) {
      expect(BLOG_CLUSTERS).toContain(post.cluster);
      expect(auditTranslationese(`${post.title} ${post.excerpt}`, "en")).toEqual([]);
    }
    for (const post of zhPosts) {
      expect(BLOG_CLUSTERS).toContain(post.cluster);
      expect(auditTranslationese(`${post.title} ${post.excerpt}`, "zh")).toEqual([]);
    }
  });

  it("maintains strict recursive key symmetry between EN and ZH i18n message trees", () => {
    const enKeys = collectShapeKeys(enMessages);
    const zhKeys = collectShapeKeys(zhMessages);
    expect(enKeys).toEqual(zhKeys);
    expect(enMessages.blog.description).toContain("Six");
    expect(zhMessages.blog.description).toContain("六篇");
  });

  it("ships fail-closed offline reading service worker with worker-src CSP and /api/* + /brief/* bypass", () => {
    const swPath = path.join(ROOT, "public", "sw.js");
    expect(fs.existsSync(swPath)).toBe(true);
    const sw = fs.readFileSync(swPath, "utf8");
    expect(sw).toMatch(/CACHE_VERSION = "v\d+\.\d+\.\d+"/); // exact value: site-version.test.ts
    expect(sw).toContain("/api/");
    expect(sw).toContain("/brief/");

    const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.js"), "utf8");
    expect(nextConfig).toContain("worker-src 'self'");
    expect(nextConfig).toContain("/sw.js");
    expect(nextConfig).toContain("no-cache, no-store, must-revalidate");
  });

  it("refactors ReadingProgressChapters to GPU scaleX, scroll-timeline support & >=24px hit targets", () => {
    const src = fs.readFileSync(
      path.join(ROOT, "src", "components", "content", "ReadingProgressChapters.tsx"),
      "utf8"
    );
    expect(src).toContain("scaleX(");
    expect(src).toContain("prefers-reduced-motion");
    expect(src).toMatch(/min-w-6|min-h-6|minHeight:\s*24|minWidth:\s*24/);
  });

  it("aligns README, /llms.txt, /llms-full.txt & MCP manifest at v6.0.0 with zero unlisted leaks", async () => {
    const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
    expect(readme).toMatch(/v\d+\.\d+\.\d+/);
    expect(readme).toMatch(/six (flagship )?essays/i);

    const [llms, llmsFull] = await Promise.all([buildLlmsTxt(), buildLlmsFullTxt()]);
    expect(llms).toMatch(/\(v\d+\.\d+\.\d+\)/);
    expect(llms).toContain("6 bilingual");
    expect(llmsFull.length).toBeGreaterThan(llms.length);

    const manifest = JSON.stringify(buildMcpManifest());
    for (const unlisted of UNLISTED_PROJECT_SLUGS) {
      expect(llms).not.toContain(`/projects/${unlisted}`);
      expect(llmsFull).not.toContain(`/projects/${unlisted}`);
      expect(manifest).not.toContain(`/projects/${unlisted}`);
    }

    expect(telemetryManifest.integrity.publishedEssaysPerLocale).toBe(6);
    expect(telemetryManifest.integrity.semanticChunks).toBe(133);

    const localeLayout = fs.readFileSync(path.join(ROOT, "app", "[locale]", "layout.tsx"), "utf8");
    expect(localeLayout).not.toContain("<main id=\"main-content\"");
    expect(localeLayout).toContain("id=\"main-content\"");
  });
});
