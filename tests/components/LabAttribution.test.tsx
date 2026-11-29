// v7.1 block 6: the "why" part of the /lab field-data dashboard. It follows
// the metric switch: LCP phases and elements, INP targets and scripts, CLS
// shifting elements.
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { LabFieldDashboard, type TelemetrySummary } from "@/components/lab/LabFieldDashboard";

const attribution = {
  lcpPhases: {
    case: { ttfb: 400, resourceLoadDelay: 100, resourceLoadDuration: 1900, elementRenderDelay: 1000, count: 12 },
    home: { ttfb: 300, resourceLoadDelay: 50, resourceLoadDuration: 200, elementRenderDelay: 900, count: 3 },
  },
  targets: {
    LCP: [{ target: "img.cover", routeGroup: "case", p75: 3400, count: 12 }],
    INP: [
      {
        target: "button#play",
        routeGroup: "case",
        p75: 280,
        count: 4,
        inputDelay: 10,
        processingDuration: 200,
        presentationDelay: 60,
      },
    ],
    CLS: [{ target: "div.rail>figure", routeGroup: "home", p75: 0.2, count: 11 }],
  },
  scripts: [{ invoker: "BUTTON#play.onclick", source: "lewisdong.dev/_next/static/chunks/a.js", p75: 180, count: 4 }],
};

function summary(extra: Partial<TelemetrySummary> = {}): TelemetrySummary {
  return {
    source: "kv",
    windowDays: 30,
    sampleCount: 40,
    byRouteGroup: { case: { LCP: { p75: 3400, count: 12 }, INP: { p75: 280, count: 4 } } },
    daily: [],
    attribution,
    ...extra,
  };
}

function whyRegion(name: RegExp) {
  return screen.getByRole("region", { name });
}

describe("LabFieldDashboard attribution", () => {
  it("shows LCP phases per route group, marks the largest phase and lists the slowest elements", () => {
    render(<LabFieldDashboard locale="en" summary={summary()} />);
    const why = whyRegion(/Why LCP/);
    const phases = within(why).getByRole("table", { name: /LCP phases/ });
    const caseRow = within(phases).getAllByRole("row").find((r) => r.textContent?.includes("Case pages"))!;
    expect(caseRow.textContent).toContain("400 ms");
    expect(caseRow.textContent).toContain("1.9 s");
    expect(caseRow.textContent).toContain("n = 12");
    const largest = within(caseRow).getByText("1.9 s").closest("td")!;
    expect(largest.getAttribute("data-largest")).toBe("true");
    const homeRow = within(phases).getAllByRole("row").find((r) => r.textContent?.includes("Home"))!;
    expect(homeRow.textContent).toContain("Few samples");

    const elements = within(why).getByRole("table", { name: /Slowest LCP elements/ });
    expect(elements.textContent).toContain("img.cover");
    expect(elements.textContent).toContain("3.4 s");
  });

  it("switches to INP targets with their three phases and the longest scripts", () => {
    render(<LabFieldDashboard locale="en" summary={summary()} />);
    fireEvent.click(screen.getByRole("button", { name: "INP" }));
    const why = whyRegion(/Why INP/);
    const targets = within(why).getByRole("table", { name: /Slowest interactions/ });
    const row = within(targets).getAllByRole("row")[1];
    expect(row.textContent).toContain("button#play");
    expect(row.textContent).toContain("280 ms");
    expect(row.textContent).toContain("10 ms");
    expect(row.textContent).toContain("200 ms");
    expect(row.textContent).toContain("60 ms");
    expect(row.textContent).toContain("Few samples");
    const scripts = within(why).getByRole("table", { name: /Longest scripts/ });
    expect(scripts.textContent).toContain("BUTTON#play.onclick");
    expect(scripts.textContent).toContain("lewisdong.dev/_next/static/chunks/a.js");
    expect(scripts.textContent).toContain("180 ms");
  });

  it("switches to CLS shifting elements", () => {
    render(<LabFieldDashboard locale="en" summary={summary()} />);
    fireEvent.click(screen.getByRole("button", { name: "CLS" }));
    const table = within(whyRegion(/Why CLS/)).getByRole("table", { name: /Elements that shift most/ });
    expect(table.textContent).toContain("div.rail>figure");
    expect(table.textContent).toContain("0.20");
    expect(table.textContent).toContain("Home");
  });

  it("explains that TTFB has no element to attribute", () => {
    render(<LabFieldDashboard locale="en" summary={summary()} />);
    fireEvent.click(screen.getByRole("button", { name: "TTFB" }));
    expect(whyRegion(/Why TTFB/).textContent).toContain("server response");
  });

  it("says so when there is no attribution yet", () => {
    render(<LabFieldDashboard locale="en" summary={summary({ attribution: undefined })} />);
    expect(whyRegion(/Why LCP/).textContent).toContain("No attribution recorded yet");
  });

  it("is in Chinese on /zh", () => {
    render(<LabFieldDashboard locale="zh" summary={summary()} />);
    const why = whyRegion(/LCP 慢在哪里/);
    expect(within(why).getByRole("table", { name: /LCP 各阶段/ }).textContent).toContain("案例页");
    expect(why.textContent).toContain("最慢的 LCP 元素");
  });
});
