"use client";

import type { CSSProperties } from "react";

import { cn, Icon } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { useScene } from "../scene";
import { CREW, CrewFigure, GEAR } from "./crew-figure";
import styles from "./crew-meeting.module.css";
import { MoveVideo, Tick, type Move } from "./parts";
import parts from "./parts.module.css";

const MOVES: { move: Move; flip?: boolean }[] = [
  { move: "side" },
  { move: "side", flip: true },
  { move: "reach" },
  { move: "arms" },
  { move: "lunge" },
];

/**
 * 6:45: the crew does the Daily 5 together, in time with the tablet on the
 * tailboard. Then everyone gets credit, one after another, and the meeting is
 * checked off.
 */
export function CrewMeeting({
  copy,
}: {
  copy: Messages["scenes"]["crewMeeting"];
}) {
  const { state } = useScene({
    first: { move: -1, credit: 0, over: false },
    last: { move: MOVES.length, credit: CREW.length, over: true },
    async script({ wait, show }) {
      await wait(800);
      for (const move of MOVES.keys()) {
        show({ move });
        // Arm circles go all the way around, so they need longer.
        await wait(MOVES[move].move === "arms" ? 1250 : 1000);
      }
      show({ move: MOVES.length });
      await wait(450);
      for (let credit = 1; credit <= CREW.length; credit++) {
        show({ credit });
        await wait(160);
      }
      await wait(420);
    },
  });
  const { move, credit, over } = state;
  const showing = Math.min(MOVES.length - 1, Math.max(0, move));

  return (
    <div
      role="img"
      aria-label={copy.label}
      data-move={move}
      className={cn(parts.center, styles.crew)}
    >
      <div className={cn(parts.screen, styles.tablet)}>
        <div className={styles.board}>
          <b>{copy.board}</b>
          {copy.jobs.map(({ name, note }, index) => (
            <p key={name} data-done={(over && index === 0) || undefined}>
              <i>
                <Icon name="check" />
              </i>
              <span>
                {name}
                <small>{note}</small>
              </span>
            </p>
          ))}
        </div>
        <div className={styles.group}>
          <b>{copy.title}</b>
          <span className={styles.count}>
            {credit
              ? copy.credit
                  .replace("{n}", String(credit))
                  .replace("{of}", String(CREW.length))
              : copy.people.replace("{of}", String(CREW.length))}
          </span>
          <MoveVideo
            moves={MOVES}
            playing={move}
            caption={copy.moves[showing]}
            done={copy.done}
            time="900ms"
            className={styles.clip}
          />
        </div>
      </div>

      <div className={styles.people} style={GEAR as CSSProperties}>
        {CREW.map(({ shirt, skin, height, late, tail }, index) => (
          <span
            key={shirt}
            style={
              {
                "--shirt": shirt,
                "--skin": skin,
                "--height": height,
                "--late": `${late}ms`,
              } as CSSProperties
            }
          >
            <CrewFigure tail={tail} />
            {index < credit ? <Tick pop className={styles.earned} /> : null}
          </span>
        ))}
      </div>
    </div>
  );
}
