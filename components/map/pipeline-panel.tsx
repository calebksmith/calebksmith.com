"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";

import { cn } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import styles from "./pipeline-panel.module.css";
import { OpenStudy } from "./open-study";
import {
  FEEDS,
  LINE,
  SOURCE_IDS,
  STATIONS,
  isStation,
  type Era,
  type Pick,
} from "./places";
import { WORK_ICONS, WORK_KINDS } from "./work-kinds";

/**
 * The product pipeline's panel: its steps in order along one line, and what
 * powers them. A step opens right under itself, and only the tools that power
 * it keep their color. The switch above the steps shows the same line as it
 * ran before AI.
 */
export function PipelinePanel({
  copy,
  era,
  pick,
  study,
  onEra,
  onPick,
}: {
  copy: Messages["map"];
  era: Era;
  pick: Pick | null;
  study: { name: string; href: string };
  onEra: (era: Era) => void;
  onPick: (pick: Pick) => void;
}) {
  const { pipeline } = copy;
  const steps = LINE[era];
  const step = pick && isStation(pick) ? pick : null;
  const at = step ? steps.indexOf(step) : -1;
  const feeds = step && era === "now" ? (FEEDS[step] ?? []) : null;
  const sources = SOURCE_IDS.filter((id) => pipeline.sources[era][id]);
  const { line, box } = useDetailsUnder(step);

  return (
    <div className={styles.pipeline} data-era={era}>
      <h2 tabIndex={-1} className="sr-only">
        {copy.areas.pipeline}
      </h2>

      <div className={styles.head}>
        <div role="group" aria-label={copy.era.label} className={styles.eras}>
          {(["before", "now"] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={era === id}
              onClick={() => onEra(id)}
            >
              {copy.era[id]}
            </button>
          ))}
        </div>
        <p>{pipeline.lead[era]}</p>
      </div>

      <ol
        ref={line}
        className={styles.line}
        style={{ "--steps": steps.length } as CSSProperties}
      >
        {steps.map((id, i) => {
          const usesAi = era === "now" && STATIONS[id].ai;
          return (
            <li key={id} style={{ order: i * 2 }}>
              <button
                type="button"
                data-ai={usesAi || undefined}
                aria-expanded={id === step}
                aria-controls="pipeline-details"
                onClick={() => onPick(id)}
              >
                <span className={styles.number}>{i + 1}</span>
                <span className={styles.name}>
                  {pipeline.steps[era][id]?.name}
                </span>
                {usesAi ? (
                  <span className="sr-only">, {pipeline.usesAi}</span>
                ) : null}
              </button>
            </li>
          );
        })}
        <li
          ref={box}
          id="pipeline-details"
          aria-live="polite"
          className={cn(styles.details, step && styles.opened)}
          style={
            {
              order: at * 2 + 1,
              // On a phone the steps sit two to a row, and the details open
              // under the row the picked one is on.
              "--under": (at - (at % 2) + 2) * 2 - 1,
            } as CSSProperties
          }
        >
          {step ? <p>{pipeline.steps[era][step]?.line}</p> : null}
          {step === "sorter" ? (
            <ul aria-label={pipeline.incoming} className={styles.kinds}>
              {WORK_KINDS.map((kind) => (
                <li key={kind}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {WORK_ICONS[kind].map(({ d, color }, i) => (
                      <path key={i} d={d.join("")} fill={color} />
                    ))}
                  </svg>
                  {pipeline.kinds[kind]}
                </li>
              ))}
            </ul>
          ) : null}
          {!step && era === "now" ? (
            <OpenStudy {...study} label={pipeline.cta} study={study.name} />
          ) : null}
        </li>
      </ol>

      <div
        role="group"
        aria-labelledby="pipeline-sources"
        className={styles.sources}
      >
        <h3 id="pipeline-sources">{pipeline.sourcesLabel[era]}</h3>
        {sources.map((id) => (
          <div key={id}>
            <button
              type="button"
              data-tool={id}
              data-idle={(feeds && !feeds.includes(id)) || undefined}
              aria-expanded={pick === id}
              onClick={() => onPick(id)}
            >
              {pipeline.sources[era][id]?.name}
            </button>
            {pick === id ? <p>{pipeline.sources[era][id]?.line}</p> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Keeps a step's details under it. They slide along the line from the last
 * step to the next, with their pointer on the step's number.
 */
function useDetailsUnder(step: Pick | null) {
  const line = useRef<HTMLOListElement>(null);
  const box = useRef<HTMLLIElement>(null);
  const was = useRef<number | null>(null);

  useLayoutEffect(() => {
    const place = (slide: boolean) => {
      const number = line.current?.querySelector(
        "[aria-expanded=true] > :first-child",
      );
      if (!line.current || !box.current || !number) {
        was.current = null;
        if (box.current) box.current.style.translate = "";
        return;
      }
      const row = line.current.getBoundingClientRect();
      const spot = number.getBoundingClientRect();
      const middle = spot.left - row.left + spot.width / 2;
      const stacked = getComputedStyle(box.current).gridRowStart === "auto";
      const most = row.width - box.current.offsetWidth;
      const x = stacked ? 0 : Math.max(0, Math.min(middle - 34, most));
      const { style } = box.current;
      style.setProperty("--pointer", `${middle - x}px`);
      if (slide && was.current !== null && !stacked) {
        // Start from the last step, then let the transition carry it over.
        style.transition = "none";
        style.translate = `${was.current}px`;
        void box.current.offsetWidth;
        style.transition = "";
      }
      style.translate = `${x}px`;
      was.current = x;
    };
    place(true);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [step]);

  return { line, box };
}
