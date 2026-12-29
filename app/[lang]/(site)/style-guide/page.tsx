import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  Icon,
  InspectToggle,
  PageTitle,
  ThemeSwitcher,
} from "@/components/cksui";
import { RichText } from "@/components/rich-text";
import { isLocale } from "@/lib/i18n/config";
import { pageMetadata, withName } from "@/lib/i18n/metadata";
import { messages } from "@/lib/i18n/messages";
import { site } from "@/lib/site";

import { ContrastTable } from "./contrast-table";
import { Motion } from "./motion";
import { Playground } from "./playground";
import { SectionNav } from "./section-nav";
import { TokenTable } from "./token-table";
import { PageTransition } from "../../_components/page-transition";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/style-guide">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = messages[lang].styleGuide;

  return {
    title: t.title,
    description: t.metaDescription,
    ...pageMetadata(lang, "/style-guide", {
      title: withName(t.title),
      description: t.metaDescription,
    }),
  };
}

const SECTION_IDS = [
  "color",
  "contrast",
  "typography",
  "motion",
  "components",
  "rules",
] as const;

/** The specimen rows, in order. The classes are the point; the copy is not. */
const TYPE_ROWS = [
  {
    key: "display",
    className: "font-display text-3xl font-semibold tracking-[-0.03em]",
  },
  {
    key: "heading",
    className: "font-display text-lg font-semibold tracking-[-0.01em]",
  },
  { key: "body", className: "text-sm" },
  {
    key: "label",
    className:
      "font-mono text-label uppercase tracking-label text-muted-foreground",
  },
] as const;

/**
 * The style guide.
 *
 * Components are imported from cksUI and rendered live, so a broken one breaks
 * visibly here, and every measured value is read from the running page rather
 * than transcribed.
 */
export default async function StyleGuidePage({
  params,
}: PageProps<"/[lang]/style-guide">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = messages[lang].styleGuide;
  const sections = SECTION_IDS.map((id) => ({ id, label: t.sections[id] }));

  return (
    <PageTransition>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-page px-6 py-14 sm:px-10"
      >
        <header className="border-b border-border pb-8">
          <PageTitle>{t.title}</PageTitle>
          <p className="mt-5 max-w-measure-wide text-pretty text-muted-foreground">
            {t.intro}
          </p>
        </header>

        <div className="mt-10 gap-10 lg:grid lg:grid-cols-[12rem_1fr]">
          {/* Sticky index. In-page links, so they work without JS; the section
              you are reading is marked once JS is there. Reading order stays
              sensible on a phone, where it sits above the content. */}
          <SectionNav sections={sections} label={t.nav} />

          <div className="min-w-0 space-y-16">
            <Section id="color" title={t.sections.color}>
              <Lead>{t.color}</Lead>
              <div className="mt-6 rounded-lg border border-border bg-card p-5">
                <ThemeSwitcher labels={messages[lang].themeSwitcher} />
              </div>
              <TokenTable labels={t.tokenTable} />
            </Section>

            <Section id="contrast" title={t.sections.contrast}>
              <Lead>{t.contrast}</Lead>
              <ContrastTable labels={t.contrastTable} />
            </Section>

            <Section id="typography" title={t.sections.typography}>
              <Lead>{t.typography}</Lead>

              <div className="mt-6 divide-y divide-border rounded-lg border border-border bg-card">
                {TYPE_ROWS.map((row) => (
                  <div key={row.key} className="p-5">
                    <p className="mb-3 text-xs text-muted-foreground">
                      {t.typeSamples[row.key].label}
                    </p>
                    <p className={`${row.className} text-card-foreground`}>
                      {t.typeSamples[row.key].sample}
                    </p>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="motion" title={t.sections.motion}>
              <Lead>{t.motion}</Lead>
              <Motion labels={t.motionPanel} />
            </Section>

            <Section id="components" title={t.sections.components}>
              <Lead>{t.components}</Lead>
              <div className="mt-6">
                <Playground labels={t.playground} copy={t.recipes} />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-border bg-card p-5">
                <p className="min-w-60 flex-1 text-pretty text-card-foreground">
                  {t.inspector}
                </p>
                <InspectToggle label={t.inspect} />
              </div>
            </Section>

            <Section id="rules" title={t.sections.rules}>
              <Lead>{t.rulesIntro}</Lead>

              {/* A definition list: each rule is a term, and what it means and
                  what checks it are its description. */}
              <dl className="mt-6 divide-y divide-border rounded-lg border border-border bg-card font-sans">
                {t.rules.map((rule) => (
                  <div
                    key={rule.check}
                    className="grid gap-x-6 gap-y-1 p-5 sm:grid-cols-[1fr_auto]"
                  >
                    <dt className="font-medium text-card-foreground">
                      {rule.title}
                    </dt>
                    <dd className="sm:row-span-2 sm:text-right">
                      <code className="rounded-sm bg-muted px-1.5 py-0.5 text-xs text-foreground">
                        {rule.check}
                      </code>
                    </dd>
                    <dd className="max-w-measure-wide text-sm text-pretty text-muted-foreground">
                      {rule.why}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="mt-6 max-w-measure-wide text-pretty text-sm text-muted-foreground">
                {t.rulesReview}
              </p>
              <p className="mt-3 text-sm">
                <a
                  href={site.links.rules}
                  className="inline-flex min-h-tap items-center gap-1 rounded-sm text-primary underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {t.rulesSource}
                  <Icon name="arrow-right" className="size-3.5" />
                </a>
              </p>
            </Section>
          </div>
        </div>
      </main>
    </PageTransition>
  );
}

/** A section's opening paragraph. */
function Lead({ children }: { children: string }) {
  return (
    <p className="max-w-measure-wide text-pretty text-muted-foreground">
      <RichText>{children}</RichText>
    </p>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-20">
      <h2
        id={`${id}-heading`}
        className="mb-4 font-display text-2xl font-semibold tracking-[-0.02em] text-foreground"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
