"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * Which slide is showing, kept in the address: `/work/daily-movement#desk`.
 * The address is the only copy, so a link to a slide, a reload and the slide
 * on screen can't disagree. Moving on replaces the address rather than adding
 * to the history, so the browser's Back button leaves the study in one step.
 */
const listeners = new Set<() => void>();

function listen(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
  };
}

const read = () => window.location.hash.slice(1);

export function useSlideInAddress(ids: string[]) {
  const id = useSyncExternalStore(listen, read, () => "");
  const at = Math.max(0, ids.indexOf(id));

  const move = useMemo(
    () => (index: number) => {
      const { pathname, search } = window.location;
      // The first slide is the study itself, so it needs no hash.
      const next = index > 0 ? `#${ids[index]}` : pathname + search;
      window.history.replaceState(null, "", next);
      listeners.forEach((listener) => listener());
    },
    [ids],
  );

  return [at, move] as const;
}
