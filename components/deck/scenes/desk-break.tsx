"use client";

import { useRef } from "react";

import { cn } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import deck from "../deck.module.css";
import { useScene, type Cue } from "../scene";
import styles from "./desk-break.module.css";
import { MoveVideo, Shot, Tick, useCursor } from "./parts";
import parts from "./parts.module.css";

type Desk = {
  /** V-minder's reminder is in the corner of the screen. */
  reminder: boolean;
  /** V-minder is open, playing the move. */
  open: boolean;
  /** The move is finished and counted. */
  done: boolean;
};

const AWAY: Desk = { reminder: false, open: false, done: false };
const DONE: Desk = { reminder: false, open: true, done: true };
/** The moves already done today, and the one this break adds. */
const BEFORE = 3;

/**
 * 10:28 in an office: V-minder's reminder slides in, Watch plays the move,
 * and it's the last of the four that complete the Daily 5. Watch and Snooze both work.
 */
export function DeskBreak({ copy }: { copy: Messages["scenes"]["desk"] }) {
  const watch = useRef<HTMLButtonElement>(null);
  const { cursor, tap, hide } = useCursor();

  const play = async ({ wait, show }: Cue<Desk>) => {
    show({ reminder: false, open: true });
    await wait(2700);
    show(DONE);
  };
  const {
    state,
    show,
    cut,
    play: run,
    still,
  } = useScene<Desk>({
    first: AWAY,
    last: DONE,
    async script(cue) {
      await cue.wait(900);
      cue.show({ reminder: true });
      await cue.wait(1250);
      await tap(watch.current, cue.wait, 560);
      hide();
      await play(cue);
    },
  });
  const { reminder, open, done } = state;

  const onWatch = () => {
    cut();
    hide();
    if (still) show(DONE);
    else run(play);
  };
  const onSnooze = () => {
    cut();
    hide();
    show(AWAY);
    if (still) show({ reminder: true });
    else
      run(async ({ wait, show: next }) => {
        await wait(1500);
        next({ reminder: true });
      });
  };

  return (
    <div
      role="group"
      aria-label={copy.label}
      className={cn(parts.center, styles.desk)}
    >
      <Shot src="/media/daily-movement/office.webp" className={styles.office} />
      <div className={styles.monitor}>
        <div className={styles.display}>
          <div aria-hidden="true" className={styles.taskbar}>
            <i />
            <i />
            <i />
            <i />
            <time>{copy.time}</time>
          </div>

          <div
            inert={!open}
            data-open={open || undefined}
            className={cn(parts.screen, styles.app)}
          >
            <b>{copy.app}</b>
            <div>
              <MoveVideo
                moves={[{ move: "reach" }]}
                playing={done ? 1 : open ? 0 : -1}
                caption={copy.move}
                done={copy.done}
                time="2400ms"
              />
              <div className={styles.moves}>
                <strong>
                  {copy.count.replace(
                    "{n}",
                    String(done ? BEFORE + 1 : BEFORE),
                  )}
                </strong>
                <ul>
                  {copy.moves.map((name, index) => {
                    const added = done && index === BEFORE;
                    return (
                      <li key={name} data-added={added || undefined}>
                        <Tick open={!(index < BEFORE || added)} pop={added} />
                        {name}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>

          <div
            inert={!reminder}
            data-open={reminder || undefined}
            className={cn(parts.screen, styles.reminder)}
          >
            <small>{copy.app}</small>
            <b>{copy.reminder}</b>
            <div>
              <button
                ref={watch}
                type="button"
                onClick={onWatch}
                className={cn(deck.button, deck.main)}
              >
                {copy.watch}
              </button>
              <button type="button" onClick={onSnooze} className={deck.button}>
                {copy.snooze}
              </button>
            </div>
          </div>
        </div>
        <span className={styles.neck} />
        <span className={styles.base} />
      </div>
      {cursor}
    </div>
  );
}
