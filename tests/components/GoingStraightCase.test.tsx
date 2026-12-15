import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { CaseMediaGallery } from "@/components/case/CaseMediaGallery";
import { CaseVideo } from "@/components/case/CaseVideo";
import { storyCopyLabels } from "@/components/case/story/CaseStoryBody";
import { goingStraightCase } from "@/data/cases/going-straight";
import { mazeCase } from "@/data/cases/maze";
import { localizeMediaSrc } from "@/lib/cases/localized-media";

const media = goingStraightCase.media!;
const onDisk = (src: string) => existsSync(join(process.cwd(), "public", src));

describe("Going Straight case page", () => {
  it("plays the clip and shows the pictures in the reader's language, and every file exists", () => {
    const worded = [media.images[0]!.src, media.images[1]!.src, media.video!.src, media.video!.poster];
    for (const src of worded) {
      const zh = localizeMediaSrc(src, "zh");
      expect(zh).toMatch(/\.zh\.(jpg|mp4)$/);
      for (const file of [src, zh]) expect(onDisk(file), file).toBe(true);
    }
    const { container } = render(<CaseVideo video={media.video!} isZh />);
    const video = container.querySelector("video")!;
    expect(video).toHaveAttribute("src", "/projects/going-straight/05-play.zh.mp4");
    expect(video).toHaveAttribute("poster", "/projects/going-straight/05-play-poster.zh.jpg");
    expect(video).toHaveAccessibleName(media.video!.captionZh);
  });

  it("is watched, not played: no demo, and the section says so", () => {
    expect(goingStraightCase.interactiveDemo).toBeUndefined();
    expect(storyCopyLabels(false, false, false).tryIt).toBe("Watch it play");
    expect(storyCopyLabels(true, false, false).tryIt).toBe("看一段实际画面");
    expect(storyCopyLabels(false).tryIt).toBe("Try it yourself");
  });

  it("leaves the clip out of the gallery when it is shown higher up, and keeps it there otherwise", () => {
    const own = render(<CaseMediaGallery media={media} isZh={false} withVideo={false} />);
    expect(own.container.querySelector("video")).toBeNull();
    own.unmount();
    const other = render(<CaseMediaGallery media={mazeCase.media!} isZh={false} />);
    expect(other.container.querySelector("video")).not.toBeNull();
  });

  it("credits the story and the art on the page", () => {
    render(<CaseMediaGallery media={media} isZh={false} withVideo={false} />);
    expect(screen.getByText(/Art by LimeZu/)).toBeInTheDocument();
  });
});
