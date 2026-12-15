// v7.2 block 6a: the /lab/system sections render whatever the extractor
// returns. The last test edits the CSS text and checks the page follows.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { createTranslator } from "next-intl";
import en from "@/messages/en.json";
import zh from "@/messages/zh.json";
import { SystemTokens, SECTION_IDS, type SystemT } from "@/components/lab/system/SystemTokens";
import { buildDesignTokenModel, colorRows, contrastRatio } from "@/lib/design-system/tokens-core";
import { loadDesignTokens, TOKENS_SOURCE } from "@/lib/design-system/tokens-load";

const translator = (locale: "en" | "zh"): SystemT => {
  const t = createTranslator({ locale, messages: locale === "en" ? en : zh, namespace: "labSystem" });
  return (key, values) => t(key as never, values as never);
};

const model = loadDesignTokens();

function renderEn(m = model) {
  return render(<SystemTokens model={m} t={translator("en")} />);
}

describe("SystemTokens", () => {
  it("has one h2 per section, in order, and no h1 (the page owns it)", () => {
    const { container } = renderEn();
    expect(container.querySelector("h1")).toBeNull();
    const ids = [...container.querySelectorAll("section > h2")].map((h) => h.parentElement!.id);
    expect(ids).toEqual([...SECTION_IDS]);
  });

  it("never skips a heading level", () => {
    const { container } = renderEn();
    const levels = [...container.querySelectorAll("h2, h3, h4, h5, h6")].map((h) => Number(h.tagName[1]));
    let previous = 1;
    for (const level of levels) {
      expect(level).toBeLessThanOrEqual(previous + 1);
      previous = level;
    }
  });

  it("shows every token the extractor found", () => {
    const { container } = renderEn();
    const text = container.textContent ?? "";
    const missing = model.tokens.map((t) => t.name).filter((name) => !text.includes(name));
    expect(missing).toEqual([]);
  });

  it("prints the measured ratio for body text on the page background", () => {
    renderEn();
    const text = model.tokens.find((t) => t.name === "--text")!;
    const bg = model.tokens.find((t) => t.name === "--bg")!;
    const ratio = contrastRatio(text.light.resolved, bg.light.resolved)!;
    const card = screen.getByTestId("token---text");
    expect(within(card).getAllByText(`${ratio.toFixed(2)}:1`).length).toBeGreaterThan(0);
  });

  it("counts the pairs below their minimum from the rows, not from copy", () => {
    renderEn();
    const graded = colorRows(model).flatMap((r) => r.pairs).filter((p) => p.level !== "n/a" && p.level !== "unknown");
    const failing = graded.filter((p) => p.level === "fail").length;
    expect(screen.getByTestId("colour-fail-count").textContent).toBe(
      `${failing} of ${graded.length} graded pairs fall below their minimum.`,
    );
  });

  it("draws swatches without text, so a low-contrast pair is never text on the page", () => {
    const { container } = renderEn();
    const swatches = container.querySelectorAll("[data-swatch]");
    expect(swatches.length).toBeGreaterThan(40);
    for (const s of swatches) {
      expect(s.getAttribute("aria-hidden")).toBe("true");
      expect(s.textContent).toBe("");
    }
  });

  it("sizes type samples, spacing bars and radii with the live custom property", () => {
    const { container } = renderEn();
    expect(container.querySelector('[data-type-sample="--t-lg"]')?.getAttribute("style")).toContain("var(--t-lg)");
    expect(container.querySelector('[data-space-bar="--s-5"]')?.getAttribute("style")).toContain("var(--s-5)");
    expect(container.querySelector('[data-radius="--r-pill"]')?.getAttribute("style")).toContain("var(--r-pill)");
  });

  it("labels each easing plot with its name and value", () => {
    renderEn();
    expect(screen.getByRole("img", { name: "Easing curve --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)" })).toBeTruthy();
  });

  it("says when every shadow is none, using the count from the CSS", () => {
    renderEn();
    expect(screen.getByText("All 3 shadow tokens are none in both themes.")).toBeTruthy();
  });

  it("names the source file and the group counts", () => {
    const { container } = renderEn();
    expect(container.textContent).toContain(TOKENS_SOURCE);
    const table = screen.getByRole("table");
    expect(within(table).getByText("Radii").closest("tr")!.textContent).toContain(String(model.counts.radius));
  });

  it("renders the Chinese copy", () => {
    render(<SystemTokens model={model} t={translator("zh")} />);
    expect(screen.getByRole("heading", { level: 2, name: "颜色" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "动效" })).toBeTruthy();
  });

  it("follows a token edited in the CSS, with no change to the component", () => {
    const css = fs.readFileSync(path.join(process.cwd(), TOKENS_SOURCE), "utf8");
    const edited = css.replace("--dur-4: 720ms;", "--dur-4: 900ms;").replace("--r-pill: 999px;", "--r-pill: 998px;");
    expect(edited).not.toBe(css);
    renderEn(buildDesignTokenModel(edited, TOKENS_SOURCE));
    expect(screen.getByText("900ms")).toBeTruthy();
    expect(screen.getByText("998px")).toBeTruthy();
  });
});
