"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { ErrorSummary } from "@/lib/error-dashboard";

// v7.1 block 7: the report's code loads only when /api/errors has errors to
// show, so the /lab route chunk stays inside its budget.
const LabErrorsReport = dynamic(() => import("./LabErrorsReport").then((m) => m.LabErrorsReport), {
  ssr: false,
});

export function LabErrorsPanel({ locale }: { locale: "en" | "zh" }) {
  const [summary, setSummary] = useState<ErrorSummary | null>(null);
  const isZh = locale === "zh";

  useEffect(() => {
    let alive = true;
    fetch("/api/errors")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; summary?: ErrorSummary } | null) => {
        if (alive && data?.ok && data.summary) setSummary(data.summary);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (!summary) return null;
  if (summary.total > 0) return <LabErrorsReport locale={locale} summary={summary} />;
  // Only the shared store can vouch for "none": an empty in-memory store may
  // just mean this server restarted.
  if (summary.source !== "kv") return null;
  return (
    <section className="container section" aria-label={isZh ? "前端错误" : "Client errors"}>
      <div className="v4-studio-plate">
        <div className="label">06 · {isZh ? "前端错误" : "Client errors"}</div>
        <p className="prose" style={{ marginTop: 8 }}>
          {isZh
            ? `最近 ${summary.windowDays} 天没有记录到前端错误。`
            : `No client errors recorded in the last ${summary.windowDays} days.`}
        </p>
      </div>
    </section>
  );
}
