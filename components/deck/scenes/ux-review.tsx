"use client";

import type { CSSProperties } from "react";

import { cn, Icon } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import deck from "../deck.module.css";
import { useDeck, useMainAction } from "../deck-context";
import { useScene, useSlide } from "../scene";
import { SlideTitle } from "../slide-title";
import { blocks, PLANS, useBuild } from "./build";
import { VersionArt } from "./feature-art";
import { Pill } from "./parts";
import parts from "./parts.module.css";
import styles from "./ux-review.module.css";
import { Version, Versions } from "./versions";

type Copy = Messages["scenes"]["build"];

const LETTERS = ["A", "B"];

/** How long the AI takes to compare them. */
const THINKING = 1500;

/**
 * Where the review stands. It's a decision for a person: the rules can't
 * answer it, and the AI only argues for one side. Read as one page, with
 * nothing decided, it shows the version we shipped.
 */
function useReview() {
  const { feature, broken, sent, showing } = useBuild();
  const { active, page } = useSlide();
  const { advice, right } = PLANS[feature];
  const verdict = sent ?? (page ? right : null);

  return {
    feature,
    advice,
    right,
    verdict,
    /** The version a phone has room for. */
    showing: showing ?? (page ? right : 0),
    active,
    blocked: !page && blocks(broken),
  };
}

/** Both halves of the slide wait for the AI, so they share its timing. */
function useAdvice() {
  const { state } = useScene({
    first: { told: false },
    last: { told: true },
    async script({ wait }) {
      await wait(THINKING);
    },
  });
  return state.told;
}

/** Words that arrive one after another, the way an answer does. */
function Typed({ text, from = 0 }: { text: string; from?: number }) {
  return text.split(" ").map((word, index) => (
    <span
      key={index}
      className={styles.word}
      style={{ "--index": from + index } as CSSProperties}
    >
      {word}{" "}
    </span>
  ));
}

/** What the AI would ship, and why. The visitor can disagree. */
function Advice({ copy }: { copy: Copy }) {
  const { feature, advice, showing } = useReview();
  const told = useAdvice();
  const { versions } = copy.features[feature];
  return (
    <div className={styles.advice}>
      <b className={styles.from}>
        <Icon name="ai" />
        {copy.review.advice}
      </b>
      {told ? (
        <>
          <strong>
            <Typed text={versions[advice].name} />
          </strong>
          <ul>
            {versions.map((version, index) => (
              <li
                key={version.name}
                data-pick={index === advice || undefined}
                data-off={index !== showing || undefined}
              >
                <i>{LETTERS[index]}</i>
                <span>
                  <Typed text={version.advice} from={6 + index * 12} />
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className={styles.thinking}>
          {copy.review.comparing}
          <i />
          <i />
          <i />
        </p>
      )}
    </div>
  );
}

/** The question, then what happened when the visitor answered it. */
export function ReviewWords({ copy }: { copy: Copy }) {
  const { feature, advice, right, verdict, blocked } = useReview();
  const { sent, shipped, retry } = useBuild();
  const { go } = useDeck();
  const { wait, ask, fits, misses, verdicts } = copy.review;
  const { job, versions } = copy.features[feature];

  if (blocked) {
    return (
      <div aria-live="polite" className={styles.words}>
        <Pill tone="bad">{copy.blocked}</Pill>
        <SlideTitle>{wait.title}</SlideTitle>
        <p>{wait.body}</p>
        <button
          type="button"
          onClick={() => {
            go("design-gate");
          }}
          className={cn(deck.button, deck.main)}
        >
          {wait.back}
        </button>
      </div>
    );
  }

  if (verdict === null) {
    return (
      <div aria-live="polite" className={styles.words}>
        <SlideTitle>{ask.title}</SlideTitle>
        <p>{job}</p>
        <Advice key={feature} copy={copy} />
        <p className={styles.call}>{ask.call}</p>
      </div>
    );
  }

  const good = verdict === right;
  const outcome = good ? fits : misses;
  const { result, history } = versions[verdict];
  const agreement =
    sent === null
      ? ""
      : sent === advice
        ? good
          ? verdicts.agreed
          : verdicts.misled
        : good
          ? verdicts.overruled
          : verdicts.declined;
  const more = good && shipped.length < Object.keys(PLANS).length;
  return (
    <div aria-live="polite" className={styles.words}>
      <Pill tone={good ? undefined : "bad"}>{outcome.status}</Pill>
      <SlideTitle>{outcome.title}</SlideTitle>
      <p>{result}</p>
      <p className={styles.verdict}>{`${agreement} ${history}`.trim()}</p>
      {sent === null ? null : good ? (
        more ? (
          <button
            type="button"
            onClick={() => {
              go("brief");
            }}
            className={deck.button}
          >
            {outcome.again}
          </button>
        ) : null
      ) : (
        <button
          type="button"
          onClick={() => {
            retry();
          }}
          className={cn(deck.button, deck.main)}
        >
          {outcome.again}
        </button>
      )}
    </div>
  );
}

/**
 * Both versions pass the rules, so only one question is left. Shipping one
 * shows what happens to the person using it.
 */
export function UxReview({ copy }: { copy: Copy }) {
  const { feature, advice, right, verdict, showing, active, blocked } =
    useReview();
  const { look, send } = useBuild();
  const told = useAdvice();
  const { review } = copy;
  useMainAction({ quiet: active && verdict !== right });

  return (
    <div className={parts.center}>
      <Versions
        label={review.versions}
        names={LETTERS.map((letter) =>
          review.version.replace("{letter}", letter),
        )}
        showing={showing}
        onShow={look}
        waiting={blocked}
        className={styles.review}
      >
        {copy.features[feature].versions.map(({ name }, index) => {
          const good = index === right;
          const mine = !blocked && verdict === index;
          return (
            <Version
              key={`${feature}-${index}`}
              off={index !== showing}
              verdict={mine ? (good ? "good" : "bad") : undefined}
            >
              <div className={styles.name}>
                <i>{LETTERS[index]}</i>
                <h3>{name}</h3>
                <span>
                  <Icon name="check" />
                  {review.rules}
                </span>
              </div>
              <div className={styles.picture}>
                {index === advice && !blocked && (told || verdict !== null) ? (
                  <span className={cn(styles.pick, parts.pop)}>
                    <Icon name="ai" />
                    {review.pick}
                  </span>
                ) : null}
                <VersionArt
                  feature={feature}
                  version={index}
                  sent={mine}
                  copy={copy.art}
                />
              </div>
              {mine ? (
                <p data-good={good || undefined} className={styles.result}>
                  <Icon name={good ? "passed" : "failed"} />
                  {good ? review.fits.mark : review.misses.mark}
                </p>
              ) : (
                <button
                  type="button"
                  aria-label={review.shipNamed.replace("{name}", name)}
                  onClick={() => {
                    send(index);
                  }}
                  className={cn(deck.button, styles.ship)}
                >
                  {review.ship}
                </button>
              )}
            </Version>
          );
        })}
      </Versions>
    </div>
  );
}
