"use client";

import type { ReactNode } from "react";

import { cn } from "@/components/cksui";

import parts from "./parts.module.css";
import styles from "./versions.module.css";

/**
 * Two versions of the same thing, side by side. On a phone there's room for
 * one, so a switch above them picks which.
 */
export function Versions({
  label,
  names,
  showing,
  onShow,
  waiting = false,
  className,
  children,
}: {
  label: string;
  /** The switch's two buttons. */
  names: string[];
  showing: number;
  onShow: (version: number) => void;
  /** Something else has to happen before there's anything to compare. */
  waiting?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      aria-disabled={waiting || undefined}
      inert={waiting}
      className={cn(styles.versions, className)}
    >
      <div className={styles.switch}>
        {names.map((name, index) => (
          <button
            key={name}
            type="button"
            aria-pressed={index === showing}
            onClick={() => onShow(index)}
          >
            {name}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}

/** One of the two. `verdict` rings it: what worked, or what didn't. */
export function Version({
  off,
  verdict,
  className,
  children,
}: {
  /** The one a phone isn't showing. */
  off: boolean;
  verdict?: "good" | "bad";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-off={off || undefined}
      data-verdict={verdict}
      className={cn(parts.screen, parts.edged, styles.version, className)}
    >
      {children}
    </div>
  );
}
