// v7.1 block 6: /api/vitals accepts an optional attribution per metric,
// scrubs it again, keeps it 30 days beside the values and summarises it:
// LCP phases per route group, the slowest targets, the longest scripts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as vitalsGet, POST as vitalsPost } from "../../app/api/vitals/route";
import { ATTRIBUTION_DAILY_CAP, kvReadVitals, kvRecordVital } from "@/lib/server/vitals-kv";
import { resetTelemetryForTests, summarizeVitals, VitalsBeaconSchema, type VitalsSnapshot } from "@/lib/vitals-store";

const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const NOW = new Date("2026-11-29T10:00:00Z");

const LCP_ATTR = { target: "img.cover", ttfb: 400, resourceLoadDelay: 100, resourceLoadDuration: 1900, elementRenderDelay: 1000 };
const INP_ATTR = {
  target: "button#play",
  type: "pointer" as const,
  inputDelay: 10,
  processingDuration: 200,
  presentationDelay: 60,
  script: { invoker: "BUTTON#play.onclick", source: "lewisdong.dev/_next/static/chunks/a.js", duration: 180 },
};
const CLS_ATTR = { target: "div.rail>figure", shift: 0.14 };

function installFakeUpstash() {
  const lists = new Map<string, string[]>();
  const sets = new Map<string, Set<string>>();
  const ttls = new Map<string, number>();
  const run = (raw: (string | number)[]) => {
    const [op, key, ...args] = raw.map(String);
    switch (op) {
      case "RPUSH": {
        const list = lists.get(key) ?? [];
        list.push(...args);
        lists.set(key, list);
        return list.length;
      }
      case "LTRIM": {
        const list = lists.get(key) ?? [];
        const start = Number(args[0]) < 0 ? Math.max(0, list.length + Number(args[0])) : Number(args[0]);
        const stop = Number(args[1]) < 0 ? list.length + Number(args[1]) : Number(args[1]);
        lists.set(key, list.slice(start, stop + 1));
        return "OK";
      }
      case "LRANGE":
        return lists.get(key) ?? [];
      case "EXPIRE":
        ttls.set(key, Number(args[0]));
        return 1;
      case "SADD": {
        const set = sets.get(key) ?? new Set<string>();
        for (const m of args) set.add(m);
        sets.set(key, set);
        return 1;
      }
      case "SMEMBERS":
        return [...(sets.get(key) ?? [])];
      case "SREM":
        for (const m of args) sets.get(key)?.delete(m);
        return 1;
      default:
        throw new Error(`fake upstash: unsupported ${op}`);
    }
  };
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://fake.upstash.io");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "fake-token");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: { body: string }) => {
      const batch = JSON.parse(init.body) as (string | number)[][];
      return new Response(JSON.stringify(batch.map((c) => ({ result: run(c) }))), { status: 200 });
    }),
  );
  return { lists, sets, ttls };
}

function noKv() {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("KV_REST_API_URL", "");
  vi.stubEnv("KV_REST_API_TOKEN", "");
}

function post(body: unknown) {
  return vitalsPost(
    new Request("http://localhost/api/vitals", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": BROWSER_UA },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetTelemetryForTests();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("VitalsBeaconSchema attribution", () => {
  it.each([
    ["LCP", LCP_ATTR],
    ["INP", INP_ATTR],
    ["INP", { ...INP_ATTR, script: undefined }],
    ["CLS", CLS_ATTR],
    ["CLS", { shift: 0 }],
  ])("accepts %s attribution", (metric, attribution) => {
    expect(VitalsBeaconSchema.safeParse({ metric, value: 100, routeGroup: "case", attribution }).success).toBe(true);
  });

  it("still accepts beacons without attribution", () => {
    expect(VitalsBeaconSchema.safeParse({ metric: "LCP", value: 100, routeGroup: "case" }).success).toBe(true);
  });

  it.each([
    ["a metric's attribution on another metric", { metric: "INP", attribution: LCP_ATTR }],
    ["attribution on TTFB", { metric: "TTFB", attribution: CLS_ATTR }],
    ["an unknown field", { metric: "LCP", attribution: { ...LCP_ATTR, url: "https://x/?q=1" } }],
    ["a selector over 100 characters", { metric: "CLS", attribution: { target: "d".repeat(101), shift: 0.1 } }],
    ["a negative phase", { metric: "LCP", attribution: { ...LCP_ATTR, ttfb: -1 } }],
    ["an unknown interaction type", { metric: "INP", attribution: { ...INP_ATTR, type: "hover" } }],
  ])("rejects %s", (_label, body) => {
    expect(VitalsBeaconSchema.safeParse({ value: 100, routeGroup: "case", ...body }).success).toBe(false);
  });
});

describe("attribution in memory (no Upstash)", () => {
  beforeEach(noKv);

  it("is summarised per route group, target and script", async () => {
    for (let i = 0; i < 4; i++) await post({ metric: "LCP", value: 3400 + i, routeGroup: "case", attribution: LCP_ATTR });
    await post({ metric: "INP", value: 280, routeGroup: "case", attribution: INP_ATTR });
    await post({ metric: "CLS", value: 0.2, routeGroup: "home", attribution: CLS_ATTR });
    const { attribution } = (await (await vitalsGet()).json()).summary;
    expect(attribution.lcpPhases.case).toEqual({
      ttfb: 400,
      resourceLoadDelay: 100,
      resourceLoadDuration: 1900,
      elementRenderDelay: 1000,
      count: 4,
    });
    expect(attribution.targets.LCP[0]).toMatchObject({ target: "img.cover", routeGroup: "case", count: 4, p75: 3403 });
    expect(attribution.targets.INP[0]).toMatchObject({
      target: "button#play",
      p75: 280,
      inputDelay: 10,
      processingDuration: 200,
      presentationDelay: 60,
      count: 1,
    });
    expect(attribution.targets.CLS[0]).toMatchObject({ target: "div.rail>figure", routeGroup: "home", p75: 0.2 });
    expect(attribution.scripts[0]).toMatchObject({
      invoker: "BUTTON#play.onclick",
      source: "lewisdong.dev/_next/static/chunks/a.js",
      p75: 180,
      count: 1,
    });
  });

  it("scrubs attribution again on the server", async () => {
    await post({
      metric: "INP",
      value: 280,
      routeGroup: "case",
      attribution: {
        ...INP_ATTR,
        target: "div.9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b",
        script: { ...INP_ATTR.script, invoker: "https://x.dev/cb?token=abc", source: "https://x.dev/s.js?v=1" },
      },
    });
    const { attribution } = (await (await vitalsGet()).json()).summary;
    expect(attribution.targets.INP[0].target).toBe("div.[token]");
    expect(attribution.scripts[0]).toMatchObject({ invoker: "https://x.dev/cb", source: "x.dev/s.js" });
  });
});

describe("free text cannot reach the public /lab page through attribution", () => {
  beforeEach(noKv);

  it("drops a target or script that is not in web-vitals' own shape, but keeps the value", async () => {
    await post({ metric: "CLS", value: 0.2, routeGroup: "home", attribution: { target: "Visit spam site now", shift: 0.1 } });
    await post({
      metric: "INP",
      value: 280,
      routeGroup: "case",
      attribution: { ...INP_ATTR, script: { ...INP_ATTR.script, invoker: "click here to win", source: "spam dot com" } },
    });
    const summary = (await (await vitalsGet()).json()).summary;
    expect(summary.attribution.targets.CLS).toEqual([]);
    expect(summary.attribution.scripts).toEqual([]);
    expect(summary.attribution.targets.INP[0]).toMatchObject({ target: "button#play" });
    expect(summary.byRouteGroup.home.CLS).toMatchObject({ count: 1 });
  });

  it("keeps a schemeless source only when it is a host followed by a path", async () => {
    for (const source of ["lewisdong.dev/_next/static/chunks/b.js", "buy-pills-now", "(inline)"]) {
      await post({ metric: "INP", value: 300, routeGroup: "lab", attribution: { ...INP_ATTR, script: { ...INP_ATTR.script, source } } });
    }
    const sources = (await (await vitalsGet()).json()).summary.attribution.scripts.map((s: { source: string }) => s.source);
    expect(sources).toEqual(expect.arrayContaining(["lewisdong.dev/_next/static/chunks/b.js", "(inline)"]));
    expect(sources).not.toContain("buy-pills-now");
  });
});

describe("attribution in Upstash", () => {
  it("is kept in its own capped list per day, metric and route group", async () => {
    const fake = installFakeUpstash();
    await kvRecordVital({ metric: "LCP", value: 3400, routeGroup: "case", attribution: LCP_ATTR }, NOW);
    const key = "rum:v2:2026-11-29:ATTR:LCP:case";
    expect(fake.lists.get("rum:v2:2026-11-29:LCP:case")).toEqual(["3400"]);
    expect(fake.lists.get(key)?.map((r) => JSON.parse(r))).toEqual([{ value: 3400, ...LCP_ATTR }]);
    expect(fake.ttls.get(key)).toBe(31 * 24 * 60 * 60);
    expect(fake.sets.get("rum:v2:index")?.has(key)).toBe(true);
  });

  it(`keeps at most ${ATTRIBUTION_DAILY_CAP} records per list`, async () => {
    const fake = installFakeUpstash();
    for (let i = 0; i < ATTRIBUTION_DAILY_CAP + 3; i++) {
      await kvRecordVital({ metric: "CLS", value: 0.1, routeGroup: "home", attribution: CLS_ATTR }, NOW);
    }
    expect(fake.lists.get("rum:v2:2026-11-29:ATTR:CLS:home")).toHaveLength(ATTRIBUTION_DAILY_CAP);
  });

  it("reads attribution back into the snapshot, skipping corrupt records", async () => {
    const fake = installFakeUpstash();
    await kvRecordVital({ metric: "INP", value: 280, routeGroup: "case", attribution: INP_ATTR }, NOW);
    fake.lists.get("rum:v2:2026-11-29:ATTR:INP:case")?.push("{not json");
    const snapshot = await kvReadVitals(NOW);
    expect(snapshot?.attributions).toEqual([
      { day: "2026-11-29", metric: "INP", routeGroup: "case", value: 280, attribution: INP_ATTR },
    ]);
  });

  it("the route reports attribution from Upstash", async () => {
    installFakeUpstash();
    await post({ metric: "CLS", value: 0.2, routeGroup: "home", attribution: CLS_ATTR });
    const summary = (await (await vitalsGet()).json()).summary;
    expect(summary.source).toBe("kv");
    expect(summary.attribution.targets.CLS[0]).toMatchObject({ target: "div.rail>figure", count: 1 });
  });
});

describe("summarizeVitals attribution ordering", () => {
  it("puts targets with enough samples first, then the slowest, and caps each list at 5", () => {
    const attributions: VitalsSnapshot["attributions"] = [];
    for (let i = 0; i < 10; i++) {
      attributions.push({ day: "2026-11-29", metric: "INP", routeGroup: "case", value: 150, attribution: { ...INP_ATTR, target: "button.common" } });
    }
    for (let t = 0; t < 6; t++) {
      attributions.push({ day: "2026-11-29", metric: "INP", routeGroup: "case", value: 400 + t, attribution: { ...INP_ATTR, target: `button.rare${t}` } });
    }
    const { attribution } = summarizeVitals({ samples: [], interactions: [], attributions }, "kv");
    expect(attribution.targets.INP).toHaveLength(5);
    expect(attribution.targets.INP[0]).toMatchObject({ target: "button.common", count: 10, p75: 150 });
    expect(attribution.targets.INP[1]).toMatchObject({ target: "button.rare5", count: 1, p75: 405 });
  });

  it("is empty without attribution records", () => {
    const { attribution } = summarizeVitals({ samples: [], interactions: [], attributions: [] }, "memory");
    expect(attribution).toEqual({ lcpPhases: {}, targets: { LCP: [], INP: [], CLS: [] }, scripts: [] });
  });
});
