import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  Badge,
  Button,
  cn,
  Eyebrow,
  Icon,
  PageTitle,
} from "@/components/cksui";
import {
  getResume,
  type Position,
  type ResumeSection,
} from "@/lib/content/resume";
import { isLocale, localizePath, type Locale } from "@/lib/i18n/config";
import { pageMetadata, withName } from "@/lib/i18n/metadata";
import { messages } from "@/lib/i18n/messages";
import { site } from "@/lib/site";
import { PageTransition } from "../../_components/page-transition";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};

  const title = messages[lang].about.metaTitle;
  const description = getResume(lang).summary;

  return {
    title,
    description,
    ...pageMetadata(lang, "/about", {
      title: withName(title),
      description,
    }),
  };
}

/**
 * Who Caleb is, then the résumé, then a word on how the site is made.
 *
 * The résumé is rendered from structured data (lib/content/resume/), not
 * prose, so the same records drive this page and the print stylesheet without
 * two copies drifting. Printing the page prints the résumé alone, under its
 * own heading, so the browser's print is the PDF.
 */
export default async function AboutPage({
  params,
}: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const resume = getResume(lang);
  const t = messages[lang];
  const { sections } = t.about.resume;

  return (
    <PageTransition>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-page px-6 py-14 sm:px-10 print:px-0 print:py-0"
      >
        <header className="print:hidden">
          <PageTitle>{t.about.title}</PageTitle>
          <div className="mt-5 max-w-measure space-y-4 text-lg text-pretty">
            {t.about.bio.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <Button asChild size="lg" className="mt-7">
            <a href={site.links.linkedin}>
              {t.about.cta}
              <Icon name="arrow-right" />
            </a>
          </Button>
        </header>

        <header className="mt-16 border-b border-border pb-8 print:mt-0">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.02em]">
            <span className="print:hidden">{t.about.resume.title}</span>
            <span className="hidden print:inline">{resume.name}</span>
          </h2>
          <Eyebrow tone="primary" className="mt-2">
            {resume.title}
          </Eyebrow>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 font-mono text-xs text-muted-foreground">
            <span>{resume.location}</span>
            {/* On screen these are in the header and just above. */}
            {resume.contact.map((item) => (
              <span
                key={item.href}
                className="hidden items-center gap-3 print:flex"
              >
                <span aria-hidden="true">·</span>
                <a href={item.href}>{item.label}</a>
              </span>
            ))}
          </p>
        </header>

        <Section title={sections.summary}>
          <p className="max-w-[68ch] text-pretty text-muted-foreground">
            {resume.summary}
          </p>
        </Section>

        <Section title={sections.experience}>
          {resume.experience.map((position) => (
            <PositionEntry key={position.org} position={position} lang={lang} />
          ))}
        </Section>

        <Section title={sections.selectedWork}>
          {resume.selectedWork.map((section, i) => (
            <SectionBlock
              key={section.heading}
              section={section}
              lang={lang}
              level="h4"
              className={i === 0 ? undefined : "mt-5"}
            />
          ))}
        </Section>

        <Section title={sections.earlier}>
          {resume.earlier.map((position) => (
            <PositionEntry key={position.org} position={position} lang={lang} />
          ))}
        </Section>

        <Section title={sections.skills}>
          {/* A row of pills per group: a recruiter scans these for keywords,
              so a few words each, not a sentence. */}
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr] sm:items-baseline">
            {resume.skills.map((skill) => (
              <div key={skill.label} className="contents">
                <Eyebrow asChild>
                  <dt>{skill.label}</dt>
                </Eyebrow>
                <dd>
                  <ul className="flex flex-wrap gap-1.5">
                    {skill.items.map((item) => (
                      <li key={item}>
                        <Badge>{item}</Badge>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title={sections.education}>
          {resume.education.map((entry) => (
            <p key={entry.school} className="text-foreground">
              {entry.school}
              <span className="text-muted-foreground"> — {entry.detail}</span>
            </p>
          ))}
        </Section>

        <section
          id="site"
          className="mt-16 scroll-mt-24 border-t border-border pt-10 print:hidden"
        >
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">
            {t.about.site.title}
          </h2>
          <p className="mt-3 max-w-measure text-pretty text-muted-foreground">
            {t.about.site.body}
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-6">
            {[
              {
                href: localizePath(lang, "/style-guide"),
                label: t.about.site.styleGuide,
              },
              { href: site.links.source, label: t.about.site.source },
              { href: site.links.vimui, label: t.about.site.vimui },
            ].map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="inline-flex min-h-tap items-center rounded-sm text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="ck-link-rest">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </PageTransition>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10 break-inside-avoid">
      <Eyebrow
        asChild
        tone="strong"
        className="mb-4 border-b border-input pb-1"
      >
        <h3>{title}</h3>
      </Eyebrow>
      {children}
    </section>
  );
}

/** One employer: name, dates, roles, then its sections or bullets. */
function PositionEntry({
  position,
  lang,
}: {
  position: Position;
  lang: Locale;
}) {
  const t = messages[lang];

  return (
    <article className="mt-8 first:mt-0 break-inside-avoid">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h4 className="font-display text-lg font-semibold tracking-[-0.01em] text-foreground">
          {position.href ? (
            <a
              href={position.href}
              target="_blank"
              rel="noreferrer noopener"
              className="rounded-sm underline decoration-input underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {position.org}
              <span className="sr-only"> {t.chrome.opensInNewTab}</span>
            </a>
          ) : (
            position.org
          )}
          <span className="text-muted-foreground"> · {position.location}</span>
        </h4>
        <Eyebrow>{position.period}</Eyebrow>
      </div>

      {position.note ? (
        <p className="mt-1 text-sm text-muted-foreground italic">
          {position.note}
        </p>
      ) : null}

      {position.roles ? (
        <ul data-interface className="mt-3 space-y-1">
          {position.roles.map((role) => (
            <li
              key={role.title}
              className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-border pb-1 text-sm"
            >
              <span className="text-foreground">{role.title}</span>
              <span className="text-xs text-muted-foreground">
                {role.period}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {position.sections?.map((section) => (
        <SectionBlock
          key={section.heading}
          section={section}
          lang={lang}
          className="mt-5"
        />
      ))}

      {position.bullets ? (
        <ul className="mt-3 max-w-measure list-disc space-y-1.5 pl-5 text-pretty text-muted-foreground">
          {position.bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

/**
 * A heading and its bullets. A heading that names a case study links to it,
 * so hand-picked work reads like the groups around it and still leads somewhere.
 */
function SectionBlock({
  section,
  lang,
  level: Heading = "h5",
  className,
}: {
  section: ResumeSection;
  lang: Locale;
  /** h5 under an employer, h4 directly under a section of the résumé. */
  level?: "h4" | "h5";
  className?: string;
}) {
  return (
    <div className={cn("break-inside-avoid", className)}>
      <Eyebrow asChild>
        <Heading>
          {section.slug ? (
            <Link
              href={localizePath(lang, `/work/${section.slug}`)}
              className="rounded-sm underline decoration-input underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {section.heading}
            </Link>
          ) : (
            section.heading
          )}
        </Heading>
      </Eyebrow>
      <ul className="mt-2 max-w-measure list-disc space-y-1.5 pl-5 text-pretty text-muted-foreground">
        {section.bullets.map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
    </div>
  );
}
