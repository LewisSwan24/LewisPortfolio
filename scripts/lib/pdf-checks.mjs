// Shared by the PDF builders (`pnpm resume:pdf`, `pnpm decks:build`): waiting
// for `next start`, and checking that what Chromium printed is a sane PDF.

/**
 * @param {string} url
 * @param {{ timeoutMs?: number, intervalMs?: number, fetchImpl?: (url: string) => Promise<{ ok: boolean }> }} [options]
 */
export async function waitForServer(url, { timeoutMs = 45000, intervalMs = 500, fetchImpl = fetch } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetchImpl(url)).ok) return;
    } catch {
      // still booting
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

/**
 * @param {Buffer} buf
 * @param {{ minBytes?: number, maxBytes?: number }} limits
 * @returns {string | null} what is wrong, or null when the PDF is fine
 */
export function checkPdfBuffer(buf, { minBytes, maxBytes }) {
  if (buf.subarray(0, 5).toString("ascii") !== "%PDF-") return "not a valid PDF document";
  if (minBytes != null && buf.length < minBytes) return `suspiciously small (${buf.length} bytes)`;
  if (maxBytes != null && buf.length > maxBytes) return `exceeds ${Math.round(maxBytes / 1024)} KB budget (${buf.length} bytes)`;
  return null;
}

/**
 * A CV that leaves the site must carry its owner's name and a way to reply.
 * @param {"en" | "zh"} locale
 */
export function pdfContactHeader(locale) {
  return {
    name: locale === "zh" ? "董子铭 Ziming (Lewis) Dong" : "Ziming (Lewis) Dong",
    contact: "24kplo@gmail.com · lewisdong.com · github.com/LewisSwan24 · Brisbane",
  };
}
