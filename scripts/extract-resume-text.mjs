// `pnpm resume:text`: run after copying new resume PDFs into public/resume.
// It writes each PDF's text to tests/fixtures/resume, so tests/lib/resume-sync.test.ts can
// compare the PDFs with /resume without a PDF reader on the CI machine. The first line holds
// the PDF's hash, and the test fails when a PDF changed and this script was not run.
// Needs `pdftotext` (Poppler; Git for Windows ships it in mingw64/bin).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = join("tests", "fixtures", "resume");
// Contact details are already in the PDFs; the fixture has no use for a second copy.
const CONTACT = /@|\+\d{2}/;

mkdirSync(OUT, { recursive: true });
for (const locale of ["en", "zh"]) {
  const pdf = join("public", "resume", `lewis-dong-resume-${locale}.pdf`);
  const hash = createHash("sha256").update(readFileSync(pdf)).digest("hex");
  const lines = execFileSync("pdftotext", ["-raw", "-enc", "UTF-8", pdf, "-"], { encoding: "utf8" })
    .split(/\r?\n|\f/)
    .map((line) => line.trim())
    .filter((line) => line && !CONTACT.test(line));
  const out = join(OUT, `resume-${locale}.txt`);
  writeFileSync(out, `sha256 ${hash}\n${lines.join("\n")}\n`);
  console.log(`${out}: ${lines.length} lines`);
}
