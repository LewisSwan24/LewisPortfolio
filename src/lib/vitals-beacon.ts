// The beacon sender behind /api/vitals, without web-vitals itself: pages that
// only count interactions (/ai, brief print) import this and stay small, while
// src/lib/web-vitals.ts (lazy-loaded) adds the metrics and their attribution.
import { resolveRouteGroup, type RouteGroup } from "./route-group";
import type { VitalAttribution } from "./vitals-attribution";

export function sendVitalBeacon(payload: {
  metric: "LCP" | "INP" | "CLS" | "FCP" | "TTFB" | "INTERACTION";
  value: number;
  routeGroup: RouteGroup;
  interactionTarget?: "specimen" | "simulator" | "rationale-ai" | "comparator" | "brief-print";
  attribution?: VitalAttribution;
}) {
  if (typeof navigator === "undefined" || typeof window === "undefined") return;
  // v7.1 block 2: browsers driven by automation (Playwright, Lighthouse,
  // WebDriver) set navigator.webdriver; their numbers are not field data.
  if (navigator.webdriver) return;
  const json = JSON.stringify(payload);
  try {
    if (typeof navigator.sendBeacon === "function") {
      const blob = new Blob([json], { type: "application/json" });
      navigator.sendBeacon("/api/vitals", blob);
      return;
    }
    void fetch("/api/vitals", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: json,
      keepalive: true,
    });
  } catch {
    // Telemetry is best-effort and must never throw UI errors
  }
}

export function trackInteraction(
  interactionTarget: "specimen" | "simulator" | "rationale-ai" | "comparator" | "brief-print"
) {
  sendVitalBeacon({
    metric: "INTERACTION",
    value: 1,
    routeGroup: resolveRouteGroup(),
    interactionTarget,
  });
}
