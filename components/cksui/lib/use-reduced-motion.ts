"use client";

import { useSyncExternalStore } from "react";

import { MOTION_ATTRIBUTE } from "@/lib/theme";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Whether reduced motion is asked for right now: by the device, or by the
 * site's own "Reduce motion" switch, which stamps `data-motion="reduce"` on
 * <html>. For code that has to decide in the moment, such as a smooth scroll.
 */
export function prefersReducedMotion(): boolean {
  return (
    window.matchMedia(QUERY).matches ||
    document.documentElement.getAttribute(MOTION_ATTRIBUTE) === "reduce"
  );
}

/**
 * Whether the visitor asked for reduced motion.
 *
 * Most motion on this site is CSS and handled by a media query, which is the
 * right tool. This exists for the cases where the animation is driven by
 * JavaScript and has to not *start*, rather than be styled away: a scene that
 * steps through its story on a timer, or the map drawing itself sixty times a
 * second.
 *
 * Subscribed rather than read once, to the device setting and to the site's
 * switch, so a visitor who changes either gets the new behavior without a
 * reload.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const query = window.matchMedia(QUERY);
      query.addEventListener("change", onStoreChange);
      const observer = new MutationObserver(onStoreChange);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [MOTION_ATTRIBUTE],
      });
      return () => {
        query.removeEventListener("change", onStoreChange);
        observer.disconnect();
      };
    },
    prefersReducedMotion,
    // The server cannot know; assume motion is fine and let the client correct
    // it, which matches how the rest of the site hydrates.
    () => false,
  );
}

/** Whether the device itself asks for reduced motion, regardless of the switch. */
export function useDeviceReducedMotion(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const query = window.matchMedia(QUERY);
      query.addEventListener("change", onStoreChange);
      return () => query.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
