// @vitest-environment node
// v7.1 block 7: an error message is shown on the public /lab page, so it is
// scrubbed twice (in the browser and again on the server) before it is kept.
import { describe, expect, it } from "vitest";
import {
  errorFingerprint,
  isExtensionSource,
  MAX_MESSAGE_LENGTH,
  scrubFrame,
  scrubMessage,
  topFrame,
} from "@/lib/error-scrub";

describe("scrubMessage", () => {
  it("drops query strings and fragments from URLs but keeps the path", () => {
    expect(scrubMessage("Failed to fetch https://lewisdong.dev/api/brief?id=abc123&token=xyz#top")).toBe(
      "Failed to fetch https://lewisdong.dev/api/brief",
    );
    expect(scrubMessage("Loading chunk 42 failed. (http://localhost:3000/_next/static/chunks/42.js?v=9)")).toBe(
      "Loading chunk 42 failed. (http://localhost:3000/_next/static/chunks/42.js)",
    );
  });

  it("replaces email-shaped text", () => {
    expect(scrubMessage("No account for jane.doe+cv@example.co.uk")).toBe("No account for [email]");
  });

  it("replaces JWTs, bearer tokens and long hex or base64 runs", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U";
    expect(scrubMessage(`bad token ${jwt}`)).toBe("bad token [token]");
    expect(scrubMessage("Authorization: Bearer sk_live_51Hx9AbCdEf")).toBe("Authorization: Bearer [token]");
    expect(scrubMessage("hash 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08 mismatch")).toBe(
      "hash [token] mismatch",
    );
    expect(scrubMessage("key QWxhZGRpbjpvcGVuIHNlc2FtZQ0K/abcdEFGH== rejected")).toBe("key [token] rejected");
  });

  it("leaves ordinary words, short numbers and identifiers alone", () => {
    const plain = "Cannot read properties of undefined (reading 'scrollTop') at CaseRail 12";
    expect(scrubMessage(plain)).toBe(plain);
    expect(scrubMessage("useLayoutEffectDoesNothingOnTheServerWarning")).toBe(
      "useLayoutEffectDoesNothingOnTheServerWarning",
    );
  });

  it("collapses whitespace and cuts long messages", () => {
    expect(scrubMessage("  a\n\n  b\t c  ")).toBe("a b c");
    const long = "x ".repeat(400);
    const out = scrubMessage(long);
    expect(out.length).toBeLessThanOrEqual(MAX_MESSAGE_LENGTH);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("topFrame", () => {
  it("reads the first frame of a Chrome stack, without origin or query", () => {
    const stack = [
      "TypeError: Cannot read properties of null (reading 'x')",
      "    at onScroll (https://lewisdong.dev/_next/static/chunks/app/page-1a2b.js?dpl=dpl_123:1:4567)",
      "    at HTMLDocument.<anonymous> (https://lewisdong.dev/_next/static/chunks/main.js:2:10)",
    ].join("\n");
    expect(topFrame(stack)).toBe("/_next/static/chunks/app/page-1a2b.js:1:4567");
  });

  it("reads Chrome frames without a function name", () => {
    expect(topFrame("Error: x\n    at https://lewisdong.dev/_next/static/chunks/9.js:3:7")).toBe(
      "/_next/static/chunks/9.js:3:7",
    );
  });

  it("reads Firefox and Safari stacks", () => {
    expect(topFrame("onScroll@https://lewisdong.dev/_next/static/chunks/app.js:1:200\n@https://x/y.js:1:1")).toBe(
      "/_next/static/chunks/app.js:1:200",
    );
    expect(topFrame("global code@https://lewisdong.dev/_next/static/chunks/s.js?x=1:10:5")).toBe(
      "/_next/static/chunks/s.js:10:5",
    );
  });

  it("skips frames it cannot place and returns undefined when none are left", () => {
    expect(topFrame("Error: x\n    at new Promise (<anonymous>)\n    at https://a.dev/b.js:1:2")).toBe("/b.js:1:2");
    expect(topFrame("Error: only a message")).toBeUndefined();
    expect(topFrame(undefined)).toBeUndefined();
    expect(topFrame(null)).toBeUndefined();
  });
});

describe("scrubFrame", () => {
  it("strips origin and query from a frame the client sent", () => {
    expect(scrubFrame("https://lewisdong.dev/_next/static/chunks/a.js?v=1:1:2")).toBe("/_next/static/chunks/a.js:1:2");
    expect(scrubFrame("/_next/static/chunks/a.js:1:2")).toBe("/_next/static/chunks/a.js:1:2");
  });

  it("drops anything that is not a path with line and column", () => {
    expect(scrubFrame("jane@example.com")).toBeUndefined();
    expect(scrubFrame("")).toBeUndefined();
    expect(scrubFrame(undefined)).toBeUndefined();
  });
});

describe("isExtensionSource", () => {
  it.each([
    ["chrome-extension://abcdef/content.js", true],
    ["moz-extension://1234/inject.js", true],
    ["safari-extension://com.x/script.js", true],
    ["safari-web-extension://abc/script.js", true],
    ["https://lewisdong.dev/_next/static/chunks/a.js", false],
    ["", false],
    [undefined, false],
  ])("%s → %s", (source, expected) => {
    expect(isExtensionSource(source)).toBe(expected);
  });
});

describe("errorFingerprint", () => {
  it("is a short hex string that is stable for the same error", () => {
    const a = errorFingerprint("error", "Cannot read x", "/a.js:1:2");
    expect(a).toMatch(/^[0-9a-f]{8}$/);
    expect(errorFingerprint("error", "Cannot read x", "/a.js:1:2")).toBe(a);
  });

  it("groups messages that differ only in numbers", () => {
    expect(errorFingerprint("error", "Loading chunk 42 failed", "/a.js:1:2")).toBe(
      errorFingerprint("error", "Loading chunk 97 failed", "/a.js:1:2"),
    );
  });

  it("separates different kinds, messages and frames", () => {
    const base = errorFingerprint("error", "x", "/a.js:1:2");
    expect(errorFingerprint("unhandledrejection", "x", "/a.js:1:2")).not.toBe(base);
    expect(errorFingerprint("error", "y", "/a.js:1:2")).not.toBe(base);
    expect(errorFingerprint("error", "x", "/b.js:1:2")).not.toBe(base);
    expect(errorFingerprint("error", "x", undefined)).not.toBe(base);
  });
});
