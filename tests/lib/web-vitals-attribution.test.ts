// v7.1 block 6: each LCP, INP and CLS beacon carries the reason behind the
// number (web-vitals/attribution): the element, the phases, the longest
// script. Selectors and script sources are scrubbed and capped first.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Callback = (metric: Record<string, unknown>) => void;
const callbacks = vi.hoisted(() => ({}) as Record<string, (m: Record<string, unknown>) => void>);

vi.mock("web-vitals/attribution", () => ({
  onCLS: (cb: Callback) => (callbacks.CLS = cb),
  onINP: (cb: Callback) => (callbacks.INP = cb),
  onFCP: (cb: Callback) => (callbacks.FCP = cb),
  onLCP: (cb: Callback) => (callbacks.LCP = cb),
  onTTFB: (cb: Callback) => (callbacks.TTFB = cb),
}));

import { attributionFor, reportWebVitals } from "@/lib/web-vitals";
import { scrubInvoker, scrubScriptSource, scrubSelector, MAX_SELECTOR_LENGTH } from "@/lib/error-scrub";

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

let beacon: ReturnType<typeof vi.fn>;

async function payloads() {
  return Promise.all(beacon.mock.calls.map(async ([, blob]) => JSON.parse(await readBlob(blob as Blob))));
}

const LCP = {
  name: "LCP",
  value: 3456.7,
  attribution: {
    target: "main>section.hero>img.cover",
    url: "https://lewisdong.dev/_next/image?url=%2Fcover.webp&w=1200",
    timeToFirstByte: 412.4,
    resourceLoadDelay: 120.2,
    resourceLoadDuration: 1900.6,
    elementRenderDelay: 1023.5,
  },
};

const INP = {
  name: "INP",
  value: 288,
  attribution: {
    interactionTarget: "button#walkie-play.v4-btn",
    interactionType: "pointer",
    inputDelay: 12.4,
    processingDuration: 210.6,
    presentationDelay: 65,
    longestScript: {
      entry: {
        invoker: "BUTTON#walkie-play.onclick",
        sourceURL: "https://lewisdong.dev/_next/static/chunks/app/page-1a2b.js?dpl=dpl_9",
      },
      intersectingDuration: 180.2,
    },
  },
};

const CLS = {
  name: "CLS",
  value: 0.18234,
  attribution: { largestShiftTarget: "div.case-rail>figure", largestShiftValue: 0.1412 },
};

beforeEach(() => {
  beacon = vi.fn(() => true);
  Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
  Object.defineProperty(navigator, "webdriver", { configurable: true, get: () => false });
  window.history.replaceState(null, "", "/projects/walkie");
});

afterEach(() => {
  for (const key of Object.keys(callbacks)) delete callbacks[key];
});

describe("scrubSelector and scrubScriptSource", () => {
  it("keeps a selector, drops anything email- or token-shaped and caps its length", () => {
    expect(scrubSelector("main>section.hero>img.cover")).toBe("main>section.hero>img.cover");
    expect(scrubSelector("#walkie-play")).toBe("#walkie-play");
    expect(scrubSelector("div.md:flex>span.text-[13px]")).toBe("div.md:flex>span.text-[13px]");
    expect(scrubSelector("button#walkie-play.v4-btn")).toBe("button#walkie-play.v4-btn");
    expect(scrubSelector("div.9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b")).toBe("div.[token]");
    // An email-shaped class swallows the whole part, so the selector is dropped.
    expect(scrubSelector("div.jane@example.com")).toBeUndefined();
    const long = `div.${"x".repeat(200)}`;
    expect(scrubSelector(long)?.length).toBeLessThanOrEqual(MAX_SELECTOR_LENGTH);
    expect(scrubSelector("")).toBeUndefined();
    expect(scrubSelector(undefined)).toBeUndefined();
  });

  it("accepts only the selector shape web-vitals builds, so free text cannot reach /lab", () => {
    expect(scrubSelector("Buy cheap pills now")).toBeUndefined();
    expect(scrubSelector("main > img")).toBeUndefined();
    expect(scrubSelector("a[href='x']")).toBeUndefined();
    expect(scrubSelector("<script>alert(1)</script>")).toBeUndefined();
  });

  it("accepts printable ASCII only, so look-alike text and bidi controls cannot reach /lab", () => {
    expect(scrubSelector("div.买药")).toBeUndefined();
    expect(scrubSelector("#‮evil")).toBeUndefined();
    expect(scrubSelector("div.ＢＵＹ")).toBeUndefined();
    expect(scrubInvoker("BUTTON​#x.onclick")).toBeUndefined();
    expect(scrubScriptSource("https://сdn.example.com/a.js")).toBeUndefined();
  });

  it("keeps an invoker only when it is a single token", () => {
    expect(scrubInvoker("BUTTON#walkie-play.onclick")).toBe("BUTTON#walkie-play.onclick");
    expect(scrubInvoker("https://x.dev/cb?token=abc")).toBe("https://x.dev/cb");
    expect(scrubInvoker("click here to win")).toBeUndefined();
    expect(scrubInvoker("")).toBeUndefined();
  });

  it("drops userinfo and masks tokens in a script URL", () => {
    expect(
      scrubScriptSource(
        "https://user:secret@cdn.example.com/a/eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abcDEF123/x.js?k=1",
      ),
    ).toBe("cdn.example.com/a/[token]/x.js");
  });

  it("reduces a script URL to host and path", () => {
    expect(scrubScriptSource("https://lewisdong.dev/_next/static/chunks/a.js?dpl=1#x")).toBe(
      "lewisdong.dev/_next/static/chunks/a.js",
    );
    expect(scrubScriptSource("https://va.vercel-scripts.com/v1/script.js")).toBe("va.vercel-scripts.com/v1/script.js");
    expect(scrubScriptSource("")).toBeUndefined();
    expect(scrubScriptSource("not a url")).toBeUndefined();
  });
});

describe("attributionFor", () => {
  it("maps LCP to its element and four phases, in whole milliseconds", () => {
    expect(attributionFor(LCP as never)).toEqual({
      target: "main>section.hero>img.cover",
      ttfb: 412,
      resourceLoadDelay: 120,
      resourceLoadDuration: 1901,
      elementRenderDelay: 1024,
    });
  });

  it("maps INP to its target, type, three phases and longest script", () => {
    expect(attributionFor(INP as never)).toEqual({
      target: "button#walkie-play.v4-btn",
      type: "pointer",
      inputDelay: 12,
      processingDuration: 211,
      presentationDelay: 65,
      script: {
        invoker: "BUTTON#walkie-play.onclick",
        source: "lewisdong.dev/_next/static/chunks/app/page-1a2b.js",
        duration: 180,
      },
    });
  });

  it("leaves the script out when the browser has no long-animation-frame data", () => {
    const noScript = { ...INP, attribution: { ...INP.attribution, longestScript: undefined } };
    expect(attributionFor(noScript as never)).not.toHaveProperty("script");
  });

  it("maps CLS to its largest shift", () => {
    expect(attributionFor(CLS as never)).toEqual({ target: "div.case-rail>figure", shift: 0.1412 });
  });

  it("omits a missing target rather than sending an empty one", () => {
    const noTarget = { ...CLS, attribution: { largestShiftValue: 0 } };
    expect(attributionFor(noTarget as never)).toEqual({ shift: 0 });
  });

  it("has nothing for FCP or TTFB", () => {
    expect(attributionFor({ name: "FCP", value: 900, attribution: {} } as never)).toBeUndefined();
    expect(attributionFor({ name: "TTFB", value: 300, attribution: {} } as never)).toBeUndefined();
  });
});

describe("reportWebVitals with attribution", () => {
  it("sends value, route group and attribution for LCP, INP and CLS", async () => {
    reportWebVitals();
    callbacks.LCP(LCP);
    callbacks.INP(INP);
    callbacks.CLS(CLS);
    callbacks.TTFB({ name: "TTFB", value: 300.4, attribution: {} });
    const sent = await payloads();
    expect(sent).toEqual([
      { metric: "LCP", value: 3457, routeGroup: "case", attribution: attributionFor(LCP as never) },
      { metric: "INP", value: 288, routeGroup: "case", attribution: attributionFor(INP as never) },
      { metric: "CLS", value: 0.1823, routeGroup: "case", attribution: attributionFor(CLS as never) },
      { metric: "TTFB", value: 300, routeGroup: "case" },
    ]);
  });

  it("still sends the value when attribution is malformed", async () => {
    reportWebVitals();
    callbacks.LCP({ name: "LCP", value: 2000, attribution: null });
    expect(await payloads()).toEqual([{ metric: "LCP", value: 2000, routeGroup: "case" }]);
  });
});
