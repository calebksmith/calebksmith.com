"use client";

import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";

import { cn, type Person, PersonTag } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { motion } from "../motion";
import { within } from "./parts";
import parts from "./parts.module.css";
import { VideoStill, type Video } from "./playlist";
import styles from "./playlist-map.module.css";

/** The three places a playlist goes, and who watches it there. */
const PLACES = [
  { id: "tailboard", screen: "tablet", person: "lead" },
  { id: "breakRoom", screen: "tv", person: "field" },
  { id: "page", screen: "phone", person: "field" },
] as const satisfies { id: string; screen: string; person: Person }[];

export const PLACE_COUNT = PLACES.length;

export type MapControls = {
  /** Sends a video down the wire to one place. */
  fly: (place: number, video: Video) => void;
  /** Takes anything in the air out of it. */
  clear: () => void;
};

/** How long a video is in the air. */
export const FLIGHT = 1050;
const LANDED = 120;
const FRAMES = 36;

/** From 0 to 1, slow at both ends. */
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * A video follows its wire and keeps going until it fills the screen at the
 * end of it, so it lands instead of stopping at the edge. The path becomes a
 * list of transforms up front, which the browser can play without the page.
 */
function flyAlong(wire: SVGPathElement, screen: Element, video: HTMLElement) {
  const room = video.offsetParent;
  if (!room) return;
  const target = within(room, screen);
  const length = wire.getTotalLength();
  const end = wire.getPointAtLength(length);
  const rest = Math.hypot(target.x - end.x, target.y - end.y);
  const small = Math.min(1, (room.clientWidth < 520 ? 50 : 96) / target.w);

  const frames = Array.from({ length: FRAMES + 1 }, (_, index) => {
    const x = index / FRAMES;
    const along = x * (length + rest);
    const past = (along - length) / rest;
    const point =
      past <= 0
        ? wire.getPointAtLength(along)
        : {
            x: end.x + (target.x - end.x) * past,
            y: end.y + (target.y - end.y) * past,
          };
    const scale =
      x < 0.12
        ? small * (0.4 + x * 5)
        : small + (1 - small) * smooth(Math.max(0, (x - 0.72) / 0.28));
    return {
      transform: `translate(${point.x - target.w / 2}px, ${point.y - target.h / 2}px) scale(${scale})`,
      opacity: Math.min(1, x * 12),
    };
  });
  video.style.width = `${target.w}px`;
  video.style.height = `${target.h}px`;
  const flight = video.animate(frames, {
    duration: FLIGHT,
    easing: motion.move(),
    fill: "both",
  });
  // It stays put until the screen under it is playing the same video.
  flight.onfinish = () => setTimeout(() => flight.cancel(), LANDED);
}

/** Lines from the playlist to each screen, measured from where they ended up. */
function Wires({ on }: { on: number }) {
  const box = useRef<SVGSVGElement>(null);
  const [lines, setLines] = useState<string[]>([]);

  useLayoutEffect(() => {
    const room = box.current?.parentElement;
    const source = room?.querySelector("[data-source]");
    if (!room || !source) return;

    const measure = () => {
      if (!room.clientWidth) return;
      const from = within(room, source);
      const next = [...room.querySelectorAll("[data-screen]")].map((screen) => {
        const to = within(room, screen);
        // Below the playlist on a tall window, beside it on a wide one. Each
        // line runs right up to its screen, which covers the end of it.
        if (to.y - to.h / 2 > from.y + from.h / 2) {
          const start = from.y + from.h / 2 + 4;
          const stop = to.y - to.h / 2;
          const middle = (start + stop) / 2;
          return `M${from.x},${start}C${from.x},${middle} ${to.x},${middle} ${to.x},${stop}`;
        }
        const start = from.x + from.w / 2 + 8;
        const stop = to.x - to.w / 2;
        const middle = (start + stop) / 2;
        return `M${start},${from.y}C${middle},${from.y} ${middle},${to.y} ${stop},${to.y}`;
      });
      setLines((before) => (before.join() === next.join() ? before : next));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(room);
    watch.observe(source);
    return () => watch.disconnect();
  }, []);

  return (
    <svg ref={box} aria-hidden="true" className={styles.wires}>
      {lines.map((line, index) => (
        <path
          key={index}
          d={line}
          pathLength="1"
          data-wire={index}
          data-on={index < on || undefined}
        />
      ))}
    </svg>
  );
}

/**
 * One playlist, and the three places it plays: `children` is the playlist,
 * and the wires run from it to a tablet, a TV and a phone.
 */
export function PlaylistMap({
  ref,
  label,
  copy,
  playlist,
  on = PLACE_COUNT,
  lit = PLACE_COUNT,
  className,
  children,
}: {
  ref: Ref<MapControls>;
  label: string;
  copy: Messages["scenes"]["places"];
  /** What's on the screens. The first video is playing. */
  playlist: Video[];
  /** How many places it has reached, and how many are playing it. */
  on?: number;
  lit?: number;
  className?: string;
  children: ReactNode;
}) {
  const room = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      fly(place, video) {
        const wire = room.current?.querySelector<SVGPathElement>(
          `[data-wire="${place}"]`,
        );
        const screen = room.current?.querySelector(`[data-video="${place}"]`);
        const traveler = sky.current?.children[place];
        if (!wire || !screen || !(traveler instanceof HTMLElement)) return;
        const picture = traveler.querySelector("img");
        if (picture) picture.src = `/media/videos/${video}.webp`;
        flyAlong(wire, screen, traveler);
      },
      clear() {
        sky.current
          ?.getAnimations({ subtree: true })
          .forEach((flight) => flight.cancel());
      },
    }),
    [],
  );

  const [playing] = playlist;
  return (
    <div
      ref={room}
      role="group"
      aria-label={label}
      className={cn(styles.map, className)}
    >
      <Wires on={on} />
      {children}
      {PLACES.map(({ id, screen, person }, index) => (
        <div
          key={id}
          data-on={index < on || undefined}
          data-lit={index < lit || undefined}
          style={{ "--place": index } as CSSProperties}
          className={styles.place}
        >
          <span className={styles[screen]}>
            <span data-screen className={cn(parts.screen, styles.screen)}>
              {screen === "tablet" ? (
                <span className={styles.side}>
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              ) : null}
              <span className={styles.page}>
                {screen === "tablet" ? <i /> : null}
                <span data-video={index} className={styles.video}>
                  {playing && index < lit ? (
                    <>
                      <VideoStill video={playing} />
                      <b />
                    </>
                  ) : null}
                </span>
                {screen === "phone" ? <i /> : null}
                <span className={styles.rest}>
                  {playlist.slice(1, 4).map((video) => (
                    <i key={video} />
                  ))}
                </span>
              </span>
              {screen === "tv" ? (
                <span className={styles.loop}>
                  {playlist.map((video) => (
                    <i key={video} />
                  ))}
                </span>
              ) : null}
            </span>
            {screen === "tv" ? (
              <svg viewBox="0 0 200 16" preserveAspectRatio="none">
                <path d="M44 0L34 14M156 0L166 14" />
              </svg>
            ) : null}
          </span>
          <span className={styles.name}>
            <b>{copy[id].name}</b>
            <PersonTag person={person}>{copy.people[person]}</PersonTag>
            <small>{copy[id].how}</small>
          </span>
        </div>
      ))}
      <div ref={sky} aria-hidden="true" className={styles.air}>
        {PLACES.map(({ id }) => (
          <span key={id}>
            <VideoStill video="heat" />
          </span>
        ))}
      </div>
    </div>
  );
}
