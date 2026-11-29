// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EVIDENCE_CORPUS_ITEMS } from "@/lib/ai/evidence-corpus";
import { checkPdfBuffer, pdfContactHeader, waitForServer } from "../../scripts/lib/pdf-checks.mjs";
import { DECK_ROLES, MAX_DECK_BYTES, deckUrl } from "../../scripts/build-role-decks.mjs";
import { MIN_RESUME_BYTES, RESUME_LOCALES, resumeFileName } from "../../scripts/build-resume-pdf.mjs";
import { buildSemanticPayload } from "../../scripts/build-semantic-index.mjs";

const root = process.cwd();

describe("pdf checks", () => {
  const pdf = (bytes: number) => Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.alloc(Math.max(0, bytes - 9))]);

  it("accepts a PDF inside its size limits and names what is wrong otherwise", () => {
    expect(checkPdfBuffer(pdf(10_000), { minBytes: 8192 })).toBeNull();
    expect(checkPdfBuffer(Buffer.from("<html>oops"), {})).toBe("not a valid PDF document");
    expect(checkPdfBuffer(pdf(100), { minBytes: 8192 })).toBe("suspiciously small (100 bytes)");
    expect(checkPdfBuffer(pdf(700 * 1024), { maxBytes: MAX_DECK_BYTES })).toBe(`exceeds 600 KB budget (${700 * 1024} bytes)`);
  });

  it("waits until the server answers, and gives up after the timeout", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      if (calls < 3) throw new Error("ECONNREFUSED");
      return { ok: true };
    };
    await expect(waitForServer("http://x", { timeoutMs: 1000, intervalMs: 1, fetchImpl })).resolves.toBeUndefined();
    expect(calls).toBe(3);
    await expect(
      waitForServer("http://x", { timeoutMs: 20, intervalMs: 5, fetchImpl: async () => ({ ok: false }) }),
    ).rejects.toThrow("Timed out waiting for http://x");
  });

  it("puts the owner's name in the CV header in each locale", () => {
    expect(pdfContactHeader("en").name).toBe("Ziming (Lewis) Dong");
    expect(pdfContactHeader("zh").name).toBe("董子铭 Ziming (Lewis) Dong");
    expect(pdfContactHeader("en").contact).toContain("lewisdong.com");
  });
});

describe("committed PDFs", () => {
  it("each role deck is a PDF within the 600 KB budget", () => {
    expect(DECK_ROLES).toEqual(["ai-product-engineer", "design-engineer", "hardware-interaction"]);
    for (const role of DECK_ROLES) {
      const buf = readFileSync(join(root, "public", "decks", `${role}.pdf`));
      expect(checkPdfBuffer(buf, { maxBytes: MAX_DECK_BYTES }), role).toBeNull();
    }
    expect(deckUrl("http://127.0.0.1:3212", "design-engineer")).toBe("http://127.0.0.1:3212/en/brief/print?role=design-engineer");
  });

  it("each CV is a PDF above the minimum size", () => {
    expect(RESUME_LOCALES).toEqual(["en", "zh"]);
    for (const locale of RESUME_LOCALES) {
      const buf = readFileSync(join(root, "public", "resume", resumeFileName(locale)));
      expect(checkPdfBuffer(buf, { minBytes: MIN_RESUME_BYTES }), locale).toBeNull();
    }
  });
});

describe("semantic index", () => {
  const items = [
    { id: "walkie:1", caseTitle: { en: "Walkie", zh: "对讲" }, title: { en: "Voice", zh: "语音" }, text: { en: "button speech", zh: "按键" } },
    { id: "maze:1", caseTitle: { en: "Maze", zh: "迷宫" }, title: { en: "Grammar", zh: "语法" }, text: { en: "mission", zh: "关卡" } },
  ];

  it("builds one 64-dim int8 vector per locale per chunk", () => {
    const payload = buildSemanticPayload(items);
    expect(payload).toMatchObject({ version: "v5.2", dim: 64, count: 2 });
    expect(Object.keys(payload.entries)).toEqual(["walkie:1", "maze:1"]);
    expect(payload.entries["walkie:1"].en).toHaveLength(64);
    expect(payload.entries["walkie:1"].en.every((v: number) => Number.isInteger(v) && v >= -127 && v <= 127)).toBe(true);
    expect(buildSemanticPayload(items)).toEqual(payload);
  });

  it("the committed index matches the evidence corpus it was built from", () => {
    const committed = JSON.parse(readFileSync(join(root, "src/data/ai/semantic-index.generated.json"), "utf8"));
    // Compare what the script writes: JSON turns the -0 that Math.round can return into 0.
    expect(JSON.parse(JSON.stringify(buildSemanticPayload(EVIDENCE_CORPUS_ITEMS)))).toEqual(committed);
  });
});
