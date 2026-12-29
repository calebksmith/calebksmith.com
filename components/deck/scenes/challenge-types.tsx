"use client";

import type { ReactNode } from "react";

import { cn, Icon } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { useScene } from "../scene";
import styles from "./challenge-types.module.css";
import { Pill, Tick } from "./parts";
import parts from "./parts.module.css";

type Copy = Messages["scenes"]["challengeTypes"];

/** Raffle tickets: how many there are to earn, and how many are earned. */
const TICKETS = 7;
const EARNED = 3;

/** The three types, in the order the verdicts land. */
const TYPES = [
  { id: "leaderboard", icon: "trophy", kept: true },
  { id: "individual", icon: "ticket", kept: true },
  { id: "team", icon: "people", kept: false },
] as const;

/** Three challenge types, and one verdict after another: kept, kept, retired. */
export function ChallengeTypes({ copy }: { copy: Copy }) {
  const { state } = useScene({
    first: { judged: 0 },
    last: { judged: TYPES.length },
    async script({ wait, show }) {
      await wait(700);
      show({ judged: 1 });
      await wait(420);
      show({ judged: 2 });
      await wait(680);
      show({ judged: 3 });
      await wait(300);
    },
  });

  const inside: Record<(typeof TYPES)[number]["id"], ReactNode> = {
    leaderboard: (
      <ol className={styles.rows}>
        {copy.leaderboard.teams.map(({ name, points }, index) => (
          <li key={name}>
            <em>{index + 1}</em>
            <span>{name}</span>
            <b>{points}</b>
          </li>
        ))}
      </ol>
    ),
    individual: (
      <div className={styles.raffle}>
        <p>
          <b>{copy.individual.count}</b> {copy.individual.of}
        </p>
        <span className={styles.tickets}>
          {Array.from({ length: TICKETS }, (_, index) => (
            <i key={index} data-on={index < EARNED || undefined} />
          ))}
        </span>
        <small>{copy.individual.rule}</small>
      </div>
    ),
    team: (
      <ul className={styles.rows}>
        {copy.team.people.map(({ name, done }) => (
          <li key={name}>
            <span>{name}</span>
            <Tick open={!done} />
          </li>
        ))}
      </ul>
    ),
  };

  return (
    <ul className={styles.types}>
      {TYPES.map(({ id, icon, kept }, index) => (
        <li
          key={id}
          data-judged={index < state.judged || undefined}
          data-retired={!kept || undefined}
        >
          <Pill tone={kept ? undefined : "bad"} icon={kept ? "check" : "close"}>
            {kept ? copy.kept : copy.retired}
          </Pill>
          <div
            role="img"
            aria-label={copy[id].label}
            className={cn(parts.window, parts.screen, styles.card)}
          >
            <span className={styles.kind}>
              <Icon name={icon} />
              {copy[id].kind}
            </span>
            <b className={styles.name}>{copy[id].title}</b>
            <span className={styles.when}>{copy[id].when}</span>
            {inside[id]}
          </div>
        </li>
      ))}
    </ul>
  );
}
