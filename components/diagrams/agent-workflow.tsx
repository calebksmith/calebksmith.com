import { cn } from "@/components/cksui";
import { getMessages } from "@/lib/i18n/server";

import { Diagram } from "./diagram";

/**
 * Where each of the three agentic workflow case studies sits.
 *
 * One change moves through three stages, each its own case study: writing
 * the code, opening the PR, getting it merged. The stage this page covers is
 * drawn in the accent and labelled, so the same drawing on all three pages
 * says "you are here". The arrow under them closes the cycle: a finding the
 * review missed becomes a rule the next change is written against.
 *
 * The boxes are stages, not links. Each page links its neighbours in its own
 * header, so nothing here pretends to be pressable.
 */

const STAGES = ["guardrails", "pr-workflow", "review-loop"] as const;
export type AgentWorkflowStage = (typeof STAGES)[number];

const W = 200;
const H = 92;
const XS = [24, 280, 536];
const Y = 66;
const LOOP_Y = Y + H + 40;
/** Text on the accent: the pair the contrast gate measures. */
const ink = "text-accent-foreground";

export async function AgentWorkflow({
  current,
}: {
  current: AgentWorkflowStage;
}) {
  const t = (await getMessages()).diagrams.agentWorkflow;

  return (
    <Diagram width={760} height={234} label={t.label}>
      <defs>
        <marker
          id="aw-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
        </marker>
      </defs>

      <text
        x="24"
        y="24"
        fontSize="11"
        letterSpacing="1.4"
        className="fill-current text-muted-foreground"
      >
        {t.title}
      </text>

      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        markerEnd="url(#aw-arrow)"
        className="text-muted-foreground"
      >
        <path d={`M${XS[0] + W} ${Y + H / 2} H ${XS[1]}`} />
        <path d={`M${XS[1] + W} ${Y + H / 2} H ${XS[2]}`} />
        {/* The cycle: from review back to the rules the code is written to. */}
        <path
          d={`M${XS[2] + W / 2} ${Y + H} V ${LOOP_Y} H ${XS[0] + W / 2} V ${Y + H}`}
        />
      </g>

      {STAGES.map((key, i) => {
        const stage = t.stages[key];
        const here = key === current;
        const x = XS[i];

        return (
          <g key={key}>
            <rect
              x={x}
              y={Y}
              width={W}
              height={H}
              rx="8"
              stroke="currentColor"
              strokeWidth={here ? 2 : 1.25}
              className={
                here ? "fill-accent text-primary" : "fill-none text-input"
              }
            />
            {/* "You are here", over the box rather than in it. */}
            {here ? (
              <text
                x={x}
                y={Y - 10}
                fontSize="11"
                className="fill-current text-foreground"
              >
                {t.current}
              </text>
            ) : null}
            <text
              x={x + 14}
              y={Y + 22}
              fontSize="11"
              letterSpacing="0.6"
              className={cn(
                "fill-current",
                here ? ink : "text-muted-foreground",
              )}
            >
              {stage.when}
            </text>
            <text
              x={x + 14}
              y={Y + 48}
              fontSize="13"
              fontWeight="600"
              className={cn("fill-current", here ? ink : "text-foreground")}
            >
              {stage.name}
            </text>
            <text
              x={x + 14}
              y={Y + 70}
              fontSize="11"
              className={cn(
                "fill-current",
                here ? ink : "text-muted-foreground",
              )}
            >
              {stage.note}
            </text>
          </g>
        );
      })}

      <text
        x={XS[0] + W / 2 + 10}
        y={LOOP_Y - 8}
        fontSize="11"
        className="fill-current text-muted-foreground"
      >
        {t.loop}
      </text>
    </Diagram>
  );
}
