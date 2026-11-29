/**
 * `pnpm resume:pdf`: bilingual A4 vector PDF CVs printed from the live
 * `/en/resume` and `/zh/resume` routes by Chromium, so the PDFs stay in step
 * with the web CV. Needs `pnpm build` first.
 * Outputs public/resume/ and output/resume/lewis-dong-resume-{en,zh}.pdf.
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkPdfBuffer, pdfContactHeader, waitForServer } from "./lib/pdf-checks.mjs";

export const RESUME_LOCALES = /** @type {const} */ (["en", "zh"]);
export const MIN_RESUME_BYTES = 8 * 1024;
const PORT = 3211;

export const resumeFileName = (/** @type {string} */ locale) => `lewis-dong-resume-${locale}.pdf`;

/**
 * Runs in the page: adds the name and contact header, hides web-only buttons,
 * and swaps CJK text to system fonts so ATS parsers can extract it (the web
 * font subset produced unmappable glyphs).
 * @param {{ name: string, contact: string }} header
 */
function preparePrintDom(header) {
  const main = document.querySelector("main") ?? document.body;
  const head = document.createElement("header");
  head.setAttribute("data-pdf-contact", "");
  head.style.cssText = "margin:0 0 10px;padding-bottom:6px;border-bottom:1px solid #999;";
  for (const [text, css] of [
    [header.name, "font-size:20px;font-weight:600;line-height:1.2"],
    [header.contact, "font-size:11px;margin-top:3px"],
  ]) {
    const line = document.createElement("div");
    line.style.cssText = css;
    line.textContent = text;
    head.appendChild(line);
  }
  main.prepend(head);
  const webOnly = /^(Print|打印|Customize Dossier|Tailor CV|定制|Contact for PDF|Download PDF CV|下载 PDF|Open hiring dossier|Interrogate Rationale AI Lab|Check the fit|在 AI 实验室)/i;
  for (const el of document.querySelectorAll("main a, main button")) {
    if (webOnly.test((el.textContent || "").trim())) /** @type {HTMLElement} */ (el).style.display = "none";
  }
  const style = document.createElement("style");
  style.textContent = `*{font-family:"Microsoft YaHei","PingFang SC","Noto Sans SC",Arial,sans-serif !important}`;
  document.head.appendChild(style);
}

async function main(root = process.cwd()) {
  if (!fs.existsSync(path.join(root, ".next"))) {
    throw new Error("Missing .next build output. Run `pnpm build` before `pnpm resume:pdf`.");
  }
  const outDirs = [path.join(root, "public", "resume"), path.join(root, "output", "resume")];
  for (const dir of outDirs) fs.mkdirSync(dir, { recursive: true });
  const base = `http://127.0.0.1:${PORT}`;
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], { cwd: root, stdio: "ignore" });

  try {
    await waitForServer(`${base}/en/resume`);
    const { chromium } = await import("@playwright/test");
    let browser;
    try {
      browser = await chromium.launch();
    } catch (err) {
      throw new Error(
        `Failed to launch Playwright Chromium (${err instanceof Error ? err.message : String(err)}). Run \`pnpm exec playwright install chromium\` first.`,
      );
    }
    try {
      const page = await browser.newPage();
      for (const locale of RESUME_LOCALES) {
        await page.goto(`${base}/${locale}/resume`, { waitUntil: "networkidle" });
        await page.emulateMedia({ media: "print" });
        await page.evaluate(preparePrintDom, pdfContactHeader(locale));
        const publicFile = path.join(outDirs[0], resumeFileName(locale));
        await page.pdf({ path: publicFile, format: "A4", printBackground: false, margin: { top: "12mm", right: "12mm", bottom: "12mm", left: "12mm" } });
        const outputFile = path.join(outDirs[1], resumeFileName(locale));
        fs.copyFileSync(publicFile, outputFile);
        const buf = fs.readFileSync(publicFile);
        const problem = checkPdfBuffer(buf, { minBytes: MIN_RESUME_BYTES });
        if (problem) throw new Error(`Generated PDF ${publicFile}: ${problem}`);
        console.log(
          `Generated ${path.relative(root, publicFile)} & ${path.relative(root, outputFile)} (${(buf.length / 1024).toFixed(1)} KB, %PDF verified)`,
        );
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
    console.error(err);
    process.exitCode = 1;
  });
}
