import {
  onCLS,
  onFCP,
  onINP,
  onLCP,
  onTTFB,
  type CLSMetricWithAttribution,
  type INPMetricWithAttribution,
  type LCPMetricWithAttribution,
} from "web-vitals/attribution";

import { scrubInvoker, scrubScriptSource, scrubSelector } from "./error-scrub";
import { resolveRouteGroup } from "./route-group";
import { sendVitalBeacon } from "./vitals-beacon";
import type { InpAttribution, VitalAttribution } from "./vitals-attribution";

// Kept for existing importers; pages that only count interactions should import
// it from ./vitals-beacon so they do not pull in web-vitals.
export { trackInteraction } from "./vitals-beacon";

type AttributedMetric =
  | Pick<LCPMetricWithAttribution, "name" | "value" | "attribution">
  | Pick<INPMetricWithAttribution, "name" | "value" | "attribution">
  | Pick<CLSMetricWithAttribution, "name" | "value" | "attribution">
  | { name: "FCP" | "TTFB"; value: number; attribution?: unknown };

const ms = (n: unknown) => Math.max(0, Math.round(Number(n) || 0));

/**
 * v7.1 block 6: the reason behind an LCP, INP or CLS value, from
 * web-vitals/attribution. Selectors and script sources are scrubbed and capped;
 * a selector is built from tag, id and class names, never page text.
 */
export function attributionFor(metric: AttributedMetric): VitalAttribution | undefined {
  try {
    const target = (t: string | undefined) => {
      const scrubbed = scrubSelector(t);
      return scrubbed ? { target: scrubbed } : {};
    };
    if (metric.name === "LCP") {
      const a = (metric as LCPMetricWithAttribution).attribution;
      return {
        ...target(a.target),
        ttfb: ms(a.timeToFirstByte),
        resourceLoadDelay: ms(a.resourceLoadDelay),
        resourceLoadDuration: ms(a.resourceLoadDuration),
        elementRenderDelay: ms(a.elementRenderDelay),
      };
    }
    if (metric.name === "INP") {
      const a = (metric as INPMetricWithAttribution).attribution;
      const out: InpAttribution = {
        ...target(a.interactionTarget),
        type: a.interactionType === "keyboard" ? "keyboard" : "pointer",
        inputDelay: ms(a.inputDelay),
        processingDuration: ms(a.processingDuration),
        presentationDelay: ms(a.presentationDelay),
      };
      const longest = a.longestScript;
      if (longest?.entry) {
        out.script = {
          invoker: scrubInvoker(longest.entry.invoker) ?? "(unknown)",
          source: scrubScriptSource(longest.entry.sourceURL) ?? "(inline)",
          duration: ms(longest.intersectingDuration),
        };
      }
      return out;
    }
    if (metric.name === "CLS") {
      const a = (metric as CLSMetricWithAttribution).attribution;
      return { ...target(a.largestShiftTarget), shift: Number((Number(a.largestShiftValue) || 0).toFixed(4)) };
    }
  } catch {
    // Malformed attribution: the value is still sent without it.
  }
  return undefined;
}

/**
 * Report Web Vitals metrics using web-vitals v5+ to zero-PII /api/vitals endpoint.
 */
export function reportWebVitals() {
  try {
    const routeGroup = resolveRouteGroup();
    const send = (metric: "LCP" | "INP" | "CLS" | "FCP" | "TTFB", value: number, source: AttributedMetric) => {
      const attribution = attributionFor(source);
      sendVitalBeacon(attribution ? { metric, value, routeGroup, attribution } : { metric, value, routeGroup });
    };
    onCLS((metric) => send("CLS", Number(metric.value.toFixed(4)), metric));
    onINP((metric) => send("INP", Math.round(metric.value), metric));
    onFCP((metric) => send("FCP", Math.round(metric.value), metric));
    onLCP((metric) => send("LCP", Math.round(metric.value), metric));
    onTTFB((metric) => send("TTFB", Math.round(metric.value), metric));
  } catch {
    // Non-fatal
  }
}
