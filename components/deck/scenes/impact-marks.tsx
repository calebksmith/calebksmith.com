"use client";

import type { CSSProperties } from "react";

import { Icon } from "@/components/cksui";

import { useSlide } from "../scene";
import styles from "./impact-marks.module.css";

/** Small pictures of what a figure means, above it. The label says it too. */

/** Saves: one bookmark, times four. */
export function Bookmarks() {
  const { active } = useSlide();
  return (
    <span aria-hidden="true" data-on={active} className={styles.bookmarks}>
      <Icon name="bookmark" />
      <Icon name="bookmark" />
      <Icon name="bookmark" />
      <Icon name="bookmark" />
    </span>
  );
}

/** A share of a whole, with a mark at where it was. */
export function ShareBar({ from, to }: { from: number; to: number }) {
  const { active } = useSlide();
  return (
    <span
      aria-hidden="true"
      data-on={active}
      style={{ "--from": `${from}%`, "--to": `${to}%` } as CSSProperties}
      className={styles.bar}
    >
      <i />
      <i />
    </span>
  );
}

/** Two moments and the short way between them. */
export function QuickFix({ from, to }: { from: string; to: string }) {
  const { active } = useSlide();
  return (
    <span aria-hidden="true" data-on={active} className={styles.fix}>
      <b>{from}</b>
      <i />
      <b>{to}</b>
    </span>
  );
}
