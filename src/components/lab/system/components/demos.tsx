import type { ReactNode } from "react";
import { AnchorNote } from "@/components/ui/AnchorNote";
import { AvailabilityPill } from "@/components/ui/AvailabilityPill";
import { Button } from "@/components/ui/Button";
import { Foldable } from "@/components/ui/Foldable";
import { FocusTagList, VerifiedStatusBadge } from "@/components/case/deep/VerifiedStatusBadge";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { Skeleton } from "@/components/Skeleton";
import { CodeBlock } from "@/components/CodeBlock";
import { DiagramViewer } from "@/components/case/DiagramViewer";
import { localizeInternalHref } from "@/lib/locale-href";
import styles from "./component-gallery.module.css";

export interface DemoContext {
  locale: "en" | "zh";
  isZh: boolean;
  /** Sample text for this component, from `labSystemComponents.components.<id>.samples`. */
  sample: (key: string) => string;
}

export interface DemoState {
  /** Matches `labSystemComponents.components.<id>.states.<key>`. */
  key: string;
  render: (ctx: DemoContext) => ReactNode;
}

const FOLDED_LINES = 36;

function Row({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}

function PipelineDiagram({ ctx }: { ctx: DemoContext }) {
  const steps = [ctx.sample("source"), ctx.sample("script"), ctx.sample("json"), ctx.sample("page")];
  const box = 136;
  const gap = 24;
  return (
    <svg
      className={styles.diagram}
      viewBox={`0 0 ${steps.length * (box + gap) - gap + 8} 80`}
      role="img"
      aria-label={ctx.sample("label")}
    >
      {steps.map((step, i) => {
        const x = 4 + i * (box + gap);
        return (
          <g key={step}>
            <rect x={x} y={16} width={box} height={48} rx={6} fill="none" stroke="currentColor" strokeWidth={1.5} />
            <text x={x + box / 2} y={45} textAnchor="middle" fontSize={13} fill="currentColor">
              {step}
            </text>
            {i < steps.length - 1 && (
              <path
                d={`M ${x + box + 2} 40 H ${x + box + gap - 2} m -6 -5 l 6 5 l -6 5`}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Each gallery component's states, in page order. Keys match the manifest ids. */
export const GALLERY_DEMOS: Record<string, DemoState[]> = {
  button: [
    { key: "primary", render: (c) => <Button type="button">{c.sample("primary")}</Button> },
    {
      key: "secondary",
      render: (c) => (
        <Button type="button" variant="secondary">
          {c.sample("secondary")}
        </Button>
      ),
    },
    {
      key: "outline",
      render: (c) => (
        <Button type="button" variant="outline">
          {c.sample("outline")}
        </Button>
      ),
    },
    {
      key: "ghost",
      render: (c) => (
        <Button type="button" variant="ghost">
          {c.sample("ghost")}
        </Button>
      ),
    },
    {
      key: "sizes",
      render: (c) => (
        <Row>
          <Button type="button" size="sm" variant="secondary">
            {c.sample("small")}
          </Button>
          <Button type="button" size="md" variant="secondary">
            {c.sample("medium")}
          </Button>
          <Button type="button" size="lg" variant="secondary">
            {c.sample("large")}
          </Button>
        </Row>
      ),
    },
    {
      key: "disabled",
      render: (c) => (
        <Button type="button" disabled>
          {c.sample("disabled")}
        </Button>
      ),
    },
    {
      key: "link",
      render: (c) => (
        <Button href={localizeInternalHref("/lab", c.locale)} variant="outline">
          {c.sample("link")}
        </Button>
      ),
    },
  ],
  "anchor-note": [
    {
      key: "withLabel",
      render: (c) => (
        <p className={styles.sentence}>
          {c.sample("before")}
          {c.isZh ? "" : " "}
          <AnchorNote term={c.sample("term")} note={c.sample("note")} label={c.sample("label")} />
          {c.isZh ? "" : " "}
          {c.sample("after")}
        </p>
      ),
    },
    {
      key: "withoutLabel",
      render: (c) => (
        <p className={styles.sentence}>
          {c.sample("before")}
          {c.isZh ? "" : " "}
          <AnchorNote term={c.sample("term2")} note={c.sample("note")} />
          {c.isZh ? "" : " "}
          {c.sample("after")}
        </p>
      ),
    },
  ],
  "availability-pill": [{ key: "default", render: (c) => <AvailabilityPill label={c.sample("label")} /> }],
  foldable: [
    {
      key: "short",
      render: (c) => (
        <Foldable isZh={c.isZh} label={c.sample("label")}>
          <p className={styles.sentence}>{c.sample("short")}</p>
        </Foldable>
      ),
    },
    {
      key: "long",
      render: (c) => (
        <Foldable isZh={c.isZh} label={c.sample("label")} testId="gallery-foldable-long">
          <ol className={styles.lines}>
            {Array.from({ length: FOLDED_LINES }, (_, i) => (
              <li key={i}>{c.isZh ? `第 ${i + 1} ${c.sample("line")}` : `${c.sample("line")} ${i + 1}`}</li>
            ))}
          </ol>
        </Foldable>
      ),
    },
  ],
  "verified-status-badge": [
    { key: "observed", render: (c) => <VerifiedStatusBadge status="observed" locale={c.locale} /> },
    { key: "benchTested", render: (c) => <VerifiedStatusBadge status="bench-tested" locale={c.locale} /> },
    { key: "syntheticGate", render: (c) => <VerifiedStatusBadge status="synthetic-gate" locale={c.locale} /> },
    {
      key: "hypothesis",
      render: (c) => <VerifiedStatusBadge status="unverified-hypothesis" locale={c.locale} />,
    },
  ],
  "focus-tag-list": [
    {
      key: "all",
      render: (c) => (
        <Row>
          <FocusTagList tags={["ux-research", "systems-hardware", "ai-trust"]} locale={c.locale} />
        </Row>
      ),
    },
    {
      key: "one",
      render: (c) => (
        <Row>
          <FocusTagList tags={["ai-trust"]} locale={c.locale} />
        </Row>
      ),
    },
  ],
  breadcrumb: [
    {
      key: "trail",
      render: (c) => (
        <Breadcrumb
          locale={c.locale}
          items={[
            { label: c.sample("home"), href: "/" },
            { label: c.sample("lab"), href: "/lab" },
            { label: c.sample("system") },
            { label: c.sample("page") },
          ]}
        />
      ),
    },
  ],
  skeleton: [
    { key: "line", render: () => <Skeleton className="h-4 w-3/4" /> },
    { key: "card", render: () => <Skeleton className="h-28 w-full" /> },
    { key: "avatar", render: () => <Skeleton className="h-12 w-12 rounded-full" /> },
  ],
  "code-block": [
    {
      key: "oneLine",
      render: () => (
        <CodeBlock>
          <code>pnpm ds:props</code>
        </CodeBlock>
      ),
    },
    {
      key: "lines",
      render: () => (
        <CodeBlock>
          <code>{"pnpm ds:props\npnpm typecheck\npnpm knip"}</code>
        </CodeBlock>
      ),
    },
  ],
  "diagram-viewer": [
    {
      key: "inline",
      render: (c) => (
        <DiagramViewer label={c.sample("label")} isZh={c.isZh}>
          <PipelineDiagram ctx={c} />
        </DiagramViewer>
      ),
    },
  ],
};
