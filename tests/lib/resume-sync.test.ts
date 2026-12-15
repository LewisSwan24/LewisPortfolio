// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RESUME_COPY } from "@/lib/resume/resume-copy";

/*
 * /resume and the PDFs in public/resume must say the same thing. Each page text is looked up
 * in the PDF's text, then removed from it; what is left over must be on the PDF_ONLY list.
 * So this fails both when the page says something the PDF does not, and the other way round.
 * Education is not compared line by line: the page gives the degree a longer description.
 */

const PDF_ONLY = {
  en: [
    "Ziming Dong 董子铭",
    "Interaction & Product Designer · Turning ideas into working AI prototypes",
    "Portfolio lewisdong.com Brisbane, Australia Master of Interaction Design, 2026",
    "What I am good at",
    "Interviews and testing Interviews and two rounds of team testing turned “dance with a stranger” into match, talk, then play. I ran a four-user end-to-end test myself and fixed the issues found On The Beat",
    "Leaving it to the person Resume Autofill leaves uncertain fields blank for user review and stops before final submission. In Lamplight Nook, risky steps open a card defaulting to “Not now” Resume Autofill, Lamplight Nook",
    "Languages",
    "Education Master of Interaction Design 2025.02 – 2026.11 The University of Queensland · Brisbane, Australia",
    "BSc Computer Science (Hons) 2020.09 – 2024.07 Swansea University · United Kingdom · Second Class Honours, Upper Division (2:1)",
    "Projects continued",
  ],
  zh: [
    "董子铭 Ziming Dong",
    "交互与产品设计师｜能把想法做成可运行的 AI 原型",
    "现居布里斯班 · 2027 届，2026 年硕士毕业，意向回国工作",
    "核心优势",
    "访谈和测试 访谈和两轮团队测试之后把「和陌生人直接跳舞」改成了先配对、再聊天、后玩游戏，我还主持了一场四人端到端测试并修完了测出的问题 On The Beat",
    "人工确认 拿不准的字段留空给本人确认，最后提交也由本人来点。有风险的步骤会弹出默认选「先不要」的确认卡 Resume Autofill、小灯屋",
    "语言",
    "教育背景 交互设计硕士 2025.02 – 2026.11 昆士兰大学 The University of Queensland · 澳大利亚",
    "计算机科学学士（荣誉） 2020.09 – 2024.07 斯旺西大学 Swansea University · 英国 · 二等一级荣誉（2:1）",
    "项目经验（续）",
  ],
} as const;

/** Line breaks, quote style and the mark that ends an item differ between the two on purpose. */
const squash = (text: string) =>
  text.replace(/\s+/g, "").replaceAll("“", "「").replaceAll("”", "」").replace(/[.。]$/, "");

function pageTexts(locale: "en" | "zh"): string[] {
  const c = RESUME_COPY[locale];
  const colon = locale === "zh" ? "：" : ": ";
  return [
    c.lede,
    ...[...c.entries, c.uqConnect].flatMap((entry) => [
      `${entry.title} ${entry.sub}`,
      ...entry.org.split(/\s*·\s*/),
      ...entry.items.map(([label, text]) => `${label}${colon}${text}`),
    ]),
    ...[...c.otherRows, ...c.courseRows, ...c.skillRows].map((row) => `${row.name} ${row.text}`),
    c.languages,
  ];
}

describe.each(["en", "zh"] as const)("resume page and PDF, %s", (locale) => {
  const [head, ...rest] = readFileSync(
    join("tests", "fixtures", "resume", `resume-${locale}.txt`),
    "utf8",
  ).split(/\r?\n/);
  const pdfText = squash(rest.join("\n"));

  it("has the text of the PDF that visitors download (if not, run `pnpm resume:text`)", () => {
    const pdf = readFileSync(join("public", "resume", `lewis-dong-resume-${locale}.pdf`));
    expect(head).toBe(`sha256 ${createHash("sha256").update(pdf).digest("hex")}`);
  });

  it("says nothing on the page that the PDF does not", () => {
    expect(pageTexts(locale).filter((text) => !pdfText.includes(squash(text)))).toEqual([]);
  });

  it("leaves nothing in the PDF that the page does not say, apart from PDF_ONLY", () => {
    const known = [...PDF_ONLY[locale], ...pageTexts(locale)]
      .map(squash)
      .sort((a, b) => b.length - a.length);
    const left = known
      .reduce((text, part) => text.replace(part, "\n"), pdfText)
      // Links, dates and section headings carry no claim of their own.
      .replace(/(?:[a-z]+\.)?(?:lewisdong|github)\.com[\w/-]*/g, "\n")
      .replace(/20\d\d\.\d\d–(?:20\d\d\.\d\d|Now|至今)/g, "\n")
      .split("\n")
      .map((part) => part.replace(/^[·.。]+|[·.。]+$/g, ""))
      .filter(Boolean);
    const c = RESUME_COPY[locale];
    const headings = [c.projects, c.other, c.coursework, c.skills].map(squash);
    expect(left.filter((part) => !headings.includes(part))).toEqual([]);
  });
});
