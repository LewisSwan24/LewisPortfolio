"use client";

import { formatMetricValue, MIN_RATED_SAMPLES, ROUTE_GROUP_ORDER, type DashboardMetric } from "@/lib/vitals-dashboard";
import { LCP_PHASES, type AttributionSummary, type LcpPhase, type TargetRow } from "@/lib/vitals-attribution";
import styles from "./lab-field-data.module.css";
import { ROUTE_GROUP_LABELS } from "./route-group-labels";

// v7.1 block 6: why a metric is what it is, from web-vitals attribution.
// Follows the dashboard's metric switch. Everything shown was scrubbed in the
// browser and again on the server; selectors name tags, ids and classes only.

type T = (text: { en: string; zh: string }) => string;

const HEADING: Record<DashboardMetric, { en: string; zh: string }> = {
  LCP: { en: "Why LCP is slow", zh: "LCP 慢在哪里" },
  INP: { en: "Why INP is slow", zh: "INP 慢在哪里" },
  CLS: { en: "Why CLS is high", zh: "CLS 高在哪里" },
  TTFB: { en: "Why TTFB is slow", zh: "TTFB 慢在哪里" },
};

const PHASE_TEXT: Record<LcpPhase, { en: string; zh: string }> = {
  ttfb: { en: "Server response (TTFB)", zh: "服务器响应 (TTFB)" },
  resourceLoadDelay: { en: "Resource load delay", zh: "资源加载延迟" },
  resourceLoadDuration: { en: "Resource load time", zh: "资源加载耗时" },
  elementRenderDelay: { en: "Render delay", zh: "渲染延迟" },
};

const FEW = { en: "Few samples", zh: "样本不足" };

function groupLabel(t: T, group: string) {
  return t(ROUTE_GROUP_LABELS[group] ?? ROUTE_GROUP_LABELS.other);
}

function Count({ t, count }: { t: T; count: number }) {
  return (
    <span className={styles.count}>
      n = {count}
      {count < MIN_RATED_SAMPLES ? ` · ${t(FEW)}` : ""}
    </span>
  );
}

function Table({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <div className={styles.tableWrap} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.table}>
        <caption className={styles.caption}>{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function TargetTable({ t, metric, rows, caption }: { t: T; metric: DashboardMetric; rows: TargetRow[]; caption: string }) {
  const inp = metric === "INP";
  return (
    <Table caption={caption}>
      <thead>
        <tr>
          <th scope="col">{inp ? t({ en: "Target", zh: "交互目标" }) : t({ en: "Element", zh: "元素" })}</th>
          <th scope="col">{t({ en: "Route group", zh: "页面组" })}</th>
          <th scope="col">{metric} (p75)</th>
          {inp ? (
            <>
              <th scope="col">{t({ en: "Input delay", zh: "输入延迟" })}</th>
              <th scope="col">{t({ en: "Processing", zh: "处理" })}</th>
              <th scope="col">{t({ en: "Presentation", zh: "呈现" })}</th>
            </>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.routeGroup}|${row.target}`}>
            <th scope="row" className={styles.selector}>
              <code>{row.target}</code>
            </th>
            <td>{groupLabel(t, row.routeGroup)}</td>
            <td>
              <span className={styles.value}>{formatMetricValue(metric, row.p75)}</span>
              <Count t={t} count={row.count} />
            </td>
            {inp ? (
              <>
                <td>{formatMetricValue("INP", row.inputDelay ?? null)}</td>
                <td>{formatMetricValue("INP", row.processingDuration ?? null)}</td>
                <td>{formatMetricValue("INP", row.presentationDelay ?? null)}</td>
              </>
            ) : null}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function LcpPhases({ t, phases }: { t: T; phases: AttributionSummary["lcpPhases"] }) {
  const groups = ROUTE_GROUP_ORDER.filter((g) => phases[g]);
  return (
    <Table caption={t({ en: "LCP phases (p75) by route group", zh: "LCP 各阶段 p75（按页面组）" })}>
      <thead>
        <tr>
          <th scope="col">{t({ en: "Route group", zh: "页面组" })}</th>
          {LCP_PHASES.map((p) => (
            <th scope="col" key={p}>
              {t(PHASE_TEXT[p])}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {groups.map((g) => {
          const row = phases[g];
          const largest = LCP_PHASES.reduce((best, p) => ((row[p] ?? -1) > (row[best] ?? -1) ? p : best), LCP_PHASES[0]);
          return (
            <tr key={g}>
              <th scope="row">
                {groupLabel(t, g)}
                <Count t={t} count={row.count} />
              </th>
              {LCP_PHASES.map((p) => (
                <td key={p} data-largest={p === largest ? "true" : undefined}>
                  <span className={styles.value}>{formatMetricValue("LCP", row[p])}</span>
                  {p === largest ? <span className={styles.count}>◆ {t({ en: "largest", zh: "最大" })}</span> : null}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

export function LabAttribution({
  locale,
  metric,
  attribution,
}: {
  locale: "en" | "zh";
  metric: DashboardMetric;
  attribution?: AttributionSummary;
}) {
  const t: T = (text) => (locale === "zh" ? text.zh : text.en);
  const headingId = `lab-why-${metric.toLowerCase()}`;
  const empty = (
    <p className={styles.legend}>
      {t({ en: `No attribution recorded yet for ${metric}.`, zh: `还没有记录到 ${metric} 的归因数据。` })}
    </p>
  );

  let body: React.ReactNode = empty;
  if (metric === "TTFB") {
    body = (
      <p className={styles.legend}>
        {t({
          en: "TTFB is the server response itself, so there is no element to attribute. Its share of LCP is the first column of the LCP phases.",
          zh: "TTFB 本身就是服务器响应，没有可归因的元素；它在 LCP 中的占比见 LCP 各阶段的第一列。",
        })}
      </p>
    );
  } else if (attribution && metric === "LCP" && (Object.keys(attribution.lcpPhases).length || attribution.targets.LCP.length)) {
    body = (
      <>
        {Object.keys(attribution.lcpPhases).length ? <LcpPhases t={t} phases={attribution.lcpPhases} /> : null}
        {attribution.targets.LCP.length ? (
          <TargetTable t={t} metric="LCP" rows={attribution.targets.LCP} caption={t({ en: "Slowest LCP elements", zh: "最慢的 LCP 元素" })} />
        ) : null}
      </>
    );
  } else if (attribution && metric === "INP" && (attribution.targets.INP.length || attribution.scripts.length)) {
    body = (
      <>
        {attribution.targets.INP.length ? (
          <TargetTable t={t} metric="INP" rows={attribution.targets.INP} caption={t({ en: "Slowest interactions", zh: "最慢的交互" })} />
        ) : null}
        {attribution.scripts.length ? (
          <Table caption={t({ en: "Longest scripts during slow interactions", zh: "慢交互期间最长的脚本" })}>
            <thead>
              <tr>
                <th scope="col">{t({ en: "Invoker", zh: "调用者" })}</th>
                <th scope="col">{t({ en: "Source", zh: "来源" })}</th>
                <th scope="col">{t({ en: "Duration (p75)", zh: "耗时 (p75)" })}</th>
              </tr>
            </thead>
            <tbody>
              {attribution.scripts.map((s) => (
                <tr key={`${s.invoker}|${s.source}`}>
                  <th scope="row" className={styles.selector}>
                    <code>{s.invoker}</code>
                  </th>
                  <td className={styles.selector}>
                    <code>{s.source}</code>
                  </td>
                  <td>
                    <span className={styles.value}>{formatMetricValue("INP", s.p75)}</span>
                    <Count t={t} count={s.count} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : null}
      </>
    );
  } else if (attribution && metric === "CLS" && attribution.targets.CLS.length) {
    body = (
      <TargetTable t={t} metric="CLS" rows={attribution.targets.CLS} caption={t({ en: "Elements that shift most", zh: "位移最大的元素" })} />
    );
  }

  return (
    <div className={styles.why} role="region" aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.trendTitle}>
        {t(HEADING[metric])}
      </h3>
      <p className={styles.legend}>
        {t({
          en: "From the browser's own attribution. Each phase is its own p75, so they need not add up to the metric's p75. Selectors name tags, ids and classes only.",
          zh: "来自浏览器自身的归因数据。每个阶段各取 p75，相加不一定等于该指标的 p75。选择器只含标签、id 和 class。",
        })}
      </p>
      {body}
    </div>
  );
}
