import { getMessages } from "@/lib/i18n/server";

import { Diagram } from "./diagram";

/**
 * What the agentic PR workflow checks, and when.
 *
 * The case study's call is two levels of checking, so the drawing is two
 * lanes on one axis: every push gets the short lane, and a PR marked ready
 * gets the long one. Steps hang off each lane's line with a dashed rule, the
 * same mark the review loop uses for a step that informs. The hook is the one
 * thing here that refuses, so it alone carries the control rule (`input`,
 * held to 3:1), under both lanes.
 */

const LANE_X = 20;
const STEP_XS = [132, 288, 444, 600];
const LANES = [44, 168];
const LANE_HEIGHT = 92;
const HOOK_Y = 300;

export async function PrWorkflow() {
  const t = (await getMessages()).diagrams.prWorkflow;

  return (
    <Diagram width={760} height={330} label={t.label}>
      <defs>
        <marker
          id="pw-arrow"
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
        x="20"
        y="20"
        fontSize="11"
        letterSpacing="1.4"
        className="fill-current text-muted-foreground"
      >
        {t.title}
      </text>

      {t.lanes.map((lane, l) => {
        const top = LANES[l];
        const line = top + LANE_HEIGHT;

        return (
          <g key={lane.name}>
            <text
              x={LANE_X}
              y={top + 18}
              fontSize="13"
              className="fill-current text-foreground"
            >
              {lane.name}
            </text>
            <path
              d={`M${STEP_XS[0]} ${line} H 736`}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              markerEnd="url(#pw-arrow)"
              className="text-foreground"
            />
            {lane.steps.map((step, i) => {
              const x = STEP_XS[i];
              return (
                <g key={step.what}>
                  <path
                    d={`M${x} ${top} V ${line}`}
                    stroke="currentColor"
                    strokeDasharray="3 3"
                    className="text-muted-foreground"
                  />
                  <text
                    x={x + 14}
                    y={top + 18}
                    fontSize="12"
                    className="fill-current text-foreground"
                  >
                    {step.what}
                  </text>
                  {step.note.map((text, n) => (
                    <text
                      key={text}
                      x={x + 14}
                      y={top + 38 + n * 17}
                      fontSize="11"
                      className="fill-current text-muted-foreground"
                    >
                      {text}
                    </text>
                  ))}
                  <circle
                    cx={x}
                    cy={line}
                    r="4"
                    className="fill-current text-foreground"
                  />
                </g>
              );
            })}
          </g>
        );
      })}

      {/* The hook, under both lanes: the one check that refuses. */}
      <path
        d={`M${STEP_XS[0]} ${HOOK_Y - 16} V ${HOOK_Y + 8}`}
        stroke="currentColor"
        strokeWidth="2"
        className="text-input"
      />
      <text
        x={STEP_XS[0] + 14}
        y={HOOK_Y}
        fontSize="12"
        className="fill-current text-foreground"
      >
        {t.hook}
      </text>
    </Diagram>
  );
}
