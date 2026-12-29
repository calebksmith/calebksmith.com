"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type TouchEvent,
} from "react";

import {
  cn,
  Icon,
  type IconName,
  type Person,
  PersonButton,
} from "@/components/cksui";
import {
  prefersReducedMotion,
  usePrefersReducedMotion,
} from "@/components/cksui/lib/use-reduced-motion";
import type { Messages } from "@/lib/i18n/messages";

import { useSlideInAddress } from "./address";
import { Daylight } from "./daylight";
import { DeckContext, type DeckState, type MainAction } from "./deck-context";
import styles from "./deck.module.css";
import { motion } from "./motion";
import { SlideContext } from "./scene";
import { useKeptFocus } from "./kept-focus";
import { Timeline } from "./timeline";

/** The ground a slide sits on: a time of day, or one of two calm blues. */
export type Sky =
  "dawn" | "morning" | "noon" | "dusk" | "night" | "clear" | "plain";

/** Where the words and the picture sit. See deck.module.css. */
export type SlideLayout =
  | "hero"
  | "photo"
  | "quote"
  | "quote-beside"
  | "day"
  | "wide"
  | "tool"
  | "stack"
  | "stats";

export type DeckSlide = {
  id: string;
  /** Its name on the timeline: "Problem", or the time of day. */
  name: string;
  /** "6:45 AM", for a study that follows a day. */
  time?: string;
  people: Person[];
  icon?: IconName;
  sky: Sky;
  layout: SlideLayout;
  heading: string;
  content: ReactNode;
};

/** When slides are possible: with script, in a window big enough for one. */
const ROOM =
  "(scripting: enabled) and (min-width: 22rem) and (min-height: 30rem)";
const hasRoom = () => window.matchMedia(ROOM).matches;
function watchRoom(listener: () => void) {
  const query = window.matchMedia(ROOM);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** What a slide is called out loud: its name, then who it's about. */
function spoken(slide: DeckSlide, people: Record<Person, string>) {
  const who = slide.people.map((person) => people[person]).join(", ");
  return [slide.time ?? slide.name, who].filter(Boolean).join(", ");
}

/**
 * A case study as slides that fill the window: Back and Next in one place, a
 * timeline to jump along, arrow keys, and a swipe.
 *
 * Underneath, it's an ordinary article. The server renders every slide, each
 * with its finished picture, one after another; that page is what a search
 * engine, a printer and a browser without JavaScript get, and "One page"
 * shows it to anyone. The slides are a style on top (`data-view="slides"`),
 * so there is one source and nothing to keep in step.
 */
export function Deck({
  title,
  slides,
  start,
  next,
  copy,
  daylight = false,
}: {
  /** The study's name. */
  title: string;
  slides: DeckSlide[];
  /** What the main button says on the first slide: "Start the day". */
  start: string;
  /** The case study after this one. */
  next: { name: string; href: string };
  copy: Messages["deck"];
  /** Puts a sun in the sky that moves with the slides, and stars at night. */
  daylight?: boolean;
}) {
  const router = useRouter();
  const still = usePrefersReducedMotion();
  const ids = useMemo(() => slides.map((slide) => slide.id), [slides]);
  const [at, move] = useSlideInAddress(ids);

  // False on the server and while hydrating. Slides are only made inert once
  // script is running, so without it nothing on the page is out of reach.
  const ready = useSyncExternalStore(watchRoom, hasRoom, () => false);
  const [view, setView] = useState<"slides" | "page">("slides");
  const onSlides = ready && view === "slides";

  // Where we came from, for the way things slide. The first slide shown,
  // which an address can choose, didn't come from anywhere.
  const [trail, setTrail] = useState({ at, from: at, ready });
  if (trail.at !== at || trail.ready !== ready) {
    setTrail({ at, from: trail.ready ? trail.at : at, ready });
  }
  const { from } = trail;

  const deck = useRef<HTMLElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  useKeptFocus(deck, main);

  // -- Who we're following ----------------------------------------------------

  const [following, setFollowing] = useState<Person | null>(null);
  // Following one person leaves out the slides about someone else.
  const route = useMemo(
    () =>
      slides.flatMap((slide, index) =>
        !following ||
        slide.people.length === 0 ||
        slide.people.includes(following)
          ? [index]
          : [],
      ),
    [slides, following],
  );
  const follow = useCallback(
    (person: Person | null) => {
      setFollowing(person);
      if (person) move(slides.findIndex((s) => s.people.includes(person)));
    },
    [move, slides],
  );

  // -- Moving -------------------------------------------------------------------

  const [actions, setActions] = useState<Record<string, MainAction | null>>({});
  const setAction = useCallback((slide: string, action: MainAction | null) => {
    setActions((before) => ({ ...before, [slide]: action }));
  }, []);

  const slide = slides[at];
  const action = actions[slide.id];
  const place = route.indexOf(at);
  const before = slides[route[place - 1]];
  const after = slides[route[place + 1]];

  const jump = useCallback(
    (index: number) => {
      if (following && !route.includes(index)) setFollowing(null);
      move(index);
    },
    [following, route, move],
  );
  const go = useCallback(
    (id: string) => {
      jump(ids.indexOf(id));
      // On one page there's nothing to turn to, so go to it instead.
      if (!onSlides) {
        const slide = document.getElementById(id);
        slide?.querySelector("h2")?.focus({ preventScroll: true });
        slide?.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
      }
    },
    [ids, jump, onSlides],
  );

  const back = () => {
    if (before) jump(route[place - 1]);
  };
  const onward = (leave: boolean) => {
    if (action?.run) action.run();
    else if (after) jump(route[place + 1]);
    else if (leave)
      router.push(next.href, { transitionTypes: ["nav-forward"] });
  };

  // The header fills in this study's button as you go.
  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty("--study-progress", String(at / (slides.length - 1)));
    return () => void style.removeProperty("--study-progress");
  }, [at, slides.length]);

  const keys = useRef({ back, onward, jump, route });
  useLayoutEffect(() => {
    keys.current = { back, onward, jump, route };
  });

  useEffect(() => {
    if (!onSlides) return;
    const onKey = (event: KeyboardEvent) => {
      const { target, key } = event;
      if (event.defaultPrevented || event.metaKey || event.ctrlKey) return;
      if (event.altKey || !(target instanceof Element)) return;
      if (target.closest("input, dialog, [popover]")) return;
      // Space presses the button it's on.
      if (key === " " && target.closest("button, a")) return;
      const { current: move } = keys;
      const act = {
        ArrowRight: () => move.onward(false),
        ArrowDown: () => move.onward(false),
        PageDown: () => move.onward(false),
        " ": () => (event.shiftKey ? move.back() : move.onward(false)),
        ArrowLeft: move.back,
        ArrowUp: move.back,
        PageUp: move.back,
        Home: () => move.jump(0),
        End: () => move.jump(move.route[move.route.length - 1]),
      }[key];
      if (!act) return;
      event.preventDefault();
      act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSlides]);

  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (event: TouchEvent) => {
    const { target, touches } = event;
    const busy = (target as Element).closest("[data-swipes], input");
    touch.current =
      onSlides && !busy && touches.length === 1
        ? { x: touches[0].clientX, y: touches[0].clientY }
        : null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    if (!touch.current) return;
    const x = event.changedTouches[0].clientX - touch.current.x;
    const y = event.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(x) < 44 || Math.abs(x) < Math.abs(y) * 1.4) return;
    if (x < 0) onward(false);
    else back();
  };

  // Someone who scrolls out of habit is shown where the control is, rather
  // than having their wheel taken over.
  const nudged = useRef(0);
  const onWheel = () => {
    const now = performance.now();
    if (!onSlides || still || now - nudged.current < 900) return;
    nudged.current = now;
    main.current?.lastElementChild?.animate(
      [{ translate: "0" }, { translate: "0.4rem" }, { translate: "0" }],
      { duration: motion.slow(), easing: motion.move() },
    );
  };

  // The page opens at the slide that was showing.
  const slid = useRef(false);
  useEffect(() => {
    if (slid.current && !onSlides && at > 0) {
      document.getElementById(slide.id)?.scrollIntoView();
    }
    slid.current = onSlides;
  }, [onSlides, at, slide.id]);

  const context = useMemo<DeckState>(
    () => ({
      go,
      timeBefore: slides[from]?.time ?? null,
      following,
      follow,
      setAction,
    }),
    [go, slides, from, following, follow, setAction],
  );

  const label =
    action?.label ?? (at === 0 ? start : after ? copy.next : copy.nextStudy);
  const longLabel =
    action?.label ??
    (at === 0
      ? start
      : after
        ? copy.nextTo.replace("{name}", spoken(after, copy.people))
        : copy.nextStudyNamed.replace("{name}", next.name));

  return (
    <DeckContext value={context}>
      <article
        ref={deck}
        aria-label={title}
        data-slot="deck"
        data-view={view}
        data-way={at < from ? "back" : at > from ? "on" : undefined}
        data-ready={ready || undefined}
        className={styles.deck}
      >
        <div
          className={styles.sky}
          data-sky={slide.sky}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onWheel={onWheel}
        >
          {daylight ? <Daylight at={at} of={slides.length} /> : null}
          {slides.map((item, index) => {
            const active = onSlides && index === at;
            const near = Math.abs(index - at) <= 1 || index === from;
            return (
              <section
                key={item.id}
                id={item.id}
                aria-labelledby={`${item.id}-title`}
                data-sky={item.sky}
                data-layout={item.layout}
                data-state={
                  index === at ? "now" : index === from ? "was" : undefined
                }
                data-far={(ready && !near) || undefined}
                inert={onSlides && index !== at}
                className={styles.slide}
              >
                <SlideContext
                  value={{ id: item.id, active, still, page: !onSlides }}
                >
                  {item.content}
                </SlideContext>
              </section>
            );
          })}
          {following ? (
            <PersonButton
              person={following}
              aria-label={copy.stopFollowing.replace(
                "{name}",
                copy.people[following],
              )}
              onClick={() => setFollowing(null)}
              className={styles.following}
            >
              {copy.people[following]}
              <Icon name="close" />
            </PersonButton>
          ) : null}
        </div>

        <div
          className={styles.controls}
          data-quiet={action?.quiet || undefined}
          data-first={at === 0 || undefined}
          data-night={slide.sky === "night" || undefined}
        >
          <button
            type="button"
            disabled={!before}
            aria-label={
              before
                ? copy.backTo.replace("{name}", spoken(before, copy.people))
                : copy.back
            }
            onClick={back}
            className={cn(styles.button, styles.back)}
          >
            <Icon name="arrow-left" className="size-5" />
          </button>
          <button
            ref={main}
            type="button"
            aria-label={longLabel}
            onClick={() => onward(true)}
            className={cn(styles.button, styles.main)}
          >
            {label}
            <Icon name="arrow-right" className="size-5" />
          </button>
        </div>

        <div className={styles.foot}>
          <Timeline
            slides={slides}
            at={at}
            route={route}
            label={copy.timeline}
            spoken={(item) => spoken(item, copy.people)}
            onPick={jump}
          />
        </div>

        <p className={styles.onward}>
          <Link
            href={next.href}
            transitionTypes={["nav-forward"]}
            className={cn(styles.button, styles.main)}
          >
            {copy.nextStudyNamed.replace("{name}", next.name)}
            <Icon name="arrow-right" className="size-5" />
          </Link>
        </p>

        <button
          type="button"
          onClick={() => setView(view === "slides" ? "page" : "slides")}
          aria-label={view === "slides" ? copy.asPageLong : copy.asSlidesLong}
          title={view === "slides" ? copy.asPageLong : copy.asSlidesLong}
          className={styles.view}
        >
          <Icon
            name={view === "slides" ? "text" : "slides"}
            className="size-5"
          />
          <span>{view === "slides" ? copy.asPage : copy.asSlides}</span>
        </button>

        <p className="sr-only" aria-live="polite">
          {onSlides && from !== at
            ? `${spoken(slide, copy.people)}. ${slide.heading}`
            : null}
        </p>
      </article>
    </DeckContext>
  );
}
