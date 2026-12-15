// v7.2 block 3: shared helpers for the API contract tests. Route handlers are
// called directly with `new Request(...)`, so these helpers build requests,
// keep the environment hermetic and stand in for Upstash when a test needs it.
import { vi } from "vitest";
import { resetMemoryRateLimiterForTests } from "@/lib/server/rate-limit";
import { resetErrorsForTests } from "@/lib/error-store";
import { resetTelemetryForTests } from "@/lib/vitals-store";

export const ORIGIN = "https://lewisdong.test";

export const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export const CURL_UA = "curl/8.5.0";

/** Personal data a visitor might paste. None of it may come back in a response. */
export const PII = {
  email: "pii.probe@example.org",
  phone: "+44 7700 900123",
  url: "https://tracker.example.net/u/8841?session=abc123",
} as const;

/** Every variable a route reads. Tests start with all of them unset. */
const ROUTE_ENV_KEYS = [
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "PORTFOLIO_ADMIN_SECRET",
  "CONTACT_WEBHOOK_URL",
  "OPENAI_API_KEY",
  "GEMINI_API_KEY",
] as const;

export interface RequestOptions {
  /** `null` sends no User-Agent header at all. */
  ua?: string | null;
  ip?: string;
  headers?: Record<string, string>;
}

function buildHeaders(options: RequestOptions, contentType?: string): Headers {
  const headers = new Headers(options.headers);
  const ua = options.ua === undefined ? BROWSER_UA : options.ua;
  if (ua !== null) headers.set("user-agent", ua);
  headers.set("x-forwarded-for", options.ip ?? "203.0.113.10");
  if (contentType) headers.set("content-type", contentType);
  return headers;
}

/** POST a value as JSON. */
export function postJson(path: string, body: unknown, options: RequestOptions = {}): Request {
  return postRaw(path, JSON.stringify(body), options);
}

/** POST a body exactly as given, for malformed or padded payloads. */
export function postRaw(path: string, body: string, options: RequestOptions = {}): Request {
  return new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: buildHeaders(options, "application/json"),
    body,
  });
}

export function getRequest(pathWithQuery: string, options: RequestOptions = {}): Request {
  return new Request(`${ORIGIN}${pathWithQuery}`, { method: "GET", headers: buildHeaders(options) });
}

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Pad a JSON body with trailing whitespace (still valid JSON) up to an exact byte length. */
export function padJsonToBytes(body: unknown, targetBytes: number): string {
  const json = JSON.stringify(body);
  const missing = targetBytes - byteLength(json);
  if (missing < 0) throw new Error(`Body is already ${byteLength(json)} bytes, over ${targetBytes}.`);
  return json + " ".repeat(missing);
}

export interface SseEvent {
  event: string;
  data: unknown;
}

/** Split a server-sent event stream into named events with parsed JSON data. */
export function parseSse(text: string): SseEvent[] {
  return text
    .split("\n\n")
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      let event = "message";
      const dataLines: string[] = [];
      for (const line of block.split("\n")) {
        if (line.startsWith("event: ")) event = line.slice(7);
        else if (line.startsWith("data: ")) dataLines.push(line.slice(6));
      }
      return { event, data: JSON.parse(dataLines.join("\n")) as unknown };
    });
}

const saved = new Map<string, string | undefined>();

/**
 * Unset every variable a route reads, clear the in-memory stores, and replace
 * `fetch` with a guard. With nothing configured no route may touch the
 * network; the KV client swallows fetch errors, so the guard records calls and
 * `expectNoNetwork()` checks them.
 */
export function enterHermeticEnv() {
  for (const key of ROUTE_ENV_KEYS) {
    saved.set(key, process.env[key]);
    delete process.env[key];
  }
  resetMemoryRateLimiterForTests();
  resetErrorsForTests();
  resetTelemetryForTests();
  const guard = vi.fn(async (input: RequestInfo | URL) => {
    throw new Error(`Unexpected network call to ${String(input)}`);
  });
  vi.stubGlobal("fetch", guard);
  return guard;
}

export function leaveHermeticEnv() {
  for (const key of ROUTE_ENV_KEYS) {
    const value = saved.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  saved.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
}

type Command = Array<string | number>;
type CommandResult = { result: unknown } | { error: string };

export interface FakeUpstash {
  url: string;
  strings: Map<string, string>;
  hashes: Map<string, Map<string, string>>;
  ttls: Map<string, number>;
  /** Every command sent, in order, stringified. */
  commands: string[][];
  fetchMock: ReturnType<typeof vi.fn>;
}

/**
 * A small in-memory stand-in for the Upstash REST pipeline, covering the
 * commands `kv.ts` sends. Calls to any other URL go to `other`, or fail.
 */
export function installFakeUpstash(
  other?: (url: string, init: RequestInit | undefined) => Promise<Response>
): FakeUpstash {
  const url = "https://fake-upstash.test";
  process.env.UPSTASH_REDIS_REST_URL = url;
  process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token";

  const strings = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const ttls = new Map<string, number>();
  const commands: string[][] = [];

  const run = (raw: Command): CommandResult => {
    const [name, key, ...args] = raw.map(String);
    commands.push(raw.map(String));
    switch (name) {
      case "GET":
        return { result: strings.get(key) ?? null };
      case "SET":
        strings.set(key, args[0]);
        if (args[1] === "EX") ttls.set(key, Number(args[2]));
        return { result: "OK" };
      case "INCR": {
        const next = Number(strings.get(key) ?? "0") + 1;
        strings.set(key, String(next));
        return { result: next };
      }
      case "EXPIRE":
        ttls.set(key, Number(args[0]));
        return { result: 1 };
      case "HINCRBY": {
        const hash = hashes.get(key) ?? new Map<string, string>();
        const next = Number(hash.get(args[0]) ?? "0") + Number(args[1]);
        hash.set(args[0], String(next));
        hashes.set(key, hash);
        return { result: next };
      }
      case "HSET": {
        const hash = hashes.get(key) ?? new Map<string, string>();
        hash.set(args[0], args[1]);
        hashes.set(key, hash);
        return { result: 1 };
      }
      case "HGETALL":
        return { result: [...(hashes.get(key) ?? new Map()).entries()].flat() };
      default:
        return { error: `ERR unknown command '${name}'` };
    }
  };

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const target = String(input);
    if (target === `${url}/pipeline`) {
      const batch = JSON.parse(String(init?.body)) as Command[];
      return new Response(JSON.stringify(batch.map(run)), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    if (other) return other(target, init);
    throw new Error(`Unexpected network call to ${target}`);
  });
  vi.stubGlobal("fetch", fetchMock);

  return { url, strings, hashes, ttls, commands, fetchMock };
}
