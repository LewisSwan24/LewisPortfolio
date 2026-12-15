import type { Metadata } from "next";
import { getTranslations, getLocale } from "next-intl/server";
import { LocalizedServerLink as Link } from "@/components/LocalizedServerLink";
import { TransitionLink } from "@/components/navigation/TransitionLink";
import { PracticeDeck } from "@/components/hero/PracticeDeck";
import { ProjectMosaic } from "@/components/hero/ProjectMosaic";
import { DashedSteps } from "@/components/ui/DashedSteps";
import { Icon, type IconName } from "@/components/ui/Icon";
import { ManuscriptReveal } from "@/components/motion/ManuscriptReveal";
import { VizMaze } from "@/components/viz/ProjectViz";
import { ProjectCoverImage } from "@/components/viz/ProjectCoverImage";
import { getProjectCover } from "@/lib/project-covers";
import { getCaseCard, getFeaturedDeckCases } from "@/lib/cases/registry";
import type { CurrentProjectSlug } from "@/lib/project-routes";
import { buildAlternates, buildOpenGraph, buildTwitter } from "@/lib/metadata";
import { siteConfig } from "@/lib/site";
import { getAllBlogPosts } from "@/lib/blog";
import type { ProofLocale } from "@/lib/portfolio-proof";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as "en" | "zh";
  const title =
    locale === "zh"
      ? `${siteConfig.author.nameZh}（${siteConfig.name}）· ${siteConfig.titleZh}`
      : `${siteConfig.name} · ${siteConfig.title}`;
  const description =
    locale === "zh" ? siteConfig.descriptionZh : siteConfig.description;
  return {
    // absolute: the title already names Lewis, so skip the layout's "| Lewis Dong".
    title: { absolute: title },
    description,
    alternates: buildAlternates("/", locale),
    openGraph: buildOpenGraph({ title, description, path: "/", locale }),
    twitter: buildTwitter({ title, description }),
  };
}

const APPROACH_ICONS: readonly IconName[] = ["search", "lock", "play", "check"];

function FeatCard({ n, k, href, wide = false, viz, t, locale, externalLinks }: {
  externalLinks: ReadonlyArray<{ label: string; labelZh?: string; href: string; external?: boolean }>;
  n: string;
  k: CurrentProjectSlug;
  href: string;
  /** The first two cases take half the row each. */
  wide?: boolean;
  viz?: React.ReactNode;
  t: Awaited<ReturnType<typeof getTranslations>>;
  locale: ProofLocale;
}) {
  const cover = getProjectCover(k);
  const card = getCaseCard(k, locale);
  const localizedExternalLabel = (link: { label: string; labelZh?: string }) =>
    locale === "zh" && link.labelZh ? link.labelZh : link.label;
  return (
    <article className="feat-card">
      <TransitionLink href={href} className="feat-card-link" data-vt-media>
        <span className={`feat-card-visual${cover ? " has-cover" : ""}`}>
          <span className="num" aria-hidden="true">{n}</span>
          {cover ? (
            <ProjectCoverImage
              cover={cover}
              locale={locale}
              sizes={wide ? "(max-width: 600px) 100vw, (max-width: 960px) 50vw, 592px" : "(max-width: 600px) 100vw, (max-width: 960px) 50vw, 288px"}
            />
          ) : (
            viz
          )}
        </span>
        <span className="eyebrow">{card.kicker}</span>
        <span className="feat-card-title" data-vt-title>{card.title}</span>
        <span className="feat-card-sub">{card.sub}</span>
        <span className="feat-card-meta">
          {card.role} · {card.date}
        </span>
        <span className="feat-card-cta">
          {t("common.viewCaseStudy")} <span aria-hidden="true">→</span>
        </span>
      </TransitionLink>
      {externalLinks.length > 0 ? (
        <div className="feat-actions">
          {externalLinks.map((ext) => (
            <a
              key={ext.href}
              href={ext.href}
              target="_blank"
              rel="noopener noreferrer"
              className="feat-ext-link"
            >
              {localizedExternalLabel(ext)} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      ) : null}
    </article>
  );
}

export default async function HomePage() {
  const t = await getTranslations();
  const locale = await getLocale();
  const isZh = locale === "zh";
  const allPosts = await getAllBlogPosts(isZh ? "zh" : "en");
  const latestPosts = allPosts.slice(0, 3);
  const dateLocale = isZh ? "zh-CN" : "en-US";
  const proofLocale: ProofLocale = isZh ? "zh" : "en";

  return (
    <main className="page v4-home" data-screen-label="01 Home · V4 Studio">
      <section className="hero container">
        <div className="hero-split">
          <div className="hero-text">
            <div className="eyebrow">{t("hero.eyebrow")}</div>
            <h1 className="h-display h1">
              {t.rich("hero.headline.a", { nobr: (c) => <span className="nobr">{c}</span> })}{" "}
              <br />{" "}
              <em>{t.rich("hero.headline.b", { nobr: (c) => <span className="nobr">{c}</span> })}</em>{" "}
              <br />{" "}
              {t("hero.headline.c")}
            </h1>
            <p className="hero-lede">{t("hero.body")}</p>
            <div className="hero-ctas">
              <Link href="/projects" className="btn btn-primary">
                {t("hero.cta.work")} <span className="arrow">→</span>
              </Link>
              <a
                href={`/resume/lewis-dong-resume-${proofLocale}.pdf`}
                download
                className="btn btn-ghost hero-pdf-link"
              >
                {isZh ? "PDF 简历" : "PDF CV"} <span className="arrow arrow-out">↗</span>
              </a>
              <Link href="/contact" className="btn btn-ghost">
                {t("hero.cta.note")} <span className="arrow">→</span>
              </Link>
            </div>
          </div>
          <ProjectMosaic locale={proofLocale} label={t("feat.label")} />
        </div>

        <div className="hero-focus-strip" aria-label={isZh ? "招聘与简历及快捷入口" : "Hire & CV and quick links"}>
          <span className="hero-focus-label">{isZh ? "教育经历 · 技能" : "Education · Skills"}</span>
          <strong>
            <Icon name="file" />
            {isZh
              ? "斯旺西 CS 本科 (2:1) × UQ 交互硕士 (2026)"
              : "Swansea CS BSc (2:1) × UQ IxD Master (2026)"}
          </strong>
          <strong>
            <Icon name="laptop" />
            {isZh
              ? "TypeScript · Electron · ESP32 · 可验证真实原型"
              : "TypeScript · Electron · ESP32 · Testable builds"}
          </strong>
          <strong>
            <Icon name="place" />
            {isZh
              ? "常驻布里斯班 · 面向澳新全职（可搬迁/远程）及亚太团队"
              : "Brisbane · AU & APAC Full-Time Roles"}
          </strong>
          <Link href="/hire" className="hero-hire-link">
            {isZh ? "招聘与简历" : "Hire & CV"}
          </Link>
        </div>
      </section>

      <section className="section container">
        <div className="feat-head">
          <div>
            <div className="label">{t("feat.label")}</div>
            <h2 className="h-display h2">{t("feat.title")}</h2>
          </div>
          <Link href="/projects" className="feat-cta">
            {t("feat.footer")} <span>→</span>
          </Link>
        </div>

        {/* v6.4: all the cases at once. The carousel showed one at a time, so a
            recruiter needed a click for each one to see what Lewis has built. */}
        <ol className="feat-grid">
          {getFeaturedDeckCases().map((record, index) => (
            <li key={record.slug}>
              <FeatCard
                n={String(index + 1).padStart(2, "0")}
                k={record.slug}
                href={`/projects/${record.slug}`}
                wide={index < 4}
                t={t}
                locale={proofLocale}
                viz={record.slug === "maze" ? <VizMaze locale={proofLocale} /> : undefined}
                externalLinks={record.links.filter((l) => l.external)}
              />
            </li>
          ))}
        </ol>
      </section>

      <section className="section container">
        <div className="approach">
          <div>
            <div className="approach-text">
              <div className="label">{t("approach.label")}</div>
              <h2 className="h-display h2">
                {t("approach.title.text")} <em>{t("approach.title.em")}</em>
              </h2>
              <p className="prose">{t("approach.body")}</p>
            </div>
            <ManuscriptReveal itemSelector="[data-reveal-item]">
              <DashedSteps
                label={t("approach.label")}
                steps={([1, 2, 3, 4] as const).map((i) => ({
                  key: String(i),
                  icon: APPROACH_ICONS[i - 1],
                  title: t(`approach.step.${i}.t`),
                  body: t(`approach.step.${i}.b`),
                }))}
              />
            </ManuscriptReveal>
          </div>
          <div className="hero-visual">
            <PracticeDeck />
          </div>
        </div>
      </section>

      {latestPosts.length > 0 && (
        <section className="section container">
          <div className="feat-head">
            <div>
              <div className="label">{t("home.latest.label")}</div>
              <h2 className="h-display h2">{t("home.latest.title")}</h2>
            </div>
            <Link href="/blog" className="feat-cta">
              {t("home.latest.cta")} <span>→</span>
            </Link>
          </div>
          <div className="latest-list">
            {latestPosts.map((post) => {
              const dateFmt = new Date(post.date).toLocaleDateString(
                dateLocale,
                { year: "numeric", month: "short", day: "numeric" }
              );
              return (
                <Link
                  className="latest-item"
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                >
                  <div className="latest-meta">
                    <span>{dateFmt}</span>
                    <span>{post.readingTime}</span>
                  </div>
                  <div className="latest-words">
                    <h3 className="latest-title">{post.title}</h3>
                    <p className="latest-excerpt">{post.excerpt}</p>
                  </div>
                  {post.tags[0] && (
                    <span className="latest-tag">{post.tags[0]}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="container">
        <div className="end-cta">
          <span className="end-cta-tile">
            <Icon name="envelope" size={20} />
          </span>
          <h3 className="h-display">
            {isZh ? (
              <>
                觉得我们<em>可能合得来？</em>
              </>
            ) : (
              <>
                Think we&apos;d be <em>useful to each other?</em>
              </>
            )}
          </h3>
          <div>
            <p className="prose">
              {isZh
                ? "每一封认真来信，48 小时内必回。可以直接发邮件，也可以填联系页的快速留言表。"
                : "Write to me directly or leave a quick note on /contact. I reply within 48 hours."}
            </p>
          </div>
          <Link href="/contact" className="btn btn-primary">
            {t("hero.cta.note")} <span className="arrow">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
