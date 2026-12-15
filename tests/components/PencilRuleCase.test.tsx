import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { PencilRuleSim } from "@/components/case/simulators/PencilRuleSim";
import { StoryBuilt, StoryOutcome, storyCopyLabels } from "@/components/case/story/CaseStoryBody";
import { pencilAndRuleCase } from "@/data/cases/pencil-and-rule";
import { pencilAndRuleStory } from "@/data/cases/story/pencil-and-rule";
import { walkieStory } from "@/data/cases/story/walkie";
import { localizeMediaSrc } from "@/lib/cases/localized-media";

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("Pencil & Rule demo", () => {
  it("undoes each decision and says what changed", () => {
    const onStatus = vi.fn();
    render(<PencilRuleSim locale="en" onStatusChange={onStatus} />);
    const page = screen.getByTestId("pencil-rule-page");

    expect(page).toHaveAttribute("data-look", "light");
    expect(page).toHaveAttribute("data-edge", "line");

    press("Shadow");
    expect(page).toHaveAttribute("data-edge", "shadow");
    expect(onStatus).toHaveBeenLastCalledWith(expect.stringMatching(/switch to dark/));

    press("Colour only");
    press("Dark");
    expect(page).toHaveAttribute("data-look", "dark");
    expect(onStatus).toHaveBeenLastCalledWith(expect.stringMatching(/three orders now look the same/));

    press("Words");
    expect(onStatus).toHaveBeenLastCalledWith(expect.stringMatching(/icon beside the word/));
  });

  it("keeps the order status for screen readers when only colour is shown", () => {
    render(<PencilRuleSim locale="en" />);
    press("Colour only");
    expect(within(screen.getByTestId("pencil-rule-page")).getByText("2 days late")).toHaveClass("sr-only");
  });

  it("hides the other tab names but keeps them named and usable", () => {
    render(<PencilRuleSim locale="zh" />);
    press("只显示当前");
    const people = screen.getByRole("button", { name: "成员" });
    expect(people).toHaveTextContent("");
    fireEvent.click(people);
    expect(people).toHaveAttribute("aria-pressed", "true");
    expect(people).toHaveTextContent("成员");
  });
});

describe("Pencil & Rule case page", () => {
  it("loads Chinese pictures on the Chinese page, and every file exists", () => {
    for (const image of pencilAndRuleCase.media!.images) {
      const zh = localizeMediaSrc(image.src, "zh");
      expect(zh).toMatch(/\.zh\.png$/);
      expect(localizeMediaSrc(image.src, "en")).toBe(image.src);
      for (const src of [image.src, zh]) expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
    }
  });

  it("shows the state table and the limits heading only when a story has them", () => {
    const own = storyCopyLabels(false, pencilAndRuleStory.en.outcome.limits.length > 0);
    const { unmount } = render(
      <>
        <StoryBuilt copy={pencilAndRuleStory.en} labels={own} media={null} />
        <StoryOutcome copy={pencilAndRuleStory.en} labels={own} />
      </>
    );
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByRole("heading", { name: "Results and next steps" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: own.limits })).toBeNull();
    unmount();

    const other = storyCopyLabels(false, walkieStory.en.outcome.limits.length > 0);
    render(
      <>
        <StoryBuilt copy={walkieStory.en} labels={other} media={null} />
        <StoryOutcome copy={walkieStory.en} labels={other} />
      </>
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: other.limits })).toBeInTheDocument();
  });
});
