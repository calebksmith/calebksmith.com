"use client";

import styles from "./deck.module.css";
import { useDeck } from "./deck-context";
import { useCount, useSlide } from "./scene";

/** "6:45 AM" as minutes since midnight, and back. */
function minutes(time: string) {
  const [, hour, minute, half] = /^(\d+):(\d+) ([AP]M)$/.exec(time) ?? [];
  return ((Number(hour) % 12) + (half === "PM" ? 12 : 0)) * 60 + Number(minute);
}
function clock(total: number) {
  const hour = Math.floor(total / 60);
  const minute = String(total % 60).padStart(2, "0");
  return [`${((hour + 11) % 12) + 1}:${minute}`, hour < 12 ? "AM" : "PM"];
}

/** The time on a slide, running on from the time on the slide before it. */
export function SlideClock({ time }: { time: string }) {
  const { timeBefore } = useDeck();
  const { active, still } = useSlide();
  const now = useCount({
    from: minutes(timeBefore ?? time),
    to: minutes(time),
    ms: 560,
    running: active && !still,
  });
  const [digits, half] = clock(Math.round(now));

  return (
    <p className={styles.clock}>
      <span className="sr-only">{time}</span>
      <span aria-hidden="true">
        {digits}
        <small>{half}</small>
      </span>
    </p>
  );
}
