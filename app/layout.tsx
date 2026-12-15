import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { getLocale } from "next-intl/server";
import "@/styles/globals.css";
import { siteConfig } from "@/lib/site";

// Pencil & Rule type: Lexend for everything people read, and a hand-drawn face
// for the one page title (Shantell Sans, with ZCOOL KuaiLe for Chinese). Geist
// Mono is for code only. Chinese text uses the reader's own system font.
//
// The faces are committed (app/fonts, OFL) rather than fetched from Google at
// build time: Google started answering Vercel's builder with font URLs that
// have no file extension, and next/font/google crashed on them.
const lexend = localFont({
  src: "./fonts/lexend-latin.woff2",
  weight: "100 900",
  variable: "--font-sans",
  display: "swap",
});

const shantellSans = localFont({
  src: "./fonts/shantell-sans-bold-latin.woff2",
  weight: "700",
  variable: "--font-title-latin",
  display: "swap",
});

// Only the characters the Chinese titles use (scripts/subset-title-font.py).
// The range keeps English pages from downloading it, so it is not preloaded.
const zcoolKuaiLe = localFont({
  src: "./fonts/zcool-kuaile-titles.woff2",
  weight: "400 800",
  variable: "--font-title-zh",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+3000-303F, U+4E00-9FFF, U+FF00-FFEF" }],
});

// Code blocks only, so it is not preloaded: pages without code never fetch it.
const geistMono = localFont({
  src: "./fonts/geist-mono.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | ${siteConfig.title}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  icons: {
    icon: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      className={`${lexend.variable} ${shantellSans.variable} ${zcoolKuaiLe.variable} ${geistMono.variable}`}
      data-theme="light"
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
