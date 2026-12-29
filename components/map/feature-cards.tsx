"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { format } from "@/components/rich-text";
import type { Messages } from "@/lib/i18n/messages";

import styles from "./feature-cards.module.css";
import { OpenStudy } from "./open-study";
import { FEATURE_IDS, type FeatureId } from "./places";

/** A case study as the map needs it. */
export type FeatureStudy = { name: string; line: string; href: string };

/** The stop a reel rests on: the second one, once the story has started. */
const REST = 1;

/**
 * The two features, each a card with a short reel of its case study. Moving
 * across the picture flips through the stops, and a click opens the study
 * right there.
 */
export function FeatureCards({
  copy,
  studies,
  open,
}: {
  copy: Messages["map"]["features"];
  studies: Record<FeatureId, FeatureStudy>;
  open: boolean;
}) {
  // Pictures are only asked for once the panel has been opened.
  const [seen, setSeen] = useState(open);
  if (open && !seen) setSeen(true);

  return (
    <div className={styles.cards}>
      {FEATURE_IDS.map((id) => (
        <FeatureCard
          key={id}
          id={id}
          study={studies[id]}
          copy={copy}
          pictures={seen}
        />
      ))}
    </div>
  );
}

function FeatureCard({
  id,
  study,
  copy,
  pictures,
}: {
  id: FeatureId;
  study: FeatureStudy;
  copy: Messages["map"]["features"];
  pictures: boolean;
}) {
  const { cta, stops } = copy.cards[id];
  const [at, setAt] = useState(REST);
  const stop = stops[at];

  return (
    <article data-hot data-palette="blue" className={styles.card}>
      <div className={styles.text}>
        <h3>{study.name}</h3>
        <p>{study.line}</p>
        <OpenStudy
          href={study.href}
          label={cta}
          study={study.name}
          className={styles.cta}
        />
      </div>
      <div className={styles.reel} onPointerLeave={() => setAt(REST)}>
        {pictures
          ? stops.flatMap(({ slide }, i) =>
              (["light", "dark"] as const).map((mode) => (
                <Image
                  key={`${slide}-${mode}`}
                  src={`/media/stops/${id}-${slide}${mode === "dark" ? "-dark" : ""}.webp`}
                  alt=""
                  width={760}
                  height={480}
                  sizes="(max-width: 860px) 40vw, 320px"
                  loading="lazy"
                  data-on={i === at || undefined}
                  className={mode === "dark" ? styles.dark : styles.light}
                />
              )),
            )
          : null}
        <p aria-hidden="true" className={styles.caption}>
          {stop.time ? <b>{stop.time}</b> : null}
          {stop.name}
        </p>
        <ul
          aria-label={format(copy.openAt, { name: study.name })}
          className={styles.stops}
        >
          {stops.map(({ slide, name, time }, i) => (
            <li key={slide}>
              <Link
                href={`${study.href}#${slide}`}
                transitionTypes={["nav-forward"]}
                data-on={i === at || undefined}
                className={styles.stop}
                onPointerEnter={() => setAt(i)}
                onFocus={() => setAt(i)}
              >
                <span className="sr-only">
                  {time ? `${time}, ` : ""}
                  {name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
