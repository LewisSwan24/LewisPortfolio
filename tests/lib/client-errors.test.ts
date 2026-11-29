// v7.1 block 7: the browser half of client error reporting. Uncaught errors,
// unhandled rejections and React error-boundary catches become one beacon each
// to /api/errors, scrubbed, deduplicated and capped per page load.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildErrorReport,
  installErrorReporting,
  MAX_REPORTS_PER_PAGE,
  reportClientError,
  resetClientErrorsForTests,
} from "@/lib/client-errors";
import { routeGroupForPath } from "@/lib/route-group";

const STACK =
  "TypeError: boom\n    at onScroll (https://lewisdong.dev/_next/static/chunks/app.js?dpl=1:1:4567)";

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

let beacon: ReturnType<typeof vi.fn>;

async function sentPayloads(): Promise<Array<Record<string, unknown>>> {
  return Promise.all(
    beacon.mock.calls.map(async ([, blob]) => JSON.parse(await readBlob(blob as Blob)) as Record<string, unknown>),
  );
}

function setWebdriver(value: boolean) {
  Object.defineProperty(navigator, "webdriver", { configurable: true, get: () => value });
}

beforeEach(() => {
  resetClientErrorsForTests();
  beacon = vi.fn(() => true);
  Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
  setWebdriver(false);
  window.history.replaceState(null, "", "/zh/projects/walkie?ref=cv");
});

afterEach(() => {
  resetClientErrorsForTests();
  setWebdriver(false);
});

describe("routeGroupForPath", () => {
  it.each([
    ["/", "home"],
    ["/zh", "home"],
    ["/en", "home"],
    ["/projects", "projects"],
    ["/zh/projects/maze", "case"],
    ["/hire", "hire"],
    ["/lab", "lab"],
    ["/blog/x", "blog"],
    ["/brief/abc", "brief"],
    ["/about", "other"],
  ])("%s → %s", (path, group) => {
    expect(routeGroupForPath(path)).toBe(group);
  });
});

describe("buildErrorReport", () => {
  it("scrubs the message, keeps only the top frame and adds the route group", () => {
    expect(
      buildErrorReport(
        { kind: "error", message: "Failed for jane@example.com at https://x.dev/a?b=1", stack: STACK },
        "/zh/projects/walkie",
      ),
    ).toEqual({
      kind: "error",
      message: "Failed for [email] at https://x.dev/a",
      frame: "/_next/static/chunks/app.js:1:4567",
      routeGroup: "case",
    });
  });

  it("falls back to the event's file, line and column when there is no stack", () => {
    expect(
      buildErrorReport(
        { kind: "error", message: "x", source: "https://lewisdong.dev/_next/static/chunks/b.js?v=2", line: 3, column: 9 },
        "/",
      ),
    ).toMatchObject({ frame: "/_next/static/chunks/b.js:3:9", routeGroup: "home" });
  });

  it("ignores cross-origin 'Script error.' reports that carry nothing", () => {
    expect(buildErrorReport({ kind: "error", message: "Script error." }, "/")).toBeNull();
  });

  it("ignores errors thrown by browser extensions", () => {
    expect(
      buildErrorReport({ kind: "error", message: "x", source: "chrome-extension://abc/content.js", line: 1, column: 1 }, "/"),
    ).toBeNull();
    expect(
      buildErrorReport({ kind: "error", message: "x", stack: "Error: x\n    at f (moz-extension://abc/inject.js:1:2)" }, "/"),
    ).toBeNull();
  });

  it("ignores empty messages", () => {
    expect(buildErrorReport({ kind: "error", message: "   " }, "/")).toBeNull();
  });
});

describe("installErrorReporting", () => {
  it("sends one beacon to /api/errors for an uncaught error", async () => {
    const uninstall = installErrorReporting(window);
    const error = new TypeError("boom");
    error.stack = STACK;
    window.dispatchEvent(new ErrorEvent("error", { message: "TypeError: boom", error }));
    uninstall();

    expect(beacon).toHaveBeenCalledTimes(1);
    expect(beacon.mock.calls[0][0]).toBe("/api/errors");
    expect(await sentPayloads()).toEqual([
      { kind: "error", message: "TypeError: boom", frame: "/_next/static/chunks/app.js:1:4567", routeGroup: "case" },
    ]);
  });

  it("sends unhandled rejections, with Error reasons and plain values", async () => {
    const uninstall = installErrorReporting(window);
    const reason = new Error("network down");
    reason.stack = "Error: network down\n    at load (https://lewisdong.dev/_next/static/chunks/c.js:2:3)";
    const rejection = (value: unknown) => {
      const event = new Event("unhandledrejection") as Event & { reason?: unknown };
      event.reason = value;
      window.dispatchEvent(event);
    };
    rejection(reason);
    rejection("plain string reason");
    uninstall();

    expect(await sentPayloads()).toEqual([
      { kind: "unhandledrejection", message: "Error: network down", frame: "/_next/static/chunks/c.js:2:3", routeGroup: "case" },
      { kind: "unhandledrejection", message: "plain string reason", routeGroup: "case" },
    ]);
  });

  it("sends nothing when the browser is driven by automation", () => {
    setWebdriver(true);
    const uninstall = installErrorReporting(window);
    window.dispatchEvent(new ErrorEvent("error", { message: "x" }));
    uninstall();
    expect(beacon).not.toHaveBeenCalled();
  });

  it("sends the same error once per page load", () => {
    const uninstall = installErrorReporting(window);
    for (let i = 0; i < 3; i++) window.dispatchEvent(new ErrorEvent("error", { message: "same" }));
    uninstall();
    expect(beacon).toHaveBeenCalledTimes(1);
  });

  it(`sends at most ${MAX_REPORTS_PER_PAGE} reports per page load`, () => {
    const uninstall = installErrorReporting(window);
    for (let i = 0; i < MAX_REPORTS_PER_PAGE + 4; i++) {
      window.dispatchEvent(new ErrorEvent("error", { message: `distinct ${"abcdefghij"[i]}` }));
    }
    uninstall();
    expect(beacon).toHaveBeenCalledTimes(MAX_REPORTS_PER_PAGE);
  });

  it("stops listening after uninstall and does not install twice", () => {
    const first = installErrorReporting(window);
    const second = installErrorReporting(window);
    window.dispatchEvent(new ErrorEvent("error", { message: "one" }));
    expect(beacon).toHaveBeenCalledTimes(1);
    second();
    first();
    window.dispatchEvent(new ErrorEvent("error", { message: "two" }));
    expect(beacon).toHaveBeenCalledTimes(1);
  });

  it("falls back to fetch with keepalive when sendBeacon is missing or refuses", async () => {
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: vi.fn(() => false) });
    reportClientError("boundary", new Error("render failed"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/errors");
    expect(init.keepalive).toBe(true);
    expect(JSON.parse(String(init.body))).toMatchObject({ kind: "boundary", message: "Error: render failed" });
    vi.unstubAllGlobals();
  });
});

describe("reportClientError", () => {
  it("sends error-boundary catches with kind 'boundary'", async () => {
    const error = new Error("render failed");
    error.stack = "Error: render failed\n    at Card (https://lewisdong.dev/_next/static/chunks/d.js:4:5)";
    reportClientError("boundary", error);
    expect(await sentPayloads()).toEqual([
      { kind: "boundary", message: "Error: render failed", frame: "/_next/static/chunks/d.js:4:5", routeGroup: "case" },
    ]);
  });

  it("never throws, even when sending fails", () => {
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: () => {
        throw new Error("blocked");
      },
    });
    vi.stubGlobal("fetch", () => {
      throw new Error("blocked too");
    });
    expect(() => reportClientError("boundary", new Error("x"))).not.toThrow();
    vi.unstubAllGlobals();
  });
});
