// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  COMPONENT_SOURCES,
  buildComponentPropsManifest,
  extractComponentProps,
} from "../../scripts/lib/component-props.mjs";

const ROOT = path.resolve(__dirname, "../..");
const MANIFEST_REL = "src/data/design-system/component-props.generated.json";

function propsOf(source: string, exportName: string) {
  return extractComponentProps(source, "Fixture.tsx", exportName);
}

function prop<P extends { name: string }>(result: { props: P[] }, name: string): P {
  const found = result.props.find((p) => p.name === name);
  if (!found) throw new Error(`no prop ${name}`);
  return found;
}

describe("extractComponentProps", () => {
  it("reads a named interface: names, types, optional flags and JSDoc", () => {
    const result = propsOf(
      `interface CardProps {
        /** Heading shown at the top. */
        title: string;
        count?: number;
      }
      export function Card({ title, count }: CardProps) { return null; }`,
      "Card"
    );
    expect(result.name).toBe("Card");
    expect(result.file).toBe("Fixture.tsx");
    expect(result.props).toEqual([
      { name: "title", type: "string", required: true, default: null, description: "Heading shown at the top." },
      { name: "count", type: "number", required: false, default: null, description: null },
    ]);
  });

  it("reads an inline object type on the parameter, with defaults from destructuring", () => {
    const result = propsOf(
      `export function Viewer({ label, className = "", level = 2 }: {
        /** Accessible name. */
        label: string;
        className?: string;
        level?: 2 | 3;
      }) { return null; }`,
      "Viewer"
    );
    expect(prop(result, "label")).toMatchObject({ required: true, description: "Accessible name." });
    expect(prop(result, "className")).toMatchObject({ default: '""', required: false });
    expect(prop(result, "level")).toMatchObject({ type: "2 | 3", default: "2" });
  });

  it("reads a type alias of an object type", () => {
    const result = propsOf(
      `type PillProps = { label: string };
      export const Pill = ({ label }: PillProps) => null;`,
      "Pill"
    );
    expect(result.props.map((p) => p.name)).toEqual(["label"]);
  });

  it("inlines a local alias of literal types so the table shows the allowed values", () => {
    const result = propsOf(
      `type Tone = "calm" | "loud";
      interface P { tone?: Tone }
      export function T({ tone = "calm" }: P) { return null; }`,
      "T"
    );
    expect(prop(result, "tone")).toMatchObject({ type: '"calm" | "loud"', default: '"calm"' });
  });

  it("follows extends of a local interface and reports outside bases as inherited", () => {
    const result = propsOf(
      `interface Base { className?: string }
      interface BoxProps extends Base, React.HTMLAttributes<HTMLDivElement> { tone: string }
      export function Box(props: BoxProps) { return null; }`,
      "Box"
    );
    expect(result.props.map((p) => p.name)).toEqual(["tone", "className"]);
    expect(result.inherits).toEqual(["React.HTMLAttributes<HTMLDivElement>"]);
  });

  it("merges a union of prop shapes and marks props that only one shape has", () => {
    const result = propsOf(
      `interface Base { children: React.ReactNode }
      interface AsButton extends Base, Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> { href?: never }
      interface AsLink extends Base { href: string; download?: boolean }
      type Props = AsButton | AsLink;
      export function B({ children, ...rest }: Props) { return null; }`,
      "B"
    );
    expect(result.union).toEqual(["AsButton", "AsLink"]);
    expect(prop(result, "children")).toMatchObject({ required: true });
    expect(prop(result, "children")).not.toHaveProperty("onlyIn");
    expect(prop(result, "href")).toMatchObject({ type: "string", required: false, onlyIn: ["AsLink"] });
    expect(prop(result, "download")).toMatchObject({ onlyIn: ["AsLink"] });
    expect(result.inherits).toEqual(["Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> (AsButton)"]);
  });

  it("lists the fields of a local interface a prop refers to", () => {
    const result = propsOf(
      `interface Item { label: string; href?: string }
      interface P { items: Item[] }
      export function L({ items }: P) { return null; }`,
      "L"
    );
    expect(result.localTypes).toEqual({
      Item: [
        { name: "label", type: "string", required: true, default: null, description: null },
        { name: "href", type: "string", required: false, default: null, description: null },
      ],
    });
  });

  it("follows an imported literal alias through the module reader it is given", () => {
    const source = `import type { Status } from "@/lib/status";
      import { Other } from "./other";
      export function S({ status, other }: { status: Status; other: Other }) { return null; }`;
    const modules: Record<string, string> = {
      "@/lib/status": `export type Status = "on" | "off";`,
      "./other": `export interface Other { x: string }`,
    };
    const asked: string[] = [];
    const result = extractComponentProps(source, "Fixture.tsx", "S", {
      readModule: (specifier: string) => {
        asked.push(specifier);
        return modules[specifier] ?? null;
      },
    });
    expect(prop(result, "status").type).toBe('"on" | "off"');
    // Not a literal alias: the name stays.
    expect(prop(result, "other").type).toBe("Other");
    expect(asked).toContain("@/lib/status");
  });

  it("reads the values of a zod enum behind `z.infer<typeof Schema>`", () => {
    const result = extractComponentProps(
      `import type { Tag } from "@/lib/tags"; export function S({ tag }: { tag: Tag }) { return null; }`,
      "Fixture.tsx",
      "S",
      {
        readModule: () => `import { z } from "zod";
          export const TagSchema = z.enum(["ux", "hw"]);
          export type Tag = z.infer<typeof TagSchema>;`,
      }
    );
    expect(prop(result, "tag").type).toBe('"ux" | "hw"');
  });

  it("keeps an imported name when the reader cannot find the module", () => {
    const result = extractComponentProps(
      `import type { Status } from "pkg"; export function S({ s }: { s: readonly Status[] }) { return null; }`,
      "Fixture.tsx",
      "S",
      { readModule: () => null }
    );
    expect(prop(result, "s").type).toBe("readonly Status[]");
  });

  it("keeps the component's own JSDoc as its description", () => {
    const result = propsOf(
      `/**
       * Shows a thing.
       * Second line.
       */
      export function S() { return null; }`,
      "S"
    );
    expect(result.description).toBe("Shows a thing.\nSecond line.");
    expect(result.props).toEqual([]);
  });

  it("returns empty props for a component with no parameter", () => {
    expect(propsOf(`export function E() { return null; }`, "E").props).toEqual([]);
  });

  it("throws when the export is missing, naming the file", () => {
    expect(() => propsOf(`export function A() { return null; }`, "Missing")).toThrow(
      /Missing.*Fixture\.tsx/
    );
  });

  it("ignores a function that is not exported", () => {
    expect(() => propsOf(`function Hidden() { return null; }`, "Hidden")).toThrow(/Hidden/);
  });

  // A Windows checkout has CRLF files (core.autocrlf) and CI has LF, so the
  // manifest must not depend on which one wrote it.
  it("gives the same result for CRLF and LF sources", () => {
    const lf = `/**\n * First line.\n * Second line.\n */\nexport function C({ a = "x" }: {\n  /** One\n   * two. */\n  a?: string;\n}) { return null; }\n`;
    const crlf = lf.replace(/\n/g, "\r\n");
    expect(propsOf(crlf, "C")).toEqual(propsOf(lf, "C"));
    expect(propsOf(crlf, "C").description).toBe("First line.\nSecond line.");
  });
});

describe("the real component sources", () => {
  const read = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8");

  it("covers ten components, each with a unique id and an existing file", () => {
    expect(COMPONENT_SOURCES.length).toBe(10);
    expect(new Set(COMPONENT_SOURCES.map((s) => s.id)).size).toBe(COMPONENT_SOURCES.length);
    for (const s of COMPONENT_SOURCES) expect(() => read(s.file)).not.toThrow();
  });

  it("reads Button's variants, sizes, defaults and its link shape", () => {
    const button = buildComponentPropsManifest(read).components.find((c) => c.id === "button");
    expect(button).toBeDefined();
    const variant = button!.props.find((p) => p.name === "variant");
    expect(variant).toMatchObject({
      type: '"primary" | "secondary" | "ghost" | "outline"',
      default: '"primary"',
      required: false,
    });
    expect(button!.props.find((p) => p.name === "size")).toMatchObject({ default: '"md"' });
    expect(button!.props.find((p) => p.name === "href")).toMatchObject({ onlyIn: ["ButtonAsLinkProps"] });
  });

  it("spells out the case status values VerifiedStatusBadge takes from another file", () => {
    const badge = buildComponentPropsManifest(read).components.find((c) => c.id === "verified-status-badge");
    expect(badge!.props.find((p) => p.name === "status")!.type).toBe(
      '"observed" | "bench-tested" | "synthetic-gate" | "unverified-hypothesis"'
    );
  });

  it("matches the committed manifest, so a prop change needs `pnpm ds:props`", () => {
    const committed = JSON.parse(read(MANIFEST_REL));
    expect(committed).toEqual(buildComponentPropsManifest(read));
  });
});
