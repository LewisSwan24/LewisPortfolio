import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PrimersStoppingSim } from "@/components/case/simulators/PrimersStoppingSim";
import { getSimulatorComponent } from "@/components/case/simulators/registry";
import { primersCase } from "@/data/cases/primers";
import { localizeMediaSrc } from "@/lib/cases/localized-media";

const DEMO = join(process.cwd(), "public/demos/stopping");
const HAN = /[\u3400-\u9fff]/;

describe("Primers case page", () => {
  it("loads nothing of the lesson until someone asks for it", () => {
    const onStatusChange = vi.fn();
    const { container } = render(<PrimersStoppingSim locale="en" onStatusChange={onStatusChange} />);
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Take the driver's seat/ }));
    expect(container.querySelector("iframe")).toHaveAttribute("src", "/demos/stopping/en.html");
    expect(onStatusChange).toHaveBeenLastCalledWith(expect.stringContaining("Press Drive"));
  });

  it("opens the Chinese lesson on the Chinese page", () => {
    render(<PrimersStoppingSim locale="zh" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/demos/stopping/zh.html");
    expect(screen.getByRole("button", { name: /坐进驾驶座/ })).toBeInTheDocument();
  });

  it("is registered, and every picture it names exists", () => {
    expect(getSimulatorComponent(primersCase.interactiveDemo!.id)).toBeDefined();
    const sources = ["/projects/primers/06-seat.jpg", primersCase.cover!.src, ...primersCase.media!.images.map((image) => image.src)];
    for (const src of sources.flatMap((s) => [s, localizeMediaSrc(s, "zh")])) {
      expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
    }
  });

  it("ships a complete lesson that asks no other site for anything", () => {
    const files = readdirSync(DEMO);
    for (const lang of ["en", "zh"]) {
      const html = readFileSync(join(DEMO, `${lang}.html`), "utf8");
      for (const [, name] of html.matchAll(/(?:src|href)="([^"]+)"/g)) expect(files).toContain(name);
      const code = readFileSync(join(DEMO, `${lang}.js`), "utf8");
      for (const [, name] of code.matchAll(/from"\.\/([^"]+)"/g)) expect(files).toContain(name);
    }
    expect(files).toEqual(expect.arrayContaining(["props.bin", "street.bin"]));
    expect(readFileSync(join(DEMO, "lesson.css"), "utf8")).not.toMatch(/https?:\/\//);
    expect(HAN.test(readFileSync(join(DEMO, "en.html"), "utf8"))).toBe(false);
  });
});
