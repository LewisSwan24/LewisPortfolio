// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadGoogleFont, loadOgFonts } from "@/lib/og/google-font";

type Call = { url: string; ua?: string };

function fakeFetch(css: string | ((url: string) => string), calls: Call[] = []) {
  return async (url: string, init?: { headers?: Record<string, string> }) => {
    calls.push({ url, ua: init?.headers?.["User-Agent"] });
    if (url.startsWith("https://fonts.googleapis.com/")) {
      const body = typeof css === "function" ? css(url) : css;
      return { text: async () => body } as unknown as Response;
    }
    return { arrayBuffer: async () => new TextEncoder().encode(`font:${url}`).buffer } as unknown as Response;
  };
}

const TTF_CSS = "@font-face { src: url(https://fonts.gstatic.com/s/x.ttf) format('truetype'); }";

describe("loadGoogleFont", () => {
  it("asks Google for a subset of the given text with an old Chrome UA, then fetches the TTF it names", async () => {
    const calls: Call[] = [];
    const data = await loadGoogleFont("Space+Grotesk:wght@700", "Hi · 你", fakeFetch(TTF_CSS, calls));
    expect(calls[0].url).toBe(`https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&text=${encodeURIComponent("Hi · 你")}`);
    expect(calls[0].ua).toMatch(/Chrome\/41/);
    expect(calls[1].url).toBe("https://fonts.gstatic.com/s/x.ttf");
    expect(new TextDecoder().decode(data)).toBe("font:https://fonts.gstatic.com/s/x.ttf");
  });

  it("refuses a stylesheet that only offers woff2", async () => {
    const css = "@font-face { src: url(https://x/y.woff2) format('woff2'); }";
    await expect(loadGoogleFont("Mono", "a", fakeFetch(css))).rejects.toThrow("Font Mono TTF not found");
  });
});

describe("loadOgFonts", () => {
  it("loads the display and mono faces the OG images use", async () => {
    const fonts = await loadOgFonts("abc", fakeFetch(TTF_CSS));
    expect(fonts?.map((f) => [f.name, f.weight, f.style])).toEqual([
      ["SpaceGrotesk", 700, "normal"],
      ["JetBrainsMono", 500, "normal"],
    ]);
  });

  it("keeps whichever face loaded, and returns undefined when neither did", async () => {
    const onlyMono = fakeFetch((url) => (url.includes("JetBrains") ? TTF_CSS : "no font here"));
    expect((await loadOgFonts("abc", onlyMono))?.map((f) => f.name)).toEqual(["JetBrainsMono"]);
    const offline = async () => {
      throw new Error("offline");
    };
    expect(await loadOgFonts("abc", offline)).toBeUndefined();
  });
});
