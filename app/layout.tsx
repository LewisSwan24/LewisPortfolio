import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { GeistMono } from "geist/font/mono";
import { getLocale } from "next-intl/server";
import "@/styles/globals.css";
import { siteConfig } from "@/lib/site";

// Swiss Editorial & Digital Studio Typography:
// Space Grotesk for geometric architectural headings, Inter + Noto Sans SC for
// high-readability bilingual UI/body copy, and Geist Mono for technical indices.
//
// Both faces are committed (app/fonts, OFL) rather than fetched from Google at
// build time: Google started answering Vercel's builder with font URLs that
// have no file extension, and next/font/google crashed on them. Each file is
// Google's latin-subset variable font, so one file covers both weights in use.
const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "400 600",
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk-latin.woff2",
  weight: "500 700",
  variable: "--font-display-face",
  display: "swap",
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
      className={`${inter.variable} ${spaceGrotesk.variable} ${GeistMono.variable}`}
      data-theme="light"
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
