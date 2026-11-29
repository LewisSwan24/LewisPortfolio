"use client";

import { useMemo } from "react";
import { buildErrorDailySeries, errorBarGeometry, type ErrorKind, type ErrorSummary } from "@/lib/error-dashboard";
import fd from "./lab-field-data.module.css";
import styles from "./lab-client-errors.module.css";
import { ROUTE_GROUP_LABELS } from "./route-group-labels";

// v7.1 block 7: client errors real visitors hit, from /api/errors. Messages
// are the scrubbed ones the server keeps: no query strings, emails or tokens.

const KIND_TEXT: Record<ErrorKind, { en: string; zh: string }> = {
  error: { en: "Uncaught error", zh: "未捕获错误" },
  unhandledrejection: { en: "Unhandled rejection", zh: "未处理的 Promise 拒绝" },
  boundary: { en: "Caught by error boundary", zh: "错误边界捕获" },
};

const CHART_W = 600;
const CHART_H = 64;

export function LabErrorsReport({ locale, summary }: { locale: "en" | "zh"; summary: ErrorSummary }) {
  const isZh = locale === "zh";
  const t = (text: { en: string; zh: string }) => (isZh ? text.zh : text.en);
  const windowDays = summary.windowDays;
  // The window ends on the latest day with a report, so it does not drift into empty days.
  const endDay = summary.daily.reduce((latest, d) => (d.day > latest ? d.day : latest), "") ||
    new Date().toISOString().slice(0, 10);
  const series = useMemo(
    () => buildErrorDailySeries(summary.daily, endDay, windowDays),
    [summary.daily, endDay, windowDays],
  );
  const bars = errorBarGeometry(series, { width: CHART_W, height: CHART_H, gap: 2 });
  const busiest = series.reduce((best, s) => (s.count > best.count ? s : best), series[0]);

  const sourceText =
    summary.source === "kv"
      ? t({ en: "stored across all servers", zh: "所有服务器共享存储" })
      : t({ en: "this server only, since its last restart", zh: "仅本服务器内存，重启后清空" });
  const reports = isZh ? `${summary.total} 次报告` : `${summary.total} ${summary.total === 1 ? "report" : "reports"}`;

  return (
    <section className="container section" aria-label={t({ en: "Client errors", zh: "前端错误" })}>
      <div className={`v4-studio-plate ${fd.plate}`}>
        <div>
          <div className="label">06 · {t({ en: "Client errors", zh: "前端错误" })}</div>
          <h2 className={`h-display ${fd.heading}`}>
            {t({ en: "Errors real visitors ran into", zh: "真实访客遇到的错误" })}
          </h2>
          <p className={fd.context}>
            {isZh
              ? `最近 ${windowDays} 天 · ${reports} · ${sourceText} · 不计爬虫、无头浏览器和 Lighthouse。`
              : `Last ${windowDays} days · ${reports} · ${sourceText} · crawlers, headless browsers and Lighthouse runs are not counted.`}
          </p>
          <p className={`prose ${fd.method}`}>
            {t({
              en: "Uncaught errors, unhandled promise rejections and React error-boundary catches, each sent once per page load (at most 5). Before anything is kept, query strings, email addresses and anything token-shaped are removed, in the browser and again on the server. At most 1,000 reports are kept per day. No cookies, IP addresses or user agents are stored.",
              zh: "未捕获错误、未处理的 Promise 拒绝和 React 错误边界捕获的错误；同一错误每次页面加载只发送一次（最多 5 条）。保存前会去掉网址查询参数、邮箱地址和任何像令牌的字符串，浏览器和服务器各做一次。每天最多保存 1,000 条。不存 Cookie、IP 地址或浏览器标识。",
            })}
          </p>
        </div>

        <figure className={styles.chart}>
          <svg
            className={styles.bars}
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={t({ en: `Client errors per day, last ${windowDays} days`, zh: `最近 ${windowDays} 天每日前端错误数` })}
          >
            <line className={styles.base} x1={0} x2={CHART_W} y1={CHART_H} y2={CHART_H} />
            {bars.map((b) =>
              b.count > 0 ? (
                <rect key={`bar-${b.day}`} className={styles.bar} x={b.x} y={b.y} width={b.width} height={b.height} />
              ) : null,
            )}
            {bars.map((b) => (
              <rect key={`hit-${b.day}`} className={styles.hit} x={b.x} y={0} width={b.width} height={CHART_H}>
                <title>{`${b.day}: ${b.count}`}</title>
              </rect>
            ))}
          </svg>
          <figcaption className={fd.legend}>
            {series[0]?.day} – {endDay}
            {busiest && busiest.count > 0
              ? t({
                  en: ` · busiest day ${busiest.day} (${busiest.count})`,
                  zh: ` · 最多的一天 ${busiest.day}（${busiest.count}）`,
                })
              : ""}
          </figcaption>
        </figure>

        <div
          className={fd.tableWrap}
          role="region"
          aria-label={t({ en: "Most frequent client errors", zh: "最常见的前端错误" })}
          tabIndex={0}
        >
          <table className={`${fd.table} ${styles.table}`}>
            <thead>
              <tr>
                <th scope="col">{t({ en: "Error", zh: "错误" })}</th>
                <th scope="col">{t({ en: "Kind", zh: "类型" })}</th>
                <th scope="col">{t({ en: "Route group", zh: "页面组" })}</th>
                <th scope="col">{t({ en: "Count", zh: "次数" })}</th>
                <th scope="col">{t({ en: "Last seen", zh: "最近出现" })}</th>
              </tr>
            </thead>
            <tbody>
              {summary.top.map((row) => (
                <tr key={row.fingerprint}>
                  <th scope="row" className={styles.message}>
                    <code>{row.message}</code>
                    {row.frame ? <span className={fd.path}>{row.frame}</span> : null}
                  </th>
                  <td>{t(KIND_TEXT[row.kind])}</td>
                  <td>{t(ROUTE_GROUP_LABELS[row.routeGroup] ?? ROUTE_GROUP_LABELS.other)}</td>
                  <td className={styles.num}>{row.count}</td>
                  <td>{row.lastSeen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
