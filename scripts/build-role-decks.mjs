/**
 * `pnpm decks:build`: the three curated role PDF decks under `public/decks/*.pdf`.
 * Renders `/en/brief/print?role=<id>` with Chromium's A4 print, so every deck
 * uses the same layout and keeps its SVG QR codes sharp. Needs `pnpm build` first.
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkPdfBuffer, waitForServer } from "./lib/pdf-checks.mjs";

export const DECK_ROLES = ["ai-product-engineer", "design-engineer", "hardware-interaction"];
export const MAX_DECK_BYTES = 600 * 1024;
const PORT = 3212;

export const deckUrl = (/** @type {string} */ base, /** @type {string} */ role) => `${base}/en/brief/print?role=${role}`;

async function main(root = process.cwd()) {
  if (!fs.existsSync(path.join(root, ".next"))) {
    throw new Error("Missing .next build output. Run `pnpm build` before `pnpm decks:build`.");
  }
  const decksDir = path.join(root, "public", "decks");
  const base = `http://127.0.0.1:${PORT}`;
  fs.mkdirSync(decksDir, { recursive: true });
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], { cwd: root, stdio: "ignore" });

  try {
    await waitForServer(`${base}/en/brief/print`);
    const { chromium } = await import("@playwright/test");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      for (const role of DECK_ROLES) {
        await page.goto(deckUrl(base, role), { waitUntil: "networkidle" });
        await page.emulateMedia({ media: "print" });
        const outFile = path.join(decksDir, `${role}.pdf`);
        await page.pdf({ path: outFile, format: "A4", printBackground: false, margin: { top: "12mm", right: "12mm", bottom: "12mm", left: "12mm" } });
        const buf = fs.readFileSync(outFile);
        const problem = checkPdfBuffer(buf, { maxBytes: MAX_DECK_BYTES });
        if (problem) throw new Error(`Deck ${role}.pdf: ${problem}`);
        console.log(`Generated public/decks/${role}.pdf (${(buf.length / 1024).toFixed(1)} KB)`);
      }
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  });
}
