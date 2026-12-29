"use client";

import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/cksui";
import { format } from "@/components/rich-text";
import { CONTRAST_PAIRS, contrastRatio, grade } from "@/lib/contrast";
import type { Messages } from "@/lib/i18n/messages";

import { useLiveTokens } from "./use-live-tokens";

const NAMES = [
  ...new Set(CONTRAST_PAIRS.flatMap((pair) => [pair.surface, pair.foreground])),
];

/**
 * Measures the live theme and reports it, failures as readily as passes.
 *
 * It reads the running page, so it cannot claim that a theme passes while the
 * stylesheet says otherwise.
 */
export function ContrastTable({
  labels,
}: {
  labels: Messages["styleGuide"]["contrastTable"];
}) {
  const values = useLiveTokens(NAMES);

  if (Object.keys(values).length === 0) {
    return (
      <p className="mt-6 text-sm text-muted-foreground">{labels.measuring}</p>
    );
  }

  return (
    <div className="mt-6">
      <Table>
        <caption className="sr-only">{labels.caption}</caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">{labels.pair}</TableHead>
            <TableHead scope="col" className="text-right tabular-nums">
              {labels.ratio}
            </TableHead>
            <TableHead scope="col">AA</TableHead>
            <TableHead scope="col">AAA</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {CONTRAST_PAIRS.map((pair) => {
            const surface = values[pair.surface];
            const foreground = values[pair.foreground];
            const nonText = "nonText" in pair;
            const ratio = contrastRatio(surface, foreground);
            const result = ratio ? grade(ratio, nonText) : null;
            return (
              <TableRow key={pair.label}>
                <TableHead
                  scope="row"
                  className="py-3 align-middle text-sm normal-case tracking-normal whitespace-normal text-foreground"
                >
                  <span className="flex items-center gap-2.5">
                    {/* Each pair does the job it exists for: letters for a
                        text pair, an edge for a boundary held to 3:1. */}
                    <span
                      aria-hidden="true"
                      className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm border border-border text-label-sm"
                      style={{ background: surface }}
                    >
                      {nonText ? (
                        <span
                          className="size-3 rounded-sm border-2"
                          style={{ borderColor: foreground }}
                        />
                      ) : (
                        <span style={{ color: foreground }}>Aa</span>
                      )}
                    </span>
                    <span>
                      {/* lib/contrast.ts's label is the CLI's, in English;
                          the page shows the reader's, keyed by the pair. */}
                      {labels.pairs[`${pair.surface}/${pair.foreground}`] ??
                        pair.label}
                      <span className="block text-xs text-muted-foreground">
                        {pair.surface} / {pair.foreground}
                      </span>
                    </span>
                  </span>
                </TableHead>
                <TableCell className="text-right tabular-nums">
                  {ratio ? `${ratio.toFixed(2)}:1` : "—"}
                </TableCell>
                <TableCell>
                  {result ? (
                    <Badge variant={result.aa ? "soft" : "solid"}>
                      {result.aa
                        ? labels.pass
                        : format(labels.fail, {
                            floor: String(result.aaFloor),
                          })}
                    </Badge>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  {result ? (
                    <Badge variant={result.aaa ? "soft" : "outline"}>
                      {result.aaa ? labels.pass : "—"}
                    </Badge>
                  ) : (
                    "—"
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
