import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudyDeck } from "@/components/deck/study-deck";
import { getCaseStudies, getCaseStudy } from "@/lib/content/work";
import { LOCALES, isLocale } from "@/lib/i18n/config";
import { pageMetadata, withName } from "@/lib/i18n/metadata";

import { PageHeader } from "../../_components/page-header";
import { PageTransition } from "../../_components/page-transition";

/**
 * Prerender every case study at build time. The content comes from files in the
 * repository, so the full set is known — there is nothing to render on demand.
 */
export function generateStaticParams() {
  return LOCALES.flatMap((lang) =>
    getCaseStudies(lang).map((study) => ({ lang, slug: study.slug })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/work/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const study = getCaseStudy(lang, slug);
  if (!study) return {};

  return {
    title: study.title,
    description: study.summary,
    ...pageMetadata(lang, `/work/${slug}`, {
      title: withName(study.title),
      description: study.summary,
    }),
  };
}

/**
 * A case study: the header, then slides that fill the rest of the window.
 * There's no footer, because a deck has no bottom to scroll to. `data-surface`
 * lifts the case study accent to the whole document (globals.css).
 */
export default async function CaseStudyPage({
  params,
}: PageProps<"/[lang]/work/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const studies = getCaseStudies(lang);
  const index = studies.findIndex((study) => study.slug === slug);
  if (index < 0) notFound();

  return (
    <>
      <PageHeader locale={lang} />
      <PageTransition key={slug}>
        <main id="main" tabIndex={-1} data-surface="blue">
          <StudyDeck
            study={studies[index]}
            next={studies[(index + 1) % studies.length]}
            locale={lang}
          />
        </main>
      </PageTransition>
    </>
  );
}
