/**
 * WebKit reports a same-origin fetch that the next navigation cut off as a
 * console error or a page error, even when the page catches it: Next's RSC
 * prefetches, lazy chunks still loading, the service worker script, and the
 * case drawings AdaptiveCaseMedia fetches inline. Nothing failed on the page.
 * True only for those messages, only in WebKit, and only on the site's own
 * origin. A file that is really missing still shows up as a 4xx/5xx response.
 */
export function isWebKitCutOffFetch(browserName: string, baseURL: string | undefined, text: string): boolean {
  if (browserName !== "webkit") return false;
  if (/Failed to fetch RSC payload .* TypeError: Load failed/.test(text)) return true;
  if (/ChunkLoadError: Loading chunk \d+ failed/.test(text)) return true;
  if (!baseURL) return false;
  return text.includes(new URL(baseURL).host) && /due to access control checks/.test(text);
}
