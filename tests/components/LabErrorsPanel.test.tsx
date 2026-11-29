// v7.1 block 7: the /lab client-errors panel, and the error boundary that
// feeds it. Messages shown here are the scrubbed ones /api/errors keeps.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { LabErrorsPanel } from "@/components/lab/LabErrorsPanel";
import { ErrorBoundary } from "@/components/providers/ErrorBoundary";
import { buildErrorDailySeries, errorBarGeometry } from "@/lib/error-dashboard";
import { resetClientErrorsForTests } from "@/lib/client-errors";

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

function summary(overrides: Record<string, unknown> = {}) {
  return {
    source: "kv",
    windowDays: 30,
    total: 7,
    daily: [
      { day: "2026-11-27", count: 2 },
      { day: "2026-11-29", count: 5 },
    ],
    top: [
      {
        fingerprint: "0a1b2c3d",
        kind: "error",
        message: "TypeError: Cannot read properties of null (reading 'scrollTop')",
        frame: "/_next/static/chunks/app/page.js:1:4567",
        routeGroup: "case",
        count: 5,
        firstSeen: "2026-11-27",
        lastSeen: "2026-11-29",
      },
      {
        fingerprint: "ffee0011",
        kind: "unhandledrejection",
        message: "Failed to fetch https://lewisdong.dev/api/brief",
        routeGroup: "hire",
        count: 2,
        firstSeen: "2026-11-27",
        lastSeen: "2026-11-27",
      },
    ],
    ...overrides,
  };
}

function mockApi(body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ ok: true, summary: body }), { status: 200 })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LabErrorsPanel", () => {
  it("renders nothing when the endpoint fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    const { container } = render(<LabErrorsPanel locale="en" />);
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing for an empty in-memory store, which cannot vouch for zero", async () => {
    mockApi(summary({ source: "memory", total: 0, daily: [], top: [] }));
    const { container } = render(<LabErrorsPanel locale="en" />);
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });

  it("says plainly that no errors were recorded when the shared store is empty", async () => {
    mockApi(summary({ total: 0, daily: [], top: [] }));
    render(<LabErrorsPanel locale="en" />);
    const region = await screen.findByRole("region", { name: "Client errors" });
    expect(region.textContent).toContain("No client errors recorded in the last 30 days.");
    expect(within(region).queryByRole("table")).toBeNull();
  });

  it("lists the top errors with their scrubbed message, kind, page group, count and last seen", async () => {
    mockApi(summary());
    render(<LabErrorsPanel locale="en" />);
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain("TypeError: Cannot read properties of null (reading 'scrollTop')");
    expect(rows[0].textContent).toContain("Uncaught error");
    expect(rows[0].textContent).toContain("Case pages");
    expect(rows[0].textContent).toContain("/_next/static/chunks/app/page.js:1:4567");
    expect(rows[0].textContent).toContain("5");
    expect(rows[0].textContent).toContain("2026-11-29");
    expect(rows[1].textContent).toContain("Unhandled rejection");
    expect(rows[1].textContent).toContain("Hire & CV");
    const region = screen.getByRole("region", { name: "Client errors" });
    expect(region.textContent).toMatch(/Last 30 days · 7 reports · stored across all servers/);
  });

  it("draws one bar per day for the window, each with its date and count", async () => {
    mockApi(summary());
    render(<LabErrorsPanel locale="en" />);
    const chart = await screen.findByRole("img", { name: /Client errors per day/ });
    const titles = [...chart.querySelectorAll("title")].map((t) => t.textContent);
    expect(titles).toHaveLength(30);
    expect(titles).toContain("2026-11-29: 5");
    expect(titles).toContain("2026-11-28: 0");
  });

  it("is in Chinese on /zh", async () => {
    mockApi(summary());
    render(<LabErrorsPanel locale="zh" />);
    const region = await screen.findByRole("region", { name: "前端错误" });
    expect(region.textContent).toContain("最近 30 天");
    expect(region.textContent).toContain("未捕获错误");
    expect(region.textContent).toContain("案例页");
  });
});

describe("error dashboard helpers", () => {
  it("fills every day of the window, ending on the given day", () => {
    const series = buildErrorDailySeries([{ day: "2026-11-27", count: 2 }], "2026-11-29", 3);
    expect(series).toEqual([
      { day: "2026-11-27", count: 2 },
      { day: "2026-11-28", count: 0 },
      { day: "2026-11-29", count: 0 },
    ]);
  });

  it("scales bars to the busiest day and leaves a gap between them", () => {
    const bars = errorBarGeometry(
      [
        { day: "a", count: 0 },
        { day: "b", count: 4 },
        { day: "c", count: 2 },
      ],
      { width: 30, height: 40, gap: 2 },
    );
    expect(bars.map((b) => b.height)).toEqual([0, 40, 20]);
    expect(bars.map((b) => b.y)).toEqual([40, 0, 20]);
    expect(bars[1].x).toBe(10);
    expect(bars[1].width).toBe(8);
  });
});

describe("ErrorBoundary reporting", () => {
  let beacon: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetClientErrorsForTests();
    beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
    Object.defineProperty(navigator, "webdriver", { configurable: true, get: () => false });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetClientErrorsForTests();
  });

  it("sends a 'boundary' report when a child throws while rendering", async () => {
    function Broken(): never {
      throw new Error("render failed");
    }
    render(
      <ErrorBoundary fallback={<p>fallback</p>}>
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByText("fallback")).toBeTruthy();
    expect(beacon).toHaveBeenCalledTimes(1);
    const payload = JSON.parse(await readBlob(beacon.mock.calls[0][1] as Blob));
    expect(payload).toMatchObject({ kind: "boundary", message: "Error: render failed" });
  });
});
