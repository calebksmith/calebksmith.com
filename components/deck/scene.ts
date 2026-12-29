"use client";

import {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/** What a script works with: a pause, and a change to the picture. */
export type Cue<S> = {
  wait: (ms: number) => Promise<void>;
  show: (next: Partial<S>) => void;
};
export type Script<S> = (cue: Cue<S>) => Promise<void>;

/**
 * A slide's moving picture: one state, and at most one script changing it.
 *
 * It lives outside React so a script can run across renders, and so stopping
 * one is final: a stopped script's next `wait` never returns, and nothing it
 * had left to do happens.
 */
function createScene<S extends object>(opening: S) {
  let state = opening;
  let running: AbortController | null = null;
  const listeners = new Set<() => void>();

  const show = (next: Partial<S>) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
  };
  const cut = () => {
    running?.abort();
    running = null;
  };

  return {
    read: () => state,
    listen: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    show,
    cut,
    play(script: Script<S>) {
      cut();
      const { signal } = (running = new AbortController());
      const wait = (ms: number) =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            if (!signal.aborted) resolve();
          }, ms);
        });
      return script({ wait, show });
    },
  };
}

type SlideState = {
  id: string;
  /** On screen now, as a slide. Never true when the study reads as a page. */
  active: boolean;
  /** Reduced motion: the finished picture, straight away. */
  still: boolean;
  /** The study is reading as one page, where every slide shows at once. */
  page: boolean;
};

export const SlideContext = createContext<SlideState>({
  id: "",
  active: false,
  still: true,
  page: true,
});
export const useSlide = () => use(SlideContext);

/** Lets a slide finish arriving before anything in it starts to move. */
const ARRIVAL = 420;

/**
 * Plays a slide's scene each time the slide arrives. `first` is its opening
 * frame, `script` runs from there, and `last` is the finished picture. The
 * finished picture is what a server renders, what the page view and reduced
 * motion show, and what's left when someone moves on halfway.
 *
 * A click in the scene calls `cut` and then shows whatever it asked for, so
 * the visitor always wins over the script.
 */
export function useScene<S extends object>({
  first,
  last,
  script,
}: {
  first: S;
  last: S;
  script?: Script<S>;
}) {
  const { active, still } = useSlide();
  const [scene] = useState(() => createScene(last));
  const state = useSyncExternalStore(scene.listen, scene.read, scene.read);

  // What the visitor has done since can change all three.
  const part = useRef({ first, last, script });
  useLayoutEffect(() => {
    part.current = { first, last, script };
  });

  // Before paint, so an arriving slide never flashes its finished picture.
  useLayoutEffect(() => {
    if (!active || still) return;
    const { script: run } = part.current;
    if (run) {
      scene.show(part.current.first);
      scene.play(async (cue) => {
        await cue.wait(ARRIVAL);
        await run(cue);
        scene.show(part.current.last);
      });
    }
    return () => {
      scene.cut();
      scene.show(part.current.last);
    };
  }, [active, still, scene]);

  const play = useCallback((next: Script<S>) => void scene.play(next), [scene]);
  return { state, show: scene.show, cut: scene.cut, play, still };
}

const settle = (x: number) => 1 - (1 - x) ** 3;

/**
 * A number on its way from one value to another, for a figure that counts up
 * and a clock that runs on. At rest it's always the real value.
 */
export function useCount({
  from,
  to,
  ms,
  delay = 0,
  running,
}: {
  from: number;
  to: number;
  ms: number;
  delay?: number;
  running: boolean;
}) {
  const [count] = useState(() => createScene({ value: to }));
  const { value } = useSyncExternalStore(count.listen, count.read, count.read);

  useLayoutEffect(() => {
    if (!running || from === to) {
      count.show({ value: to });
      return;
    }
    const start = performance.now() + delay;
    count.show({ value: from });
    const step = (now: number) => {
      const x = Math.min(1, Math.max(0, (now - start) / ms));
      count.show({ value: from + (to - from) * settle(x) });
      if (x < 1) frame = requestAnimationFrame(step);
    };
    let frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      count.show({ value: to });
    };
  }, [from, to, ms, delay, running, count]);

  return value;
}
