import type { CaseMedia } from "@/lib/cases/schema";
import { localizeMediaSrc } from "@/lib/cases/localized-media";

/** A recorded clip with its caption. It loads nothing but the poster until it is played. */
export function CaseVideo({ video, isZh }: { video: NonNullable<CaseMedia["video"]>; isZh: boolean }) {
  const locale = isZh ? "zh" : "en";
  const caption = isZh ? video.captionZh : video.caption;
  return (
    <figure className="case-build-video">
      <video
        controls
        playsInline
        preload="none"
        aria-label={caption}
        poster={localizeMediaSrc(video.poster, locale)}
        src={localizeMediaSrc(video.src, locale)}
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
