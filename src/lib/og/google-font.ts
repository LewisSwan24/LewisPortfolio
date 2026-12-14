// Fonts for the Open Graph images (app/[locale]/{projects,blog}/[slug]/opengraph-image.tsx).
// next/og needs TTF/OTF/WOFF data, not woff2, so Google Fonts is asked with an
// old Chrome user agent, which makes it answer with a TrueType URL. Only the
// characters the image draws are requested.

type FetchLike = (input: string, init?: { headers?: Record<string, string> }) => Promise<Response>;

const OLD_CHROME_UA =
  "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/41.0.2228.0 Safari/537.36";

export async function loadGoogleFont(family: string, text: string, fetchImpl: FetchLike = fetch): Promise<ArrayBuffer> {
  const url = `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`;
  const css = await (await fetchImpl(url, { headers: { "User-Agent": OLD_CHROME_UA } })).text();
  const match = css.match(/src: url\((.+?)\) format\('(truetype|opentype|woff)'\)/);
  if (!match) throw new Error(`Font ${family} TTF not found`);
  return (await fetchImpl(match[1])).arrayBuffer();
}

export type OgFont = { name: string; data: ArrayBuffer; style: "normal"; weight: 500 | 700 };

/**
 * Shantell Sans 700 for titles and Lexend 500 for labels. A face that
 * fails to load is left out, and with neither the image falls back to the
 * renderer's default font rather than failing.
 */
export async function loadOgFonts(alphabet: string, fetchImpl: FetchLike = fetch): Promise<OgFont[] | undefined> {
  const [title, label] = await Promise.all([
    loadGoogleFont("Shantell+Sans:wght@700", alphabet, fetchImpl).catch(() => null),
    loadGoogleFont("Lexend:wght@500", alphabet, fetchImpl).catch(() => null),
  ]);
  const fonts: OgFont[] = [];
  if (title) fonts.push({ name: "ShantellSans", data: title, style: "normal", weight: 700 });
  if (label) fonts.push({ name: "Lexend", data: label, style: "normal", weight: 500 });
  return fonts.length ? fonts : undefined;
}
