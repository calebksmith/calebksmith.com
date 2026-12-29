"use client";

import { createContext, use, useEffect } from "react";

import { Person } from "@/components/cksui";

import { useSlide } from "./scene";

/** What the main button does on a slide that has its own idea of "next". */
export type MainAction = {
  /** Instead of "Next". */
  label?: string;
  /**
   * The slide has a main button of its own right now, so this one steps back
   * to an outline: one filled button on screen at a time.
   */
  quiet?: boolean;
  /** Instead of moving on. */
  run?: () => void;
};

export type DeckState = {
  /** Moves to a slide, by its id. */
  go: (id: string) => void;
  /** The time of day on the slide before this one, if both have one. */
  timeBefore: string | null;
  /** The one kind of person whose slides are showing, if someone chose. */
  following: Person | null;
  follow: (person: Person | null) => void;
  setAction: (slide: string, action: MainAction | null) => void;
};

const nothing = () => {};

export const DeckContext = createContext<DeckState>({
  go: nothing,
  timeBefore: null,
  following: null,
  follow: nothing,
  setAction: nothing,
});
export const useDeck = () => use(DeckContext);

/** Changes what the main button says or does while this slide is showing. */
export function useMainAction({ label, quiet, run }: MainAction) {
  const { setAction } = useDeck();
  const { id } = useSlide();
  useEffect(() => {
    setAction(id, { label, quiet, run });
    return () => setAction(id, null);
  }, [id, label, quiet, run, setAction]);
}
