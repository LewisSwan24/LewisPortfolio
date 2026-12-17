const createNextIntlPlugin = require("next-intl/plugin");

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */

const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});

const legacyProjectRedirects = [
  ["uq-connect", "connect"],
  ["spectra-lens", "spectra"],
  ["ai-interview-assistant", "ai"],
].flatMap(([from, to]) => [
  {
    source: `/projects/${from}`,
    destination: `/projects/${to}`,
    permanent: true,
  },
  {
    source: `/zh/projects/${from}`,
    destination: `/zh/projects/${to}`,
    permanent: true,
  },
]);

// Connect Circles and the AI Interview Assistant both described projects that
// never existed, so the cases were removed rather than corrected. There is no
// honest destination for their URLs, and a 404 on a formerly indexed page is
// worse than landing on the work index.
// Cases without a site of their own still get a subdomain, and it opens the case
// page. Temporary, so a real site can take the address over later.
const caseDomainRedirects = require("./src/data/case-domains.json").flatMap(({ slug, section }) =>
  [
    ["/zh/:path*", "/zh"],
    ["/:path*", ""],
  ].map(([source, prefix]) => ({
    source,
    has: [{ type: "host", value: `${slug}.lewisdong.com` }],
    destination: `https://lewisdong.com${prefix}/projects/${slug}${section && `#${section}`}`,
    permanent: false,
  }))
);

const retiredCaseRedirects = ["", "/en", "/zh"].flatMap((prefix) =>
  ["circles", "connect-circles", "ai", "ai-interview-assistant"].map((slug) => ({
    source: `${prefix}/projects/${slug}`,
    destination: `${prefix || "/en"}/projects`,
    permanent: true,
  }))
);

// The hiring section used to fan out into 19 leaf routes plus a /hire/[role]
// tree. Nothing linked to them, the sitemap never listed them, and they were
// crawlable. They are deleted; anything still pointing at one lands on /hire.
// `:path+` (one or more) rather than `:path*` so /hire itself is not caught.
const retiredHiringRedirects = ["", "/en", "/zh"].map((prefix) => ({
  source: `${prefix}/hire/:path+`,
  destination: `${prefix || "/en"}/hire`,
  permanent: true,
}));

// v7.0: the lineage graph moved onto /vault as a folded section. English
// pages are unprefixed, so both English sources land on /vault directly rather
// than on /en/vault, which would redirect a second time.
const studioGraphRedirects = ["", "/en", "/zh"].map((prefix) => ({
  source: `${prefix}/studio/graph`,
  destination: `${prefix === "/zh" ? "/zh" : ""}/vault#lineage-graph`,
  permanent: true,
}));

// 2026-12-07: the blog went from 30 essays to six flagship essays. The 25
// unpublished slugs had been public, so each answers a permanent redirect: to
// the essay that absorbed it (the "folded into" note in its .mdx), or to the
// blog index when it was cut outright. designing-for-ai was taken down on
// 2026-09-28 and stays a 404. English pages are unprefixed, so English sources
// land without /en and skip a second redirect.
const foldedEssays = {
  "asymmetric-friction-against-enter-fatigue": "cognitive-sovereignty-and-default-refusal",
  "confidence-tiers-over-silent-hallucination": "cognitive-sovereignty-and-default-refusal",
  "fail-closed-approval-queues": "cognitive-sovereignty-and-default-refusal",
  "psychology-of-default-not-now-modals": "cognitive-sovereignty-and-default-refusal",
  "walkie-and-fencepost-invariants": "cognitive-sovereignty-and-default-refusal",
  "five-state-interface-audits": "honest-limits-as-design-rigor",
  "zero-hallucination-red-team-defense": "honest-limits-as-design-rigor",
  "shared-wristband-collaborative-friction": "withdrawing-interfaces-in-social-spaces",
  "timing-as-interaction-design": "withdrawing-interfaces-in-social-spaces",
};
const cutEssays = [
  "accessibility-in-design",
  "bilingual-design-systems-without-drift",
  "bilingual-editorial-voice-without-translationese",
  "bundle-ceilings-and-css-zero-warning-gates",
  "calibrated-motion-cognitive-bandwidth",
  "causal-lineage-graphs-over-flat-tags",
  "debugging-tools-as-ux-critique",
  "dual-boot-ota-slot-safety-ergonomics",
  "flat-state-machines-over-nested-tabs",
  "mcp-endpoints-for-design-portfolios",
  "protocol-locked-3d-hardware-twins",
  "service-worker-boundaries-around-private-briefs",
  "swansea-cs-to-uq-physical-computing",
  "usb-preemption-over-wireless-assumptions",
  "v3-architecture-and-performance-moat",
  "writing-state-invariants-before-figma",
];
const retiredEssayRedirects = ["", "/en", "/zh"].flatMap((prefix) => {
  const to = prefix === "/zh" ? "/zh" : "";
  return [
    ...Object.entries(foldedEssays).map(([from, into]) => ({
      source: `${prefix}/blog/${from}`,
      destination: `${to}/blog/${into}`,
      permanent: true,
    })),
    ...cutEssays.map((from) => ({
      source: `${prefix}/blog/${from}`,
      destination: `${to}/blog`,
      permanent: true,
    })),
  ];
});

// The resume composer was taken down; its address lands on the resume.
const resumeComposerRedirects = ["", "/en", "/zh"].map((prefix) => ({
  source: `${prefix}/resume/compose`,
  destination: `${prefix === "/zh" ? "/zh" : ""}/resume`,
  permanent: true,
}));

function disabledSurfaceRedirects() {
  return [
    {
      source: "/test-route",
      destination: "/en",
      permanent: false,
    },
    {
      source: "/en/test-route",
      destination: "/",
      permanent: false,
    },
    {
      source: "/zh/test-route",
      destination: "/zh",
      permanent: false,
    },
    { source: "/booking", destination: "/en/contact", permanent: false },
    { source: "/en/booking", destination: "/en/contact", permanent: false },
    { source: "/zh/booking", destination: "/zh/contact", permanent: false },
    { source: "/guestbook", destination: "/en/contact", permanent: false },
    { source: "/en/guestbook", destination: "/en/contact", permanent: false },
    { source: "/zh/guestbook", destination: "/zh/contact", permanent: false },
    { source: "/dashboard", destination: "/en", permanent: false },
    { source: "/posts", destination: "/en/blog", permanent: false },
    { source: "/login", destination: "/en", permanent: false },
  ];
}

const isDev = process.env.NODE_ENV === "development";

const nextConfig = {
  outputFileTracingRoot: __dirname,
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  images: {
    // Set only by Playwright's own dev server (playwright.config.ts): serve
    // originals so pages are not held up by on-demand encodes.
    unoptimized: process.env.E2E_UNOPTIMIZED_IMAGES === "1",
    // AVIF only in production builds. `next dev` encodes on demand; in CI
    // (e2e runs on `next dev`) AVIF encodes of the large maze PNGs did not
    // finish inside the 30s test timeout, so maze pages never reached
    // networkidle. WebP encodes are several times faster.
    formats:
      process.env.NODE_ENV === "production" ? ["image/avif", "image/webp"] : ["image/webp"],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24, // 24 hours cache for optimized images
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  // Add cache headers for static assets
  async headers() {
    return [
      {
        // Cache static assets for 1 year
        source: "/:all*(svg|jpg|png|webp|avif|woff2|ico)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Cache JavaScript and CSS with immutable
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
      {
        // Security headers for all pages
        source: "/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            // frame-src is explicit. Without it, it falls back to default-src
            // 'self', and the browser refuses to even request the MazeRunners
            // showcase for the case-page embed — no request at all, just an
            // error frame. frame-ancestors stays 'none': nobody frames us.
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https://avatars.githubusercontent.com https://images.unsplash.com",
              "font-src 'self'",
              "worker-src 'self'",
              "connect-src 'self' https://vitals.vercel-insights.com",
              "frame-src 'self' https://maze.lewisdong.com https://hoop.lewisdong.com https://fencepost.lewisdong.com https://lamplight.lewisdong.com https://irontide.lewisdong.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
        ],
      },
      {
        // The lesson embedded in the Primers case. Only this site may frame it,
        // and it may load nothing from anywhere else. These come last, so they
        // replace the two values above for /demos only.
        source: "/demos/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'none'",
              "frame-ancestors 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/",
          destination: "/en",
        },
        {
          source:
            "/:path((?!api(?:/|$)|search-index(?:/|$)|booking(?:/|$)|guestbook(?:/|$)|dashboard(?:/|$)|posts(?:/|$)|en(?:/|$)|zh(?:/|$)|_next(?:/|$)|_vercel(?:/|$)|opengraph-image(?:/|$)|.*\\..*).*)",
          destination: "/en/:path",
        },
      ],
    };
  },
  async redirects() {
    return [
      ...caseDomainRedirects,
      ...legacyProjectRedirects,
      ...retiredCaseRedirects,
      ...retiredHiringRedirects,
      ...studioGraphRedirects,
      ...retiredEssayRedirects,
      ...resumeComposerRedirects,
      ...disabledSurfaceRedirects(),
    ];
  },
  // Compression
  compress: true,
  // Production source maps disabled for smaller bundles
  productionBrowserSourceMaps: false,
  // Trailing slash for consistency
  trailingSlash: false,
  // Strict React mode for better development
  reactStrictMode: true,
  // v7.0: Next 15 streams <title> and <meta name="description">
  // into <body> for every user agent not on its "HTML-limited bot" list, which
  // includes Safari and Googlebot. Treating every agent as limited keeps them in
  // <head>; the cost is that the page waits for generateMetadata before streaming.
  htmlLimitedBots: /.*/,
};

module.exports = withNextIntl(withBundleAnalyzer(nextConfig));
