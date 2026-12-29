import Link from "next/link";

import { cn } from "@/components/cksui";

import styles from "./open-study.module.css";

/**
 * The way into an interactive case study. Its arrow draws itself in when the
 * panel arrives. With the pointer on it, blue sweeps in from the left while
 * the arrow runs off to the right and draws itself again.
 */
export function OpenStudy({
  href,
  label,
  study,
  className,
}: {
  href: string;
  /** What you'll do there: "Walk through a day". */
  label: string;
  /** The study's name, for a screen reader's list of links. */
  study: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      transitionTypes={["nav-forward"]}
      data-slot="open-study"
      data-palette="blue"
      className={cn(styles.open, className)}
    >
      <span>
        {label}
        <span className="sr-only">: {study}</span>
      </span>
      <svg viewBox="0 0 20 14" aria-hidden="true" focusable="false">
        <path className={styles.shaft} pathLength="1" d="M1.5 7H18" />
        <path className={styles.tip} d="M12.5 1.5 18 7l-5.5 5.5" />
      </svg>
    </Link>
  );
}
