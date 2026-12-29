import type { CSSProperties, ReactNode } from "react";

import { Icon } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import styles from "./mismatched-cards.module.css";
import { VideoStill } from "./playlist";

/**
 * Four teams' idea of the same card. The colors are wrong on purpose: they're
 * what turned up before there was a gate, so they aren't the site's tokens.
 */
const LOOKS = {
  raw: {
    "--face": "#d5f7ea",
    "--ink": "#08392c",
    "--loud": "#1fd6a6",
    "--action": "#c2410c",
  },
  font: { "--face": "#fdf8ea", "--ink": "#2b2413", "--loud": "#1746c9" },
  cut: { "--face": "#ffcf33", "--ink": "#131316" },
  copied: { "--face": "#26282f", "--ink": "#f4f4f5", "--loud": "#a9c1ff" },
};

type Look = keyof typeof LOOKS;

function Card({
  look,
  problem,
  picture,
  children,
}: {
  look: Look;
  /** The rule it breaks. */
  problem: string;
  /** Something on top of the video's picture. */
  picture?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li>
      <div className={styles[look]} style={LOOKS[look] as CSSProperties}>
        <div className={styles.picture}>
          <VideoStill video="lift" />
          {picture}
        </div>
        {children}
      </div>
      <p className={styles.problem}>
        <Icon name="failed" />
        {problem}
      </p>
    </li>
  );
}

/** One video, four cards, and what's wrong with each. */
export function MismatchedCards({
  copy,
}: {
  copy: Messages["scenes"]["mismatched"];
}) {
  const { video, raw, font, cut, copied } = copy;
  return (
    <div role="img" aria-label={copy.label} className={styles.wall}>
      <ul>
        <Card
          look="raw"
          problem={raw.problem}
          picture={<i className={styles.play} />}
        >
          <b>{video}</b>
          <p>
            {raw.length}
            <em>{raw.action}</em>
          </p>
        </Card>
        <Card look="font" problem={font.problem}>
          <b>{video}</b>
          <span>{font.length}</span>
          <em>{font.action}</em>
        </Card>
        <Card look="cut" problem={cut.problem} picture={<em>{cut.action}</em>}>
          <b>{cut.title}</b>
        </Card>
        <Card
          look="copied"
          problem={copied.problem}
          picture={<i className={styles.play} />}
        >
          <div>
            <b>{video}</b>
            <span>{copied.length}</span>
            <em>{copied.action}</em>
          </div>
        </Card>
      </ul>
    </div>
  );
}
