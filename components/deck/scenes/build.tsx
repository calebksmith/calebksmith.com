"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";

/** What the design gate checks on every pull request, in the order it does. */
export const RULES = ["color", "type", "fit", "states", "components"] as const;
export type Rule = (typeof RULES)[number];

/** The gate points this one out and still lets the merge through. */
const WARNS: Rule = "components";
export const warns = (rule: Rule) => rule === WARNS;
export const blocks = (broken: Rule[]) => broken.some((rule) => !warns(rule));

export type Feature = "signIn" | "teams" | "streak";

type Plan = {
  /** The rules the agent's first try breaks. */
  broken: Rule[];
  /** The version the AI recommends, and the one that fits the job. */
  advice: number;
  right: number;
};
export const PLANS: Record<Feature, Plan> = {
  signIn: { broken: ["color", "states", "components"], advice: 1, right: 1 },
  // The AI is wrong about this one, so the last call has to be a person's.
  teams: { broken: ["color", "type", "fit"], advice: 0, right: 1 },
  streak: { broken: ["type", "states"], advice: 1, right: 1 },
};
export const FEATURES = Object.keys(PLANS) as Feature[];

type Progress = {
  /** What the agent is building. */
  feature: Feature;
  /** The rules it breaks right now. */
  broken: Rule[];
  /** Which of the two versions a phone shows, once someone has chosen. */
  showing: number | null;
  /** The version the visitor tried to ship. */
  sent: number | null;
  shipped: Feature[];
};

const begin = (feature: Feature) => ({
  feature,
  broken: PLANS[feature].broken,
  showing: null,
  sent: null,
});

type Build = Progress & {
  start: (feature: Feature) => void;
  /** Fixes a rule that's broken, or breaks one that isn't. */
  toggle: (rule: Rule) => void;
  fixAll: () => void;
  look: (version: number) => void;
  send: (version: number) => void;
  /** Takes back a version that didn't fit and turns to the other one. */
  retry: () => void;
};

const BuildContext = createContext<Build | null>(null);

export function useBuild() {
  const build = use(BuildContext);
  if (!build) throw new Error("This scene belongs inside <BuildProvider>.");
  return build;
}

/**
 * One feature on its way through the study: picked on one slide, checked on
 * the next, and reviewed on the one after. Whatever a visitor does to it
 * holds from slide to slide.
 */
export function BuildProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>({
    ...begin("signIn"),
    shipped: [],
  });

  const value = useMemo<Build>(() => {
    const change = (next: (now: Progress) => Partial<Progress>) =>
      setProgress((now) => ({ ...now, ...next(now) }));
    return {
      ...progress,
      start: (feature) => change(() => begin(feature)),
      toggle: (rule) =>
        change(({ broken }) => ({
          broken: broken.includes(rule)
            ? broken.filter((other) => other !== rule)
            : [...broken, rule],
          sent: null,
        })),
      fixAll: () => change(() => ({ broken: [], sent: null })),
      look: (showing) => change(() => ({ showing })),
      send: (sent) =>
        change(({ feature, shipped }) => ({
          sent,
          showing: sent,
          shipped:
            sent === PLANS[feature].right && !shipped.includes(feature)
              ? [...shipped, feature]
              : shipped,
        })),
      retry: () =>
        change(({ sent }) => ({ sent: null, showing: sent === 0 ? 1 : 0 })),
    };
  }, [progress]);

  return <BuildContext value={value}>{children}</BuildContext>;
}
