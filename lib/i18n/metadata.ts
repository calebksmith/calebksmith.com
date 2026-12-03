import type { Metadata } from "next";

import { site } from "@/lib/site";

import { DEFAULT_LOCALE, LOCALES, localizePath, type Locale } from "./config";
import { messages } from "./messages";

/**
 * Canonical and hreflang links for one page.
 *
 * Every page states its own canonical URL — the bare path for English, the
 * prefixed one otherwise — so the internal `/en/...` path that the rewrite
 * produces is never what a search engine indexes. `languages` lists every
 * enabled locale's version, plus `x-default` pointing at English.
 */
export function alternates(locale: Locale, path: string) {
  return {
    canonical: localizePath(locale, path),
    languages: {
      ...Object.fromEntries(
        LOCALES.map((code) => [code, localizePath(code, path)]),
      ),
      "x-default": localizePath(DEFAULT_LOCALE, path),
    },
  };
}

/** The link preview's dimensions, shared with `app/[lang]/opengraph-image.tsx`. */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

/**
 * Canonical, hreflang, and the link preview for one page, in one object.
 *
 * Next merges metadata shallowly: a page that sets `openGraph` at all replaces
 * the layout's whole object, image included. Case studies did exactly that and
 * shipped with no preview image, and pages that set none inherited the
 * homepage's title and URL. So every page spells its preview out in full here
 * rather than leaning on the layout.
 *
 * The image is the locale's generated card. It lives under the `[lang]`
 * segment, so its URL keeps the prefix even for English.
 */
export function pageMetadata(
  locale: Locale,
  path: string,
  { title, description }: { title: string; description: string },
): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  const image = {
    url: `/${locale}/opengraph-image`,
    ...OG_IMAGE_SIZE,
    alt: site.name,
  };

  return {
    alternates: alternates(locale, path),
    openGraph: {
      type: "website",
      siteName: site.name,
      title,
      description,
      url: localizePath(locale, path),
      locale,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
    },
  };
}

/**
 * The homepage's title and description, which double as the site's defaults.
 * They lead with the headline, which names the city, because a name search is
 * usually a name and a place. The description borrows the Focus row so search
 * results carry a little more than the single line the page itself shows.
 */
export function homeText(locale: Locale) {
  const t = messages[locale].site;
  return {
    title: `${site.name} — ${t.headline}`,
    description: `${t.headline}. ${t.lede} ${t.spec[0].value}.`,
  };
}

/** A page's title as a shared link shows it: the page, then whose site. */
export function withName(title: string) {
  return `${title} — ${site.name}`;
}
