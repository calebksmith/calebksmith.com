import { MDXRemote } from "next-mdx-remote/rsc";
import Link from "next/link";
import type { ComponentProps } from "react";

import type { CaseStudy } from "@/lib/content/work";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";

import styles from "./deck.module.css";
import { scenesWith } from "./scenes";
import {
  Slide,
  SlidePicture,
  Slides,
  SlideScene,
  SlideStat,
  SlideStats,
} from "./slides";

type WrittenProps = Pick<
  ComponentProps<typeof Slides>,
  "start" | "daylight" | "children"
>;

/**
 * A case study's MDX as a deck of slides. It's compiled here, in a Server
 * Component, so no MDX runtime ships to the browser.
 *
 * The component map is the guardrail: a study can only be made of these, and
 * none of them takes a color, a size or a class. The words decide what's on a
 * slide, and the deck decides how it looks.
 */
export function StudyDeck({
  study,
  next,
  locale,
}: {
  study: CaseStudy;
  /** The study after this one, for the last slide's button. */
  next: CaseStudy;
  locale: Locale;
}) {
  const { deck, scenes } = messages[locale];
  return (
    <MDXRemote
      source={study.body}
      components={{
        Slides: (props: WrittenProps) => (
          <Slides
            study={study}
            next={{
              name: next.name,
              href: localizePath(locale, `/work/${next.slug}`),
            }}
            copy={deck}
            {...props}
          />
        ),
        Slide,
        SlideScene,
        SlidePicture,
        SlideStats,
        SlideStat,
        // Links in a study are written locale-free: `/style-guide`.
        a: ({ href = "", children }: ComponentProps<"a">) => (
          <Link
            href={localizePath(locale, href)}
            transitionTypes={["nav-forward"]}
            className={styles.link}
          >
            {children}
          </Link>
        ),
        ...scenesWith(scenes),
      }}
      // Case studies are files in this repository, so they may pass lists and
      // objects as props. Dangerous globals stay blocked.
      options={{ blockJS: false }}
    />
  );
}
