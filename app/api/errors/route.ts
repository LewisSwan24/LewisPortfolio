import { NextResponse } from "next/server";
import { errorFingerprint, scrubFrame, scrubMessage } from "@/lib/error-scrub";
import {
  ErrorBeaconSchema,
  getMemoryErrorSnapshot,
  MAX_BEACON_BYTES,
  recordClientErrorInMemory,
  summarizeErrors,
} from "@/lib/error-store";
import { kvReadClientErrors, kvRecordClientError } from "@/lib/server/errors-kv";
import { isAutomatedUserAgent } from "@/lib/vitals-filter";

// v7.1 block 7: client error reports. The browser already scrubs; the server
// scrubs again and computes the fingerprint itself, because a client can send
// anything. Messages are shown on the public /lab page.

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let text: string;
  try {
    text = await req.text();
  } catch {
    return NextResponse.json({ ok: false, error: "Unreadable body." }, { status: 400 });
  }
  if (new TextEncoder().encode(text).length > MAX_BEACON_BYTES) {
    return NextResponse.json({ ok: false, error: "Body too large." }, { status: 413 });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = ErrorBeaconSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Strict schema validation failed." }, { status: 400 });
  }

  // Crawlers, CI and lab runs are acknowledged but not counted.
  if (isAutomatedUserAgent(req.headers.get("user-agent"))) {
    return NextResponse.json({ ok: true, stored: false });
  }

  const message = scrubMessage(parsed.data.message);
  const frame = scrubFrame(parsed.data.frame);
  const entry = {
    kind: parsed.data.kind,
    message,
    ...(frame ? { frame } : {}),
    routeGroup: parsed.data.routeGroup,
    fingerprint: errorFingerprint(parsed.data.kind, message, frame),
  };

  // Upstash when configured (shared, kept 30 days); this instance's memory otherwise.
  const kv = await kvRecordClientError(entry);
  const stored = kv === null ? recordClientErrorInMemory(entry) : kv === "stored";
  return NextResponse.json({ ok: true, stored });
}

export async function GET() {
  const snapshot = await kvReadClientErrors();
  const summary = snapshot ? summarizeErrors(snapshot, "kv") : summarizeErrors(getMemoryErrorSnapshot(), "memory");
  return NextResponse.json({ ok: true, summary }, { headers: { "Cache-Control": "no-store" } });
}
