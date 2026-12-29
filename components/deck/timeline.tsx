"use client";

import type { CSSProperties } from "react";

import { Icon, PersonFace } from "@/components/cksui";

import type { DeckSlide } from "./deck";
import styles from "./timeline.module.css";

/**
 * Every slide as a stop on one line: the faces of the people it's about, an
 * icon, or a plain dot. The line fills in up to the slide you're on, and any
 * stop can be clicked.
 */
export function Timeline({
  slides,
  at,
  route,
  label,
  spoken,
  onPick,
}: {
  slides: DeckSlide[];
  at: number;
  /** The slides on the way for the person being followed. */
  route: number[];
  label: string;
  spoken: (slide: DeckSlide) => string;
  onPick: (index: number) => void;
}) {
  return (
    <ol
      aria-label={label}
      className={styles.line}
      style={
        {
          "--stops": slides.length,
          "--done": at / (slides.length - 1),
        } as CSSProperties
      }
    >
      {slides.map((slide, index) => (
        <li key={slide.id}>
          <button
            type="button"
            aria-label={spoken(slide)}
            aria-current={index === at ? "step" : undefined}
            data-past={index < at || undefined}
            data-off={!route.includes(index) || undefined}
            onClick={() => onPick(index)}
          >
            <span className={styles.mark}>
              {slide.people.length ? (
                slide.people.map((person) => (
                  <PersonFace key={person} person={person} />
                ))
              ) : slide.icon ? (
                <Icon name={slide.icon} />
              ) : (
                <i />
              )}
            </span>
            <span className={styles.name}>{slide.name}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
