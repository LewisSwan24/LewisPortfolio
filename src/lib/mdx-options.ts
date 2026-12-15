import type { MDXRemoteProps } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";

/**
 * How article MDX is compiled. The page and its tests share this one value.
 * Plain Markdown has no tables: without remark-gfm they print as raw text.
 */
export const articleMdxOptions: NonNullable<MDXRemoteProps["options"]> = {
  mdxOptions: { remarkPlugins: [remarkGfm] },
};
