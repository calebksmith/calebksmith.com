import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import type { Feature, Rule } from "./build";
import styles from "./feature-art.module.css";
import parts from "./parts.module.css";

type Copy = Messages["scenes"]["build"]["art"];

/** The raw color the gate catches. It's in no palette, which is the point. */
const RAW = { "--raw": "#1fd6a6" } as CSSProperties;

/** Six digits, and the same six the way a phone shows them. */
const CODE = "482913";
const spaced = `${CODE.slice(0, 3)} ${CODE.slice(3)}`;

/** A panel of the product. */
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={cn(parts.screen, styles.panel)}>
      <p className={styles.title}>{title}</p>
      {children}
    </div>
  );
}

/** A leaderboard row: a place, a team, a bar and a number. */
function Row({
  place,
  team,
  share,
  score,
  marked,
}: {
  place: number;
  team: string;
  /** How far the bar goes, out of 100. */
  share: number;
  score: number;
  marked?: boolean;
}) {
  return (
    <div data-marked={marked || undefined} className={styles.row}>
      <span>{place}</span>
      <span>{team}</span>
      <i style={{ "--share": `${share}%` } as CSSProperties} />
      <b>{score}</b>
    </div>
  );
}

function Tile({
  number,
  label,
  tone,
  children,
}: {
  number: number;
  label: string;
  tone?: "positive" | "negative" | "warning" | "accent";
  children?: ReactNode;
}) {
  return (
    <div data-tone={tone} className={styles.tile}>
      <b>{number}</b>
      {label}
      {children}
    </div>
  );
}

/** Every day but Tuesday, so the last five are a streak. */
const DONE = [true, false, true, true, true, true, true];
const STREAK = 5;

/** The week as dots. `joined` ties the streak's days into one shape. */
function Week({ days, joined }: { days: string[]; joined?: boolean }) {
  return (
    <div data-joined={joined || undefined} className={styles.week}>
      {days.map((day, index) => (
        <span
          key={index}
          data-done={DONE[index] || undefined}
          data-streak={index >= days.length - STREAK || undefined}
        >
          {day}
          <i />
        </span>
      ))}
    </div>
  );
}

/** What the agent built, with every rule it breaks showing. */
export function Draft({
  feature,
  broken,
  copy,
}: {
  feature: Feature;
  broken: Rule[];
  copy: Copy;
}) {
  const { signIn, teams, streak } = copy;
  const picture = {
    signIn: {
      title: signIn.title,
      action: signIn.action,
      content: signIn.fields.map(({ label, value }) => (
        <div key={label} className={styles.field}>
          {label}
          <span>{value}</span>
        </div>
      )),
    },
    teams: {
      title: teams.title,
      action: teams.action,
      content: teams.draft.map((team, index) => {
        const score = [100, 90, 70][index];
        return (
          <Row
            key={team}
            place={index + 1}
            team={team}
            share={score}
            score={score}
          />
        );
      }),
    },
    streak: {
      title: streak.title,
      action: streak.action,
      content: (
        <>
          <div className={styles.tiles}>
            <Tile number={5} label={streak.current} />
            <Tile number={12} label={streak.best} />
          </div>
          <Week days={streak.days} />
        </>
      ),
    },
  }[feature];

  return (
    <div data-broken={broken.join(" ")} style={RAW} className={styles.draft}>
      <Panel title={picture.title}>
        <div className={styles.hold}>
          <div>{picture.content}</div>
        </div>
        <span className={styles.action}>{picture.action}</span>
      </Panel>
    </div>
  );
}

/** The two screens someone signs in with: the shared one, and their own. */
function Terminals({
  terminal,
  phone,
  copy,
  outcome,
}: {
  terminal: ReactNode;
  phone: ReactNode;
  copy: Copy["signIn"];
  /** Which screen ended up signed in. */
  outcome?: "terminal" | "phone";
}) {
  const tone = (screen: "terminal" | "phone", lost?: "out") =>
    outcome ? (outcome === screen ? "in" : lost) : undefined;
  return (
    <div className={styles.terminals}>
      <div>
        <div
          data-tone={tone("terminal", "out")}
          className={cn(parts.screen, styles.monitor)}
        >
          {terminal}
        </div>
        <i className={styles.stand} />
        <p>{copy.terminal}</p>
      </div>
      <div>
        <div
          data-tone={tone("phone")}
          className={cn(parts.screen, styles.phone)}
        >
          {phone}
        </div>
        <p>{copy.phone}</p>
      </div>
    </div>
  );
}

/** Six boxes for a code, which can fill in one digit at a time. */
function Code({ filled }: { filled?: boolean }) {
  return (
    <div className={styles.code}>
      {Array.from(CODE, (digit, index) => (
        <i key={index} style={{ "--index": index } as CSSProperties}>
          {filled ? <b>{digit}</b> : null}
        </i>
      ))}
    </div>
  );
}

/**
 * One of a feature's two versions. `sent` shows what happened once it went
 * out: who got signed in, whose team that was, which number looked wrong.
 */
export function VersionArt({
  feature,
  version,
  sent = false,
  copy,
}: {
  feature: Feature;
  version: number;
  sent?: boolean;
  copy: Copy;
}) {
  if (feature === "signIn") {
    const { signIn } = copy;
    if (version === 0) {
      const { ask, message, late } = signIn.link;
      return (
        <Terminals
          copy={signIn}
          outcome={sent ? "phone" : undefined}
          terminal={
            <>
              <b>{sent ? late.title : ask.title}</b>
              <small>{sent ? late.line : ask.line}</small>
            </>
          }
          phone={
            sent ? (
              <>
                <b>{message.done}</b>
                <small>{message.where}</small>
              </>
            ) : (
              <>
                <small>{message.title}</small>
                <span className={styles.link}>{message.action}</span>
              </>
            )
          }
        />
      );
    }
    return (
      <Terminals
        copy={signIn}
        outcome={sent ? "terminal" : undefined}
        terminal={
          <>
            {sent ? null : <b>{signIn.code.ask}</b>}
            <Code filled={sent} />
            {sent ? <b className={styles.late}>{signIn.code.done}</b> : null}
          </>
        }
        phone={
          <>
            <small>{signIn.code.yours}</small>
            <b className={styles.digits}>{spaced}</b>
          </>
        }
      />
    );
  }

  if (feature === "teams") {
    const { title, sizes } = copy.teams;
    const { large, middle, small } = sizes;
    const rows =
      version === 0
        ? [
            { team: large, share: 90, score: 45 },
            { team: middle, share: 28, score: 14 },
            { team: small, share: 10, score: 5 },
          ]
        : [
            { team: small, share: 100, score: 100 },
            { team: large, share: 90, score: 90 },
            { team: middle, share: 70, score: 70 },
          ];
    return (
      <Panel title={title}>
        {rows.map((row, index) => (
          <Row
            key={row.team}
            place={index + 1}
            marked={sent && row.team === small}
            {...row}
          />
        ))}
      </Panel>
    );
  }

  const { title, current, best, month, year, days, mistake } = copy.streak;
  const loud = version === 0;
  return (
    <Panel title={title}>
      <div className={styles.tiles}>
        <Tile number={5} label={current} tone="positive" />
        <Tile number={12} label={best} tone={loud ? "negative" : undefined}>
          {loud && sent ? (
            <span className={styles.mistake}>{mistake}</span>
          ) : null}
        </Tile>
        <Tile number={18} label={month} tone={loud ? "warning" : undefined} />
        <Tile number={96} label={year} tone={loud ? "accent" : undefined} />
      </div>
      <Week days={days} joined={!loud} />
    </Panel>
  );
}
