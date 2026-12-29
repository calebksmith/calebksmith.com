import Image from "next/image";
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";

import { type IconName, type Person, PersonTag } from "@/components/cksui";
import type { CaseStudy } from "@/lib/content/work";
import type { Messages } from "@/lib/i18n/messages";

import { CountUp } from "./count-up";
import { Deck, type DeckSlide, type Sky, type SlideLayout } from "./deck";
import styles from "./deck.module.css";
import { FollowPeople } from "./follow-people";
import { RealScreen, type Screen } from "./real-screen";
import { SlideClock } from "./slide-clock";
import { SlideTitle } from "./slide-title";

type SlideProps = {
  /** Its address: `/work/daily-movement#desk`. */
  id: string;
  /** On the timeline. A slide with a time is named by its time. */
  name?: string;
  time?: string;
  people?: Person[];
  icon?: IconName;
  sky: Sky;
  layout: SlideLayout;
  /** The first slide's title is the study's own. */
  title?: string;
  /**
   * The words on this slide change with what the visitor does, so a component
   * inside it brings the heading, as a `<SlideTitle>`. `title` is still how
   * the slide is announced.
   */
  live?: boolean;
  /** Shown on this slide to someone with an access link. */
  screen?: Screen;
  /** A sentence or two, then a `<SlideScene>` or `<SlideStats>`. */
  children?: ReactNode;
};

/** One slide of a case study. `Slides` reads it; it never renders alone. */
export function Slide({ children }: SlideProps) {
  return <>{children}</>;
}

/** The picture half of a slide: an image, or something that moves. */
export function SlideScene({
  clear,
  children,
}: {
  /** Stops above Back and Next, for one that would run under them. */
  clear?: boolean;
  children: ReactNode;
}) {
  return (
    <div data-clear={clear} className={styles.scene}>
      {children}
    </div>
  );
}

/**
 * A still picture as a slide's scene. `cover` fills its half of the window,
 * for a photograph; anything else keeps its shape.
 */
export function SlidePicture({
  src,
  alt,
  width,
  height,
  cover = false,
  first = false,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  cover?: boolean;
  /** On the slide the page opens with, so it's worth loading early. */
  first?: boolean;
}) {
  return (
    <div className={cover ? styles.photo : styles.picture}>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(max-width: 820px) 100vw, 55vw"
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
      />
    </div>
  );
}

/** The outcomes, side by side. Each figure counts up when it arrives. */
export function SlideStats({ children }: { children: ReactNode }) {
  return <dl className={styles.stats}>{children}</dl>;
}

export function SlideStat({
  value,
  from,
  label,
  children,
}: {
  /** The figure as it's written: "+65%", "4x+", "80–90%". */
  value: string;
  /** Where the count starts. Left out, the figure doesn't count. */
  from?: number;
  /** What it measures, with any caveat it needs. */
  label: string;
  /** A small mark above the figure. */
  children?: ReactNode;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {children}
        <CountUp value={value} from={from} />
      </dd>
    </div>
  );
}

function isSlide(child: ReactNode): child is ReactElement<SlideProps> {
  return isValidElement(child) && child.type === Slide;
}

const isPicture = (child: ReactNode) =>
  isValidElement(child) &&
  (child.type === SlideScene || child.type === SlideStats);

/**
 * The slides of a case study, written in MDX:
 *
 *   <Slides start="Start the day" daylight>
 *     <Slide id="overview" name="Overview" sky="dawn" layout="hero"> … </Slide>
 *     <Slide id="desk" time="10:28 AM" people={["desk"]} … title="…">
 *       One or two sentences.
 *
 *       <SlideScene><DeskBreak /></SlideScene>
 *     </Slide>
 *   </Slides>
 *
 * Each slide becomes its words and its picture here, on the server, and the
 * deck gets them ready made along with what its controls need to know. The
 * first slide is the study's title and facts, from its frontmatter.
 */
export function Slides({
  study,
  next,
  copy,
  start,
  daylight,
  children,
}: {
  study: CaseStudy;
  next: { name: string; href: string };
  copy: Messages["deck"];
  start: string;
  daylight?: boolean;
  children: ReactNode;
}) {
  const written = Children.toArray(children).filter(isSlide);
  const everyone = [
    ...new Set(written.flatMap(({ props }) => props.people ?? [])),
  ];

  const slides: DeckSlide[] = written.map(({ props }, index) => {
    const { id, time, icon, sky, layout, people = [], screen } = props;
    const parts = Children.toArray(props.children);
    const heading = props.title ?? study.descriptor;
    const name = props.name ?? time?.replace(/ [AP]M$/, "") ?? heading;
    const first = index === 0;

    return {
      id,
      name,
      time,
      people,
      icon,
      sky,
      layout,
      heading,
      content: (
        <>
          <div className={styles.text}>
            {time ? <SlideClock time={time} /> : null}
            <div className={styles.words}>
              {first ? (
                <>
                  {layout === "hero" || layout === "photo" ? (
                    <div aria-hidden="true" className={styles.logo} />
                  ) : null}
                  <h1 id={`${id}-title`}>
                    <span className="sr-only">{study.name}: </span>
                    {heading}
                  </h1>
                  <dl className={styles.facts}>
                    {(["role", "platform", "timeline", "outcome"] as const).map(
                      (fact) => (
                        <div key={fact}>
                          <dt>{copy.facts[fact]}</dt>
                          <dd>{study[fact]}</dd>
                        </div>
                      ),
                    )}
                  </dl>
                </>
              ) : props.live ? null : (
                <SlideTitle>{heading}</SlideTitle>
              )}
              {parts.filter((part) => !isPicture(part))}
              {first && everyone.length > 0 ? (
                <FollowPeople
                  people={everyone}
                  label={copy.follow}
                  names={copy.people}
                />
              ) : null}
              {layout === "day" ? (
                <ul className={styles.people}>
                  {people.map((person) => (
                    <li key={person}>
                      <PersonTag person={person}>
                        {copy.people[person]}
                      </PersonTag>
                    </li>
                  ))}
                </ul>
              ) : null}
              {screen ? (
                <RealScreen
                  screen={screen}
                  label={copy.realScreen}
                  close={copy.close}
                />
              ) : null}
            </div>
          </div>
          {parts.filter(isPicture)}
        </>
      ),
    };
  });

  return (
    <Deck
      title={study.name}
      slides={slides}
      start={start}
      next={next}
      copy={copy}
      daylight={daylight}
    />
  );
}
