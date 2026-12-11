import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh.json";
import { COMPONENT_PROPS as manifest } from "@/components/lab/system/components/manifest";
import { ComponentGallery } from "@/components/lab/system/components/ComponentGallery";
import { GALLERY_DEMOS } from "@/components/lab/system/components/demos";
import type { GalleryCopy } from "@/components/lab/system/components/types";

const copyEn = (en as unknown as { labSystemComponents: GalleryCopy }).labSystemComponents;
const copyZh = (zh as unknown as { labSystemComponents: GalleryCopy }).labSystemComponents;

function renderGallery(locale: "en" | "zh") {
  return render(
    <ComponentGallery locale={locale} copy={locale === "zh" ? copyZh : copyEn} manifest={manifest} backHref="/lab/system" />
  );
}

describe("component gallery data", () => {
  it("has a demo set for every component in the manifest, and nothing else", () => {
    expect(Object.keys(GALLERY_DEMOS).sort()).toEqual(manifest.components.map((c) => c.id).sort());
  });

  it("has en and zh copy for every component and every state, with the same keys", () => {
    for (const c of manifest.components) {
      for (const copy of [copyEn, copyZh]) {
        const entry = copy.components[c.id as keyof typeof copy.components];
        expect(entry, `${c.id} copy`).toBeDefined();
        expect(entry.summary.length).toBeGreaterThan(0);
        expect(Object.keys(entry.states).sort()).toEqual(GALLERY_DEMOS[c.id].map((s) => s.key).sort());
      }
    }
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v).map((x) => `${k}.${x}`) : [k]));
    expect(keys(copyZh).sort()).toEqual(keys(copyEn).sort());
  });

  // These three show one static state; their other states come from interaction (see "Try it").
  const SINGLE_STATE = new Set(["availability-pill", "breadcrumb", "diagram-viewer"]);
  it("shows at least two states for every component but the single-state ones", () => {
    for (const [id, states] of Object.entries(GALLERY_DEMOS)) {
      expect(states.length, id).toBeGreaterThanOrEqual(SINGLE_STATE.has(id) ? 1 : 2);
    }
  });
});

describe("ComponentGallery", () => {
  it("gives the page one h1 and one h2 per component, with no heading level skipped", () => {
    const { container } = renderGallery("en");
    const levels = [...container.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((h) => Number(h.tagName[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
    for (const c of manifest.components) {
      expect(screen.getByRole("heading", { level: 2, name: c.name })).toBeInTheDocument();
    }
  });

  it("renders every state of every component as a live demo", () => {
    const { container } = renderGallery("en");
    for (const c of manifest.components) {
      const section = container.querySelector(`section[data-component="${c.id}"]`);
      expect(section, c.id).not.toBeNull();
      const figures = section!.querySelectorAll("[data-demo-state]");
      expect(figures).toHaveLength(GALLERY_DEMOS[c.id].length);
      for (const fig of figures) expect(fig.querySelector("[data-demo-stage]")!.childElementCount).toBeGreaterThan(0);
    }
  });

  it("renders the real Button in each variant, disabled, and as a link", () => {
    const { container } = renderGallery("en");
    const section = container.querySelector<HTMLElement>('section[data-component="button"]')!;
    const s = within(section);
    for (const name of ["Primary", "Secondary", "Outline", "Ghost"]) {
      expect(s.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(s.getByRole("button", { name: "Disabled" })).toBeDisabled();
    expect(s.getByRole("link", { name: "Open the Lab" })).toHaveAttribute("href", "/lab");
  });

  it("writes one props-table row per prop from the generated manifest", () => {
    const { container } = renderGallery("en");
    for (const c of manifest.components) {
      const table = container.querySelector(`section[data-component="${c.id}"] table[data-props-table]`);
      if (c.props.length === 0) {
        expect(table, c.id).toBeNull();
        continue;
      }
      const names = [...table!.querySelectorAll("tbody th[scope=row] code")].map((n) => n.textContent);
      expect(names, c.id).toEqual(c.props.map((p) => p.name));
    }
  });

  it("shows types spelled out from other files, defaults, and the shape a prop belongs to", () => {
    const { container } = renderGallery("en");
    const badge = container.querySelector('section[data-component="verified-status-badge"]')!;
    expect(badge.textContent).toContain('"observed" | "bench-tested" | "synthetic-gate" | "unverified-hypothesis"');
    const button = container.querySelector('section[data-component="button"]')!;
    expect(button.textContent).toContain('"md"');
    expect(button.textContent).toContain("ButtonAsLinkProps");
    expect(button.textContent).toContain("Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>");
  });

  it("lists the fields of a local type a prop refers to", () => {
    const { container } = renderGallery("en");
    const crumb = container.querySelector('section[data-component="breadcrumb"]')!;
    const tables = crumb.querySelectorAll("table[data-props-table]");
    expect(tables).toHaveLength(2);
    expect(tables[1].querySelector("caption")!.textContent).toContain("BreadcrumbItem");
  });

  it("links each component to its source path and back to the tokens page", () => {
    renderGallery("en");
    expect(screen.getAllByText("src/components/ui/Button.tsx").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: copyEn.back })).toHaveAttribute("href", "/lab/system");
  });

  it("renders in Chinese with the zh copy and zh labels from the components themselves", () => {
    const { container } = renderGallery("zh");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(copyZh.title);
    // VerifiedStatusBadge carries its own zh labels.
    expect(container.querySelector('section[data-component="verified-status-badge"]')!.textContent).toContain(
      "待验证假设"
    );
    expect(screen.getByRole("link", { name: copyZh.back })).toHaveAttribute("href", "/zh/lab/system");
  });
});
