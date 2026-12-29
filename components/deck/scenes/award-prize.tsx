"use client";

import { useCallback, useRef } from "react";

import { cn, Icon } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import deck from "../deck.module.css";
import { useMainAction } from "../deck-context";
import { useScene, useSlide } from "../scene";
import styles from "./award-prize.module.css";
import { throwConfetti } from "./confetti";
import { Pill, Tick, useCursor } from "./parts";
import parts from "./parts.module.css";

/**
 * 4:00: an admin awards the prize themselves. One button, a trophy, and
 * confetti over the whole slide.
 */
export function AwardPrize({ copy }: { copy: Messages["scenes"]["prize"] }) {
  const room = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const trophy = useRef<HTMLDivElement>(null);
  const { cursor, tap, hide } = useCursor();
  const { active } = useSlide();

  const party = useCallback(() => {
    if (room.current && trophy.current)
      throwConfetti(room.current, trophy.current);
  }, []);
  const { state, show, cut, still } = useScene({
    first: { awarded: false },
    last: { awarded: true },
    async script({ wait, show: next }) {
      await wait(1500);
      await tap(button.current, wait, 620);
      hide();
      next({ awarded: true });
      party();
      await wait(700);
    },
  });
  const { awarded } = state;
  useMainAction({ quiet: active && !awarded });

  const onAward = () => {
    cut();
    hide();
    show({ awarded: true });
    if (!still) party();
  };

  return (
    <div
      role="group"
      aria-label={copy.label}
      data-awarded={awarded || undefined}
      className={cn(parts.center, styles.prize)}
    >
      <div className={cn(parts.window, parts.screen, styles.window)}>
        <div className={parts.bar}>
          <b>{copy.title}</b>
          <span>{copy.when}</span>
        </div>
        <div className={styles.columns}>
          <div ref={trophy} className={styles.winner}>
            <Icon name="trophy" />
            <b>{copy.team}</b>
            <span>{copy.place}</span>
          </div>
          <div className={styles.tasks}>
            <b>{copy.tasksTitle}</b>
            <small>{copy.count.replace("{n}", awarded ? "3" : "2")}</small>
            <ul>
              {copy.tasks.map((task, index) => {
                const last = index === copy.tasks.length - 1;
                return (
                  <li key={task}>
                    <Tick open={last && !awarded} pop={last && awarded} />
                    {task}
                  </li>
                );
              })}
            </ul>
            {awarded ? (
              <Pill icon="check" className={styles.awarded}>
                {copy.awarded}
              </Pill>
            ) : (
              <button
                ref={button}
                type="button"
                onClick={onAward}
                className={cn(deck.button, deck.main)}
              >
                {copy.award}
              </button>
            )}
          </div>
        </div>
      </div>
      <div ref={room} aria-hidden="true" className={styles.confetti} />
      {cursor}
    </div>
  );
}
