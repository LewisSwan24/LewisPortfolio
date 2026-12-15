import type { CaseMedia } from "@/lib/cases/schema";
import { localizeMediaSrc } from "@/lib/cases/localized-media";
import { CaseVideo } from "./CaseVideo";
import { CaseMediaGridClient, type CaseGalleryCardItem } from "./CaseMediaGridClient";

export function CaseMediaGallery({
  media,
  isZh,
  withVideo = true,
}: {
  media: CaseMedia;
  isZh: boolean;
  /** False when the page already shows the clip somewhere else. */
  withVideo?: boolean;
}) {
  const allPhones = media.images.every((image) => image.height > image.width);
  const items: CaseGalleryCardItem[] = media.images.map((image) => ({
    src: localizeMediaSrc(image.src, isZh ? "zh" : "en"),
    width: image.width,
    height: image.height,
    alt: isZh ? image.altZh : image.alt,
    caption: isZh ? image.captionZh : image.caption,
  }));

  return (
    <section
      className="container case-build-evidence"
      aria-label={isZh ? media.labelZh : media.label}
    >
      <div className="case-build-head">
        <div className="label">{isZh ? media.labelZh : media.label}</div>
        <p>{isZh ? media.blurbZh : media.blurb}</p>
      </div>
      <CaseMediaGridClient items={items} allPhones={allPhones} isZh={isZh} />
      {withVideo && media.video && <CaseVideo video={media.video} isZh={isZh} />}
    </section>
  );
}
