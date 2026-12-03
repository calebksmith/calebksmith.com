import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { isLocale } from "@/lib/i18n/config";
import { homeText, pageMetadata } from "@/lib/i18n/metadata";

import { ProfileJsonLd } from "./_components/profile-json-ld";

import { Bento } from "./_components/bento";
import { PageTransition } from "./_components/page-transition";

/**
 * Every page states its own canonical, hreflang, and preview rather than
 * inheriting them from the layout, where they would quietly claim every page
 * without its own was the homepage.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMetadata(lang, "/", homeText(lang)) : {};
}

/**
 * The index.
 *
 * The bento index everywhere — the coming-soon page was retired when the site
 * was published on 2026-08-12. `_components/coming-soon.tsx` is kept as the
 * fallback if the site ever needs to go quiet again, and because the landing
 * page is what shipped first. It also carries the profile's structured data,
 * the one page that is about the person rather than the work.
 */
export default async function IndexPage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <>
      <ProfileJsonLd locale={lang} />
      <PageTransition>
        <Bento />
      </PageTransition>
    </>
  );
}
