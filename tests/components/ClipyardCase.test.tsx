import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ClipyardLibrarySim } from "@/components/case/simulators/ClipyardLibrarySim";
import { getSimulatorComponent } from "@/components/case/simulators/registry";
import { CLIP_SHEET, clipyardFigures } from "@/components/case/story/ClipyardFigures";
import { clipyardCase } from "@/data/cases/clipyard";
import { clipyardStory } from "@/data/cases/story/clipyard";
import { addCrop, addCut, clipStatus, type Clip } from "@/lib/cases/clipyard-library";

const clip: Clip = { id: "pasta", latest: 3, crops: {}, openComments: 0, archived: false, fileMissing: false };
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const card = (name: RegExp) => within(screen.getByRole("list", { name: "Clips" })).getByRole("button", { name });

describe("Clipyard rules", () => {
  it("takes the first status that applies", () => {
    expect(clipStatus(clip)).toBe("usable");
    expect(clipStatus({ ...clip, openComments: 1 })).toBe("review");
    expect(clipStatus({ ...clip, openComments: 1 }, 2)).toBe("obsolete");
    expect(clipStatus({ ...clip, fileMissing: true }, 2)).toBe("missing");
    expect(clipStatus({ ...clip, fileMissing: true, archived: true })).toBe("archived");
  });

  it("gives a crop the number of its cut and refuses a second one of the same shape", () => {
    const once = addCrop(clip, "9:16")!;
    expect(once.latest).toBe(3);
    expect(once.crops[3]).toEqual(["9:16"]);
    expect(addCrop(once, "9:16")).toBeNull();
    expect(addCrop(once, "1:1")!.crops[3]).toEqual(["9:16", "1:1"]);
    expect(addCrop(addCut(once), "9:16")!.crops[4]).toEqual(["9:16"]);
  });
});

describe("Clipyard demo", () => {
  it("keeps the number on the card when a crop is added, and moves it for a new cut", () => {
    const onStatusChange = vi.fn();
    render(<ClipyardLibrarySim locale="en" onStatusChange={onStatusChange} />);
    press("Add a 9:16 crop");
    expect(card(/Lemon pasta/)).toHaveTextContent("v3");
    expect(screen.getByText(/v3, 9:16/)).toBeInTheDocument();
    press("Add a 9:16 crop");
    expect(onStatusChange).toHaveBeenLastCalledWith(expect.stringContaining("Refused"));
    press("Upload a new cut");
    expect(card(/Lemon pasta/)).toHaveTextContent("v4");
  });

  it("archives a clip with the reason, and restores it", () => {
    render(<ClipyardLibrarySim locale="en" />);
    press("Archive");
    expect(card(/Lemon pasta/)).toHaveTextContent("Unusable: archived");
    expect(screen.getByRole("button", { name: "Add a 9:16 crop" })).toBeDisabled();
    press("Restore");
    expect(card(/Lemon pasta/)).toHaveTextContent("Usable");
  });

  it("puts a clip in review while a comment is open, and works the status out again after", () => {
    render(<ClipyardLibrarySim locale="en" />);
    press("Leave a comment");
    expect(card(/Lemon pasta/)).toHaveTextContent("In review");
    expect(screen.getByText("Hold the fork a second longer?")).toBeInTheDocument();
    press("Resolve the comment");
    expect(card(/Lemon pasta/)).toHaveTextContent("Usable");
    expect(screen.queryByText("Hold the fork a second longer?")).toBeNull();
  });

  it("has no Delete under the first rule; after the tests nothing is chosen in advance", () => {
    render(<ClipyardLibrarySim locale="en" />);
    expect(screen.queryByRole("button", { name: /Delete/ })).toBeNull();
    press("After the tests");
    press("Delete…");
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(2);
    for (const radio of radios) expect(radio).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: /Only from the app/ }));
    press("Delete");
    expect(within(screen.getByRole("list", { name: "Clips" })).getAllByRole("button")).toHaveLength(5);
    expect(screen.getByText(/still in Google Drive: Lemon pasta/)).toBeInTheDocument();
  });

  it("can be emptied, in Chinese too", () => {
    render(<ClipyardLibrarySim locale="zh" />);
    press("测试后");
    for (let i = 0; i < 6; i += 1) {
      press("删除…");
      fireEvent.click(screen.getByRole("radio", { name: /一起删/ }));
      press("删除");
    }
    expect(screen.getByRole("heading")).toHaveTextContent("素材都删完了");
    expect(screen.queryByRole("button", { name: "归档" })).toBeNull();
  });

  it("plays the clips that can be used and lets people pause them", () => {
    const { container } = render(<ClipyardLibrarySim locale="en" />);
    // The chosen one in the player, and one at a time on the wall.
    expect(container.querySelectorAll('svg[data-playing="true"]')).toHaveLength(2);
    press("Pause the clips");
    expect(container.querySelectorAll('svg[data-playing="true"]')).toHaveLength(0);
    press("Play the clips");
    fireEvent.click(card(/Bread in the oven/));
    // An archived clip waits in its box, so the player has nothing to play or pause.
    expect(container.querySelectorAll('svg[data-playing="true"]')).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /the clips$/ })).toBeNull();
  });

  it.each(["en", "zh"] as const)("has a described picture for every decision (%s)", (locale) => {
    const { problem, decisions, built, outcome } = clipyardFigures(locale);
    expect(Object.keys(decisions)).toEqual(clipyardStory[locale].decisions.map((decision) => decision.id));
    render(<>{[problem, ...Object.values(decisions), built, outcome].map((figure, i) => <div key={i}>{figure}</div>)}</>);
    const pictures = screen.getAllByRole("img");
    expect(pictures).toHaveLength(6);
    for (const picture of pictures) expect(picture).toHaveAccessibleName();
  });

  it("is registered, and every picture it names exists", () => {
    expect(getSimulatorComponent(clipyardCase.interactiveDemo!.id)).toBeDefined();
    for (const src of ["/projects/clipyard/04-cat.png", CLIP_SHEET, clipyardCase.cover!.src, ...clipyardCase.media!.images.map((image) => image.src)]) {
      expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
    }
  });
});
