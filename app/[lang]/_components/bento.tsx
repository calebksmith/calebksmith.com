import Link from "next/link";

import { Button, Eyebrow, Icon, cn } from "@/components/cksui";
import { localizePath, type Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { site } from "@/lib/site";

import { LIFT, STRETCH } from "./case-study-card";
import { WorkList } from "./work-list";
import { HeroPrompt } from "./hero-prompt";
import { HeroRevealProvider } from "./hero-reveal";
import { Reveal } from "./reveal";
import { ScrollCue } from "./scroll-cue";

/**
 * The bento index.
 *
 * Three kinds of block, deliberately not interchangeable:
 *
 *   hero        who this is. Not a card — plain type on the page ground, with
 *               a single CTA as the only interactive element.
 *   case study  work with a story behind it. A filled surface, an accent
 *               "Case study" label, and a read affordance.
 *   pointer     a utility page or an outside example. No fill, muted label, no
 *               CTA — it reads as navigation rather than as work. External ones
 *               say so rather than surprising you with a new tab.
 *
 * Hierarchy is carried by type scale, fill, and label, not by column span.
 * Span collapses to one column on a phone, so a layout leaning on span alone
 * flattens to identical boxes exactly where reading order matters most.
 */

/**
 * The pointers: utility pages on this site and outside proof. They are
 * navigation, not work, so they are not a grid of cards. One leads as a tile
 * (the style guide, the live proof of the design system), and the rest are a
 * plain list of links. No fill on hover anywhere here: the tile shows hover
 * with its glow, its edge and its lift, and the links draw an underline.
 */
type Pointer = {
  href: string;
  eyebrow: string;
  title: string;
  description: string;
  external: boolean;
};

function PointerTitle({
  href,
  title,
  external,
  opensInNewTab,
  className,
}: Pick<Pointer, "href" | "title" | "external"> & {
  opensInNewTab: string;
  className?: string;
}) {
  const inner = (
    <>
      <span className="ck-link">{title}</span>
      {external ? <span className="sr-only"> {opensInNewTab}</span> : null}
    </>
  );
  return external ? (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={className}
    >
      {inner}
    </a>
  ) : (
    <Link href={href} transitionTypes={["nav-forward"]} className={className}>
      {inner}
    </Link>
  );
}

function PointerTile({
  pointer,
  opensInNewTab,
}: {
  pointer: Pointer;
  opensInNewTab: string;
}) {
  return (
    <div
      data-slot="pointer-card"
      data-glow=""
      className={cn(
        "group relative flex h-full cursor-pointer flex-col gap-2 rounded-lg border border-border bg-background p-6 sm:p-8",
        "hover:border-input focus-within:border-input",
        LIFT,
      )}
    >
      <Eyebrow>{pointer.eyebrow}</Eyebrow>
      <h3 className="flex items-center gap-2 font-display text-xl font-semibold tracking-[-0.01em] text-balance text-foreground">
        <PointerTitle
          {...pointer}
          opensInNewTab={opensInNewTab}
          className={STRETCH}
        />
        <Icon
          name="arrow-right"
          className="size-4 text-primary transition-transform duration-(--ck-duration-base) group-hover:translate-x-1 group-focus-within:translate-x-1"
        />
      </h3>
      <p className="max-w-measure text-pretty text-muted-foreground">
        {pointer.description}
      </p>
    </div>
  );
}

/** The non-case-study tiles: utility pages on this site, and outside proof. */
function pointers(
  locale: Locale,
  t: Messages["home"]["pointers"],
): { lead: Pointer; list: Pointer[] } {
  const lead: Pointer = {
    href: localizePath(locale, "/style-guide"),
    external: false,
    ...t.styleGuide,
  };
  const list: Pointer[] = [
    { href: site.links.vimui, external: true, ...t.vimui },
    { href: site.links.practice, external: true, ...t.practice },
    {
      href: localizePath(locale, "/colophon"),
      external: false,
      ...t.colophon,
    },
    { href: site.links.source, external: true, ...t.source },
    { href: site.links.linkedin, external: true, ...t.linkedin },
  ];
  return { lead, list };
}

export async function Bento() {
  const locale = await getLocale();
  const t = await getMessages();
  const { lead, list } = pointers(locale, t.home.pointers);

  return (
    /* No content container. Pages run the full width of the window and the
       measure lives on the text that needs it — `max-w-[NNch]` on the
       paragraphs below, not a wrapper around everything. A container sets one
       width for prose, grids, and headings alike, which is one decision doing
       three jobs. */
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto w-full max-w-page px-6 sm:px-10"
    >
      <HeroRevealProvider>
        {/*
          The first screen, exactly: the sticky header plus this and nothing
          else. Subtracting the header from the viewport is what puts the scroll
          prompt on the fold rather than just below it.

          `svh` rather than `vh` so mobile browser chrome doesn't push the prompt
          off the bottom of the screen it is supposed to sit on.
        */}
        <div className="flex min-h-[calc(100svh_-_var(--ck-header-height))] flex-col">
          {/* Not a card: type on the page ground. The hero takes the slack, so
              the block stays optically centred whatever the viewport does. */}
          {/* Tighter padding on a phone: three stacked chips plus the reserved
              answer height is most of a small screen, and the scroll prompt has
              to stay on it. */}
          <section className="flex flex-1 flex-col justify-center py-10 sm:py-16">
            <Eyebrow tone="primary">{t.site.role}</Eyebrow>

            {/* Tight internal rhythm: role, name, and the typed lines read as
                one block. The section's own height is what gives the hero room —
                spacing inside it would only pull the group apart. */}
            <h1 className="mt-3 font-display text-[clamp(2.5rem,9vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.03em] text-balance text-foreground">
              {site.name}
            </h1>

            {/* Close to the name — the statement belongs to it. The gap that
                matters is the one inside HeroPrompt, between the statement and
                the question, which is a change of speaker. */}
            <HeroPrompt
              className="mt-4"
              locale={locale}
              intro={t.site.lede}
              copy={t.home.hero}
            />
          </section>

          {/* Carries the work section's heading, and sits on the fold. */}
          <ScrollCue label={t.home.scrollCue} />
        </div>

        {/*
          One grid, not two. The hierarchy is carried by the cards themselves —
          case studies are filled surfaces with a small label for who the work
          serves and
          a read affordance; pointers have no fill, a muted eyebrow, and no CTA.
          That difference survives the collapse to a single column on a phone,
          which is exactly where a section heading stops helping and starts
          being another thing to scroll past.
        */}
        <section
          id="work"
          aria-labelledby="work-heading"
          className="scroll-mt-20 pb-24"
        >
          {/* The case studies, as cards, grouped by who each one serves. */}
          <WorkList />

          {/* Everything that isn't a case study: one lead tile, then the rest
              as a list of links. Side by side on a wide screen, stacked on a
              phone with the tile first. */}
          <div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
            <Reveal index={0} className="lg:self-start">
              <PointerTile
                pointer={lead}
                opensInNewTab={t.chrome.opensInNewTab}
              />
            </Reveal>

            <Reveal index={1}>
              <ul className="divide-y divide-border border-y border-border">
                {list.map((pointer) => (
                  <li
                    key={pointer.href}
                    className="group relative grid gap-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6"
                  >
                    <Eyebrow className="sm:pt-0.5">{pointer.eyebrow}</Eyebrow>
                    <div>
                      <p className="flex items-center gap-1.5 font-display font-semibold text-foreground">
                        <PointerTitle
                          {...pointer}
                          opensInNewTab={t.chrome.opensInNewTab}
                          className={STRETCH}
                        />
                        <Icon
                          name={pointer.external ? "external" : "arrow-right"}
                          className={cn(
                            "size-3.5 text-primary transition-transform duration-(--ck-duration-base)",
                            pointer.external
                              ? "group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-within:translate-x-0.5 group-focus-within:-translate-y-0.5"
                              : "group-hover:translate-x-1 group-focus-within:translate-x-1",
                          )}
                        />
                      </p>
                      <p className="mt-1 text-sm text-pretty text-muted-foreground">
                        {pointer.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>
      </HeroRevealProvider>

      {/* The CTA closes the page rather than competing with the hero, where the
          tagline is doing the work. Someone who has read this far is the person
          most likely to want the résumé. Centred, with the footer below it, as
          the page's sign-off; the sections above keep the left edge. */}
      <section
        aria-labelledby="more-about-me"
        className="border-t border-border py-20 text-center"
      >
        <h2
          id="more-about-me"
          className="font-display text-2xl font-semibold tracking-[-0.02em] text-balance text-foreground"
        >
          {t.home.tldr.heading}
        </h2>

        {t.home.tldr.paragraphs.map((paragraph, index) => (
          <p
            key={index}
            className={cn(
              "mx-auto max-w-[58ch] text-pretty text-muted-foreground",
              index === 0 ? "mt-4" : "mt-3",
            )}
          >
            {paragraph}
          </p>
        ))}

        {/* Names the action and what it opens. "The long version" was
            the other half of the TL;DR joke, but it prices the click — telling
            someone a page is long is a reason not to open it. */}
        <div className="mt-8 flex justify-center">
          <Button asChild size="lg">
            <Link
              href={localizePath(locale, "/experience")}
              transitionTypes={["nav-forward"]}
            >
              {t.home.tldr.cta}
              <Icon name="arrow-right" />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
