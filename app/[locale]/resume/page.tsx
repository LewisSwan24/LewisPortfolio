import { LocalizedServerLink as Link } from "@/components/LocalizedServerLink";
import type { Metadata } from "next";
import { getTranslations, getLocale } from "next-intl/server";
import { buildAlternates, buildOpenGraph, buildTwitter } from "@/lib/metadata";
import { StructuredData, generateResumePersonSchema } from "@/lib/seo";
import {
  getRoleFit,
  type ProofLocale,
} from "@/lib/portfolio-proof";
import { RESUME_COPY, type Entry, type Row } from "@/lib/resume/resume-copy";
import { ResumeActions } from "./ResumeActions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  const locale = (await getLocale()) as "en" | "zh";
  const title = t("resume.kicker");
  const description =
    locale === "zh"
      ? "交互与产品设计师的简历：项目、研究、课程与教育背景，和投递用的 PDF 是同一份。"
      : "Resume of an interaction and product designer: projects, research, coursework and education, the same as the PDF I send.";
  return {
    title,
    description,
    alternates: buildAlternates("/resume", locale),
    openGraph: buildOpenGraph({ title, description, path: "/resume", locale }),
    twitter: buildTwitter({ title, description }),
  };
}

function EntryBlock({ entry, colon }: { entry: Entry; colon: string }) {
  return (
    <div className="res-entry">
      <div className="date">{entry.date}</div>
      <div>
        <h3>
          {entry.caseHref ? <Link href={entry.caseHref}>{entry.title}</Link> : entry.title}
        </h3>
        <p className="org">
          {entry.sub} · {entry.org}
        </p>
        <ul>
          {entry.items.map(([label, text]) => (
            <li key={label}>
              <b>{label}{colon}</b>{colon === ":" ? " " : ""}{text}
            </li>
          ))}
        </ul>
        {entry.links.length > 0 && (
          <div className="res-inline-links no-print">
            {entry.links.map((link) => (
              <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RowBlock({ row }: { row: Row }) {
  return (
    <div className="res-entry">
      <div className="date">{row.name}</div>
      <div>
        <p className="org" style={{ marginBottom: 0 }}>
          {row.text}
          {row.href && (
            <>
              {" "}
              {row.href.startsWith("/") ? (
                <Link href={row.href}>{row.linkLabel}</Link>
              ) : (
                <a href={row.href} target="_blank" rel="noopener noreferrer">
                  {row.linkLabel}
                </a>
              )}
            </>
          )}
        </p>
      </div>
    </div>
  );
}

const sideText = {
  margin: 0,
  fontFamily: "var(--font-ui)",
  fontSize: 15,
  color: "var(--text-2)",
  lineHeight: 1.7,
} as const;

export default async function ResumePage() {
  const t = await getTranslations();
  const locale = await getLocale();
  const isZh = locale === "zh";
  const proofLocale: ProofLocale = isZh ? "zh" : "en";
  const roleFit = getRoleFit(proofLocale);
  const c = RESUME_COPY[proofLocale];
  const colon = isZh ? "：" : ":";

  return (
    <main className="page" data-screen-label="05 Resume">
      <StructuredData data={generateResumePersonSchema()} />
      <section className="container res-hero">
        <div>
          <div className="label">{t("resume.kicker")}</div>
          <h1 className="h-display h2" style={{ marginTop: 16 }}>
            {t("resume.headline")}
          </h1>
          <p className="res-hr-strip">{c.strip}</p>
          <p style={{ ...sideText, maxWidth: 760, marginTop: 12 }}>{c.lede}</p>
        </div>
        <ResumeActions />
      </section>

      <section className="container">
        <div className="res-body v4-editorial-grid">
          <div className="v4-span-8">
            <div className="res-section">
              <h2>{c.projects}</h2>
              {c.entries.map((entry) => (
                <EntryBlock key={entry.title} entry={entry} colon={colon} />
              ))}
            </div>

            <div className="res-section">
              <h2>{c.other}</h2>
              <EntryBlock entry={c.uqConnect} colon={colon} />
              {c.otherRows.map((row) => (
                <RowBlock key={row.name} row={row} />
              ))}
            </div>

            <div className="res-section">
              <h2>{c.coursework}</h2>
              {c.courseRows.map((row) => (
                <RowBlock key={row.name} row={row} />
              ))}
            </div>

            <div className="res-section">
              <h2>{t("resume.section.edu")}</h2>
              {c.edu.map((e) => (
                <div className="res-entry" key={e.title}>
                  <div className="date">{e.date}</div>
                  <div>
                    <h3>{e.title}</h3>
                    <p className="org">{e.org}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="res-side v4-span-4 v4-rail-sticky">
            <div className="res-side-card role-fit-card">
              <h2>{isZh ? "目标岗位" : "Target roles"}</h2>
              <p className="role-fit-availability">{roleFit.availability}</p>
              <div className="role-fit-tags">
                {roleFit.roles.map((role) => (
                  <span className="tag" key={role}>
                    {role}
                  </span>
                ))}
              </div>
              <div className="role-fit-links">
                <Link href="/hire">
                  {isZh ? "打开招聘与简历 →" : "Open Hire & CV →"}
                </Link>
                <Link href="/ai">
                  {isZh ? "在 AI 实验室评估匹配度 →" : "Check the fit in the AI Lab →"}
                </Link>
              </div>
            </div>
            <div className="res-side-card">
              <h2>{c.skills}</h2>
              {c.skillRows.map((row) => (
                <p key={row.name} style={{ ...sideText, marginBottom: 8 }}>
                  <b>{row.name}</b> · {row.text}
                </p>
              ))}
            </div>
            <div className="res-side-card">
              <h2>{isZh ? "语言" : "Languages"}</h2>
              <p style={sideText}>{c.languages}</p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
