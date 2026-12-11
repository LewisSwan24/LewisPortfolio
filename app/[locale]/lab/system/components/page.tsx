import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { COMPONENT_PROPS as manifest } from "@/components/lab/system/components/manifest";
import { ComponentGallery } from "@/components/lab/system/components/ComponentGallery";
import type { GalleryCopy } from "@/components/lab/system/components/types";
import { buildAlternates, buildOpenGraph, buildTwitter } from "@/lib/metadata";

const PATH = "/lab/system/components";
/** `/lab/system` is built in parallel (block 6a); until it is on master, back goes to `/lab`. */
const BACK_HREF = "/lab";

async function readCopy() {
  const locale = ((await getLocale()) === "zh" ? "zh" : "en") as "en" | "zh";
  const messages = (await getMessages()) as unknown as { labSystemComponents: GalleryCopy };
  return { locale, copy: messages.labSystemComponents };
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, copy } = await readCopy();
  const title = copy.metaTitle;
  const description = copy.metaDescription;
  return {
    title,
    description,
    alternates: buildAlternates(PATH, locale),
    openGraph: buildOpenGraph({ title, description, path: PATH, locale }),
    twitter: buildTwitter({ title, description }),
  };
}

export default async function LabSystemComponentsPage() {
  const { locale, copy } = await readCopy();
  return (
    <main className="page" data-screen-label="07 Lab · Components">
      <ComponentGallery locale={locale} copy={copy} manifest={manifest} backHref={BACK_HREF} />
    </main>
  );
}
