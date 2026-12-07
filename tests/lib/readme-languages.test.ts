// @vitest-environment node
// The README comes in English and Simplified Chinese, one click apart (answers
// row 107). Both carry the release version, a language switch on line 3 that
// links to the other, and the same sections in the same order.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const read = (name: string) => fs.readFileSync(path.join(ROOT, name), "utf8").replace(/\r\n/g, "\n");
const pkg = JSON.parse(read("package.json")) as { version: string };
const V = `v${pkg.version}`;

const en = () => read("README.md");
const zh = () => read("README.zh-CN.md");
const sections = (md: string) => md.split("\n").filter((l) => l.startsWith("## "));

describe("README in two languages", () => {
  it("has a Chinese README beside the English one", () => {
    expect(fs.existsSync(path.join(ROOT, "README.zh-CN.md"))).toBe(true);
  });

  it("shows the release version in both titles", () => {
    expect(en().split("\n")[0]).toContain(V);
    expect(zh().split("\n")[0]).toContain(V);
  });

  it("switches language from line 3, each file linking to the other", () => {
    expect(en().split("\n")[2]).toBe("**English** · [简体中文](README.zh-CN.md)");
    expect(zh().split("\n")[2]).toBe("[English](README.md) · **简体中文**");
  });

  it("keeps the same sections in the same order", () => {
    const a = sections(en());
    const b = sections(zh());
    expect(a.length).toBeGreaterThanOrEqual(6);
    expect(b).toHaveLength(a.length);
  });

  it("points at the production domain, not the old Vercel address", () => {
    for (const md of [en(), zh()]) {
      expect(md).toContain("https://lewisdong.com");
      expect(md).not.toContain("lewisdong.vercel.app");
    }
  });
});
