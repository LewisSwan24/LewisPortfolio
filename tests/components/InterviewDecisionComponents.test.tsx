import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InterviewBoundaryNotes } from "@/components/hiring/InterviewBoundaryNotes";
import { InterviewDecisionBrief } from "@/components/hiring/InterviewDecisionBrief";
import type {
  InterviewBoundaryNote,
  InterviewDecisionBrief as InterviewDecisionBriefData,
} from "@/lib/portfolio-proof";

describe("interview decision components", () => {
  const brief: InterviewDecisionBriefData = {
    eyebrow: "Interview decision room",
    headline: "Interview Lewis when you need research to become product direction.",
    subhead: "A fast hiring dossier for role fit and proof.",
    status: "Open to 2026 internships and graduate UX roles.",
    signals: [
      {
        label: "Role fit",
        value: "UX/Product",
        detail: "Research-led product teams.",
      },
    ],
    primaryAction: { label: "Contact Lewis", href: "/contact" },
    secondaryAction: { label: "Open resume", href: "/resume" },
  };

  const boundaries: InterviewBoundaryNote[] = [
    {
      id: "academic-context",
      claim: "The cases prove design judgment.",
      boundary: "They are not proof of large-scale production ownership.",
      validation: "I would pair with engineering early.",
      href: "/projects/connect#outcome-limits",
    },
  ];

  it("renders the decision brief with actions and signals", () => {
    render(<InterviewDecisionBrief brief={brief} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Interview Lewis");
    expect(screen.getByRole("link", { name: "Contact Lewis" })).toHaveAttribute(
      "href",
      "/contact"
    );
    expect(screen.getByText("UX/Product")).toBeInTheDocument();
  });

  it("renders boundary notes with related proof", () => {
    render(<InterviewBoundaryNotes notes={boundaries} />);

    expect(screen.getByText("Context & testing boundaries.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See related proof" })).toHaveAttribute(
      "href",
      "/projects/connect#outcome-limits"
    );
  });
});
