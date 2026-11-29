import { ImageResponse } from "next/og";
import { getAllBlogPosts, getBlogPost } from "@/lib/blog";
import { loadOgFonts } from "@/lib/og/google-font";
import { siteConfig } from "@/lib/site";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateStaticParams() {
  const posts = await getAllBlogPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

interface Props {
  params: Promise<{ slug: string }>;
}

const BONE_100 = "#F6F4EF";
const BONE_300 = "#DBD5C9";
const MUTED = "#5C564D";
const INK = "#151412";
const ACCENT = "#A63F2A";

export default async function Image({ params }: Props) {
  const { slug } = await params;
  const found = await getBlogPost(slug);
  const post = found?.metadata.published ? found : null;
  const title = post?.metadata.title || "Writing";
  const excerpt = post?.metadata.excerpt || "";
  const name = siteConfig.name.toUpperCase();
  const kicker = "WRITING · STUDIO LOG";

  const alphabet =
    title +
    excerpt +
    name +
    kicker +
    " — STUDIO LOG WRITING " +
    siteConfig.url.replace(/^https?:\/\//, "") +
    `/blog/${slug}` +
    "abcdefghijklmnopqrstuvwxyz0123456789 ·—";

  const fonts = await loadOgFonts(alphabet);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 88px",
          backgroundColor: BONE_100,
          borderTop: `8px solid ${ACCENT}`,
          fontFamily: "JetBrainsMono",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: "JetBrainsMono",
            fontSize: 18,
            letterSpacing: "0.2em",
            color: MUTED,
          }}
        >
          <div style={{ width: 10, height: 10, backgroundColor: ACCENT }} />
          <div style={{ color: INK }}>{name}</div>
          <div>·</div>
          <div>{kicker}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontFamily: "SpaceGrotesk",
              fontWeight: 700,
              fontSize: 90,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              color: INK,
              display: "flex",
              maxWidth: 980,
            }}
          >
            {title}
          </div>
          {excerpt && (
            <div style={{ display: "flex", alignItems: "flex-start", gap: 20 }}>
              <div style={{ width: 56, height: 3, marginTop: 18, backgroundColor: ACCENT, flexShrink: 0 }} />
              <div
                style={{
                  fontFamily: "SpaceGrotesk",
                  fontSize: 26,
                  lineHeight: 1.4,
                  color: MUTED,
                  maxWidth: 900,
                  display: "flex",
                }}
              >
                {excerpt}
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: `1px solid ${BONE_300}`,
            paddingTop: 20,
            fontFamily: "JetBrainsMono",
            fontSize: 14,
            color: MUTED,
            letterSpacing: "0.18em",
          }}
        >
          <div>— STUDIO LOG</div>
          <div>{`${siteConfig.url.replace(/^https?:\/\//, "")}/blog/${slug}`}</div>
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
