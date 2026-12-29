"use client";

import type { CSSProperties } from "react";

import { cn } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { useScene } from "../scene";
import { Tick } from "./parts";
import parts from "./parts.module.css";
import styles from "./team-race.module.css";

/** The team that passes another, by its place in the list to begin with. */
const CLIMBER = 1;
const POINTS = [1140, 1125, 1010, 925, 860];
const GAINED = 20;
const STEP = 2;

/**
 * 2:00: the last person on a small crew does the Daily 5, the crew's points
 * go up, and it passes a team ten times its size.
 */
export function TeamRace({ copy }: { copy: Messages["scenes"]["race"] }) {
  const { state } = useScene({
    first: { news: false, full: false, gained: 0, ahead: false, lifted: false },
    last: {
      news: true,
      full: true,
      gained: GAINED,
      ahead: true,
      lifted: false,
    },
    async script({ wait, show }) {
      await wait(1000);
      show({ news: true });
      await wait(1150);
      show({ full: true });
      await wait(260);
      for (let gained = STEP; gained <= GAINED; gained += STEP) {
        show({ gained });
        await wait(45);
      }
      await wait(260);
      show({ ahead: true, lifted: true });
      await wait(900);
      show({ lifted: false });
      await wait(500);
    },
  });
  const { news, full, gained, ahead, lifted } = state;

  const place = (index: number) =>
    ahead && index <= CLIMBER ? CLIMBER - index : index;

  return (
    <div
      role="img"
      aria-label={copy.label}
      className={cn(parts.center, styles.race)}
    >
      <p data-on={news || undefined} className={styles.news}>
        <Tick pop={news} key={String(news)} />
        <span>
          <b>{copy.news.title}</b>
          {copy.news.who}
        </span>
      </p>

      <div className={cn(parts.window, parts.screen, styles.board)}>
        <div className={parts.bar}>
          <b>{copy.title}</b>
          <span>{copy.when}</span>
        </div>
        <div className={styles.teams}>
          {copy.teams.map(({ name, done, all }, index) => {
            const climber = index === CLIMBER;
            const points = POINTS[index] + (climber ? gained : 0);
            return (
              <div
                key={name}
                data-climber={climber || undefined}
                data-lifted={(climber && lifted) || undefined}
                data-first={(climber && ahead) || undefined}
                style={{ "--place": place(index) } as CSSProperties}
              >
                <em>{place(index) + 1}</em>
                <span>{name}</span>
                <small>
                  <span>{climber && !full ? done : all}</span> {copy.today}
                </small>
                <strong>{points.toLocaleString("en-US")}</strong>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
