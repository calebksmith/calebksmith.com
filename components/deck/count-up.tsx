"use client";

import { useCount, useSlide } from "./scene";

/** "+65%" is a sign, a number and a unit. "80–90%" counts to its last number. */
const FIGURE = /^(\D*)(?:[\d.]+–)?([\d.]+)(.*)$/;

/**
 * An impact figure that counts up to its real value when its slide arrives.
 * Only sighted readers see it count; a screen reader gets the figure.
 */
export function CountUp({ value, from }: { value: string; from?: number }) {
  const { active, still } = useSlide();
  const [, before, number, after] = FIGURE.exec(value) ?? [];
  const to = Number(number);
  const count = useCount({
    from: from ?? to,
    to,
    ms: 1100,
    delay: 420,
    running: active && !still && from !== undefined,
  });
  const places = number?.split(".")[1]?.length ?? 0;
  const counting = from !== undefined && count !== to;

  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {counting ? `${before}${count.toFixed(places)}${after}` : value}
      </span>
    </>
  );
}
