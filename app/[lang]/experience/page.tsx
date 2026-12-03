import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge, cn, Eyebrow, PageTitle } from "@/components/cksui";
import {
  getResume,
  type Position,
  type ResumeSection,
} from "@/lib/content/resume";
import { isLocale, localizePath, type Locale } from "@/lib/i18n/config";
import { pageMetadata, withName } from "@/lib/i18n/metadata";
import { messages } from "@/lib/i18n/messages";
import { PageTransition } from "../_components/page-transition";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/experience">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};

  const title = messages[lang].experience.title;
  const description = getResume(lang).summary;

  return {
    title,
    description,
    ...pageMetadata(lang, "/experience", {
      title: withName(title),
      description,
    }),
  };
}

/**
 * The experience page — a résumé by structure, not by name.
 *
 * "Résumé" is a document you are handed; this is a page you read, and the site
 * says so. The data module underneath is still `resume.ts` because that is what
 * the records are, and renaming a private module to match a label would be
 * churn.
 *
 * Rendered from structured data (lib/content/resume/), not prose, so the same
 * records drive this page and the print stylesheet without two copies drifting.
 *
 * There is no Save as PDF button (removed Nov 2026). The print stylesheet
 * stays, so the browser's own print still produces a clean page. See the
 * @media print block in globals.css.
 */
export default async function ExperiencePage({
  params,
}: PageProps<"/[lang]/experience">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const resume = getResume(lang);
  const t = messages[lang];

  return (
    <PageTransition>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-page px-6 py-14 sm:px-10 print:px-0 print:py-0"
      >
        <header className="border-b border-border pb-8">
          <div>
            <PageTitle>{resume.name}</PageTitle>
            <Eyebrow tone="primary" className="mt-2">
              {resume.title}
            </Eyebrow>
          </div>

          <p className="mt-4 flex flex-wrap items-center gap-x-3 font-mono text-xs text-muted-foreground">
            <span>{resume.location}</span>
            {resume.contact.map((item) => (
              <span key={item.href} className="flex items-center gap-3">
                <span aria-hidden="true">·</span>
                <a
                  href={item.href}
                  className="inline-flex min-h-tap items-center underline decoration-input underline-offset-4 hover:text-foreground hover:decoration-primary"
                >
                  {item.label}
                </a>
              </span>
            ))}
          </p>
        </header>

        <Section title={t.experience.sections.summary}>
          <p className="max-w-[68ch] text-pretty text-muted-foreground">
            {resume.summary}
          </p>
        </Section>

        <Section title={t.experience.sections.experience}>
          {resume.experience.map((position) => (
            <PositionEntry key={position.org} position={position} lang={lang} />
          ))}
        </Section>

        <Section title={t.experience.sections.selectedWork}>
          {resume.selectedWork.map((section, i) => (
            <SectionBlock
              key={section.heading}
              section={section}
              lang={lang}
              level="h3"
              className={i === 0 ? undefined : "mt-5"}
            />
          ))}
        </Section>

        <Section title={t.experience.sections.earlier}>
          {resume.earlier.map((position) => (
            <PositionEntry key={position.org} position={position} lang={lang} />
          ))}
        </Section>

        <Section title={t.experience.sections.skills}>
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

        <Section title={t.experience.sections.education}>
          {resume.education.map((entry) => (
            <p key={entry.school} className="text-foreground">
              {entry.school}
              <span className="text-muted-foreground"> — {entry.detail}</span>
            </p>
          ))}
        </Section>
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
        <h2>{title}</h2>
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
        <h3 className="font-display text-lg font-semibold tracking-[-0.01em] text-foreground">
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
        </h3>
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
  level: Heading = "h4",
  className,
}: {
  section: ResumeSection;
  lang: Locale;
  /** h4 under an employer, h3 directly under a page section. */
  level?: "h3" | "h4";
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
