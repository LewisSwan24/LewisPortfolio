import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LocalizedServerLink as Link } from "@/components/LocalizedServerLink";
import { SECTION_IDS, SystemTokens, type SystemT } from "@/components/lab/system/SystemTokens";
import s from "@/components/lab/system/system.module.css";
import { TOKEN_GROUPS } from "@/lib/design-system/tokens-core";
import { loadDesignTokens } from "@/lib/design-system/tokens-load";
import { buildAlternates, buildOpenGraph, buildTwitter } from "@/lib/metadata";

// v7.2 block 6a: the living design system, tokens half. Rendered at build
// time so the stylesheet is read once, from the repository, by the build.
export const dynamic = "force-static";

type Props = { params: Promise<{ locale: string }> };

const PATH = "/lab/system";

async function localeOf(params: Props["params"]): Promise<"en" | "zh"> {
  return (await params).locale === "zh" ? "zh" : "en";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await localeOf(params);
  const t = await getTranslations({ locale, namespace: "labSystem" });
  const title = t("meta.title");
  const description = t("meta.description");
  return {
    title,
    description,
    alternates: buildAlternates(PATH, locale),
    openGraph: buildOpenGraph({ title, description, path: PATH, locale }),
    twitter: buildTwitter({ title, description }),
  };
}

export default async function LabSystemPage({ params }: Props) {
  const locale = await localeOf(params);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "labSystem" });
  const tr: SystemT = (key, values) => t(key as never, values as never);
  const model = loadDesignTokens();
  const groups = TOKEN_GROUPS.filter((g) => model.counts[g] > 0).length;

  return (
    <main className="page" data-screen-label="07 Lab · System">
      <section className="container lab-hero">
        <div className="eyebrow">{t("eyebrow")}</div>
        <h1 className="h-display h1 lab-h1" style={{ marginTop: 12 }}>
          {t("title")}
        </h1>
        <p className="sub">{t("lede", { file: model.source })}</p>
        <p className={s.lede} data-testid="system-summary">
          {t("summary", { count: model.tokens.length, groups })}
        </p>
        <nav aria-label={t("jumpNav")} className={s.jumpNav}>
          <ul className={s.jumpList}>
            {SECTION_IDS.map((id) => (
              <li key={id}>
                <a href={`#${id}`} className={s.jumpLink}>
                  {t(`${id}.title`)}
                </a>
              </li>
            ))}
            <li>
              <Link href="/lab" className={s.jumpLink}>
                {t("backToLab")}
              </Link>
            </li>
          </ul>
        </nav>
      </section>
      <div className="container">
        <SystemTokens model={model} t={tr} />
      </div>
    </main>
  );
}
