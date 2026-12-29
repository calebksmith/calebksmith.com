import { useLayoutEffect, useRef, type RefObject } from "react";

import { motion } from "../motion";

type Spot = { x: number; y: number; w: number; h: number };

/** Where something sits in `room` once it has settled, whatever is moving. */
function spotIn(room: HTMLElement, element: HTMLElement): Spot {
  let x = 0;
  let y = 0;
  let step: Element | null = element;
  while (step instanceof HTMLElement && step !== room) {
    x += step.offsetLeft;
    y += step.offsetTop;
    step = step.offsetParent;
  }
  return { x, y, w: element.offsetWidth, h: element.offsetHeight };
}

/**
 * When what's in a list changes, everything still in it slides from where it
 * was to where it is now, and anything new fades in.
 *
 * Mark each item with `data-glide`, a name that stays the same as it moves.
 * If an item only changed place, all of it slides. If it changed size, its
 * picture does, and the words around it are simply there. An item can arrive
 * out of another one with `data-glide-from`. `room` has to be positioned.
 */
export function useGlide(room: RefObject<HTMLElement | null>, still: boolean) {
  const last = useRef<Map<string, Spot> | null>(null);

  useLayoutEffect(() => {
    if (!room.current?.offsetParent) return;
    const spots = new Map<string, Spot>();
    const items = room.current.querySelectorAll<HTMLElement>("[data-glide]");

    for (const item of items) {
      const { glide = "", glideFrom = "" } = item.dataset;
      const picture = item.querySelector("img") ?? item;
      const now = spotIn(room.current, picture);
      spots.set(glide, now);
      if (still || !last.current || !now.w) continue;

      const before = last.current.get(glide) ?? last.current.get(glideFrom);
      if (!before) {
        item.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: motion.base(),
          easing: motion.ease(),
        });
        continue;
      }
      const x = before.x - now.x;
      const y = before.y - now.y;
      const resized = Math.abs(before.w - now.w) + Math.abs(before.h - now.h);
      if (Math.abs(x) + Math.abs(y) + resized < 2) continue;
      const scale = `${before.w / now.w}, ${before.h / now.h}`;
      (resized < 2 ? item : picture).animate(
        [
          {
            transformOrigin: "0 0",
            transform: `translate(${x}px, ${y}px) scale(${resized < 2 ? 1 : scale})`,
          },
          { transformOrigin: "0 0", transform: "none" },
        ],
        { duration: motion.slow(), easing: motion.move() },
      );
    }
    last.current = spots;
  });
}
