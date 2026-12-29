"use client";

import { useCallback } from "react";

import type { Messages } from "@/lib/i18n/messages";

import { useDeck, useMainAction } from "../deck-context";
import { useScene } from "../scene";
import { FEATURES, PLANS, useBuild, type Feature } from "./build";
import { VersionArt } from "./feature-art";
import styles from "./feature-brief.module.css";
import { Pill } from "./parts";

/** Long enough to see which card was picked before the slide turns. */
const TAKEN = 650;

/**
 * Three features to choose from. Picking one hands it to the agent, and its
 * first try is waiting at the design gate.
 */
export function FeatureBrief({ copy }: { copy: Messages["scenes"]["build"] }) {
  const { feature, shipped, start } = useBuild();
  const { go } = useDeck();
  const { state, cut, play, still } = useScene<{ taken: Feature | null }>({
    first: { taken: null },
    last: { taken: null },
  });

  const take = useCallback(
    (picked: Feature) => {
      start(picked);
      go("design-gate");
    },
    [start, go],
  );

  // The next one that hasn't shipped, starting with the one we're on.
  const next = useCallback(() => {
    const at = FEATURES.indexOf(feature);
    const order = [...FEATURES.slice(at), ...FEATURES.slice(0, at)];
    const picked = order.find((name) => !shipped.includes(name)) ?? order[1];
    if (still) return take(picked);
    play(async ({ wait, show }) => {
      show({ taken: picked });
      await wait(TAKEN);
      take(picked);
    });
  }, [feature, shipped, still, play, take]);
  useMainAction({ label: copy.pick, quiet: true, run: next });

  return (
    <ul className={styles.brief}>
      {FEATURES.map((name) => (
        <li
          key={name}
          data-taken={state.taken === name || undefined}
          className={styles.card}
        >
          <div aria-hidden="true" className={styles.picture}>
            <VersionArt
              feature={name}
              version={PLANS[name].right}
              copy={copy.art}
            />
          </div>
          <div className={styles.name}>
            <button
              type="button"
              onClick={() => {
                cut();
                take(name);
              }}
            >
              {copy.features[name].name}
            </button>
            {shipped.includes(name) ? (
              <Pill className={styles.shipped}>{copy.shipped}</Pill>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
