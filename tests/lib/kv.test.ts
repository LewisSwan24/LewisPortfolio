// @vitest-environment node
// v7.2 block 3: unit tests for the Upstash REST client in src/lib/server/kv.ts.
// With Upstash configured, `fetch` is mocked and every request is checked;
// without it, every call must return null without touching the network, and
// the callers (the rate limiter here) must fall back to memory.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getKvConfig,
  isKvConfigured,
  kvGetBriefViews,
  kvGetJson,
  kvIncrementRateLimit,
  kvPipeline,
  kvRecordBriefView,
  kvSetJson,
} from "@/lib/server/kv";
import {
  checkContactRateLimit,
  checkScopedRateLimit,
  extractClientIp,
  hashClientIp,
  resetMemoryRateLimiterForTests,
} from "@/lib/server/rate-limit";

const ENV_KEYS = [
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "PORTFOLIO_ADMIN_SECRET",
] as const;

const UPSTASH_URL = "https://eu1-example.upstash.test";
const UPSTASH_TOKEN = "upstash-token";
const SIXTY_DAYS = 60 * 60 * 24 * 60;

const saved = new Map<string, string | undefined>();

type PipelineAnswer = Array<{ result?: unknown; error?: string }>;

function configureUpstash(url = UPSTASH_URL, token = UPSTASH_TOKEN) {
  process.env.UPSTASH_REDIS_REST_URL = url;
  process.env.UPSTASH_REDIS_REST_TOKEN = token;
}

/** Answer each pipeline call with the next entry; a Response or Error is used as is. */
function mockFetch(...answers: Array<PipelineAnswer | Response | Error>) {
  const queue = [...answers];
  const fn = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
    const next = queue.shift();
    if (next === undefined) throw new Error("No more mocked answers");
    if (next instanceof Error) throw next;
    if (next instanceof Response) return next;
    return new Response(JSON.stringify(next), { status: 200, headers: { "content-type": "application/json" } });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

function sentCommands(fn: ReturnType<typeof mockFetch>, call = 0): unknown {
  const init = fn.mock.calls[call]?.[1];
  return JSON.parse(String(init?.body));
}

beforeEach(() => {
  for (const key of ENV_KEYS) {
    saved.set(key, process.env[key]);
    delete process.env[key];
  }
  resetMemoryRateLimiterForTests();
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = saved.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("getKvConfig", () => {
  it("is null when nothing is configured", () => {
    expect(getKvConfig()).toBeNull();
    expect(isKvConfigured()).toBe(false);
  });

  it("reads the Upstash pair and drops one trailing slash from the URL", () => {
    configureUpstash(`${UPSTASH_URL}/`);
    expect(getKvConfig()).toEqual({ url: UPSTASH_URL, token: UPSTASH_TOKEN });
    expect(isKvConfigured()).toBe(true);
  });

  it("trims whitespace around both values", () => {
    configureUpstash(`  ${UPSTASH_URL}  `, `\t${UPSTASH_TOKEN}\n`);
    expect(getKvConfig()).toEqual({ url: UPSTASH_URL, token: UPSTASH_TOKEN });
  });

  it("reads the KV_REST_API_* names that Vercel's storage integration adds", () => {
    process.env.KV_REST_API_URL = "https://kv.example.test";
    process.env.KV_REST_API_TOKEN = "kv-token";
    expect(getKvConfig()).toEqual({ url: "https://kv.example.test", token: "kv-token" });
  });

  it("prefers a complete Upstash pair over the KV_REST_API_* names", () => {
    configureUpstash();
    process.env.KV_REST_API_URL = "https://kv.example.test";
    process.env.KV_REST_API_TOKEN = "kv-token";
    expect(getKvConfig()).toEqual({ url: UPSTASH_URL, token: UPSTASH_TOKEN });
  });

  it("uses the KV_REST_API_* pair when the Upstash pair is incomplete", () => {
    process.env.UPSTASH_REDIS_REST_URL = UPSTASH_URL;
    process.env.KV_REST_API_URL = "https://kv.example.test";
    process.env.KV_REST_API_TOKEN = "kv-token";
    expect(getKvConfig()).toEqual({ url: "https://kv.example.test", token: "kv-token" });
  });

  it.each([
    ["only the Upstash URL", { UPSTASH_REDIS_REST_URL: UPSTASH_URL }],
    ["only the Upstash token", { UPSTASH_REDIS_REST_TOKEN: UPSTASH_TOKEN }],
    ["an Upstash URL with a KV token", { UPSTASH_REDIS_REST_URL: UPSTASH_URL, KV_REST_API_TOKEN: "kv-token" }],
    ["whitespace-only values", { UPSTASH_REDIS_REST_URL: "   ", UPSTASH_REDIS_REST_TOKEN: "  " }],
  ])("never mixes names or accepts half a pair: %s", (_label, env) => {
    Object.assign(process.env, env);
    expect(getKvConfig()).toBeNull();
  });
});

describe("kvPipeline", () => {
  it("returns null without calling fetch when Upstash is not configured", async () => {
    const fn = mockFetch();
    expect(await kvPipeline([["GET", "k"]])).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });

  it("POSTs the commands to /pipeline with the bearer token and no caching", async () => {
    configureUpstash();
    const fn = mockFetch([{ result: "v" }, { result: 1 }]);
    const commands = [
      ["GET", "a"],
      ["INCR", "b"],
    ];
    expect(await kvPipeline(commands)).toEqual([{ result: "v" }, { result: 1 }]);
    expect(fn).toHaveBeenCalledTimes(1);
    const [url, init] = fn.mock.calls[0]!;
    expect(String(url)).toBe(`${UPSTASH_URL}/pipeline`);
    expect(init?.method).toBe("POST");
    expect(init?.cache).toBe("no-store");
    expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${UPSTASH_TOKEN}`);
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(sentCommands(fn)).toEqual(commands);
  });

  it.each([401, 429, 500, 503])("returns null when Upstash answers HTTP %i", async (status) => {
    configureUpstash();
    mockFetch(new Response(JSON.stringify({ error: "nope" }), { status }));
    expect(await kvPipeline([["GET", "k"]])).toBeNull();
  });

  it("returns null when the network call throws", async () => {
    configureUpstash();
    mockFetch(new TypeError("fetch failed"));
    expect(await kvPipeline([["GET", "k"]])).toBeNull();
  });

  it("returns null when a 200 carries a body that is not JSON", async () => {
    configureUpstash();
    mockFetch(new Response("<html>gateway</html>", { status: 200 }));
    expect(await kvPipeline([["GET", "k"]])).toBeNull();
  });
});

describe("kvGetJson", () => {
  it("parses the stored JSON string", async () => {
    configureUpstash();
    const fn = mockFetch([{ result: JSON.stringify({ a: 1, b: ["x"] }) }]);
    expect(await kvGetJson("brief:v1:abc")).toEqual({ a: 1, b: ["x"] });
    expect(sentCommands(fn)).toEqual([["GET", "brief:v1:abc"]]);
  });

  it.each([
    ["a missing key", [{ result: null }]],
    ["an empty string", [{ result: "" }]],
    ["a number instead of a string", [{ result: 42 }]],
    ["a string that is not JSON", [{ result: "{broken" }]],
    ["a per-command error", [{ error: "WRONGTYPE Operation against a key holding the wrong kind of value" }]],
    ["an empty pipeline answer", []],
  ] as Array<[string, PipelineAnswer]>)("returns null for %s", async (_label, answer) => {
    configureUpstash();
    mockFetch(answer);
    expect(await kvGetJson("k")).toBeNull();
  });

  it("returns null when Upstash is not configured", async () => {
    expect(await kvGetJson("k")).toBeNull();
  });
});

describe("kvSetJson", () => {
  it("stores the value as JSON with a 60-day expiry by default", async () => {
    configureUpstash();
    const fn = mockFetch([{ result: "OK" }]);
    expect(await kvSetJson("brief:v1:abc", { company: "Example" })).toBe(true);
    expect(sentCommands(fn)).toEqual([["SET", "brief:v1:abc", '{"company":"Example"}', "EX", SIXTY_DAYS]]);
  });

  it("uses the expiry it is given", async () => {
    configureUpstash();
    const fn = mockFetch([{ result: "OK" }]);
    await kvSetJson("contact:msg:1", { ok: true }, 2_592_000);
    expect(sentCommands(fn)).toEqual([["SET", "contact:msg:1", '{"ok":true}', "EX", 2_592_000]]);
  });

  it.each([
    ["a per-command error", [{ error: "ERR max requests limit exceeded" }]],
    ["a null result", [{ result: null }]],
  ] as Array<[string, PipelineAnswer]>)("reports false for %s", async (_label, answer) => {
    configureUpstash();
    mockFetch(answer);
    expect(await kvSetJson("k", 1)).toBe(false);
  });

  it("reports false when Upstash is down or not configured", async () => {
    expect(await kvSetJson("k", 1)).toBe(false);
    configureUpstash();
    mockFetch(new Response("", { status: 500 }));
    expect(await kvSetJson("k", 1)).toBe(false);
  });
});

describe("kvRecordBriefView", () => {
  it("increments the count, stamps the time and refreshes the 60-day expiry in one pipeline", async () => {
    configureUpstash();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-11T09:30:00.000Z"));
    try {
      const fn = mockFetch([{ result: 4 }, { result: 0 }, { result: 1 }]);
      expect(await kvRecordBriefView("abc123")).toEqual({ count: 4, lastViewedAt: "2026-12-11T09:30:00.000Z" });
      expect(fn).toHaveBeenCalledTimes(1);
      expect(sentCommands(fn)).toEqual([
        ["HINCRBY", "brief:views:abc123", "count", 1],
        ["HSET", "brief:views:abc123", "lastViewedAt", "2026-12-11T09:30:00.000Z"],
        ["EXPIRE", "brief:views:abc123", SIXTY_DAYS],
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("returns null when the increment fails", async () => {
    configureUpstash();
    mockFetch([{ error: "WRONGTYPE" }, { result: 0 }, { result: 1 }]);
    expect(await kvRecordBriefView("abc123")).toBeNull();
  });

  it("returns null when Upstash is not configured", async () => {
    expect(await kvRecordBriefView("abc123")).toBeNull();
  });
});

describe("kvGetBriefViews", () => {
  it("turns the HGETALL field list into a count and a time", async () => {
    configureUpstash();
    const fn = mockFetch([{ result: ["count", "7", "lastViewedAt", "2026-12-10T08:00:00.000Z"] }]);
    expect(await kvGetBriefViews("abc123")).toEqual({ count: 7, lastViewedAt: "2026-12-10T08:00:00.000Z" });
    expect(sentCommands(fn)).toEqual([["HGETALL", "brief:views:abc123"]]);
  });

  it("does not depend on field order", async () => {
    configureUpstash();
    mockFetch([{ result: ["lastViewedAt", "2026-12-10T08:00:00.000Z", "count", "2"] }]);
    expect(await kvGetBriefViews("abc123")).toEqual({ count: 2, lastViewedAt: "2026-12-10T08:00:00.000Z" });
  });

  it("fills in what is missing: no time reads as empty, no count as zero", async () => {
    configureUpstash();
    mockFetch([{ result: ["count", "3"] }], [{ result: ["lastViewedAt", "2026-12-10T08:00:00.000Z"] }]);
    expect(await kvGetBriefViews("a")).toEqual({ count: 3, lastViewedAt: "" });
    expect(await kvGetBriefViews("b")).toEqual({ count: 0, lastViewedAt: "2026-12-10T08:00:00.000Z" });
  });

  it("ignores a trailing field with no value", async () => {
    configureUpstash();
    mockFetch([{ result: ["count", "5", "lastViewedAt"] }]);
    expect(await kvGetBriefViews("abc123")).toEqual({ count: 5, lastViewedAt: "" });
  });

  it.each([
    ["a brief never viewed", [{ result: [] }]],
    ["a result that is not a list", [{ result: "count" }]],
    ["a count that is not a number", [{ result: ["count", "many"] }]],
    ["a per-command error", [{ error: "WRONGTYPE" }]],
  ] as Array<[string, PipelineAnswer]>)("returns null for %s", async (_label, answer) => {
    configureUpstash();
    mockFetch(answer);
    expect(await kvGetBriefViews("abc123")).toBeNull();
  });
});

describe("kvIncrementRateLimit", () => {
  it("sets the window's expiry on the first hit only", async () => {
    configureUpstash();
    const fn = mockFetch([{ result: 1 }], [{ result: 1 }], [{ result: 2 }]);
    expect(await kvIncrementRateLimit("rl:ai:x", 3600)).toBe(1);
    expect(await kvIncrementRateLimit("rl:ai:x", 3600)).toBe(2);
    expect(fn).toHaveBeenCalledTimes(3);
    expect(sentCommands(fn, 0)).toEqual([["INCR", "rl:ai:x"]]);
    expect(sentCommands(fn, 1)).toEqual([["EXPIRE", "rl:ai:x", 3600]]);
    expect(sentCommands(fn, 2)).toEqual([["INCR", "rl:ai:x"]]);
  });

  it("still returns the first count when setting the expiry fails", async () => {
    configureUpstash();
    mockFetch([{ result: 1 }], new TypeError("fetch failed"));
    expect(await kvIncrementRateLimit("rl:ai:x", 3600)).toBe(1);
  });

  it.each([
    ["a per-command error", [{ error: "ERR value is not an integer or out of range" }]],
    ["a missing result", [{}]],
  ] as Array<[string, PipelineAnswer]>)("returns null for %s", async (_label, answer) => {
    configureUpstash();
    mockFetch(answer);
    expect(await kvIncrementRateLimit("k", 60)).toBeNull();
  });

  it("returns null when Upstash is not configured", async () => {
    expect(await kvIncrementRateLimit("k", 60)).toBeNull();
  });
});

describe("the rate limiter on top of kv.ts", () => {
  it("counts in memory when Upstash is not configured", async () => {
    const fn = mockFetch();
    const results = [];
    for (let i = 0; i < 4; i += 1) results.push(await checkScopedRateLimit("t", "203.0.113.1", 3, 60, 1_000));
    expect(results.map((r) => [r.allowed, r.remaining, r.backend])).toEqual([
      [true, 2, "memory"],
      [true, 1, "memory"],
      [true, 0, "memory"],
      [false, 0, "memory"],
    ]);
    expect(fn).not.toHaveBeenCalled();
  });

  it("opens a fresh window in memory once the old one has passed", async () => {
    for (let i = 0; i < 3; i += 1) await checkScopedRateLimit("t", "203.0.113.2", 3, 60, 1_000);
    expect((await checkScopedRateLimit("t", "203.0.113.2", 3, 60, 60_999)).allowed).toBe(false);
    expect(await checkScopedRateLimit("t", "203.0.113.2", 3, 60, 61_000)).toEqual({
      allowed: true,
      remaining: 2,
      backend: "memory",
    });
  });

  it("keeps scopes and addresses apart", async () => {
    for (let i = 0; i < 3; i += 1) await checkScopedRateLimit("ai", "203.0.113.3", 3, 60, 1_000);
    expect((await checkScopedRateLimit("ai", "203.0.113.3", 3, 60, 1_000)).allowed).toBe(false);
    expect((await checkScopedRateLimit("mcp", "203.0.113.3", 3, 60, 1_000)).allowed).toBe(true);
    expect((await checkScopedRateLimit("ai", "203.0.113.4", 3, 60, 1_000)).allowed).toBe(true);
  });

  it("uses Upstash when it is configured, under a key that never holds the raw address", async () => {
    configureUpstash();
    const fn = mockFetch([{ result: 5 }]);
    const now = Date.parse("2026-12-11T10:00:00Z");
    expect(await checkScopedRateLimit("ai", "203.0.113.5", 20, 3600, now)).toEqual({
      allowed: true,
      remaining: 15,
      backend: "kv",
    });
    const [[command, key]] = sentCommands(fn) as [[string, string]];
    expect(command).toBe("INCR");
    expect(key).toBe(`rl:ai:${hashClientIp("203.0.113.5", new Date(now))}`);
    expect(key).toMatch(/^rl:ai:[0-9a-f]{24}$/);
    expect(key).not.toContain("203.0.113.5");
  });

  it("blocks once the Upstash count passes the limit", async () => {
    configureUpstash();
    mockFetch([{ result: 21 }]);
    expect(await checkScopedRateLimit("ai", "203.0.113.6", 20, 3600)).toEqual({
      allowed: false,
      remaining: 0,
      backend: "kv",
    });
  });

  it("falls back to memory when Upstash is configured but failing", async () => {
    configureUpstash();
    mockFetch(new Response("", { status: 503 }), new TypeError("fetch failed"));
    expect((await checkScopedRateLimit("ai", "203.0.113.7", 20, 3600, 1_000)).backend).toBe("memory");
    expect(await checkScopedRateLimit("ai", "203.0.113.7", 20, 3600, 1_000)).toEqual({
      allowed: true,
      remaining: 18,
      backend: "memory",
    });
  });

  it("gives the contact form 3 messages per 10 minutes by default", async () => {
    const allowed = [];
    for (let i = 0; i < 4; i += 1) allowed.push((await checkContactRateLimit("203.0.113.8", undefined, undefined, 1_000)).allowed);
    expect(allowed).toEqual([true, true, true, false]);
    expect((await checkContactRateLimit("203.0.113.8", undefined, undefined, 601_000)).allowed).toBe(true);
  });
});

describe("hashClientIp and extractClientIp", () => {
  it("hashes an address to 24 hex characters that change by day", () => {
    const day1 = hashClientIp("203.0.113.9", new Date("2026-12-11T23:59:59Z"));
    const sameDay = hashClientIp("203.0.113.9", new Date("2026-12-11T00:00:00Z"));
    const day2 = hashClientIp("203.0.113.9", new Date("2026-12-12T00:00:00Z"));
    expect(day1).toMatch(/^[0-9a-f]{24}$/);
    expect(sameDay).toBe(day1);
    expect(day2).not.toBe(day1);
    expect(hashClientIp("203.0.113.10", new Date("2026-12-11T12:00:00Z"))).not.toBe(day1);
  });

  it("salts the hash with the admin secret when there is one", () => {
    const at = new Date("2026-12-11T12:00:00Z");
    const unsalted = hashClientIp("203.0.113.9", at);
    process.env.PORTFOLIO_ADMIN_SECRET = "salt";
    expect(hashClientIp("203.0.113.9", at)).not.toBe(unsalted);
  });

  it.each([
    ["the first x-forwarded-for hop", { "x-forwarded-for": " 198.51.100.1 , 10.0.0.1" }, "198.51.100.1"],
    ["x-real-ip when there is no forwarded header", { "x-real-ip": " 198.51.100.2 " }, "198.51.100.2"],
    ["x-real-ip when x-forwarded-for is empty", { "x-forwarded-for": " , ", "x-real-ip": "198.51.100.3" }, "198.51.100.3"],
    ["loopback when neither is present", {}, "127.0.0.1"],
  ])("reads %s", (_label, headers, ip) => {
    expect(extractClientIp(new Headers(headers))).toBe(ip);
  });
});
