import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

import { SkipLink } from "@/components/cksui";
import { Document } from "@/components/document";
import { LOCALES, isLocale } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";
import { homeText } from "@/lib/i18n/metadata";
import { site } from "@/lib/site";

import { PageViewBeacon } from "./_components/page-view-beacon";
import { SmoothAnchors } from "./_components/smooth-anchors";

/** Every enabled locale is prerendered; anything else is not a page. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const dynamicParams = false;

/**
 * The mobile browser's address bar, in the default theme's page ground, so it
 * reads as part of the page rather than a white strip above it. These are the
 * no-JavaScript fallback, by system setting; `ThemeScript` puts a meta ahead
 * of them that matches the theme and mode chosen on the site. The values mirror
 * `--ck-background` in `app/globals.css`.
 */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#111113" },
  ],
};

/**
 * The site's defaults: the homepage's title and description (see `homeText`),
 * and the template every other page's title fills.
 *
 * Each page sets its own preview through `pageMetadata`, so the Open Graph and
 * Twitter objects here only reach pages that set none, like the 404.
 */
export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { title, description } = homeText(lang);

  return {
    metadataBase: new URL(site.url),
    title: { default: title, template: `%s — ${site.name}` },
    description,
    openGraph: {
      type: "website",
      siteName: site.name,
      title,
      description,
      url: site.url,
      locale: lang,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * Root layout for every page: the document, and what each page needs whatever
 * it looks like. The chrome is not here, because the three kinds of page wear
 * different chrome: the homepage is a map with controls floating on it, a case
 * study fills the window under a bar, and the rest scroll between a bar and a
 * footer (`(site)/layout.tsx`).
 *
 * It sits under `[lang]` so `<html lang>` is right for every page. A
 * container-level `lang` would leave the document claiming English while it
 * reads in Spanish, which fails WCAG 3.1.1.
 */
export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <Document lang={lang}>
      <SmoothAnchors />
      {/* First in the tab order, before the header it exists to skip. */}
      <SkipLink>{messages[lang].chrome.skipLink}</SkipLink>
      {children}
      <PageViewBeacon />
    </Document>
  );
}
