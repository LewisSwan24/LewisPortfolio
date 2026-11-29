// v7.1 block 7: the browser half of client error reporting. Uncaught errors,
// unhandled promise rejections and React error-boundary catches each become
// one small beacon to /api/errors. What leaves the browser is a scrubbed
// message, the top stack frame as `path:line:column` and a route group: no
// URL, no query string, no user agent beyond the request's own header.
import { errorFingerprint, isExtensionSource, scrubFrame, scrubMessage, topFrameUrl } from "./error-scrub";
import { routeGroupForPath, type RouteGroup } from "./route-group";

export type ClientErrorKind = "error" | "unhandledrejection" | "boundary";

export interface ClientErrorReport {
  kind: ClientErrorKind;
  message: string;
  frame?: string;
  routeGroup: RouteGroup;
}

export interface RawClientError {
  kind: ClientErrorKind;
  message: string;
  stack?: string;
  source?: string;
  line?: number;
  column?: number;
}

/** A page that throws in a loop should not send a stream of beacons. */
export const MAX_REPORTS_PER_PAGE = 5;
const ENDPOINT = "/api/errors";

/** `Name: message` for Error-like values, the value itself otherwise. */
function describe(value: unknown): string {
  if (value instanceof Error || (value && typeof value === "object" && "message" in value)) {
    const err = value as { name?: unknown; message?: unknown };
    const name = typeof err.name === "string" && err.name ? err.name : "Error";
    return `${name}: ${String(err.message ?? "")}`;
  }
  return typeof value === "string" ? value : String(value);
}

function stackOf(value: unknown): string | undefined {
  const stack = (value as { stack?: unknown } | null)?.stack;
  return typeof stack === "string" ? stack : undefined;
}

export function buildErrorReport(raw: RawClientError, pathname: string): ClientErrorReport | null {
  const rawFrame =
    topFrameUrl(raw.stack) ?? (raw.source ? `${raw.source}:${raw.line ?? 0}:${raw.column ?? 0}` : undefined);
  if (isExtensionSource(rawFrame) || isExtensionSource(raw.source)) return null;
  const message = scrubMessage(raw.message);
  if (!message) return null;
  const frame = scrubFrame(rawFrame);
  // Cross-origin scripts report only "Script error." with no file: nothing to act on.
  if (!frame && /^script error\.?$/i.test(message)) return null;
  const routeGroup = routeGroupForPath(pathname);
  return frame ? { kind: raw.kind, message, frame, routeGroup } : { kind: raw.kind, message, routeGroup };
}

const state = {
  sent: new Set<string>(),
  count: 0,
  installs: 0,
  target: null as Window | null,
};

function deliver(report: ClientErrorReport): void {
  const body = JSON.stringify(report);
  try {
    if (typeof navigator.sendBeacon === "function") {
      if (navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }))) return;
    }
  } catch {
    // fall through to fetch
  }
  try {
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // reporting must never become a second error
  }
}

function submit(raw: RawClientError): void {
  try {
    if (typeof window === "undefined" || typeof navigator === "undefined") return;
    // Playwright, Lighthouse and other automation set navigator.webdriver.
    if (navigator.webdriver) return;
    const report = buildErrorReport(raw, window.location.pathname);
    if (!report) return;
    const key = errorFingerprint(report.kind, report.message, report.frame);
    if (state.sent.has(key) || state.count >= MAX_REPORTS_PER_PAGE) return;
    state.sent.add(key);
    state.count += 1;
    deliver(report);
  } catch {
    // reporting must never become a second error
  }
}

/** Used by the error boundary, which catches render errors before window sees them. */
export function reportClientError(kind: ClientErrorKind, error: unknown): void {
  submit({ kind, message: describe(error), stack: stackOf(error) });
}

function onError(event: ErrorEvent): void {
  submit({
    kind: "error",
    message: event.error != null ? describe(event.error) : event.message,
    stack: stackOf(event.error),
    source: event.filename || undefined,
    line: event.lineno || undefined,
    column: event.colno || undefined,
  });
}

function onRejection(event: Event): void {
  const reason = (event as PromiseRejectionEvent).reason;
  submit({ kind: "unhandledrejection", message: describe(reason), stack: stackOf(reason) });
}

function detach(): void {
  state.target?.removeEventListener("error", onError);
  state.target?.removeEventListener("unhandledrejection", onRejection);
  state.target = null;
  state.installs = 0;
}

/** Listens once per window however often it is called; each returned function releases one call. */
export function installErrorReporting(target: Window = window): () => void {
  if (state.target !== target) {
    detach();
    target.addEventListener("error", onError);
    target.addEventListener("unhandledrejection", onRejection);
    state.target = target;
  }
  state.installs += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    state.installs -= 1;
    if (state.installs <= 0) detach();
  };
}

export function resetClientErrorsForTests(): void {
  detach();
  state.sent.clear();
  state.count = 0;
}
