import { getMessages } from "@/lib/i18n/server";

import { Diagram } from "./diagram";

/**
 * A pull request from ticket to merge, as boxes and arrows.
 *
 * Eight steps in two rows of four, read like the page: across, then down to
 * the start of the next row. The human review is the one step drawn in the
 * accent, because the whole loop exists to hand that person a PR that's
 * already checked. The review rules sit under the second row: the agent
 * review reads them, and a finding the person catches that the agent missed
 * goes back into them. Those two arrows are the loop.
 *
 * Boxes here are steps, not buttons: thin strokes, no fill but the one
 * highlighted step and the rules' muted ground, and nothing to press. Text
 * on the accent is accent-foreground, the pair the contrast gate measures.
 */

const W = 160;
const H = 72;
const XS = [24, 208, 392, 576];
const ROWS = [56, 188];
const HUMAN = 6;
const RULES = { x: 168, y: 316, width: 400, height: 56 };

export async function ReviewLoop() {
  const t = (await getMessages()).diagrams.reviewLoop;
  const mid = H / 2;
  const centre = (i: number) => XS[i % 4] + W / 2;

  return (
    <Diagram width={760} height={396} label={t.label}>
      <defs>
        <marker
          id="rl-arrow"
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
        markerEnd="url(#rl-arrow)"
        className="text-muted-foreground"
      >
        {ROWS.map((y) =>
          [0, 1, 2].map((i) => (
            <path
              key={`${y}-${i}`}
              d={`M${XS[i] + W} ${y + mid} H ${XS[i + 1]}`}
            />
          )),
        )}
        {/* The end of the first row down to the start of the second. */}
        <path
          d={`M${centre(3)} ${ROWS[0] + H} V ${ROWS[0] + H + 30} H ${centre(0)} V ${ROWS[1]}`}
        />
        {/* The person's missed finding, down into the rules. */}
        <path d={`M${centre(HUMAN)} ${ROWS[1] + H} V ${RULES.y}`} />
        {/* The rules, up into the agent review. */}
        <path
          d={`M${RULES.x} ${RULES.y + RULES.height / 2} H ${centre(4)} V ${ROWS[1] + H}`}
        />
      </g>

      {t.steps.map((step, i) => {
        const x = XS[i % 4];
        const y = ROWS[Math.floor(i / 4)];
        const human = i === HUMAN;

        return (
          <g key={step.name}>
            <rect
              x={x}
              y={y}
              width={W}
              height={H}
              rx="8"
              stroke="currentColor"
              strokeWidth={human ? 2 : 1.25}
              className={
                human ? "fill-accent text-primary" : "fill-none text-input"
              }
            />
            <text
              x={x + 12}
              y={y + 24}
              fontSize="13"
              fontWeight="600"
              className={
                human
                  ? "fill-current text-accent-foreground"
                  : "fill-current text-foreground"
              }
            >
              {`${i + 1} ${step.name}`}
            </text>
            {step.note.map((line, n) => (
              <text
                key={line}
                x={x + 12}
                y={y + 44 + n * 16}
                fontSize="11"
                className={
                  human
                    ? "fill-current text-accent-foreground"
                    : "fill-current text-muted-foreground"
                }
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}

      <rect
        x={RULES.x}
        y={RULES.y}
        width={RULES.width}
        height={RULES.height}
        rx="8"
        stroke="currentColor"
        strokeWidth="1.25"
        className="fill-muted text-input"
      />
      <text
        x={RULES.x + 16}
        y={RULES.y + 24}
        fontSize="13"
        fontWeight="600"
        className="fill-current text-foreground"
      >
        {t.rules}
      </text>
      <text
        x={RULES.x + 16}
        y={RULES.y + 42}
        fontSize="11"
        className="fill-current text-muted-foreground"
      >
        {t.rulesNote}
      </text>

      <text
        x={centre(HUMAN) + 8}
        y={ROWS[1] + H + 26}
        fontSize="11"
        className="fill-current text-muted-foreground"
      >
        {t.missed}
      </text>
      <text
        x={centre(4) + 8}
        y={ROWS[1] + H + 26}
        fontSize="11"
        className="fill-current text-muted-foreground"
      >
        {t.guides}
      </text>
    </Diagram>
  );
}
