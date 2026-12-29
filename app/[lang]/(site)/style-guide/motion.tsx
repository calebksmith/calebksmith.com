"use client";

import { Eyebrow } from "@/components/cksui";
import { usePrefersReducedMotion } from "@/components/cksui/lib/use-reduced-motion";
import { format } from "@/components/rich-text";
import type { Messages } from "@/lib/i18n/messages";

import { useLiveTokens } from "./use-live-tokens";

/** Names and uses are copy, keyed by step in `labels.durations`. */
const DURATIONS = ["instant", "fast", "base", "moderate", "slow"] as const;

/** The two curves. Names and uses are copy, keyed in `labels.curves`. */
const CURVES = [
  { key: "ease", token: "ease" },
  { key: "move", token: "ease-move" },
] as const;

const NAMES = [
  ...DURATIONS.map((step) => `duration-${step}`),
  ...CURVES.map((curve) => curve.token),
];

/**
 * `.16s` or `160ms` → `160ms`. The build minifies durations to seconds, which
 * is shorter to ship and harder to read; the tokens are written in ms.
 */
function toMs(value = "") {
  const match = /^([\d.]+)(m?s)$/.exec(value);
  if (!match) return value || "—";
  const ms = match[2] === "s" ? Number(match[1]) * 1000 : Number(match[1]);
  return `${Math.round(ms)}ms`;
}

/** `cubic-bezier(a, b, c, d)` → the four control values, or null. */
function parseEase(value: string) {
  const match = /cubic-bezier\(([^)]+)\)/.exec(value);
  if (!match) return null;
  const parts = match[1].split(",").map((n) => Number(n.trim()));
  return parts.length === 4 && parts.every(Number.isFinite) ? parts : null;
}

/**
 * The motion scale, read from the running page like the colors, and whether
 * this browser is asking for less of it.
 */
export function Motion({
  labels,
}: {
  labels: Messages["styleGuide"]["motionPanel"];
}) {
  const reduced = usePrefersReducedMotion();
  const tokens = useLiveTokens(NAMES);

  return (
    <div className="mt-6 space-y-6">
      <ul
        data-interface
        className="divide-y divide-border rounded-lg border border-border bg-card"
      >
        {DURATIONS.map((step) => (
          <li
            key={step}
            className="grid gap-1 p-5 sm:grid-cols-[6rem_5rem_1fr] sm:gap-4"
          >
            <p className="font-medium text-card-foreground">
              {labels.durations[step].name}
            </p>
            <p className="text-card-foreground tabular-nums">
              {toMs(tokens[`duration-${step}`])}
            </p>
            <p className="font-sans text-sm text-pretty text-muted-foreground">
              {labels.durations[step].use}
            </p>
          </li>
        ))}
      </ul>

      <ul className="grid gap-6 sm:grid-cols-2">
        {CURVES.map(({ key, token }) => {
          const ease = tokens[token] ?? "";
          const curve = parseEase(ease);
          return (
            <li
              key={key}
              className="grid grid-cols-[6rem_1fr] items-center gap-5 rounded-lg border border-border bg-card p-5"
            >
              <svg
                viewBox="-4 -4 128 128"
                className="w-full"
                role="img"
                aria-label={format(labels.easingLabel, { ease })}
              >
                {/* Linear, for comparison. */}
                <path
                  d="M 0 120 L 120 0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="3 5"
                  className="text-input"
                />
                {curve ? (
                  <path
                    d={`M 0 120 C ${curve[0] * 120} ${120 - curve[1] * 120} ${curve[2] * 120} ${120 - curve[3] * 120} 120 0`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="text-primary"
                  />
                ) : null}
              </svg>
              <div className="min-w-0">
                <p className="font-medium text-card-foreground">
                  {labels.curves[key].name}
                </p>
                <p className="mt-1 text-sm text-pretty text-muted-foreground">
                  {labels.curves[key].use}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="rounded-lg border border-border bg-card p-5">
        <Eyebrow asChild>
          <h3>{labels.reduced}</h3>
        </Eyebrow>
        <p className="mt-3 max-w-measure-wide text-pretty text-card-foreground">
          {reduced ? labels.reducedOn : labels.reducedOff}
        </p>
        <p className="mt-2 max-w-measure-wide text-sm text-pretty text-muted-foreground">
          {labels.reducedBody}
        </p>
      </div>
    </div>
  );
}
