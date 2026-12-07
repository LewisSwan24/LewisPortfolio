// v7.1 block 7: the server half of client error reporting. /api/errors keeps
// scrubbed reports for 30 days in Upstash (memory when it is not configured),
// under a daily cap, and summarises them for the /lab panel.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as errorsGet, POST as errorsPost } from "../../app/api/errors/route";
import {
  ERRORS_DAILY_CAP,
  ERRORS_WINDOW_DAYS,
  ErrorBeaconSchema,
  recordClientErrorInMemory,
  resetErrorsForTests,
  summarizeErrors,
  type StoredClientError,
} from "@/lib/error-store";
import { kvReadClientErrors, kvRecordClientError } from "@/lib/server/errors-kv";

const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const NOW = new Date("2026-11-29T10:00:00Z");

/** A small in-memory Upstash REST pipeline for the commands the error store sends. */
function installFakeUpstash() {
  const strings = new Map<string, string>();
  const sets = new Map<string, Set<string>>();
  const ttls = new Map<string, number>();
  const commands: string[][] = [];
  const run = (raw: (string | number)[]) => {
    const cmd = raw.map(String);
    commands.push(cmd);
    const [op, key, ...args] = cmd;
    switch (op) {
      case "INCR": {
        const next = Number(strings.get(key) ?? "0") + 1;
        strings.set(key, String(next));
        return next;
      }
      case "EXPIRE":
        ttls.set(key, Number(args[0]));
        return 1;
      case "SET": {
        const nx = args.includes("NX");
        if (nx && strings.has(key)) return null;
        strings.set(key, args[0]);
        const ex = args.indexOf("EX");
        if (ex >= 0) ttls.set(key, Number(args[ex + 1]));
        return "OK";
      }
      case "GET":
        return strings.get(key) ?? null;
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
  return { strings, sets, ttls, commands };
}

function noKv() {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("KV_REST_API_URL", "");
  vi.stubEnv("KV_REST_API_TOKEN", "");
}

function post(body: unknown, ua: string | null = BROWSER_UA) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (ua !== null) headers["user-agent"] = ua;
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return errorsPost(new Request("http://localhost/api/errors", { method: "POST", headers, body: raw }));
}

const REPORT = { kind: "error", message: "TypeError: boom", frame: "/_next/static/chunks/a.js:1:2", routeGroup: "case" };

function stored(over: Partial<StoredClientError> = {}): StoredClientError {
  return {
    kind: "error",
    message: "TypeError: boom",
    frame: "/_next/static/chunks/a.js:1:2",
    routeGroup: "case",
    fingerprint: "0000abcd",
    ...over,
  };
}

beforeEach(() => {
  resetErrorsForTests();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("ErrorBeaconSchema", () => {
  it("accepts a well-formed report, with or without a frame", () => {
    expect(ErrorBeaconSchema.safeParse(REPORT).success).toBe(true);
    const { frame: _frame, ...noFrame } = REPORT;
    expect(ErrorBeaconSchema.safeParse(noFrame).success).toBe(true);
  });

  it.each([
    [{ ...REPORT, kind: "warning" }],
    [{ ...REPORT, message: "" }],
    [{ ...REPORT, message: "x".repeat(501) }],
    [{ ...REPORT, frame: "f".repeat(201) }],
    [{ ...REPORT, routeGroup: "admin" }],
    [{ ...REPORT, url: "https://lewisdong.dev/?q=1" }],
  ])("rejects %j", (body) => {
    expect(ErrorBeaconSchema.safeParse(body).success).toBe(false);
  });
});

describe("POST /api/errors", () => {
  beforeEach(noKv);

  it("stores a browser report in memory when Upstash is not configured", async () => {
    const res = await post(REPORT);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, stored: true });
    const summary = (await (await errorsGet()).json()).summary;
    expect(summary).toMatchObject({ source: "memory", total: 1 });
    expect(summary.top[0]).toMatchObject({ kind: "error", message: "TypeError: boom", count: 1, routeGroup: "case" });
  });

  it("rejects invalid JSON, a failed schema and an oversized body", async () => {
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ ...REPORT, kind: "warning" })).status).toBe(400);
    expect((await post({ ...REPORT, message: "x".repeat(400), pad: "y".repeat(5000) })).status).toBe(413);
  });

  it("acknowledges bots and scripts without storing them", async () => {
    for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "curl/8.7.1", null]) {
      expect(await (await post(REPORT, ua)).json()).toEqual({ ok: true, stored: false });
    }
    expect((await (await errorsGet()).json()).summary.total).toBe(0);
  });

  it("scrubs again on the server, whatever the client sent", async () => {
    await post({
      ...REPORT,
      message: "Failed for jane@example.com via https://lewisdong.dev/api/x?token=abc",
      frame: "https://lewisdong.dev/_next/static/chunks/a.js?v=1:1:2",
    });
    const top = (await (await errorsGet()).json()).summary.top[0];
    expect(top.message).toBe("Failed for [email] via https://lewisdong.dev/api/x");
    expect(top.frame).toBe("/_next/static/chunks/a.js:1:2");
  });

  it("groups repeats of the same error under one fingerprint", async () => {
    await post(REPORT);
    await post(REPORT);
    await post({ ...REPORT, message: "Other" });
    const summary = (await (await errorsGet()).json()).summary;
    expect(summary.total).toBe(3);
    expect(summary.top.map((t: { message: string; count: number }) => [t.message, t.count])).toEqual([
      ["TypeError: boom", 2],
      ["Other", 1],
    ]);
  });

  it(`stops storing after ${ERRORS_DAILY_CAP} reports in a UTC day`, () => {
    for (let i = 0; i < ERRORS_DAILY_CAP; i++) {
      expect(recordClientErrorInMemory(stored(), NOW)).toBe(true);
    }
    expect(recordClientErrorInMemory(stored(), NOW)).toBe(false);
    expect(recordClientErrorInMemory(stored(), new Date("2026-11-30T00:00:01Z"))).toBe(true);
  });
});

describe("summarizeErrors", () => {
  it("counts per day for the window and lists the top 10 by count, then by last seen", () => {
    const groups = Array.from({ length: 12 }, (_, i) => ({
      day: i < 6 ? "2026-11-28" : "2026-11-29",
      fingerprint: `fp${String(i).padStart(6, "0")}`,
      count: i === 3 ? 9 : 1,
      kind: "error" as const,
      message: `m${i}`,
      routeGroup: "home" as const,
    }));
    groups.push({ ...groups[3], day: "2026-10-01" }); // outside the 30-day window
    const summary = summarizeErrors({ groups }, "kv", NOW);
    expect(summary.source).toBe("kv");
    expect(summary.windowDays).toBe(ERRORS_WINDOW_DAYS);
    expect(summary.total).toBe(9 + 11);
    expect(summary.daily).toEqual([
      { day: "2026-11-28", count: 9 + 5 },
      { day: "2026-11-29", count: 6 },
    ]);
    expect(summary.top).toHaveLength(10);
    expect(summary.top[0]).toMatchObject({ message: "m3", count: 9, firstSeen: "2026-11-28", lastSeen: "2026-11-28" });
    expect(summary.top[1].lastSeen).toBe("2026-11-29");
  });

  it("merges one fingerprint seen on several days", () => {
    const summary = summarizeErrors(
      {
        groups: [
          { day: "2026-11-20", fingerprint: "aaaa0001", count: 2, kind: "error", message: "x", routeGroup: "lab" },
          { day: "2026-11-29", fingerprint: "aaaa0001", count: 3, kind: "error", message: "x", routeGroup: "lab" },
        ],
      },
      "kv",
      NOW,
    );
    expect(summary.top).toEqual([
      expect.objectContaining({ fingerprint: "aaaa0001", count: 5, firstSeen: "2026-11-20", lastSeen: "2026-11-29" }),
    ]);
  });

  it("is empty with no groups", () => {
    expect(summarizeErrors({ groups: [] }, "memory", NOW)).toEqual({
      source: "memory",
      windowDays: ERRORS_WINDOW_DAYS,
      total: 0,
      daily: [],
      top: [],
    });
  });
});

describe("Upstash store", () => {
  it("returns null when Upstash is not configured, so the route falls back to memory", async () => {
    noKv();
    expect(await kvRecordClientError(stored(), NOW)).toBeNull();
    expect(await kvReadClientErrors(NOW)).toBeNull();
  });

  it("counts per day and fingerprint, keeps one sample and expires everything after 31 days", async () => {
    const fake = installFakeUpstash();
    expect(await kvRecordClientError(stored(), NOW)).toBe("stored");
    expect(await kvRecordClientError(stored(), NOW)).toBe("stored");
    expect(fake.strings.get("err:v1:2026-11-29:total")).toBe("2");
    expect(fake.strings.get("err:v1:2026-11-29:count:0000abcd")).toBe("2");
    expect(JSON.parse(fake.strings.get("err:v1:sample:0000abcd") ?? "{}")).toEqual({
      kind: "error",
      message: "TypeError: boom",
      frame: "/_next/static/chunks/a.js:1:2",
      routeGroup: "case",
    });
    for (const key of ["err:v1:2026-11-29:total", "err:v1:2026-11-29:count:0000abcd", "err:v1:sample:0000abcd"]) {
      expect(fake.ttls.get(key)).toBe(31 * 24 * 60 * 60);
    }
    expect([...(fake.sets.get("err:v1:index") ?? [])]).toEqual(["err:v1:2026-11-29:count:0000abcd"]);
  });

  it("stores nothing past the daily cap", async () => {
    const fake = installFakeUpstash();
    fake.strings.set("err:v1:2026-11-29:total", String(ERRORS_DAILY_CAP));
    expect(await kvRecordClientError(stored(), NOW)).toBe("capped");
    expect(fake.strings.has("err:v1:2026-11-29:count:0000abcd")).toBe(false);
  });

  it("reads the window back, dropping index entries older than 30 days", async () => {
    const fake = installFakeUpstash();
    await kvRecordClientError(stored(), new Date("2026-10-01T10:00:00Z"));
    await kvRecordClientError(stored(), new Date("2026-11-28T10:00:00Z"));
    await kvRecordClientError(stored({ fingerprint: "0000beef", message: "Other" }), NOW);
    const snapshot = await kvReadClientErrors(NOW);
    expect(snapshot?.groups).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ day: "2026-11-28", fingerprint: "0000abcd", count: 1, message: "TypeError: boom" }),
        expect.objectContaining({ day: "2026-11-29", fingerprint: "0000beef", count: 1, message: "Other" }),
      ]),
    );
    expect(snapshot?.groups).toHaveLength(2);
    expect(fake.sets.get("err:v1:index")?.has("err:v1:2026-10-01:count:0000abcd")).toBe(false);
  });

  it("the route reports source 'kv' when Upstash is configured", async () => {
    installFakeUpstash();
    expect(await (await post(REPORT)).json()).toEqual({ ok: true, stored: true });
    const summary = (await (await errorsGet()).json()).summary;
    expect(summary).toMatchObject({ source: "kv", total: 1 });
  });

  it("the route answers stored:false once the day is capped", async () => {
    const fake = installFakeUpstash();
    fake.strings.set("err:v1:2026-11-29:total", String(ERRORS_DAILY_CAP));
    expect(await (await post(REPORT)).json()).toEqual({ ok: true, stored: false });
  });
});
