// v7.1 block 6: the reason behind an LCP, INP or CLS value, as one beacon
// carries it and as the /lab dashboard reads it back. Client-safe: no zod.
import type { RouteGroup } from "./route-group";

export interface LcpAttribution {
  target?: string;
  ttfb: number;
  resourceLoadDelay: number;
  resourceLoadDuration: number;
  elementRenderDelay: number;
}

export interface InpScript {
  invoker: string;
  source: string;
  duration: number;
}

export interface InpAttribution {
  target?: string;
  type: "pointer" | "keyboard";
  inputDelay: number;
  processingDuration: number;
  presentationDelay: number;
  script?: InpScript;
}

export interface ClsAttribution {
  target?: string;
  shift: number;
}

export type VitalAttribution = LcpAttribution | InpAttribution | ClsAttribution;

export const LCP_PHASES = ["ttfb", "resourceLoadDelay", "resourceLoadDuration", "elementRenderDelay"] as const;
export type LcpPhase = (typeof LCP_PHASES)[number];

export interface TargetRow {
  target: string;
  routeGroup: RouteGroup | string;
  p75: number | null;
  count: number;
  /** INP only: the p75 of each phase for this target. */
  inputDelay?: number | null;
  processingDuration?: number | null;
  presentationDelay?: number | null;
}

export interface AttributionSummary {
  lcpPhases: Record<string, Record<LcpPhase, number | null> & { count: number }>;
  targets: { LCP: TargetRow[]; INP: TargetRow[]; CLS: TargetRow[] };
  scripts: Array<{ invoker: string; source: string; p75: number | null; count: number }>;
}
