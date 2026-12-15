import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AvailabilityPill } from "@/components/ui/AvailabilityPill";

describe("AvailabilityPill", () => {
  it("renders the given label", () => {
    render(<AvailabilityPill label="Open for Summer 2026 internships" />);
    expect(screen.getByText("Open for Summer 2026 internships")).toBeInTheDocument();
  });
  // v7.2 block 6b: `--success` has no dark value, so success-coloured text read
  // 2.42:1 on the dark tint (axe, gallery e2e). The colour stays on the dot and border.
  it("writes its label in the text colour, keeping the success colour for the dot and border", () => {
    render(<AvailabilityPill label="Open" />);
    const pill = screen.getByRole("status");
    expect(pill.style.color).toBe("var(--text)");
    expect(pill.style.borderColor).toContain("var(--success)");
    expect((pill.querySelector('[aria-hidden="true"]') as HTMLElement).style.backgroundColor).toBe("var(--success)");
  });
  it("renders with role='status'", () => {
    render(<AvailabilityPill label="Open" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
