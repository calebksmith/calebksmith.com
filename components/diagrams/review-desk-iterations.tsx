import { cn } from "@/components/cksui";
import { getMessages } from "@/lib/i18n/server";

import { Diagram } from "./diagram";

/**
 * Review Desk's three iterations, left to right, and where they led.
 *
 * Each box holds what was built above a hairline and what testers did with
 * it below, so the drawing reads as three small experiments rather than a
 * feature list. The one thing that survived every round, the list, runs down
 * from the first box into the answer, which is the one box in the accent.
 *
 * Boxes are iterations, not links: thin strokes and nothing to press. Text
 * on the accent is accent-foreground, the pair the contrast gate measures.
 */

const W = 224;
const H = 150;
const XS = [24, 268, 512];
const Y = 52;
const ANSWER = { x: 24, y: Y + H + 56, width: 712, height: 48 };
const ink = "text-accent-foreground";

export async function ReviewDeskIterations() {
  const t = (await getMessages()).diagrams.reviewDeskIterations;
  const centre = (i: number) => XS[i] + W / 2;

  return (
    <Diagram width={760} height={ANSWER.y + ANSWER.height + 16} label={t.label}>
      <defs>
        <marker
          id="rdi-arrow"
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
        markerEnd="url(#rdi-arrow)"
        className="text-muted-foreground"
      >
        <path d={`M${XS[0] + W} ${Y + H / 2} H ${XS[1]}`} />
        <path d={`M${XS[1] + W} ${Y + H / 2} H ${XS[2]}`} />
        {/* The list, kept from the first iteration into the answer. */}
        <path d={`M${centre(0)} ${Y + H} V ${ANSWER.y}`} />
        <path d={`M${centre(2)} ${Y + H} V ${ANSWER.y}`} />
      </g>

      <text
        x={centre(0) + 8}
        y={Y + H + 32}
        fontSize="11"
        className="fill-current text-muted-foreground"
      >
        {t.kept}
      </text>

      {t.iterations.map((step, i) => {
        const x = XS[i];
        return (
          <g key={step.name}>
            <rect
              x={x}
              y={Y}
              width={W}
              height={H}
              rx="8"
              stroke="currentColor"
              strokeWidth="1.25"
              className="fill-none text-input"
            />
            <text
              x={x + 14}
              y={Y + 22}
              fontSize="11"
              letterSpacing="0.6"
              className="fill-current text-muted-foreground"
            >
              {step.when}
            </text>
            <text
              x={x + 14}
              y={Y + 44}
              fontSize="13"
              fontWeight="600"
              className="fill-current text-foreground"
            >
              {`${i + 1} ${step.name}`}
            </text>
            {step.built.map((line, n) => (
              <text
                key={line}
                x={x + 14}
                y={Y + 66 + n * 16}
                fontSize="11"
                className="fill-current text-muted-foreground"
              >
                {line}
              </text>
            ))}
            <path
              d={`M${x + 14} ${Y + 98} H ${x + W - 14}`}
              stroke="currentColor"
              strokeWidth="1"
              className="text-border"
            />
            {step.result.map((line, n) => (
              <text
                key={line}
                x={x + 14}
                y={Y + 120 + n * 16}
                fontSize="12"
                className="fill-current text-foreground"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}

      <rect
        x={ANSWER.x}
        y={ANSWER.y}
        width={ANSWER.width}
        height={ANSWER.height}
        rx="8"
        stroke="currentColor"
        strokeWidth="2"
        className="fill-accent text-primary"
      />
      <text
        x={ANSWER.x + 16}
        y={ANSWER.y + 29}
        fontSize="13"
        fontWeight="600"
        className={cn("fill-current", ink)}
      >
        {t.answer}
      </text>
    </Diagram>
  );
}
