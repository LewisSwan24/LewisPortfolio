// The coarse page groups field data and error reports are counted under. A
// group, never a full URL, is what leaves the browser.
export const ROUTE_GROUPS = ["home", "projects", "case", "hire", "lab", "blog", "brief", "other"] as const;

export type RouteGroup = (typeof ROUTE_GROUPS)[number];

export function routeGroupForPath(pathname: string): RouteGroup {
  const raw = pathname.replace(/^\/(?:en|zh)(?=\/|$)/, "") || "/";
  if (raw === "/") return "home";
  if (raw === "/projects") return "projects";
  if (raw.startsWith("/projects/")) return "case";
  if (raw.startsWith("/hire")) return "hire";
  if (raw.startsWith("/lab")) return "lab";
  if (raw.startsWith("/blog")) return "blog";
  if (raw.startsWith("/brief")) return "brief";
  return "other";
}

export function resolveRouteGroup(): RouteGroup {
  if (typeof window === "undefined") return "other";
  return routeGroupForPath(window.location.pathname);
}
