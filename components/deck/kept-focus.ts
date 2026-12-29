"use client";

import { type RefObject, useEffect } from "react";

const OUT_OF_REACH = "[inert], :disabled";

const focus = (element?: HTMLElement | null) => {
  element?.focus({ preventScroll: true });
  return element === document.activeElement;
};

/**
 * Focus never goes missing. A slide goes out of reach as it leaves, and a
 * scene can take away the very button someone is on, by itself or because they
 * pressed it. The main button picks focus up. On one page there isn't a main
 * button, so the slide's heading does.
 */
export function useKeptFocus(
  deck: RefObject<HTMLElement | null>,
  main: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!deck.current) return;
    let last: HTMLElement | null = null;
    let slide: Element | null = null;

    const remember = ({ target }: FocusEvent) => {
      last = target as HTMLElement;
      slide = last.closest("section");
    };
    const watch = new MutationObserver((changes) => {
      const lost =
        last?.closest(OUT_OF_REACH) ||
        changes.some(({ removedNodes }) =>
          [...removedNodes].some((node) => node.contains(last)),
        );
      if (!last || !lost) return;
      const { activeElement: now, body } = document;
      if (now && now !== body && !now.closest(OUT_OF_REACH)) return;
      // A row that only changed places is still there to go back to.
      const moved = last.isConnected && !last.closest(OUT_OF_REACH);
      if (moved && focus(last)) return;
      if (!focus(main.current)) focus(slide?.querySelector("h2"));
    });

    const box = deck.current;
    box.addEventListener("focusin", remember);
    watch.observe(box, {
      subtree: true,
      childList: true,
      attributeFilter: ["inert", "disabled"],
    });
    return () => {
      box.removeEventListener("focusin", remember);
      watch.disconnect();
    };
  }, [deck, main]);
}
