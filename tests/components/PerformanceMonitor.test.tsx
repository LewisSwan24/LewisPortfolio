// v7.2 block 1: errors thrown while the page is still hydrating are reported.
// The listener used to be attached in a useEffect of the last component in the
// layout, which runs only after the whole page has hydrated; anything thrown
// before then (seen in WebKit on CI, where hydrating a case page is slow) was
// lost. It now listens as soon as the module loads in the browser.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let beacon: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.resetModules();
  beacon = vi.fn(() => true);
  Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
  Object.defineProperty(navigator, "webdriver", { configurable: true, get: () => false });
  window.history.replaceState(null, "", "/projects/walkie");
});

afterEach(async () => {
  const { resetClientErrorsForTests } = await import("@/lib/client-errors");
  resetClientErrorsForTests();
});

describe("PerformanceMonitor", () => {
  it("reports an uncaught error once its module has loaded, before React mounts it", async () => {
    await import("@/components/providers/PerformanceMonitor");
    window.dispatchEvent(new ErrorEvent("error", { message: "TypeError: early", error: new TypeError("early") }));
    expect(beacon).toHaveBeenCalledTimes(1);
    expect(beacon.mock.calls[0][0]).toBe("/api/errors");
  });

  it("reports an unhandled rejection before React mounts it", async () => {
    await import("@/components/providers/PerformanceMonitor");
    const event = new Event("unhandledrejection") as Event & { reason: unknown };
    event.reason = new Error("early rejection");
    window.dispatchEvent(event);
    expect(beacon).toHaveBeenCalledTimes(1);
  });
});
