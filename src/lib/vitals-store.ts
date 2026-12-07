import "@/lib/zod-jitless";
import { z } from "zod";
import { scrubInvoker, scrubScriptSource, scrubSelector } from "./error-scrub";
import {
  LCP_PHASES,
  type AttributionSummary,
  type InpAttribution,
  type TargetRow,
  type VitalAttribution,
} from "./vitals-attribution";
import { MIN_RATED_SAMPLES } from "./vitals-dashboard";

// v7.1 block 6: the optional reason behind an LCP, INP or CLS value.
const Ms = z.number().min(0).max(60000);
const Selector = z.string().trim().min(1).max(100);
const LcpAttributionSchema = z
  .object({
    target: Selector.optional(),
    ttfb: Ms,
    resourceLoadDelay: Ms,
    resourceLoadDuration: Ms,
    elementRenderDelay: Ms,
  })
  .strict();
const InpAttributionSchema = z
  .object({
    target: Selector.optional(),
    type: z.enum(["pointer", "keyboard"]),
    inputDelay: Ms,
    processingDuration: Ms,
    presentationDelay: Ms,
    script: z.object({ invoker: Selector, source: Selector, duration: Ms }).strict().optional(),
  })
  .strict();
const ClsAttributionSchema = z.object({ target: Selector.optional(), shift: z.number().min(0).max(10) }).strict();
const ATTRIBUTION_BY_METRIC: Record<string, z.ZodTypeAny> = {
  LCP: LcpAttributionSchema,
  INP: InpAttributionSchema,
  CLS: ClsAttributionSchema,
};

export const VitalsBeaconSchema = z
  .object({
    metric: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB", "INTERACTION"]),
    value: z.number().min(0).max(60000),
    routeGroup: z.enum(["home", "projects", "case", "hire", "lab", "blog", "brief", "other"]),
    interactionTarget: z
      .enum(["specimen", "simulator", "rationale-ai", "comparator", "brief-print"])
      .optional(),
    attribution: z.union([LcpAttributionSchema, InpAttributionSchema, ClsAttributionSchema]).optional(),
  })
  .strict()
  .superRefine((beacon, ctx) => {
    if (beacon.attribution === undefined) return;
    const schema = ATTRIBUTION_BY_METRIC[beacon.metric];
    if (!schema || !schema.safeParse(beacon.attribution).success) {
      ctx.addIssue({ code: "custom", path: ["attribution"], message: "Attribution does not match the metric." });
    }
  });

export type VitalsBeacon = z.infer<typeof VitalsBeaconSchema>;

// In-memory store: used when Upstash is not configured (local dev, e2e) and
// as the fallback when it cannot be reached. It holds one instance's recent
// beacons only; src/lib/server/vitals-kv.ts is the shared, persistent store.
const MAX_SAMPLES = 300;
const WINDOW_DAYS = 30;
const recentSamples: Array<VitalsBeacon & { day: string }> = [];

export function resetTelemetryForTests(): void {
  recentSamples.length = 0;
}

export function recordTelemetrySample(entry: VitalsBeacon, now: Date = new Date()): void {
  recentSamples.push({ ...entry, day: now.toISOString().slice(0, 10) });
  if (recentSamples.length > MAX_SAMPLES) {
    recentSamples.shift();
  }
}

export interface AttributionRecord {
  day: string;
  metric: string;
  routeGroup: string;
  value: number;
  attribution: VitalAttribution;
}

export interface VitalsSnapshot {
  samples: { day: string; metric: string; routeGroup: string; value: number }[];
  interactions: { day: string; routeGroup: string; target: string; count: number }[];
  /** v7.1 block 6: values that arrived with their attribution. */
  attributions?: AttributionRecord[];
}

/** Server-side second pass over a beacon's attribution: selectors and sources scrubbed again. */
export function scrubAttribution(attribution: VitalAttribution): VitalAttribution {
  const out = { ...attribution } as VitalAttribution & { target?: string; script?: InpAttribution["script"] };
  const target = scrubSelector(out.target);
  if (target) out.target = target;
  else delete out.target;
  if (out.script) {
    // Anyone can POST here and the result is public, so a script that is not
    // in the shape the browser reports is dropped rather than shown.
    const { invoker: rawInvoker, source: rawSource } = out.script;
    const invoker = rawInvoker === "(unknown)" ? rawInvoker : scrubInvoker(rawInvoker);
    const source =
      rawSource === "(inline)"
        ? rawSource
        : (scrubScriptSource(rawSource) ?? scrubScriptSource(`https://${rawSource.replace(/^\/+/, "")}`));
    if (invoker && source) out.script = { ...out.script, invoker, source };
    else delete out.script;
  }
  return out;
}

function getMemorySnapshot(): VitalsSnapshot {
  const snapshot: VitalsSnapshot = { samples: [], interactions: [], attributions: [] };
  const counts = new Map<string, VitalsSnapshot["interactions"][number]>();
  for (const s of recentSamples) {
    if (s.metric !== "INTERACTION") {
      snapshot.samples.push({ day: s.day, metric: s.metric, routeGroup: s.routeGroup, value: s.value });
      if (s.attribution) {
        snapshot.attributions?.push({
          day: s.day,
          metric: s.metric,
          routeGroup: s.routeGroup,
          value: s.value,
          attribution: s.attribution,
        });
      }
      continue;
    }
    const target = s.interactionTarget ?? "none";
    const key = `${s.day}|${s.routeGroup}|${target}`;
    const row = counts.get(key) ?? { day: s.day, routeGroup: s.routeGroup, target, count: 0 };
    row.count++;
    counts.set(key, row);
  }
  snapshot.interactions = [...counts.values()];
  return snapshot;
}

function p75(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.75));
  return sorted[idx] ?? null;
}

const SUMMARY_METRICS = ["LCP", "INP", "CLS", "FCP", "TTFB"] as const;
type SummaryMetric = (typeof SUMMARY_METRICS)[number];
type Cell = { p75: number | null; count: number };

export interface VitalsSummary {
  source: "kv" | "memory";
  windowDays: number;
  sampleCount: number;
  metricsP75: Record<SummaryMetric, number | null>;
  /** v7.0 block 4 (P3) shape, kept for existing readers. */
  p75ByRouteGroup: Record<string, { LCP: number | null; INP: number | null }>;
  byRouteGroup: Record<string, Partial<Record<SummaryMetric, Cell>>>;
  daily: Array<{ day: string; routeGroup: string; metric: string; p75: number | null; count: number }>;
  totalsByRouteGroup: Record<string, number>;
  interactionsByTarget: Record<string, number>;
  /** v7.1 block 6: LCP phases per route group, the slowest targets, the longest scripts. */
  attribution: AttributionSummary;
}

const TOP_TARGETS = 5;
const INP_PHASES = ["inputDelay", "processingDuration", "presentationDelay"] as const;

/** Rated rows (enough samples) first, then the slowest, then the most common. */
function rankRows<T extends { p75: number | null; count: number }>(rows: T[], key: (row: T) => string): T[] {
  return rows
    .sort((a, b) => {
      const ra = a.count >= MIN_RATED_SAMPLES ? 0 : 1;
      const rb = b.count >= MIN_RATED_SAMPLES ? 0 : 1;
      return ra - rb || (b.p75 ?? 0) - (a.p75 ?? 0) || b.count - a.count || key(a).localeCompare(key(b));
    })
    .slice(0, TOP_TARGETS);
}

export function summarizeAttribution(records: AttributionRecord[]): AttributionSummary {
  const phaseLists = new Map<string, Record<string, number[]>>();
  const targetLists = new Map<
    string,
    { metric: string; routeGroup: string; target: string; values: number[]; phases: Record<string, number[]> }
  >();
  const scriptLists = new Map<string, { invoker: string; source: string; values: number[] }>();

  for (const r of records) {
    const a = r.attribution as unknown as Record<string, unknown> & { target?: string; script?: InpAttribution["script"] };
    if (r.metric === "LCP") {
      const lists = phaseLists.get(r.routeGroup) ?? Object.fromEntries(LCP_PHASES.map((p) => [p, [] as number[]]));
      for (const p of LCP_PHASES) lists[p].push(Number(a[p]));
      phaseLists.set(r.routeGroup, lists);
    }
    if (a.target && (r.metric === "LCP" || r.metric === "INP" || r.metric === "CLS")) {
      const key = `${r.metric}|${r.routeGroup}|${a.target}`;
      const row = targetLists.get(key) ?? {
        metric: r.metric,
        routeGroup: r.routeGroup,
        target: a.target,
        values: [],
        phases: Object.fromEntries(INP_PHASES.map((p) => [p, [] as number[]])),
      };
      row.values.push(r.value);
      if (r.metric === "INP") for (const p of INP_PHASES) row.phases[p].push(Number(a[p]));
      targetLists.set(key, row);
    }
    if (r.metric === "INP" && a.script) {
      const key = `${a.script.invoker}|${a.script.source}`;
      const row = scriptLists.get(key) ?? { invoker: a.script.invoker, source: a.script.source, values: [] };
      row.values.push(a.script.duration);
      scriptLists.set(key, row);
    }
  }

  const lcpPhases: AttributionSummary["lcpPhases"] = {};
  for (const [group, lists] of phaseLists) {
    const cells = Object.fromEntries(LCP_PHASES.map((p) => [p, p75(lists[p])])) as Record<
      (typeof LCP_PHASES)[number],
      number | null
    >;
    lcpPhases[group] = { ...cells, count: lists.ttfb.length };
  }

  const targets: AttributionSummary["targets"] = { LCP: [], INP: [], CLS: [] };
  for (const row of targetLists.values()) {
    const out: TargetRow = { target: row.target, routeGroup: row.routeGroup, p75: p75(row.values), count: row.values.length };
    if (row.metric === "INP") for (const p of INP_PHASES) out[p] = p75(row.phases[p]);
    targets[row.metric as keyof AttributionSummary["targets"]].push(out);
  }
  for (const m of ["LCP", "INP", "CLS"] as const) targets[m] = rankRows(targets[m], (r) => `${r.routeGroup}|${r.target}`);

  const scripts = rankRows(
    [...scriptLists.values()].map((x) => ({ invoker: x.invoker, source: x.source, p75: p75(x.values), count: x.values.length })),
    (x) => `${x.invoker}|${x.source}`,
  );

  return { lcpPhases, targets, scripts };
}

/** p75 and sample counts per route group and metric, overall and per day. */
export function summarizeVitals(snapshot: VitalsSnapshot, source: "kv" | "memory"): VitalsSummary {
  const groups = new Map<string, number[]>();
  const push = (key: string, value: number) => {
    const list = groups.get(key) ?? [];
    list.push(value);
    groups.set(key, list);
  };
  const totalsByRouteGroup: Record<string, number> = {};
  for (const s of snapshot.samples) {
    push(`m|${s.metric}`, s.value);
    push(`g|${s.routeGroup}|${s.metric}`, s.value);
    push(`d|${s.day}|${s.routeGroup}|${s.metric}`, s.value);
    totalsByRouteGroup[s.routeGroup] = (totalsByRouteGroup[s.routeGroup] ?? 0) + 1;
  }
  const interactionsByTarget: Record<string, number> = {};
  let interactionCount = 0;
  for (const i of snapshot.interactions) {
    interactionCount += i.count;
    totalsByRouteGroup[i.routeGroup] = (totalsByRouteGroup[i.routeGroup] ?? 0) + i.count;
    if (i.target !== "none") interactionsByTarget[i.target] = (interactionsByTarget[i.target] ?? 0) + i.count;
  }

  const metricsP75 = Object.fromEntries(
    SUMMARY_METRICS.map((m) => [m, p75(groups.get(`m|${m}`) ?? [])]),
  ) as Record<SummaryMetric, number | null>;

  const byRouteGroup: VitalsSummary["byRouteGroup"] = {};
  const p75ByRouteGroup: VitalsSummary["p75ByRouteGroup"] = {};
  const daily: VitalsSummary["daily"] = [];
  for (const [key, values] of groups) {
    const parts = key.split("|");
    if (parts[0] === "g") {
      const [, group, metric] = parts;
      (byRouteGroup[group] ??= {})[metric as SummaryMetric] = { p75: p75(values), count: values.length };
    } else if (parts[0] === "d") {
      const [, day, routeGroup, metric] = parts;
      daily.push({ day, routeGroup, metric, p75: p75(values), count: values.length });
    }
  }
  for (const [group, cells] of Object.entries(byRouteGroup)) {
    p75ByRouteGroup[group] = { LCP: cells.LCP?.p75 ?? null, INP: cells.INP?.p75 ?? null };
  }
  daily.sort((a, b) =>
    a.day !== b.day ? a.day.localeCompare(b.day) : a.routeGroup !== b.routeGroup ? a.routeGroup.localeCompare(b.routeGroup) : a.metric.localeCompare(b.metric),
  );

  return {
    source,
    windowDays: WINDOW_DAYS,
    sampleCount: snapshot.samples.length + interactionCount,
    metricsP75,
    p75ByRouteGroup,
    byRouteGroup,
    daily,
    totalsByRouteGroup,
    interactionsByTarget,
    attribution: summarizeAttribution(snapshot.attributions ?? []),
  };
}

export function getTelemetrySummary(): VitalsSummary {
  return summarizeVitals(getMemorySnapshot(), "memory");
}
