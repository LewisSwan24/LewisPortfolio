// v7.2 block 1: the button reflects where the page already is when it mounts.
// A reader who scrolled before hydration (or whose browser restored the scroll
// position) saw no button on desktop until they scrolled again; WebKit on CI
// hit the same race in v69-phase-a.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BackToTop } from "@/components/navigation/BackToTop";

function setWidth(narrow: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: narrow,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
}

function setScrollY(y: number) {
  Object.defineProperty(window, "scrollY", { configurable: true, value: y });
}

beforeEach(() => setScrollY(0));
afterEach(() => setScrollY(0));

describe("BackToTop", () => {
  it("shows on desktop when the page is already past the threshold at mount", () => {
    setWidth(false);
    setScrollY(1200);
    render(<BackToTop />);
    expect(screen.getByTestId("back-to-top")).toHaveAttribute("tabindex", "0");
  });

  it("stays hidden at mount near the top", () => {
    setWidth(false);
    setScrollY(100);
    render(<BackToTop />);
    expect(screen.getByTestId("back-to-top")).toHaveAttribute("tabindex", "-1");
  });

  it("stays hidden at mount on a phone, which shows it only on scrolling up", () => {
    setWidth(true);
    setScrollY(1200);
    render(<BackToTop />);
    expect(screen.getByTestId("back-to-top")).toHaveAttribute("tabindex", "-1");
  });
});
