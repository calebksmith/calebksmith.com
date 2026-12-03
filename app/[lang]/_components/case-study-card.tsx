import Link from "next/link";
import { ViewTransition } from "react";

import { Eyebrow, Icon, Medal, cn } from "@/components/cksui";
import type { CaseStudy } from "@/lib/content/work";
import { localizePath } from "@/lib/i18n/config";
import { getLocale, getMessages } from "@/lib/i18n/server";

import { CaseStudyResult, CaseStudyTags } from "./case-study-chips";

/**
 * A case study card, in two sizes.
 *
 *   lead     the first study in the hand-picked order, full width. It says
 *            more, not just bigger: the summary, the user and business value,
 *            and a visible "Read the case study". On a phone the columns stack
 *            but the extra content stays, so it still leads where span alone
 *            would have flattened it into one more box.
 *   compact  every other study. Medal, name, descriptor, and the headline
 *            result; the tags and the rest live on the case study page.
 *
 * Its medal comes first, so a grid of cards can be told apart before any of
 * them is read, and it is the element that morphs into the case study page's
 * medal when the card is opened.
 *
 * Motion: the card lifts on hover and settles back down while pressed, so a
 * click feels like pushing it into the page before the page changes. On a
 * compact card the arrow is hidden until the pointer is on the card, then
 * slides in; on a touch screen, with no hover to reveal it, it stays put.
 *
 * Rendered by the homepage and by the "more of my work" row on every case
 * study, so it lives once.
 */

/**
 * The stretched-link pattern: one link per card, named by its heading, with a
 * pseudo-element covering the tile. A div with an onClick would not be
 * focusable, and a link wrapping the whole card would announce every word in it
 * as the link's name.
 */
/**
 * The card's medal morphs into the case study page's medal, going forward
 * only. Coming back, the card may still be hidden by its scroll reveal, so a
 * morph would fly to an empty spot; back navigation uses the page transition
 * alone. The case study page uses the same map.
 */
export const MEDAL_MORPH = { "nav-forward": "morph", default: "none" };

export const STRETCH =
  "after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none";

/** Lift on hover, settle on press. Shared with the pointer tiles. */
export const LIFT = cn(
  // Transform and shadow are named explicitly: `transition-colors` would
  // animate the fill and snap the movement.
  "transition-[color,background-color,border-color,transform,box-shadow] duration-(--ck-duration-base)",
  "hover:-translate-y-1 hover:shadow-lift focus-within:-translate-y-1 focus-within:shadow-lift",
  // Pressed: back down to the page, with the small resting shadow. Fast, so
  // it lands before the page transition starts.
  "active:translate-y-0 active:shadow-rest active:duration-(--ck-duration-fast)",
  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
);

export async function CaseStudyCard({
  as: Heading = "h3",
  size = "compact",
  slug,
  area,
  name,
  descriptor,
  summary,
  user,
  business,
  impact,
  role,
  year,
  medal,
}: CaseStudy & {
  /** The card's heading level, so the page outline stays in order. */
  as?: "h3" | "h4";
  size?: "lead" | "compact";
}) {
  const locale = await getLocale();
  const t = (await getMessages()).caseStudy;
  const lead = size === "lead";

  const link = (
    <Link
      href={localizePath(locale, `/work/${slug}`)}
      transitionTypes={["nav-forward"]}
      className={STRETCH}
    >
      {name}
      {/* The colon is for the ear: read aloud it is one title, "Name: What it
          is". On screen the two parts are two lines. */}
      <span className="sr-only">: </span>
      <span
        className={cn(
          "mt-1 block font-sans font-normal tracking-normal text-pretty text-muted-foreground",
          lead ? "text-base sm:text-lg" : "text-sm",
        )}
      >
        {descriptor}
      </span>
    </Link>
  );

  return (
    <article
      data-slot="case-study-card"
      data-size={size}
      data-glow="end"
      className={cn(
        "group @container relative flex h-full cursor-pointer flex-col rounded-lg border border-border bg-card text-card-foreground",
        "hover:border-input hover:bg-raised focus-within:border-input focus-within:bg-raised",
        LIFT,
        lead ? "gap-6 p-6 sm:p-8 lg:flex-row lg:gap-12" : "gap-3 p-6",
      )}
    >
      {lead ? null : (
        <Icon
          name="arrow-right"
          className={cn(
            "absolute top-6 right-6 text-primary transition-[opacity,transform] duration-(--ck-duration-base)",
            // Hidden until hover where there is a hover to reveal it.
            "pointer-fine:-translate-x-2 pointer-fine:opacity-0",
            "group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100",
          )}
        />
      )}

      <div
        className={cn(
          "flex min-w-0 flex-col",
          lead ? "gap-4 lg:flex-1" : "contents",
        )}
      >
        <ViewTransition
          name={`medal-${slug}`}
          share={MEDAL_MORPH}
          default="none"
        >
          <Medal name={medal} size={lead ? "lg" : "md"} />
        </ViewTransition>

        {lead ? (
          <CaseStudyTags area={t.areas[area]} role={role} year={year} />
        ) : null}

        <Heading
          className={cn(
            "font-display font-semibold text-balance",
            lead
              ? "text-2xl tracking-[-0.02em] sm:text-3xl"
              : "-mt-1 pr-8 text-base tracking-[-0.01em] sm:text-lg",
          )}
        >
          {link}
        </Heading>

        {lead ? (
          <p className="max-w-measure text-pretty text-muted-foreground">
            {summary}
          </p>
        ) : null}

        <CaseStudyResult
          impact={impact}
          className={lead ? "" : "mt-auto pt-1"}
        />

        {lead ? (
          // Not a second link: the card is the link. This says what the
          // click does, and its arrow nudges when the card is hovered.
          <p
            aria-hidden="true"
            className="mt-auto inline-flex items-center gap-2 pt-2 font-mono text-sm font-medium text-primary"
          >
            {t.readCaseStudy}
            <Icon
              name="arrow-right"
              className="transition-transform duration-(--ck-duration-base) group-hover:translate-x-1 group-focus-within:translate-x-1"
            />
          </p>
        ) : null}
      </div>

      {lead ? (
        <dl className="grid content-start gap-6 border-t border-border pt-6 lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
          <div>
            <Eyebrow tone="primary" asChild>
              <dt>{t.userValue}</dt>
            </Eyebrow>
            <dd className="mt-2 font-sans text-pretty text-card-foreground">
              {user}
            </dd>
          </div>
          <div>
            <Eyebrow tone="primary" asChild>
              <dt>{t.businessValue}</dt>
            </Eyebrow>
            <dd className="mt-2 font-sans text-pretty text-card-foreground">
              {business}
            </dd>
          </div>
        </dl>
      ) : null}
    </article>
  );
}
