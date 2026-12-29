"use client";

import {
  useRef,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";

import { cn, Icon } from "@/components/cksui";

import styles from "./parts.module.css";

/**
 * A small picture inside a scene. These files are already the size they're
 * shown at, and most are a few kilobytes, so they skip the image optimizer.
 * What they show is in the scene's own label unless `alt` says otherwise.
 */
export function Shot({ alt = "", ...props }: ComponentProps<"img">) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} loading="lazy" decoding="async" {...props} />
  );
}

/** A round check: something done, or with `open`, still to do. */
export function Tick({
  open = false,
  pop = false,
  className,
}: {
  open?: boolean;
  /** Pops in, for one that was just earned. */
  pop?: boolean;
  className?: string;
}) {
  return (
    <span
      data-open={open || undefined}
      className={cn(styles.tick, pop && styles.pop, className)}
    >
      <Icon name="check" />
    </span>
  );
}

/** A verdict in a word or two. It's a status, so it never looks pressable. */
export function Pill({
  tone,
  icon,
  className,
  children,
}: {
  tone?: "bad";
  icon?: "check" | "close";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span data-tone={tone} className={cn(styles.pill, className)}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </span>
  );
}

export type Move = "side" | "reach" | "arms" | "lunge";

/**
 * A movement video as the product plays it: one picture at a time, a caption,
 * a bar for each part that fills as it plays, and a finished screen.
 */
export function MoveVideo({
  moves,
  playing,
  caption,
  done,
  time,
  className,
}: {
  moves: { move: Move; flip?: boolean }[];
  /** Which part is playing. -1 is before it starts. */
  playing: number;
  caption: string;
  /** What it says once every part has played. */
  done: string;
  /** How long one part takes to fill its bar. */
  time: string;
  className?: string;
}) {
  const showing = Math.min(moves.length - 1, Math.max(0, playing));
  return (
    <div
      data-done={playing >= moves.length || undefined}
      className={cn(styles.video, className)}
      style={{ "--time": time } as CSSProperties}
    >
      {moves.map(({ move, flip }, index) => (
        <Shot
          key={index}
          src={`/media/moves/${move}.webp`}
          data-on={index === showing || undefined}
          data-flip={flip || undefined}
        />
      ))}
      <span className={styles.caption}>{caption}</span>
      <span className={styles.parts}>
        {moves.map((_, index) => (
          <i key={index} data-on={index <= playing || undefined} />
        ))}
      </span>
      <span className={styles.finished}>
        <Tick />
        {done}
      </span>
    </div>
  );
}

/** A search box in the product. The input goes in it. */
export function SearchBox({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn(styles.search, className)}>
      <Icon name="search" />
      {children}
    </div>
  );
}

/** Where `element` sits inside `box`, from its middle. */
export function within(box: Element, element: Element) {
  const outer = box.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  return {
    x: inner.left - outer.left + inner.width / 2,
    y: inner.top - outer.top + inner.height / 2,
    w: inner.width,
    h: inner.height,
  };
}

/**
 * A pointer that goes to something in the scene and clicks it, so a visitor
 * sees where the click goes before it's their turn. Put `cursor` in a
 * positioned box; `tap` resolves as the click lands.
 */
export function useCursor() {
  const ref = useRef<HTMLSpanElement>(null);

  const hide = () => ref.current?.removeAttribute("data-on");
  const tap = async (
    target: Element | null | undefined,
    wait: (ms: number) => Promise<void>,
    travel = 460,
  ) => {
    const pointer = ref.current;
    const box = pointer?.offsetParent;
    if (!pointer || !box || !target) return;
    if (!pointer.style.translate) {
      pointer.style.translate = `${box.clientWidth * 0.55}px ${box.clientHeight}px`;
      void pointer.offsetWidth;
    }
    const spot = within(box, target);
    pointer.setAttribute("data-on", "");
    pointer.style.translate = `${spot.x}px ${spot.y}px`;
    await wait(travel);
    pointer.removeAttribute("data-tap");
    void pointer.offsetWidth;
    pointer.setAttribute("data-tap", "");
    await wait(170);
  };

  return {
    cursor: (
      <span ref={ref} aria-hidden="true" className={styles.cursor}>
        <svg viewBox="0 0 24 24">
          <path d="M5 3l14 8.2-6.2 1.3L9.5 18.5z" />
        </svg>
      </span>
    ),
    tap,
    hide,
  };
}
