// v7.2 block 6a: read design tokens out of a stylesheet. Pure: no fs, no DOM.
// /lab/system renders whatever this returns for src/styles/v4/tokens.css, so a
// token edited in the CSS changes the page on the next build with no page edit.
//
// It understands exactly what tokens.css uses: custom properties on `:root`,
// on `:root[data-theme="light"]` and on `:root[data-theme="dark"], .dark`, inside
// `@layer` or at the top level. Rules under @media, @supports or @theme, and
// rules on any other selector, are parsed but never feed a theme.

export type ThemeName = "light" | "dark";
export const THEMES: readonly ThemeName[] = ["light", "dark"];

export interface Declaration {
  name: string;
  value: string;
}

export interface CssBlock {
  /** Selector list of the style rule; empty for declarations placed directly in an at-rule such as @theme. */
  selectors: string[];
  /** Enclosing at-rule preludes, outermost first, e.g. ["@layer base"]. */
  atRules: string[];
  declarations: Declaration[];
}

/* ------------------------------------------------------------------ parser */

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      current += ch;
      if (ch === "\\" && i + 1 < text.length) current += text[++i];
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    else if (ch === separator && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts;
}

function normalizeSelector(selector: string): string {
  return selector.replace(/\s+/g, " ").replace(/'/g, '"').replace(/\[\s*([^\]]*?)\s*\]/g, "[$1]").trim();
}

function parseDeclaration(statement: string): Declaration | null {
  const colon = statement.indexOf(":");
  if (colon < 0) return null;
  const name = statement.slice(0, colon).trim();
  if (!/^--[\w-]+$/.test(name)) return null;
  const value = statement
    .slice(colon + 1)
    .replace(/\s*!important\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return { name, value };
}

interface Frame {
  prelude: string;
  statements: string[];
}

/** Every rule that declares at least one custom property, in source order of its closing brace. */
export function parseCustomPropertyBlocks(css: string): CssBlock[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const blocks: CssBlock[] = [];
  const stack: Frame[] = [];
  let buffer = "";
  let depth = 0;
  let quote: string | null = null;

  const closeFrame = () => {
    const frame = stack.pop();
    if (!frame) return;
    const declarations = frame.statements.map(parseDeclaration).filter((d): d is Declaration => d !== null);
    if (declarations.length === 0) return;
    const outer = stack.map((f) => f.prelude).filter((p) => p.startsWith("@"));
    if (frame.prelude.startsWith("@")) {
      blocks.push({ selectors: [], atRules: [...outer, frame.prelude], declarations });
    } else {
      const selectors = splitTopLevel(frame.prelude, ",").map(normalizeSelector).filter(Boolean);
      blocks.push({ selectors, atRules: outer, declarations });
    }
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      buffer += ch;
      if (ch === "\\" && i + 1 < text.length) buffer += text[++i];
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buffer += ch;
    } else if (ch === "(") {
      depth++;
      buffer += ch;
    } else if (ch === ")") {
      depth = Math.max(0, depth - 1);
      buffer += ch;
    } else if (depth > 0) {
      buffer += ch;
    } else if (ch === "{") {
      stack.push({ prelude: buffer.replace(/\s+/g, " ").trim(), statements: [] });
      buffer = "";
    } else if (ch === ";") {
      if (stack.length > 0 && buffer.trim()) stack[stack.length - 1].statements.push(buffer.trim());
      buffer = "";
    } else if (ch === "}") {
      if (stack.length > 0 && buffer.trim()) stack[stack.length - 1].statements.push(buffer.trim());
      buffer = "";
      closeFrame();
    } else {
      buffer += ch;
    }
  }
  return blocks;
}

/* ------------------------------------------------------------------ themes */

const ROOT = ":root";
const LIGHT_SELECTORS = new Set([':root[data-theme="light"]']);
const DARK_SELECTORS = new Set([':root[data-theme="dark"]', ".dark"]);

export interface ThemeDeclarations {
  light: Map<string, string>;
  dark: Map<string, string>;
  /** Names that the theme's own block declares (not inherited from :root). */
  overrides: Record<ThemeName, Set<string>>;
}

function feedsThemes(block: CssBlock): boolean {
  return block.selectors.length > 0 && block.atRules.every((a) => /^@layer\b/.test(a));
}

export function themeDeclarations(blocks: CssBlock[]): ThemeDeclarations {
  const light = new Map<string, string>();
  const dark = new Map<string, string>();
  const overrides: Record<ThemeName, Set<string>> = { light: new Set(), dark: new Set() };
  for (const block of blocks) {
    if (!feedsThemes(block)) continue;
    const isRoot = block.selectors.includes(ROOT);
    const isLight = block.selectors.some((s) => LIGHT_SELECTORS.has(s));
    const isDark = block.selectors.some((s) => DARK_SELECTORS.has(s));
    for (const { name, value } of block.declarations) {
      if (isRoot || isLight) light.set(name, value);
      if (isRoot || isDark) dark.set(name, value);
      if (isLight) overrides.light.add(name);
      if (isDark) overrides.dark.add(name);
    }
  }
  return { light, dark, overrides };
}

/* -------------------------------------------------------------- resolution */

export interface ResolvedValue {
  declared: string;
  resolved: string;
  /** Every variable followed on the way, nearest first. */
  refs: string[];
  /** Variables nothing in the CSS defines, left as var() in `resolved` (next/font sets these at runtime). */
  unresolved: string[];
  cycle: boolean;
}

interface Substitution {
  value: string;
  refs: string[];
  unresolved: string[];
  cycle: boolean;
}

function findClosingParen(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function unique(list: string[]): string[] {
  return [...new Set(list)];
}

export function resolveTheme(declarations: Map<string, string>): Map<string, ResolvedValue> {
  const resolveName = (name: string, stack: string[]): Substitution | null => {
    if (stack.includes(name)) return { value: `var(${name})`, refs: [], unresolved: [], cycle: true };
    const declared = declarations.get(name);
    if (declared === undefined) return null;
    return substitute(declared, [...stack, name]);
  };

  const substitute = (text: string, stack: string[]): Substitution => {
    let value = "";
    const refs: string[] = [];
    const unresolved: string[] = [];
    let cycle = false;
    let cursor = 0;
    for (;;) {
      const start = text.indexOf("var(", cursor);
      if (start < 0) break;
      const close = findClosingParen(text, start + 3);
      if (close < 0) break;
      value += text.slice(cursor, start);
      const inner = text.slice(start + 4, close);
      const [rawName, ...rest] = splitTopLevel(inner, ",");
      const name = rawName.trim();
      const fallback = rest.length > 0 ? rest.join(",").trim() : undefined;
      const hit = resolveName(name, stack);
      if (hit && hit.cycle && hit.refs.length === 0 && hit.value === `var(${name})`) {
        value += hit.value;
        cycle = true;
      } else if (hit) {
        value += hit.value;
        refs.push(name, ...hit.refs);
        unresolved.push(...hit.unresolved);
        cycle ||= hit.cycle;
      } else if (fallback !== undefined) {
        const sub = substitute(fallback, stack);
        value += sub.value;
        refs.push(...sub.refs);
        unresolved.push(...sub.unresolved);
        cycle ||= sub.cycle;
      } else {
        value += `var(${name})`;
        unresolved.push(name);
      }
      cursor = close + 1;
    }
    value += text.slice(cursor);
    return { value: value.trim(), refs: unique(refs), unresolved: unique(unresolved), cycle };
  };

  const out = new Map<string, ResolvedValue>();
  for (const [name, declared] of declarations) {
    const sub = substitute(declared, [name]);
    out.set(name, { declared, resolved: sub.value, refs: sub.refs, unresolved: sub.unresolved, cycle: sub.cycle });
  }
  return out;
}

/* ------------------------------------------------------------- colour maths */

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function parseColor(value: string): Rgba | null {
  const v = value.trim();
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(v);
  if (hex) {
    let digits = hex[1];
    if (digits.length <= 4) digits = [...digits].map((d) => d + d).join("");
    const n = (i: number) => Number.parseInt(digits.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: digits.length === 8 ? n(6) / 255 : 1 };
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)$/i.exec(v);
  if (rgb) {
    const alpha = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1);
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: alpha };
  }
  return null;
}

export function relativeLuminance({ r, g, b }: Rgba): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2 contrast. A translucent foreground is composited over the background; a translucent background has no single answer, so it gives null. */
export function contrastRatio(foreground: string, background: string): number | null {
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  if (!fg || !bg || bg.a < 1) return null;
  const over = (f: number, b: number) => Math.round(f * fg.a + b * (1 - fg.a));
  const solid: Rgba = { r: over(fg.r, bg.r), g: over(fg.g, bg.g), b: over(fg.b, bg.b), a: 1 };
  const [hi, lo] = [relativeLuminance(solid), relativeLuminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export type ContrastKind = "text" | "non-text" | "decorative";
export type WcagLevel = "AAA" | "AA" | "AA-large" | "pass" | "fail" | "n/a" | "unknown";

/** Text: 1.4.3 / 1.4.6. Non-text: 1.4.11 (3:1). Decorative: no requirement. No rounding, as WCAG says. */
export function wcagLevel(ratio: number | null, kind: ContrastKind): WcagLevel {
  if (kind === "decorative") return "n/a";
  if (ratio === null) return "unknown";
  if (kind === "non-text") return ratio >= 3 ? "pass" : "fail";
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA-large";
  return "fail";
}

/* ---------------------------------------------------------- classification */

export type TokenGroup =
  | "color-semantic"
  | "color-alias"
  | "color-palette"
  | "color-diagram"
  | "font"
  | "type"
  | "space"
  | "radius"
  | "shadow"
  | "duration"
  | "easing"
  | "layout"
  | "other";

export const TOKEN_GROUPS: readonly TokenGroup[] = [
  "color-semantic",
  "color-alias",
  "color-palette",
  "color-diagram",
  "font",
  "type",
  "space",
  "radius",
  "shadow",
  "duration",
  "easing",
  "layout",
  "other",
];

/** The four layers text sits on, in the order the page lists them. */
export const SURFACE_TOKENS = ["--bg", "--bg-alt", "--surface", "--surface-2"] as const;
const TEXT_TOKENS = new Set([
  "--text",
  "--text-2",
  "--text-3",
  "--text-4",
  "--ink",
  "--accent",
  "--accent-ink",
  "--danger",
  "--error",
  "--success",
  "--warning",
  "--info",
]);
const NON_TEXT_TOKENS = new Set(["--border", "--border-strong", "--focus"]);
const DECORATIVE_TOKENS = new Set(["--rule"]);
const ON_ACCENT = "--on-accent";
const SELECTED = "--selected";
const ON_SELECTED = "--on-selected";
const ACCENT = "--accent";
const DIAGRAM_SURFACES = new Set(["--svg-ground", "--svg-surface", "--svg-card", "--svg-warn", "--svg-pill-bg"]);
const SEMANTIC_TOKENS = new Set<string>([
  ...SURFACE_TOKENS,
  ...TEXT_TOKENS,
  ...NON_TEXT_TOKENS,
  ...DECORATIVE_TOKENS,
  ON_ACCENT,
  SELECTED,
  ON_SELECTED,
]);

const BARE_VAR = /^var\(\s*(--[\w-]+)\s*\)$/;

export function classifyToken(name: string, declared: string, resolved: string): TokenGroup {
  if (/^--(paper|blue)-\d+$/.test(name)) return "color-palette";
  if (name.startsWith("--svg-")) return "color-diagram";
  if (SEMANTIC_TOKENS.has(name)) return "color-semantic";
  if (name.startsWith("--font-")) return "font";
  if (/^--t-[\w]+$/.test(name)) return "type";
  if (/^--s-\d+$/.test(name)) return "space";
  if (/^--r-[\w]+$/.test(name)) return "radius";
  if (/^--sh-[\w]+$/.test(name)) return "shadow";
  if (/^--dur-[\w]+$/.test(name)) return "duration";
  if (/^--ease-[\w-]+$/.test(name)) return "easing";
  if (/^--grid-[\w-]+$/.test(name)) return "layout";
  if (BARE_VAR.test(declared.trim()) && parseColor(resolved)) return "color-alias";
  return "other";
}

/* ------------------------------------------------------------------ numbers */

export function parseLengthPx(value: string): number | null {
  const m = /^(-?\d*\.?\d+)(px|rem)?$/.exec(value.trim());
  if (!m) return null;
  const n = Number(m[1]);
  if (!m[2]) return n === 0 ? 0 : null;
  return m[2] === "rem" ? n * 16 : n;
}

export function parseDurationMs(value: string): number | null {
  const m = /^(\d*\.?\d+)(ms|s)$/.exec(value.trim());
  if (!m) return null;
  return m[2] === "s" ? Number(m[1]) * 1000 : Number(m[1]);
}

/** Ratio of each step to the one before it. */
export function stepRatios(values: number[]): number[] {
  return values.slice(1).map((v, i) => v / values[i]);
}

const KEYWORD_CURVES: Record<string, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
};

export interface BezierCurve {
  points: [number, number, number, number];
  path: string;
  viewBox: string;
  overshoot: boolean;
}

function fmt(n: number): string {
  const rounded = Number(n.toFixed(2));
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

/** An SVG path for a CSS easing in a size x size box, progress up, time right. */
export function cubicBezierCurve(value: string, size: number): BezierCurve | null {
  const v = value.trim().toLowerCase();
  let points = KEYWORD_CURVES[v];
  if (!points) {
    const m = /^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/.exec(v);
    if (!m) return null;
    points = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  }
  const [x1, y1, x2, y2] = points;
  const x = (t: number) => fmt(t * size);
  const y = (t: number) => fmt((1 - t) * size);
  const maxY = Math.max(1, y1, y2);
  const minY = Math.min(0, y1, y2);
  const top = (1 - maxY) * size;
  const bottom = (1 - minY) * size;
  return {
    points: [x1, y1, x2, y2],
    path: `M 0 ${size} C ${x(x1)} ${y(y1)}, ${x(x2)} ${y(y2)}, ${size} 0`,
    viewBox: `0 ${fmt(top)} ${size} ${fmt(bottom - top)}`,
    overshoot: maxY > 1 || minY < 0,
  };
}

/* -------------------------------------------------------------------- model */

export interface ThemeValue extends ResolvedValue {
  /** The theme's own block declares this name. */
  overridden: boolean;
  /** False when the name exists only in the other theme. */
  defined: boolean;
}

export interface DesignToken {
  name: string;
  group: TokenGroup;
  light: ThemeValue;
  dark: ThemeValue;
  /** For a colour alias: the token it points at. */
  aliasOf?: string;
  /** An earlier token in the same group with the same value in both themes. */
  sameAs?: string;
}

export interface DesignTokenModel {
  source: string;
  tokens: DesignToken[];
  counts: Record<TokenGroup, number>;
}

const EMPTY: ResolvedValue = { declared: "", resolved: "", refs: [], unresolved: [], cycle: false };

export function buildDesignTokenModel(css: string, source: string): DesignTokenModel {
  const blocks = parseCustomPropertyBlocks(css);
  const declarations = themeDeclarations(blocks);
  const resolved = { light: resolveTheme(declarations.light), dark: resolveTheme(declarations.dark) };

  const names: string[] = [];
  for (const block of blocks) {
    if (!feedsThemes(block)) continue;
    const isTheme = block.selectors.some((s) => s === ROOT || LIGHT_SELECTORS.has(s) || DARK_SELECTORS.has(s));
    if (!isTheme) continue;
    for (const d of block.declarations) if (!names.includes(d.name)) names.push(d.name);
  }

  const counts = Object.fromEntries(TOKEN_GROUPS.map((g) => [g, 0])) as Record<TokenGroup, number>;
  const seen = new Map<string, string>();
  const tokens = names.map((name): DesignToken => {
    const value = (theme: ThemeName): ThemeValue => {
      const r = resolved[theme].get(name);
      return { ...(r ?? EMPTY), overridden: declarations.overrides[theme].has(name), defined: r !== undefined };
    };
    const light = value("light");
    const dark = value("dark");
    const base = light.defined ? light : dark;
    const group = classifyToken(name, base.declared, base.resolved);
    counts[group]++;
    const token: DesignToken = { name, group, light, dark };
    if (group === "color-alias") {
      token.aliasOf = BARE_VAR.exec(base.declared.trim())?.[1];
    } else {
      const key = `${group}|${light.resolved.toLowerCase()}|${dark.resolved.toLowerCase()}`;
      const earlier = seen.get(key);
      if (earlier) token.sameAs = earlier;
      else seen.set(key, name);
    }
    return token;
  });

  return { source, tokens, counts };
}

export function tokensIn(model: DesignTokenModel, group: TokenGroup): DesignToken[] {
  return model.tokens.filter((t) => t.group === group);
}

/* ---------------------------------------------------------------- contrast */

export type ColorRowKind = "surface" | "text" | "non-text" | "decorative" | "reference";

export interface ColorPair {
  theme: ThemeName;
  /** The token the colour is measured against. */
  against: string;
  foreground: string;
  background: string;
  ratio: number | null;
  level: WcagLevel;
}

export interface ColorRow {
  token: DesignToken;
  kind: ColorRowKind;
  pairs: ColorPair[];
}

function rowPlan(token: DesignToken, surfaces: string[]): { kind: ColorRowKind; against: string[] } {
  const { name, group } = token;
  if (group === "color-palette") return { kind: "reference", against: ["--bg"] };
  if (group === "color-diagram") {
    if (DIAGRAM_SURFACES.has(name)) return { kind: "surface", against: [] };
    if (name === "--svg-pill-fg") return { kind: "text", against: ["--svg-pill-bg"] };
    if (name === "--svg-border") return { kind: "non-text", against: ["--svg-surface"] };
    if (name === "--svg-hairline") return { kind: "decorative", against: ["--svg-surface"] };
    return { kind: "text", against: ["--svg-surface"] };
  }
  if (name === SELECTED || (SURFACE_TOKENS as readonly string[]).includes(name)) return { kind: "surface", against: [] };
  if (name === ON_ACCENT) return { kind: "text", against: [ACCENT] };
  if (name === ON_SELECTED) return { kind: "text", against: [SELECTED] };
  if (NON_TEXT_TOKENS.has(name)) return { kind: "non-text", against: surfaces };
  if (DECORATIVE_TOKENS.has(name)) return { kind: "decorative", against: surfaces };
  return { kind: "text", against: surfaces };
}

/** One row per semantic, palette and diagram colour, each measured against what it is drawn on, in both themes. */
export function colorRows(model: DesignTokenModel): ColorRow[] {
  const byName = new Map(model.tokens.map((t) => [t.name, t]));
  const surfaces = SURFACE_TOKENS.filter((s) => byName.has(s));
  const colourGroups = new Set<TokenGroup>(["color-semantic", "color-palette", "color-diagram"]);
  return model.tokens
    .filter((t) => colourGroups.has(t.group))
    .map((token) => {
      const { kind, against } = rowPlan(token, surfaces);
      const gradeAs: ContrastKind = kind === "non-text" ? "non-text" : kind === "decorative" ? "decorative" : "text";
      const pairs: ColorPair[] = [];
      for (const theme of THEMES) {
        for (const other of against) {
          const target = byName.get(other);
          if (!target) continue;
          const foreground = token[theme].resolved;
          const background = target[theme].resolved;
          const ratio = contrastRatio(foreground, background);
          // Palette steps are ingredients, not pairs anyone reads: the ratio is shown, not graded.
          const level = kind === "reference" ? "n/a" : wcagLevel(ratio, gradeAs);
          pairs.push({ theme, against: other, foreground, background, ratio, level });
        }
      }
      return { token, kind, pairs };
    });
}
