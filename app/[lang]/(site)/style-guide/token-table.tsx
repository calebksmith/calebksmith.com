"use client";

import { Eyebrow } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { useLiveTokens } from "./use-live-tokens";

/** Labels and notes are copy, keyed by token in `labels`. */
const PAIRS = [
  { surface: "background", foreground: "foreground" },
  { surface: "card", foreground: "card-foreground" },
  { surface: "muted", foreground: "muted-foreground" },
  { surface: "primary", foreground: "primary-foreground" },
  { surface: "accent", foreground: "accent-foreground" },
];

const SINGLES = ["border", "input", "ring"];

const NAMES = [
  ...PAIRS.flatMap((pair) => [pair.surface, pair.foreground]),
  ...SINGLES,
];

/** The color tokens, each with the value it has in the live theme. */
export function TokenTable({
  labels,
}: {
  labels: Messages["styleGuide"]["tokenTable"];
}) {
  const values = useLiveTokens(NAMES);

  return (
    <div className="mt-8 space-y-8">
      <div>
        <Eyebrow asChild>
          <h3>{labels.pairs}</h3>
        </Eyebrow>
        <ul data-interface className="mt-3 grid gap-3 sm:grid-cols-2">
          {PAIRS.map((pair) => (
            <li
              key={pair.surface}
              className="overflow-hidden rounded-lg border border-border"
            >
              <div
                className="flex items-center justify-between px-4 py-5"
                style={{
                  background: values[pair.surface],
                  color: values[pair.foreground],
                }}
              >
                <span className="font-display text-base font-semibold">
                  {labels.labels[pair.surface]}
                </span>
                <span className="text-xs">Aa</span>
              </div>
              <dl className="grid grid-cols-2 divide-x divide-border border-t border-border bg-card text-xs">
                {[pair.surface, pair.foreground].map((token) => (
                  <div key={token} className="p-3">
                    <dt className="text-muted-foreground">--ck-{token}</dt>
                    <dd className="mt-1 text-card-foreground tabular-nums">
                      {values[token] || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <Eyebrow asChild>
          <h3>{labels.structure}</h3>
        </Eyebrow>
        <ul data-interface className="mt-3 grid gap-3 sm:grid-cols-3">
          {SINGLES.map((token) => (
            <li
              key={token}
              className="rounded-lg border border-border bg-card p-4 text-xs text-muted-foreground"
            >
              <div
                className="h-8 rounded-sm border"
                style={{ borderColor: values[token] }}
              />
              <p className="mt-3 text-sm text-card-foreground">
                {labels.labels[token]}
              </p>
              <p>--ck-{token}</p>
              <p className="mt-1 tabular-nums">{values[token] || "—"}</p>
              <p className="mt-2">{labels.notes[token]}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
