import type { CSSProperties } from "react";

import styles from "./deck.module.css";

/** The first and last slides are before and after the day itself. */
const DAWN = 0.5;
const DAY = 7.6;

/**
 * The sun, which climbs and sets as the day goes by, and the stars that take
 * over at the end. Decorative: every slide says what time it is.
 */
export function Daylight({ at, of }: { at: number; of: number }) {
  const turn = Math.min(1.1, (at + DAWN) / DAY);
  const night = at === of - 1;
  return (
    <div
      aria-hidden="true"
      data-night={night || undefined}
      className={styles.daylight}
      style={
        {
          "--sun-x": `${68 + at * 3.2}cqw`,
          "--sun-y": `${88 - Math.sin(Math.PI * turn) * 76}cqh`,
        } as CSSProperties
      }
    >
      <i />
      <i />
    </div>
  );
}
