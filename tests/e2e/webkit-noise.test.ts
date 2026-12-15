import { describe, expect, it } from "vitest";
import { isWebKitCutOffFetch } from "../../e2e/webkit-noise";

const BASE = "http://localhost:3100";

// Messages copied from the WebKit nightly runs of 10 Dec 2026.
const CUT_OFF = [
  "Failed to fetch RSC payload for http://localhost:3100/projects/maze. Falling back to browser navigation. TypeError: Load failed",
  "Failed to load web vitals: ChunkLoadError: Loading chunk 7419 failed.",
  "/localhost:3100/resume?_rsc=tnW__lektU0DHVoo due to access control checks.",
  "/localhost:3100/projects/maze/after-architecture.zh.svg due to access control checks.",
  "/localhost:3100/sw.js due to access control checks.",
];

describe("isWebKitCutOffFetch", () => {
  it.each(CUT_OFF)("treats %s as noise in WebKit", (text) => {
    expect(isWebKitCutOffFetch("webkit", BASE, text)).toBe(true);
  });

  it.each(CUT_OFF)("keeps %s in Chromium and Firefox", (text) => {
    expect(isWebKitCutOffFetch("chromium", BASE, text)).toBe(false);
    expect(isWebKitCutOffFetch("firefox", BASE, text)).toBe(false);
  });

  it("keeps an access-control failure on another origin", () => {
    expect(isWebKitCutOffFetch("webkit", BASE, "/cdn.example.com/x.js due to access control checks.")).toBe(false);
  });

  it("keeps an access-control failure when the base URL is unknown", () => {
    expect(isWebKitCutOffFetch("webkit", undefined, "/localhost:3100/sw.js due to access control checks.")).toBe(false);
  });

  it("keeps real page errors", () => {
    for (const text of [
      "TypeError: undefined is not an object (evaluating 'a.b')",
      "[object Event]",
      "Error: e2e for [email]",
      "Failed to fetch RSC payload for http://localhost:3100/x. TypeError: Some other reason",
    ]) {
      expect(isWebKitCutOffFetch("webkit", BASE, text)).toBe(false);
    }
  });
});
