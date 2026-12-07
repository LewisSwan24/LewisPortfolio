import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BlogIndex, type PostItem } from "../../app/[locale]/blog/BlogIndex";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/components/LocalizedLink", () => ({
  LocalizedLink: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function post(slug: string, cluster: PostItem["cluster"]): PostItem {
  return {
    slug,
    title: slug,
    date: "2026-12-07",
    excerpt: `${slug} excerpt`,
    tags: ["Tag"],
    cluster,
    readingTime: "5 min",
  };
}

describe("BlogIndex cluster chips", () => {
  // 2026-12-07: the blog went from 30 posts to 6, and bilingual-systems lost
  // every post. A chip reading "(0)" only leads to an empty list.
  it("leaves out a cluster that has no published post", () => {
    render(
      <BlogIndex
        posts={[post("a", "ai-safety"), post("b", "cs-ixd"), post("c", "physical-computing")]}
        tags={["Tag"]}
      />
    );
    expect(screen.getByTestId("blog-cluster-ai-safety")).toHaveTextContent("(1)");
    expect(screen.queryByTestId("blog-cluster-bilingual-systems")).toBeNull();
  });

  it("lists every post with no Show-all button when there are ten or fewer", () => {
    const posts = Array.from({ length: 6 }, (_, i) => post(`p${i}`, "ai-safety"));
    const { container } = render(<BlogIndex posts={posts} tags={["Tag"]} />);
    expect(container.querySelectorAll("a.idx-flag")).toHaveLength(6);
    expect(screen.queryByRole("button", { name: /^Show all \d+ posts$/ })).toBeNull();
  });
});
