// v7.1 block 7: client error messages are shown on the public /lab page, so
// everything that could identify a person or unlock something is removed
// first: query strings and fragments, email addresses, JWTs, bearer tokens and
// long hex or base64 runs. The browser scrubs before sending and the server
// scrubs again, since a client can send anything.

export const MAX_MESSAGE_LENGTH = 300;
export const MAX_FRAME_LENGTH = 200;

const URL_PATTERN = /[a-z][a-z0-9+.-]*:\/\/[^\s)"'<>]+/gi;
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const BEARER_PATTERN = /\b(Bearer)\s+\S+/gi;
const LONG_RUN_PATTERN = /[A-Za-z0-9+/=_-]{24,}/g;
const EXTENSION_PATTERN = /^(?:chrome|moz|safari|safari-web|ms-browser)-extension:\/\//i;

/** A long run counts as a secret when it mixes letters and digits and is not a plain lower-case path. */
function looksLikeToken(run: string): boolean {
  if (!/\d/.test(run) || !/[A-Za-z]/.test(run)) return false;
  if (run.includes("/") && run.split("/").every((seg) => /^[a-z0-9_.-]{0,20}$/.test(seg))) return false;
  return true;
}

function scrubUrl(url: string): string {
  return url.replace(/[?#].*$/, "").replace(EMAIL_PATTERN, "[email]");
}

function scrubText(text: string): string {
  return text
    .replace(EMAIL_PATTERN, "[email]")
    .replace(JWT_PATTERN, "[token]")
    .replace(BEARER_PATTERN, "$1 [token]")
    .replace(LONG_RUN_PATTERN, (run) => (looksLikeToken(run) ? "[token]" : run));
}

export function scrubMessage(raw: string): string {
  const text = String(raw ?? "").replace(/\s+/g, " ").trim();
  let out = "";
  let last = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const index = match.index ?? 0;
    out += scrubText(text.slice(last, index)) + scrubUrl(match[0]);
    last = index + match[0].length;
  }
  out += scrubText(text.slice(last));
  return out.length > MAX_MESSAGE_LENGTH ? `${out.slice(0, MAX_MESSAGE_LENGTH - 1).trimEnd()}…` : out;
}

export function isExtensionSource(source: string | null | undefined): boolean {
  return Boolean(source && EXTENSION_PATTERN.test(source));
}

/** A frame reduced to `path:line:column`, with origin, query and fragment removed. */
export function scrubFrame(frame: string | null | undefined): string | undefined {
  if (!frame) return undefined;
  const match = /^(?:[a-z][a-z0-9+.-]*:\/\/[^/\s]*)?(\/[^\s?#]*)(?:[?#]\S*?)?:(\d+):(\d+)$/i.exec(frame.trim());
  if (!match) return undefined;
  const path = match[1].replace(EMAIL_PATTERN, "[email]");
  return `${path}:${match[2]}:${match[3]}`.slice(-MAX_FRAME_LENGTH);
}

const FRAME_URL_PATTERN = /([a-z][a-z0-9+.-]*:\/\/[^\s()]+?):(\d+):(\d+)(?=\)|\s*$)/i;

/** The first stack frame that points at a file, raw (origin and query kept). */
export function topFrameUrl(stack: string | null | undefined): string | undefined {
  if (!stack) return undefined;
  for (const line of stack.split("\n")) {
    const match = FRAME_URL_PATTERN.exec(line.trim());
    if (match) return `${match[1]}:${match[2]}:${match[3]}`;
  }
  return undefined;
}

/** The first stack frame that points at a file, as `path:line:column`. */
export function topFrame(stack: string | null | undefined): string | undefined {
  return scrubFrame(topFrameUrl(stack));
}

/** FNV-1a over kind, message (numbers folded) and frame: repeats of one error share it. */
export function errorFingerprint(kind: string, message: string, frame: string | undefined): string {
  const input = `${kind}\n${message.replace(/\d+/g, "0")}\n${frame ?? ""}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

// v7.1 block 6: attribution selectors, invokers and script sources reach the
// public /lab page. Anyone can POST a beacon, so beyond scrubbing, each must
// have the shape web-vitals itself produces; free text never gets through.
export const MAX_SELECTOR_LENGTH = 100;

// web-vitals' getSelector: parts of `#id` or `tag.class.class` (a `tag#id` is
// accepted too), joined by `>`. Printable ASCII only (no spaces, look-alike
// letters or bidi controls), which is all an id or class on this site uses.
const ID_CHAR = String.raw`(?:(?!>)[!-~])`;
const CLASS_CHAR = String.raw`(?:(?![.>])[!-~])`;
const SELECTOR_PART = String.raw`(?:#${ID_CHAR}+|[a-z][a-z0-9-]*(?:#${CLASS_CHAR}+)?(?:\.${CLASS_CHAR}+)*)`;
/** One printable-ASCII token with no quotes or angle brackets. */
const TOKEN_PATTERN = /^(?:(?![<>"'`])[!-~])+$/;
/** `host/path` as scrubScriptSource returns it. */
const HOST_PATH_PATTERN = /^[a-z0-9.-]+(?::\d+)?\/(?:(?![<>"'`])[!-~])*$/i;
const SELECTOR_PATTERN = new RegExp(`^${SELECTOR_PART}(?:>${SELECTOR_PART})*$`, "i");

function cap(value: string): string {
  return value.length > MAX_SELECTOR_LENGTH ? value.slice(0, MAX_SELECTOR_LENGTH) : value;
}

/** A CSS selector from web-vitals attribution, scrubbed, shape-checked and capped. */
export function scrubSelector(selector: string | null | undefined): string | undefined {
  if (!selector) return undefined;
  const out = cap(scrubMessage(selector));
  return out && SELECTOR_PATTERN.test(out) ? out : undefined;
}

/** A long-animation-frame script invoker (`BUTTON#x.onclick`, a URL): one token, scrubbed. */
export function scrubInvoker(invoker: string | null | undefined): string | undefined {
  if (!invoker) return undefined;
  const out = cap(scrubMessage(invoker));
  return out && TOKEN_PATTERN.test(out) ? out : undefined;
}

/** A script URL reduced to `host/path`: no scheme, userinfo, query or fragment; tokens masked. */
export function scrubScriptSource(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const match = /^[a-z][a-z0-9+.-]*:\/\/([^/?#\s]+)([^?#\s]*)/i.exec(url.trim());
  if (!match) return undefined;
  const host = match[1].replace(/^.*@/, "");
  const out = cap(scrubMessage(`${host}${match[2] || "/"}`));
  return out && HOST_PATH_PATTERN.test(out) ? out : undefined;
}
