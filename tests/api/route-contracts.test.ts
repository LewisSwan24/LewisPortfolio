// @vitest-environment node
// v7.2 block 3: API contract tests. One table describes what each route under
// app/api/ promises — methods, how it rejects bad input, body caps, the
// automated-user-agent filter, rate limits, the success shape, cache headers
// and what personal data must never come back — and one set of checks runs
// over every row. Handlers are called directly with `new Request(...)`.
//
// Each row was written from the route's source, not from a wish list. Where a
// route has no cap, no filter or no limit, the row says `null` and a check
// pins that, so adding one later means updating this table on purpose.
import { readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as critiqueRoute from "../../app/api/ai/critique/route";
import * as matchRoute from "../../app/api/ai/match/route";
import * as briefRoute from "../../app/api/brief/route";
import * as contactRoute from "../../app/api/contact/route";
import * as errorsRoute from "../../app/api/errors/route";
import * as mcpRoute from "../../app/api/mcp/route";
import * as vitalsRoute from "../../app/api/vitals/route";
import { encodeStatelessBrief, type BriefPayload } from "@/lib/server/brief-codec";
import { MAX_BEACON_BYTES } from "@/lib/error-store";
import {
  CURL_UA,
  enterHermeticEnv,
  getRequest,
  installFakeUpstash,
  leaveHermeticEnv,
  padJsonToBytes,
  parseSse,
  PII,
  postJson,
  postRaw,
} from "./route-harness";

type Handler = (req: Request) => Promise<Response>;

const HTTP_METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;
type HttpMethod = (typeof HTTP_METHODS)[number];

/**
 * How a route says no: `{ ok: false, error }`, or a JSON-RPC error object.
 * `echoesId`: the error keeps the request's id when it is a string or number
 * (an id that could be read); otherwise the id is null.
 */
type Rejection =
  | { status: number; style: "ok-false" }
  | { status: number; style: "json-rpc"; code: number; echoesId?: boolean };

interface PostContract {
  /** A body the route accepts. */
  valid: () => Record<string, unknown>;
  /** Bodies that are valid JSON but fail the route's schema. */
  invalid: ReadonlyArray<readonly [label: string, body: unknown]>;
  badJson: Rejection;
  schemaFailure: Rejection;
  /** `rejected`: a strict schema answers with `schemaFailure`; `stripped`: unknown keys are dropped. */
  extraFields: "rejected" | "stripped";
  /** Byte cap enforced before parsing (413 above it), or `null` when the route has none. */
  bodyCapBytes: number | null;
  /** `acknowledged-not-stored`: answered with `{ ok: true, stored: false }`; `served`: treated like a browser. */
  automatedUa: "acknowledged-not-stored" | "served";
  /** Per-IP limit counted before the body is parsed, or `null` when the route has none. */
  rateLimit: { limit: number; rejection: Rejection } | null;
  expectSuccess: (res: Response) => Promise<void>;
  /** How many reports the route has kept, for routes that filter automated agents. */
  storedCount?: () => Promise<number>;
  /** A body carrying personal data, and which pieces must never come back. */
  pii?: {
    body: () => Record<string, unknown>;
    notEchoed: ReadonlyArray<keyof typeof PII>;
    /** A public read of what was stored, also checked for the same pieces. */
    readBack?: () => Promise<Response>;
  };
}

interface GetContract {
  request: () => Request;
  /** The Cache-Control the handler itself sets, or `null` when it leaves it to Next. */
  cacheControl: string | null;
  expectSuccess: (res: Response) => Promise<void>;
}

interface RouteContract {
  /** Directory under app/api/. */
  route: string;
  path: string;
  module: object;
  methods: readonly HttpMethod[];
  post?: PostContract;
  get?: GetContract;
}

const PII_NEEDLES: Record<keyof typeof PII, string> = {
  email: PII.email,
  phone: "7700 900123",
  url: "tracker.example.net",
};

const PII_SENTENCE = `Please contact ${PII.email} or ${PII.phone}, profile at ${PII.url}, about the design engineer role.`;

function handler(contract: RouteContract, method: HttpMethod): Handler {
  const fn = (contract.module as Record<string, unknown>)[method];
  if (typeof fn !== "function") throw new Error(`${contract.route} does not export ${method}`);
  return fn as Handler;
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  expect(res.headers.get("content-type") ?? "").toMatch(/^application\/json/);
  return (await res.json()) as Record<string, unknown>;
}

function readableId(body: unknown): string | number | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const id = (body as { id?: unknown }).id;
  return typeof id === "string" || typeof id === "number" ? id : null;
}

async function expectRejection(res: Response, rejection: Rejection, sent?: unknown): Promise<void> {
  expect(res.status).toBe(rejection.status);
  const body = await readJson(res);
  if (rejection.style === "ok-false") {
    expect(body.ok).toBe(false);
    expect(typeof body.error).toBe("string");
    expect(String(body.error).length).toBeGreaterThan(0);
  } else {
    expect(body.jsonrpc).toBe("2.0");
    expect(body.id).toBe(rejection.echoesId ? readableId(sent) : null);
    const error = body.error as { code: number; message: string };
    expect(error.code).toBe(rejection.code);
    expect(typeof error.message).toBe("string");
  }
}

const OK_FALSE_400: Rejection = { status: 400, style: "ok-false" };

// --- Valid bodies -----------------------------------------------------------

const AI_QUERY = "Design engineer for stateful hardware prototypes and accessible interaction design";

const validBrief = (): Record<string, unknown> => ({
  company: "Example Studio",
  roleTrack: "design-eng",
  locale: "en",
  intro: "A short walkthrough of the hardware and interaction work.",
  slugs: ["connect"],
});

const validContact = (): Record<string, unknown> => ({
  name: "Ada Example",
  email: "ada@example.com",
  companyOrRole: "Example Studio",
  message: "Hello, I would like to talk about a design engineering role.",
  locale: "en",
});

const validError = (): Record<string, unknown> => ({
  kind: "error",
  message: "TypeError: Cannot read properties of undefined (reading 'map')",
  routeGroup: "home",
});

const validVital = (): Record<string, unknown> => ({ metric: "LCP", value: 1234, routeGroup: "home" });

const validMcp = (): Record<string, unknown> => ({ jsonrpc: "2.0", id: 1, method: "tools/list" });

const STORED_BRIEF: BriefPayload = {
  company: "Example Studio",
  roleTrack: "design-eng",
  locale: "en",
  intro: "A short walkthrough of the hardware and interaction work.",
  slugs: ["connect"],
  createdAt: "2026-12-11T09:00:00.000Z",
};

// --- Success shapes ---------------------------------------------------------

async function expectAiMatchSuccess(res: Response): Promise<void> {
  expect(res.status).toBe(200);
  const body = await readJson(res);
  expect(body).toMatchObject({ ok: true, mode: "hybrid-bm25-vector" });
  expect(typeof body.redactedCount).toBe("number");
  const pipeline = body.pipeline as { corpusCount: number; candidateCount: number };
  expect(pipeline.corpusCount).toBeGreaterThan(0);
  expect(pipeline.candidateCount).toBeGreaterThanOrEqual(0);
  const matches = body.matches as Array<Record<string, unknown>>;
  expect(Array.isArray(matches)).toBe(true);
  for (const match of matches) {
    expect(typeof match.slug).toBe("string");
    expect(["case", "blog"]).toContain(match.type);
    expect(typeof match.reasonLabel).toBe("string");
    const citations = match.citations as Array<{ id: string; href: string; title: string }>;
    expect(citations.length).toBeGreaterThan(0);
    for (const citation of citations) {
      expect(citation.href.startsWith("/")).toBe(true);
      expect(citation.title.length).toBeGreaterThan(0);
    }
  }
}

const CRITIQUE_EVENTS = new Set(["meta", "evidence", "redteam", "done"]);

async function expectCritiqueSuccess(res: Response): Promise<void> {
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("text/event-stream; charset=utf-8");
  expect(res.headers.get("cache-control")).toBe("no-cache, no-transform");
  const events = parseSse(await res.text());
  expect(events.length).toBeGreaterThanOrEqual(2);
  for (const e of events) expect(CRITIQUE_EVENTS.has(e.event)).toBe(true);

  const first = events[0]!;
  const last = events[events.length - 1]!;
  expect(first.event).toBe("meta");
  expect(first.data).toMatchObject({ ok: true, mode: "offline-snapshot-sse", locale: "en" });
  expect(typeof (first.data as { primarySlug: unknown }).primarySlug).toBe("string");
  expect(last.event).toBe("done");
  expect(last.data).toMatchObject({ ok: true });

  const evidence = events.filter((e) => e.event === "evidence");
  expect(evidence.length).toBeLessThanOrEqual(4);
  for (const e of evidence) {
    const data = e.data as { id: string; href: string };
    expect(typeof data.id).toBe("string");
    expect(data.href.startsWith("/")).toBe(true);
  }
  // Order: meta, then evidence, then at most one red-team deck, then done.
  const order = events.map((e) => e.event);
  const firstRedteam = order.indexOf("redteam");
  if (firstRedteam !== -1) {
    expect(order.lastIndexOf("evidence")).toBeLessThan(firstRedteam);
    expect(order.filter((name) => name === "redteam")).toHaveLength(1);
  }
}

async function expectBriefCreated(res: Response): Promise<void> {
  expect(res.status).toBe(200);
  const body = await readJson(res);
  expect(body).toMatchObject({ ok: true, mode: "stateless" });
  const id = String(body.id);
  expect(id.startsWith("s_")).toBe(true);
  expect(body.url).toBe(`/en/brief/${id}`);
}

async function expectContactFallback(res: Response): Promise<void> {
  expect(res.status).toBe(200);
  const body = await readJson(res);
  expect(body).toMatchObject({ ok: true, mode: "fallback" });
  expect(String(body.mailtoHref).startsWith("mailto:")).toBe(true);
}

async function expectStored(res: Response): Promise<void> {
  expect(res.status).toBe(200);
  expect(await readJson(res)).toEqual({ ok: true, stored: true });
}

async function expectMcpToolsList(res: Response): Promise<void> {
  expect(res.status).toBe(200);
  expect(res.headers.get("access-control-allow-origin")).toBe("*");
  expect(res.headers.get("cache-control")).toBe("private, no-store");
  expect(res.headers.get("x-ratelimit-remaining")).toBe("39");
  const body = await readJson(res);
  expect(body).toMatchObject({ jsonrpc: "2.0", id: 1 });
  const tools = (body.result as { tools: Array<{ name: string }> }).tools;
  expect(tools.length).toBeGreaterThan(0);
}

async function errorsTotal(): Promise<number> {
  const body = (await (await errorsRoute.GET()).json()) as { summary: { total: number } };
  return body.summary.total;
}

async function vitalsSampleCount(): Promise<number> {
  const body = (await (await vitalsRoute.GET()).json()) as { summary: { sampleCount: number } };
  return body.summary.sampleCount;
}

// --- The table --------------------------------------------------------------

const AI_INVALID = [
  ["query shorter than 3 characters after trimming", { query: "  ab  " }],
  ["query longer than 2,400 characters", { query: "x".repeat(2401) }],
  ["query that is not a string", { query: 42 }],
  ["missing query", { locale: "en" }],
  ["unsupported locale", { query: AI_QUERY, locale: "fr" }],
  ["a JSON null", null],
  ["a JSON array", [AI_QUERY]],
] as const;

const AI_RATE_LIMIT = { limit: 20, rejection: { status: 429, style: "ok-false" } } as const;

const CONTRACTS: readonly RouteContract[] = [
  {
    route: "ai/critique",
    path: "/api/ai/critique",
    module: critiqueRoute,
    methods: ["POST"],
    post: {
      valid: () => ({ query: AI_QUERY, locale: "en" }),
      invalid: AI_INVALID,
      badJson: OK_FALSE_400,
      schemaFailure: OK_FALSE_400,
      extraFields: "stripped",
      bodyCapBytes: null,
      automatedUa: "served",
      rateLimit: AI_RATE_LIMIT,
      expectSuccess: expectCritiqueSuccess,
      pii: { body: () => ({ query: PII_SENTENCE }), notEchoed: ["email", "phone", "url"] },
    },
  },
  {
    route: "ai/match",
    path: "/api/ai/match",
    module: matchRoute,
    methods: ["POST"],
    post: {
      valid: () => ({ query: AI_QUERY, locale: "en" }),
      invalid: AI_INVALID,
      badJson: OK_FALSE_400,
      schemaFailure: OK_FALSE_400,
      extraFields: "stripped",
      bodyCapBytes: null,
      automatedUa: "served",
      rateLimit: AI_RATE_LIMIT,
      expectSuccess: expectAiMatchSuccess,
      pii: { body: () => ({ query: PII_SENTENCE }), notEchoed: ["email", "phone", "url"] },
    },
  },
  {
    route: "brief",
    path: "/api/brief",
    module: briefRoute,
    methods: ["GET", "POST"],
    post: {
      valid: validBrief,
      invalid: [
        ["missing company", { ...validBrief(), company: undefined }],
        ["company longer than 80 characters", { ...validBrief(), company: "c".repeat(81) }],
        ["unknown role track", { ...validBrief(), roleTrack: "manager" }],
        ["intro longer than 500 characters", { ...validBrief(), intro: "i".repeat(501) }],
        ["no project slugs", { ...validBrief(), slugs: [] }],
        ["five project slugs", { ...validBrief(), slugs: ["connect", "connect", "connect", "connect", "connect"] }],
        ["a slug that is not a current project", { ...validBrief(), slugs: ["not-a-project"] }],
        ["unsupported locale", { ...validBrief(), locale: "fr" }],
        ["a JSON null", null],
      ],
      badJson: OK_FALSE_400,
      schemaFailure: OK_FALSE_400,
      extraFields: "stripped",
      bodyCapBytes: null,
      automatedUa: "served",
      rateLimit: null,
      expectSuccess: expectBriefCreated,
    },
    get: {
      request: () => getRequest(`/api/brief?id=${encodeURIComponent(encodeStatelessBrief(STORED_BRIEF))}`),
      cacheControl: null,
      expectSuccess: async (res) => {
        expect(res.status).toBe(200);
        const body = await readJson(res);
        expect(body).toMatchObject({ ok: true, mode: "stateless", views: null });
        expect(body.payload).toEqual(STORED_BRIEF);
      },
    },
  },
  {
    route: "contact",
    path: "/api/contact",
    module: contactRoute,
    methods: ["POST"],
    post: {
      valid: validContact,
      invalid: [
        ["empty name", { ...validContact(), name: "   " }],
        ["name longer than 80 characters", { ...validContact(), name: "n".repeat(81) }],
        ["malformed email", { ...validContact(), email: "not-an-email" }],
        ["message shorter than 10 characters", { ...validContact(), message: "Too short" }],
        ["message longer than 2,000 characters", { ...validContact(), message: "m".repeat(2001) }],
        ["unsupported locale", { ...validContact(), locale: "fr" }],
        ["a JSON null", null],
      ],
      badJson: OK_FALSE_400,
      schemaFailure: OK_FALSE_400,
      extraFields: "stripped",
      bodyCapBytes: null,
      automatedUa: "served",
      rateLimit: { limit: 3, rejection: { status: 429, style: "ok-false" } },
      expectSuccess: expectContactFallback,
      // The visitor's own message comes back inside mailtoHref on purpose (it
      // opens their mail client), so only the address they typed is checked.
      pii: { body: () => ({ ...validContact(), email: PII.email }), notEchoed: ["email"] },
    },
  },
  {
    route: "errors",
    path: "/api/errors",
    module: errorsRoute,
    methods: ["GET", "POST"],
    post: {
      valid: validError,
      invalid: [
        ["unknown kind", { ...validError(), kind: "warning" }],
        ["empty message", { ...validError(), message: "   " }],
        ["message longer than 500 characters", { ...validError(), message: "m".repeat(501) }],
        ["frame longer than 200 characters", { ...validError(), frame: `/${"f".repeat(200)}` }],
        ["unknown route group", { ...validError(), routeGroup: "admin" }],
        ["a JSON null", null],
      ],
      badJson: OK_FALSE_400,
      schemaFailure: OK_FALSE_400,
      extraFields: "rejected",
      bodyCapBytes: MAX_BEACON_BYTES,
      automatedUa: "acknowledged-not-stored",
      rateLimit: null,
      expectSuccess: expectStored,
      storedCount: errorsTotal,
      // The scrubber removes addresses, tokens and query strings. It keeps URL
      // paths and does not look for phone numbers, so only the email is checked.
      pii: {
        body: () => ({ ...validError(), message: `Failed for ${PII.email}` }),
        notEchoed: ["email"],
        readBack: () => errorsRoute.GET(),
      },
    },
    get: {
      request: () => getRequest("/api/errors"),
      cacheControl: "no-store",
      expectSuccess: async (res) => {
        expect(res.status).toBe(200);
        const body = await readJson(res);
        expect(body).toMatchObject({ ok: true, summary: { source: "memory", total: 0 } });
      },
    },
  },
  {
    route: "mcp",
    path: "/api/mcp",
    module: mcpRoute,
    methods: ["OPTIONS", "POST"],
    post: {
      valid: validMcp,
      invalid: [
        ["wrong jsonrpc version", { ...validMcp(), jsonrpc: "1.0" }],
        ["missing jsonrpc", { id: 1, method: "tools/list" }],
        ["unknown method", { ...validMcp(), method: "resources/list" }],
        ["params that are not an object", { ...validMcp(), params: [1, 2] }],
        ["a JSON null", null],
      ],
      badJson: { status: 400, style: "json-rpc", code: -32700 },
      // MCP answers an invalid envelope inside a 200, as a JSON-RPC error.
      schemaFailure: { status: 200, style: "json-rpc", code: -32600, echoesId: true },
      extraFields: "rejected",
      bodyCapBytes: null,
      automatedUa: "served",
      rateLimit: { limit: 40, rejection: { status: 429, style: "json-rpc", code: -32029 } },
      expectSuccess: expectMcpToolsList,
      pii: {
        body: () => ({
          jsonrpc: "2.0",
          id: 7,
          method: "tools/call",
          params: { name: "search_portfolio_evidence", arguments: { query: PII_SENTENCE } },
        }),
        notEchoed: ["email", "phone", "url"],
      },
    },
  },
  {
    route: "vitals",
    path: "/api/vitals",
    module: vitalsRoute,
    methods: ["GET", "POST"],
    post: {
      valid: validVital,
      invalid: [
        ["unknown metric", { ...validVital(), metric: "FID" }],
        ["negative value", { ...validVital(), value: -1 }],
        ["value over 60 seconds", { ...validVital(), value: 60001 }],
        ["value that is not a number", { ...validVital(), value: "1234" }],
        ["unknown route group", { ...validVital(), routeGroup: "admin" }],
        ["unknown interaction target", { ...validVital(), interactionTarget: "navbar" }],
        ["attribution for a different metric", { ...validVital(), attribution: { shift: 0.1 } }],
        ["a JSON null", null],
      ],
      badJson: OK_FALSE_400,
      schemaFailure: OK_FALSE_400,
      extraFields: "rejected",
      bodyCapBytes: null,
      automatedUa: "acknowledged-not-stored",
      rateLimit: null,
      expectSuccess: expectStored,
      storedCount: vitalsSampleCount,
      pii: {
        body: () => ({
          metric: "CLS",
          value: 0.2,
          routeGroup: "home",
          attribution: { target: `a[href="mailto:${PII.email}"]`, shift: 0.2 },
        }),
        notEchoed: ["email"],
        readBack: () => vitalsRoute.GET(),
      },
    },
    get: {
      request: () => getRequest("/api/vitals"),
      cacheControl: null,
      expectSuccess: async (res) => {
        expect(res.status).toBe(200);
        const body = await readJson(res);
        expect(body).toMatchObject({ ok: true, summary: { source: "memory", sampleCount: 0 } });
      },
    },
  },
];

const MALFORMED_JSON = [
  ["an empty body", ""],
  ["a truncated object", '{"query":'],
  ["unquoted keys", "{query: 1}"],
  ["a bare word", "hello"],
] as const;

const AUTOMATED_AGENTS = [
  ["curl", CURL_UA],
  ["a search crawler", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"],
  ["headless Chrome", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36"],
  ["no user agent at all", null],
] as const;

let networkGuard: ReturnType<typeof enterHermeticEnv>;

beforeEach(() => {
  networkGuard = enterHermeticEnv();
});

afterEach(() => {
  // With no backend configured, no route may reach the network.
  if (globalThis.fetch === networkGuard) expect(networkGuard).not.toHaveBeenCalled();
  leaveHermeticEnv();
});

describe("the contract table", () => {
  it("has exactly one row for every route handler under app/api/", () => {
    const apiDir = path.resolve(__dirname, "../../app/api");
    const routes = readdirSync(apiDir, { recursive: true, encoding: "utf8" })
      .map((file) => file.split(path.sep).join("/"))
      .filter((file) => /(^|\/)route\.(ts|tsx|js)$/.test(file))
      .map((file) => file.replace(/\/route\.(ts|tsx|js)$/, ""))
      .sort();
    expect(CONTRACTS.map((c) => c.route).sort()).toEqual(routes);
    expect(new Set(CONTRACTS.map((c) => c.path)).size).toBe(CONTRACTS.length);
  });
});

describe.each(CONTRACTS)("$path", (contract) => {
  it(`exports only ${contract.methods.join(", ")}; Next answers 405 for any other method`, () => {
    // Verified on production 2026-12-11: GET /api/contact, /api/mcp and
    // /api/ai/match return 405. The handler list is what decides that.
    const exported = Object.keys(contract.module).filter((key): key is HttpMethod =>
      (HTTP_METHODS as readonly string[]).includes(key)
    );
    expect(exported.sort()).toEqual([...contract.methods].sort());
    for (const method of exported) expect(typeof handler(contract, method)).toBe("function");
  });

  const post = contract.post;
  if (post) {
    describe("POST", () => {
      const send = (req: Request) => handler(contract, "POST")(req);

      it.each(MALFORMED_JSON)("rejects malformed JSON: %s", async (_label, raw) => {
        await expectRejection(await send(postRaw(contract.path, raw)), post.badJson);
      });

      it.each(post.invalid)("rejects a body that fails the schema: %s", async (_label, body) => {
        await expectRejection(await send(postJson(contract.path, body)), post.schemaFailure, body);
      });

      if (post.extraFields === "rejected") {
        it("rejects a field outside the schema", async () => {
          const body = { ...post.valid(), unexpected: "field" };
          await expectRejection(await send(postJson(contract.path, body)), post.schemaFailure, body);
        });
      } else {
        it("drops a field outside the schema and still answers", async () => {
          await post.expectSuccess(await send(postJson(contract.path, { ...post.valid(), unexpected: "field" })));
        });
      }

      const cap = post.bodyCapBytes;
      if (cap !== null) {
        it(`accepts a body of exactly ${cap} bytes`, async () => {
          await post.expectSuccess(await send(postRaw(contract.path, padJsonToBytes(post.valid(), cap))));
        });

        it(`answers 413 for a body of ${cap + 1} bytes, before parsing it`, async () => {
          const res = await send(postRaw(contract.path, padJsonToBytes(post.valid(), cap + 1)));
          await expectRejection(res, { status: 413, style: "ok-false" });
          // Over the cap, even malformed JSON gets 413 rather than 400.
          const junk = await send(postRaw(contract.path, "{".repeat(cap + 1)));
          expect(junk.status).toBe(413);
        });
      } else {
        it("has no body cap of its own: a body padded past 64 KB is judged by its schema alone", async () => {
          const res = await send(postRaw(contract.path, padJsonToBytes(post.valid(), 64 * 1024 + 1)));
          await post.expectSuccess(res);
        });
      }

      if (post.automatedUa === "acknowledged-not-stored") {
        it.each(AUTOMATED_AGENTS)("acknowledges %s without storing anything", async (_label, ua) => {
          const res = await send(postJson(contract.path, post.valid(), { ua }));
          expect(res.status).toBe(200);
          expect(await readJson(res)).toEqual({ ok: true, stored: false });
          expect(await post.storedCount!()).toBe(0);
        });

        it("still validates the body before looking at the user agent", async () => {
          const res = await send(postJson(contract.path, { nope: true }, { ua: CURL_UA }));
          await expectRejection(res, post.schemaFailure);
        });

        it("stores a report from a browser", async () => {
          await post.expectSuccess(await send(postJson(contract.path, post.valid())));
          expect(await post.storedCount!()).toBe(1);
        });
      } else {
        it("serves a script or crawler the same as a browser", async () => {
          await post.expectSuccess(await send(postJson(contract.path, post.valid(), { ua: CURL_UA })));
        });
      }

      const limit = post.rateLimit;
      if (limit) {
        it(`allows ${limit.limit} requests per IP, counted before the body is parsed, then answers 429`, async () => {
          for (let i = 0; i < limit.limit; i += 1) {
            const res = await send(postRaw(contract.path, "{", { ip: "198.51.100.20" }));
            expect(res.status).toBe(post.badJson.status);
          }
          const blocked = await send(postJson(contract.path, post.valid(), { ip: "198.51.100.20" }));
          await expectRejection(blocked, limit.rejection);
          // Another address has its own budget.
          await post.expectSuccess(await send(postJson(contract.path, post.valid(), { ip: "198.51.100.21" })));
        });
      } else {
        it("has no per-IP rate limit", async () => {
          for (let i = 0; i < 45; i += 1) {
            const res = await send(postRaw(contract.path, "{", { ip: "198.51.100.30" }));
            expect(res.status).toBe(post.badJson.status);
          }
        });
      }

      it("answers a valid body with the documented success shape", async () => {
        await post.expectSuccess(await send(postJson(contract.path, post.valid())));
      });

      const pii = post.pii;
      if (pii) {
        it(`never sends back the ${pii.notEchoed.join(", ")} it was given`, async () => {
          const res = await send(postJson(contract.path, pii.body()));
          expect(res.status).toBe(200);
          const texts = [await res.text()];
          if (pii.readBack) texts.push(await (await pii.readBack()).text());
          for (const text of texts) {
            for (const field of pii.notEchoed) expect(text).not.toContain(PII_NEEDLES[field]);
          }
        });
      }
    });
  }

  const get = contract.get;
  if (get) {
    describe("GET", () => {
      it(
        get.cacheControl === null
          ? "sets no Cache-Control of its own (Next's default applies)"
          : `sends Cache-Control: ${get.cacheControl}`,
        async () => {
          const res = await handler(contract, "GET")(get.request());
          expect(res.headers.get("cache-control")).toBe(get.cacheControl);
        }
      );

      it("answers with the documented success shape", async () => {
        await get.expectSuccess(await handler(contract, "GET")(get.request()));
      });
    });
  }
});

// --- Promises that only one route makes ---------------------------------------

describe("/api/ai/* share one rate-limit budget", () => {
  it("counts /api/ai/match and /api/ai/critique against the same 20 requests an hour", async () => {
    const ip = "198.51.100.40";
    for (let i = 0; i < 20; i += 1) {
      const res = await matchRoute.POST(postRaw("/api/ai/match", "{", { ip }));
      expect(res.status).toBe(400);
    }
    const critique = await critiqueRoute.POST(postJson("/api/ai/critique", { query: AI_QUERY }, { ip }));
    expect(critique.status).toBe(429);
    expect(critique.headers.get("content-type")).toBe("application/json");
  });
});

describe("/api/ai/critique", () => {
  it("falls back to a known red-team deck when caseSlug is unknown", async () => {
    const res = await critiqueRoute.POST(
      postJson("/api/ai/critique", { query: AI_QUERY, caseSlug: "no-such-case" })
    );
    const events = parseSse(await res.text());
    const meta = events[0]!.data as { primarySlug: string };
    expect(meta.primarySlug).not.toBe("no-such-case");
    expect(events.some((e) => e.event === "redteam")).toBe(true);
  });

  it("reports how many pieces of personal data it removed from the query", async () => {
    const res = await critiqueRoute.POST(postJson("/api/ai/critique", { query: PII_SENTENCE }));
    const meta = parseSse(await res.text())[0]!.data as { redactedCount: number };
    expect(meta.redactedCount).toBeGreaterThanOrEqual(3);
  });
});

describe("/api/ai/match", () => {
  it("reports how many pieces of personal data it removed from the query", async () => {
    const res = await matchRoute.POST(postJson("/api/ai/match", { query: PII_SENTENCE }));
    const body = (await res.json()) as { redactedCount: number };
    expect(body.redactedCount).toBeGreaterThanOrEqual(3);
  });

  it("answers zh with zh titles and /zh links", async () => {
    const res = await matchRoute.POST(postJson("/api/ai/match", { query: "硬件原型 交互设计 设计工程", locale: "zh" }));
    await expectAiMatchSuccess(res.clone());
    const body = (await res.json()) as { matches: Array<{ citations: Array<{ href: string }> }> };
    for (const match of body.matches) {
      for (const citation of match.citations) expect(citation.href.startsWith("/zh")).toBe(true);
    }
  });
});

describe("/api/brief", () => {
  const SECRET = "contract-test-secret";

  it("is open when PORTFOLIO_ADMIN_SECRET is unset, and closed once it is set", async () => {
    expect((await briefRoute.POST(postJson("/api/brief", validBrief()))).status).toBe(200);
    process.env.PORTFOLIO_ADMIN_SECRET = SECRET;
    await expectRejection(await briefRoute.POST(postJson("/api/brief", validBrief())), {
      status: 401,
      style: "ok-false",
    });
  });

  it("checks the secret before reading the body", async () => {
    process.env.PORTFOLIO_ADMIN_SECRET = SECRET;
    const res = await briefRoute.POST(postRaw("/api/brief", "{not json"));
    expect(res.status).toBe(401);
  });

  it.each([
    ["a wrong secret of the same length", { authorization: `Bearer ${"x".repeat(SECRET.length)}` }],
    ["a prefix of the secret", { authorization: `Bearer ${SECRET.slice(0, 6)}` }],
    ["the secret without the Bearer scheme", { authorization: SECRET }],
    ["an empty x-admin-secret", { "x-admin-secret": "" }],
  ])("refuses %s", async (_label, headers) => {
    process.env.PORTFOLIO_ADMIN_SECRET = SECRET;
    const res = await briefRoute.POST(postJson("/api/brief", validBrief(), { headers }));
    expect(res.status).toBe(401);
  });

  it.each([
    ["a Bearer token", { authorization: `Bearer ${SECRET}` }],
    ["the x-admin-secret header", { "x-admin-secret": SECRET }],
  ])("accepts the secret as %s", async (_label, headers) => {
    process.env.PORTFOLIO_ADMIN_SECRET = SECRET;
    await expectBriefCreated(await briefRoute.POST(postJson("/api/brief", validBrief(), { headers })));
  });

  it("checks stateless signatures only once a secret is set", async () => {
    // Without a secret, briefs are unsigned and any well-formed token reads back.
    const unsigned = encodeStatelessBrief(STORED_BRIEF);
    expect((await briefRoute.GET(getRequest(`/api/brief?id=${unsigned}`))).status).toBe(200);

    process.env.PORTFOLIO_ADMIN_SECRET = SECRET;
    const signed = encodeStatelessBrief(STORED_BRIEF, SECRET);
    expect((await briefRoute.GET(getRequest(`/api/brief?id=${signed}`))).status).toBe(200);
    const tampered = `${signed.slice(0, -1)}${signed.endsWith("A") ? "B" : "A"}`;
    for (const forged of [unsigned, encodeStatelessBrief(STORED_BRIEF, "other-secret"), tampered]) {
      await expectRejection(await briefRoute.GET(getRequest(`/api/brief?id=${forged}`)), {
        status: 404,
        style: "ok-false",
      });
    }
  });

  it("stores a brief in KV for 60 days under a short id when KV is configured, and reads it back with views", async () => {
    const kv = installFakeUpstash();
    const res = await briefRoute.POST(postJson("/api/brief", validBrief()));
    const created = await readJson(res);
    expect(created).toMatchObject({ ok: true, mode: "kv" });
    const id = String(created.id);
    expect(id).toMatch(/^[A-Za-z0-9_-]{6,32}$/);
    expect(id.startsWith("s_")).toBe(false);
    expect(created.url).toBe(`/en/brief/${id}`);
    expect(kv.ttls.get(`brief:v1:${id}`)).toBe(60 * 60 * 24 * 60);

    kv.hashes.set(`brief:views:${id}`, new Map([["count", "2"], ["lastViewedAt", "2026-12-11T08:00:00.000Z"]]));
    const read = await readJson(await briefRoute.GET(getRequest(`/api/brief?id=${id}`)));
    expect(read).toMatchObject({
      ok: true,
      mode: "kv",
      id,
      payload: validBrief(),
      views: { count: 2, lastViewedAt: "2026-12-11T08:00:00.000Z" },
    });
  });

  it("falls back to a stateless brief when KV is configured but the write fails", async () => {
    installFakeUpstash().fetchMock.mockImplementation(async () => new Response("", { status: 503 }));
    await expectBriefCreated(await briefRoute.POST(postJson("/api/brief", validBrief())));
  });

  it("answers 404 for a short id that KV does not hold", async () => {
    installFakeUpstash();
    await expectRejection(await briefRoute.GET(getRequest("/api/brief?id=abcdef123")), { status: 404, style: "ok-false" });
  });

  it("round-trips a stateless brief through POST and GET", async () => {
    const created = (await (await briefRoute.POST(postJson("/api/brief", validBrief()))).json()) as { id: string };
    const res = await briefRoute.GET(getRequest(`/api/brief?id=${encodeURIComponent(created.id)}`));
    const body = (await res.json()) as { ok: boolean; payload: BriefPayload };
    expect(body.ok).toBe(true);
    expect(body.payload).toMatchObject(validBrief());
    expect(Number.isNaN(Date.parse(body.payload.createdAt))).toBe(false);
  });

  it.each([
    ["no id", "/api/brief", 400],
    ["a blank id", "/api/brief?id=%20%20", 400],
    ["a stateless id whose payload is not a brief", `/api/brief?id=s_${Buffer.from('{"c":1}').toString("base64url")}`, 404],
    ["a stateless id that is not base64 JSON", "/api/brief?id=s_%25%25%25", 404],
    ["a short id while KV is not configured", "/api/brief?id=abcdef123", 404],
    ["an id that is neither form", "/api/brief?id=..%2F..%2Fetc", 404],
  ])("GET answers %s with the right error", async (_label, url, status) => {
    await expectRejection(await briefRoute.GET(getRequest(url)), { status, style: "ok-false" });
  });
});

describe("/api/contact", () => {
  it("keeps a message in KV for 30 days and sends the webhook no personal data", async () => {
    const webhookBodies: unknown[] = [];
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/contact";
    const kv = installFakeUpstash(async (url, init) => {
      expect(url).toBe("https://hooks.example.test/contact");
      webhookBodies.push(JSON.parse(String(init?.body)));
      return new Response(null, { status: 204 });
    });
    const res = await contactRoute.POST(postJson("/api/contact", { ...validContact(), email: PII.email }));
    expect(await readJson(res)).toMatchObject({ ok: true, mode: "kv" });

    const keys = [...kv.strings.keys()].filter((key) => key.startsWith("contact:msg:"));
    expect(keys).toHaveLength(1);
    expect(kv.ttls.get(keys[0]!)).toBe(60 * 60 * 24 * 30);
    expect(JSON.parse(kv.strings.get(keys[0]!)!)).toMatchObject({ email: PII.email, name: "Ada Example" });

    expect(webhookBodies).toEqual([
      expect.objectContaining({ event: "portfolio.contact", locale: "en", companyOrRole: "Example Studio", kvSaved: true }),
    ]);
    const hook = JSON.stringify(webhookBodies);
    for (const secret of [PII.email, "Ada Example", "design engineering role"]) expect(hook).not.toContain(secret);
  });

  it("reports the webhook when only the webhook worked, and the fallback when nothing did", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/contact";
    installFakeUpstash().fetchMock.mockImplementation(
      async (input: RequestInfo | URL) =>
        String(input).startsWith("https://hooks.example.test") ? new Response(null, { status: 200 }) : new Response("", { status: 500 })
    );
    expect(await readJson(await contactRoute.POST(postJson("/api/contact", validContact())))).toMatchObject({ mode: "webhook" });

    installFakeUpstash().fetchMock.mockImplementation(async () => {
      throw new TypeError("fetch failed");
    });
    await expectContactFallback(await contactRoute.POST(postJson("/api/contact", validContact(), { ip: "203.0.113.11" })));
  });

  it("accepts a filled honeypot silently and sends nothing anywhere", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/contact";
    const res = await contactRoute.POST(postJson("/api/contact", { ...validContact(), website: "https://spam.test" }));
    expect(await readJson(res)).toEqual({ ok: true, mode: "ignored" });
    expect(networkGuard).not.toHaveBeenCalled();
  });

  it("builds the mailto link to the site's address, never the visitor's", async () => {
    const res = await contactRoute.POST(postJson("/api/contact", validContact()));
    const href = String((await readJson(res)).mailtoHref);
    expect(href).toMatch(/^mailto:[^?]+@[^?]+\?subject=/);
    expect(href).not.toContain("ada%40example.com");
    expect(href).not.toContain("ada@example.com");
  });
});

describe("/api/errors", () => {
  it("counts the cap in bytes, not characters", async () => {
    // 500 three-byte characters: within the schema, but the padded body is
    // under the cap in characters and over it in bytes.
    const body = { ...validError(), message: "错".repeat(500) };
    const json = JSON.stringify(body);
    const raw = json + " ".repeat(MAX_BEACON_BYTES - json.length);
    expect(raw.length).toBe(MAX_BEACON_BYTES);
    expect(new TextEncoder().encode(raw).length).toBeGreaterThan(MAX_BEACON_BYTES);
    expect((await errorsRoute.POST(postRaw("/api/errors", raw))).status).toBe(413);
  });

  it("drops query strings and tokens before the report reaches the public summary", async () => {
    const message = `Failed to fetch ${PII.url} with Bearer abc.def.ghi`;
    await expectStored(await errorsRoute.POST(postJson("/api/errors", { ...validError(), message })));
    const text = await (await errorsRoute.GET()).text();
    expect(text).not.toContain("session=abc123");
    expect(text).not.toContain("abc.def.ghi");
  });
});

describe("/api/mcp", () => {
  const CORS = {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "Content-Type, Mcp-Session-Id",
    "cache-control": "private, no-store",
  };

  function expectCors(res: Response) {
    for (const [name, value] of Object.entries(CORS)) expect(res.headers.get(name)).toBe(value);
  }

  it("answers a CORS preflight with 204, no body and the allowed methods", async () => {
    const res = await mcpRoute.OPTIONS();
    expect(res.status).toBe(204);
    expect(res.headers.get("allow")).toBe("POST, OPTIONS");
    expectCors(res);
    expect(await res.text()).toBe("");
  });

  it("sends the CORS headers on errors and on the rate-limit answer too", async () => {
    expectCors(await mcpRoute.POST(postRaw("/api/mcp", "{", { ip: "198.51.100.50" })));
    for (let i = 0; i < 40; i += 1) await mcpRoute.POST(postRaw("/api/mcp", "{", { ip: "198.51.100.51" }));
    const limited = await mcpRoute.POST(postJson("/api/mcp", validMcp(), { ip: "198.51.100.51" }));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("x-ratelimit-remaining")).toBe("0");
    expectCors(limited);
  });

  it("counts down X-RateLimit-Remaining", async () => {
    const seen: Array<string | null> = [];
    for (let i = 0; i < 3; i += 1) {
      seen.push((await mcpRoute.POST(postJson("/api/mcp", validMcp(), { ip: "198.51.100.52" }))).headers.get("x-ratelimit-remaining"));
    }
    expect(seen).toEqual(["39", "38", "37"]);
  });

  it("answers initialize with the protocol version it implements", async () => {
    const res = await mcpRoute.POST(postJson("/api/mcp", { jsonrpc: "2.0", id: "init-1", method: "initialize", params: {} }));
    const body = await readJson(res);
    expect(body).toMatchObject({ jsonrpc: "2.0", id: "init-1", result: { protocolVersion: "2025-03-26" } });
  });

  // MCP 2025-03-26, Streamable HTTP: when the POST body is only notifications,
  // "the server MUST return HTTP status code 202 Accepted with no body".
  // JSON-RPC 2.0 also forbids replying to a notification.
  it.each([
    ["notifications/initialized", { jsonrpc: "2.0", method: "notifications/initialized" }],
    ["notifications/cancelled", { jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 3 } }],
    ["a known method sent without an id", { jsonrpc: "2.0", method: "tools/list" }],
  ])("answers the notification %s with 202 and no body", async (_label, body) => {
    const res = await mcpRoute.POST(postJson("/api/mcp", body));
    expect(res.status).toBe(202);
    expect(await res.text()).toBe("");
    expectCors(res);
  });

  it("still answers a request whose id is null, since that is not a notification", async () => {
    const res = await mcpRoute.POST(postJson("/api/mcp", { jsonrpc: "2.0", id: null, method: "ping" }));
    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ jsonrpc: "2.0", id: null, result: {} });
  });

  // JSON-RPC 2.0: "If there was an error in detecting the id in the Request
  // object (e.g. Parse error/Invalid Request), it MUST be Null."
  it.each([
    ["an object", { contact: PII.email }],
    ["an array", [1, 2]],
    ["a boolean", true],
  ])("answers an invalid request with id null when its id is %s", async (_label, id) => {
    const res = await mcpRoute.POST(postJson("/api/mcp", { jsonrpc: "2.0", id, method: "tools/list" }));
    const body = await readJson(res);
    expect(body.id).toBeNull();
    expect((body.error as { code: number }).code).toBe(-32600);
    expect(JSON.stringify(body)).not.toContain(PII.email);
  });

  it("keeps a readable string or number id on an invalid request", async () => {
    const res = await mcpRoute.POST(postJson("/api/mcp", { jsonrpc: "2.0", id: "req-9", method: "nope" }));
    expect((await readJson(res)).id).toBe("req-9");
  });

  it("does not accept JSON-RPC batches yet", async () => {
    // MCP 2025-03-26 says servers MUST accept batches. This route does not;
    // it answers -32600. Pinned here so the gap is visible, not fixed by accident.
    const res = await mcpRoute.POST(postJson("/api/mcp", [validMcp(), { ...validMcp(), id: 2 }]));
    expect(res.status).toBe(200);
    expect(((await readJson(res)).error as { code: number }).code).toBe(-32600);
  });
});
