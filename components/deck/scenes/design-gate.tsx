"use client";

import { cn, Icon, type IconName } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import deck from "../deck.module.css";
import { useMainAction } from "../deck-context";
import { useScene, useSlide } from "../scene";
import { SlideTitle } from "../slide-title";
import { RULES, blocks, useBuild, warns, type Rule } from "./build";
import styles from "./design-gate.module.css";
import { Draft } from "./feature-art";
import { Pill } from "./parts";
import parts from "./parts.module.css";

/** The slide's title is whatever the agent is building. */
export function ChosenFeature({ copy }: { copy: Messages["scenes"]["build"] }) {
  const { feature } = useBuild();
  return <SlideTitle>{copy.features[feature].name}</SlideTitle>;
}

type Tone = "positive" | "negative" | "warning";
const MARKS: Record<Tone, IconName> = {
  positive: "passed",
  negative: "failed",
  warning: "warned",
};

/** Time for each rule to come in, and for the agent to fix one. */
const CHECK = 150;
const FIX = 520;

type Gate = {
  /** How many rules the gate has got through. */
  checked: number;
  /** While the agent works down the list, the rules it hasn't got to. */
  left: Rule[] | null;
};
const DONE: Gate = { checked: RULES.length, left: null };

/**
 * The five rules every pull request has to pass. Breaking one changes the
 * feature beside the list, and nothing merges until they're fixed: by the
 * visitor one at a time, or by the agent all at once.
 */
export function DesignGate({ copy }: { copy: Messages["scenes"]["build"] }) {
  const { gate } = copy;
  const { feature, broken, toggle, fixAll } = useBuild();
  const { active } = useSlide();
  const { state, show, cut, play, still } = useScene<Gate>({
    first: { checked: 0, left: null },
    last: DONE,
    async script({ wait, show: next }) {
      for (let checked = 1; checked <= RULES.length; checked++) {
        next({ checked });
        await wait(CHECK);
      }
    },
  });

  const failing = state.left ?? broken;
  const blocked = blocks(failing);
  const fixing = state.left !== null;
  const ran = state.checked === RULES.length;
  useMainAction({ quiet: active && blocked });

  const onToggle = (rule: Rule) => {
    cut();
    show(DONE);
    toggle(rule);
  };
  const onFixAll = () => {
    if (fixing) return;
    // They're fixed from here on. What's left is showing it, one at a time,
    // with loading last so there's time to see it load.
    fixAll();
    if (still) return;
    const order = RULES.filter((rule) => broken.includes(rule)).sort(
      (a, b) => Number(a === "states") - Number(b === "states"),
    );
    play(async ({ wait, show: next }) => {
      next({ checked: RULES.length, left: order });
      for (let fixed = 1; fixed <= order.length; fixed++) {
        await wait(FIX);
        next({ left: order.slice(fixed) });
      }
      await wait(360);
      next(DONE);
    });
  };

  return (
    <div className={parts.center}>
      <div className={cn(parts.window, parts.screen, styles.gate)}>
        <div aria-hidden="true" className={styles.draft}>
          <Draft feature={feature} broken={failing} copy={copy.art} />
        </div>
        <div className={styles.checks}>
          <div className={styles.title}>
            <h3>{gate.title}</h3>
            <span role="status">
              {ran ? (
                <Pill
                  key={String(blocked)}
                  tone={blocked ? "bad" : undefined}
                  className={parts.pop}
                >
                  {blocked ? copy.blocked : gate.passed}
                </Pill>
              ) : null}
            </span>
          </div>
          <ul>
            {RULES.map((rule, index) => {
              const { name, broken: problem } = gate.rules[rule];
              const breaks = failing.includes(rule);
              const tone: Tone = !breaks
                ? "positive"
                : warns(rule)
                  ? "warning"
                  : "negative";
              const action = breaks ? gate.fix : gate.break;
              return (
                <li key={rule}>
                  <span data-tone={tone} className={styles.mark}>
                    {index < state.checked ? (
                      <Icon
                        key={tone}
                        name={MARKS[tone]}
                        className={parts.pop}
                      />
                    ) : null}
                  </span>
                  <span>
                    {name}
                    {breaks ? <small>{problem}</small> : null}
                  </span>
                  <button
                    type="button"
                    aria-label={gate.named
                      .replace("{action}", action)
                      .replace("{rule}", name)}
                    onClick={() => onToggle(rule)}
                    className={deck.button}
                  >
                    {action}
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            inert={!blocked && !fixing}
            data-busy={fixing || undefined}
            onClick={onFixAll}
            className={cn(deck.button, styles.fixAll)}
          >
            <Icon name="ai" />
            {fixing
              ? gate.fixing
              : failing.length > 1
                ? gate.fixAll
                : gate.fixOne}
          </button>
        </div>
      </div>
    </div>
  );
}
