import Image from "next/image";
import { LocalizedServerLink as Link } from "@/components/LocalizedServerLink";
import { Icon, type IconName } from "@/components/ui/Icon";
import { getCaseCard } from "@/lib/cases/registry";
import type { CurrentProjectSlug } from "@/lib/project-routes";
import type { ProofLocale } from "@/lib/portfolio-proof";
import styles from "./project-mosaic.module.css";

type Block =
  | { kind: "case"; slug: CurrentProjectSlug; area: string; src: string; position: string; sizes: string }
  | { kind: "solid" | "plain"; slug: CurrentProjectSlug; area: string; icon: IconName }
  | { kind: "icon"; area: string; icon: IconName }
  | { kind: "blank"; area: string };

/* `area` is the block's place on a four by four grid: row / column, then where it ends.
   Each picture is a second view of its project, so the wall does not repeat the
   covers in the list below it. Walkie has no photo yet and takes the one solid block;
   Pencil & Rule shows one of its own icons on a plain one. */
const BLOCKS: readonly Block[] = [
  { kind: "case", slug: "maze", area: "1 / 1 / 3 / 3", src: "/projects/maze/03-wiring-layer.png", position: "85% 50%", sizes: "(max-width: 960px) 50vw, 320px" },
  { kind: "plain", slug: "pencil-and-rule", area: "1 / 3", icon: "pencil" },
  { kind: "case", slug: "onthebeat", area: "1 / 4 / 3 / 5", src: "/projects/onthebeat/01-armed.jpg", position: "50% 46%", sizes: "(max-width: 960px) 25vw, 160px" },
  { kind: "solid", slug: "walkie", area: "2 / 3", icon: "shield" },
  { kind: "case", slug: "autofill", area: "3 / 1", src: "/projects/autofill/03-summary-dark.png", position: "60% 82%", sizes: "(max-width: 960px) 25vw, 160px" },
  { kind: "case", slug: "grassland", area: "3 / 2 / 4 / 4", src: "/projects/grassland/06-night-ford.jpg", position: "30% 50%", sizes: "(max-width: 960px) 50vw, 320px" },
  { kind: "case", slug: "clipyard", area: "3 / 4", src: "/projects/clipyard/04-bars.jpg", position: "30% 20%", sizes: "(max-width: 960px) 25vw, 160px" },
  { kind: "case", slug: "lamplight", area: "4 / 2 / 5 / 4", src: "/projects/lamplight/01-order.jpg", position: "50% 88%", sizes: "(max-width: 960px) 50vw, 320px" },
  { kind: "case", slug: "primers", area: "4 / 1", src: "/projects/primers/05-rice-cooker.jpg", position: "50% 50%", sizes: "(max-width: 960px) 25vw, 160px" },
  { kind: "case", slug: "going-straight", area: "4 / 4", src: "/projects/going-straight/01-sky.jpg", position: "45% 70%", sizes: "(max-width: 960px) 25vw, 160px" },
];

/** The wall of blocks in the hero: a way into each listed project. */
export function ProjectMosaic({ locale, label }: { locale: ProofLocale; label: string }) {
  return (
    <nav className={styles.wall} aria-label={label}>
      {BLOCKS.map((block) => {
        if (block.kind === "blank") {
          return <span key={block.area} className={`${styles.block} ${styles.blank}`} style={{ gridArea: block.area }} />;
        }
        if (block.kind === "icon") {
          return (
            <span key={block.area} className={styles.block} style={{ gridArea: block.area }}>
              <Icon name={block.icon} size={20} />
            </span>
          );
        }
        const title = getCaseCard(block.slug, locale).title;
        const solid = block.kind === "solid";
        const drawn = block.kind !== "case";
        return (
          <Link
            key={block.area}
            href={`/projects/${block.slug}`}
            className={`${styles.block} ${styles.link} ${drawn ? styles.drawn : ""} ${solid ? styles.solid : ""}`}
            style={{ gridArea: block.area }}
          >
            {block.kind !== "case" ? (
              <Icon name={block.icon} size={20} />
            ) : (
              <Image
                src={block.src}
                alt=""
                fill
                sizes={block.sizes}
                priority={block.slug === "maze"}
                style={{ objectFit: "cover", objectPosition: block.position }}
              />
            )}
            <span className={styles.name}>{title}</span>
          </Link>
        );
      })}
    </nav>
  );
}
