import { getMessages } from "@/lib/i18n/server";

import { Diagram } from "./diagram";

/**
 * Where Review Desk's list belongs: a concept, drawn as a wireframe.
 *
 * A new conversation in a coding agent opens on today's suggestions from
 * GitHub and Linear, sorted by what needs you, so the list lives where the
 * work already happens. It's labelled a concept in its title and its label,
 * and drawn in strokes rather than as a screenshot, so nobody reads it as
 * something that shipped.
 *
 * Nothing here is pressable. The suggestion rows are outlined like the
 * diagrams' other boxes; the one in the accent is the first thing to do.
 */

const W = 640;
const PANEL = { x: 24, y: 40, width: W - 48 };
const ROW = { x: PANEL.x + 20, width: PANEL.width - 40, height: 44, gap: 10 };
const ROWS_Y = PANEL.y + 84;

export async function AgentStartConcept() {
  const t = (await getMessages()).diagrams.agentStartConcept;
  const rowY = (i: number) => ROWS_Y + i * (ROW.height + ROW.gap);
  const inputY = rowY(t.suggestions.length) + 14;
  const panelHeight = inputY + 44 + 20 - PANEL.y;

  return (
    <Diagram width={W} height={PANEL.y + panelHeight + 24} label={t.label}>
      <text
        x="24"
        y="24"
        fontSize="11"
        letterSpacing="1.4"
        className="fill-current text-muted-foreground"
      >
        {t.title}
      </text>

      <rect
        x={PANEL.x}
        y={PANEL.y}
        width={PANEL.width}
        height={panelHeight}
        rx="12"
        stroke="currentColor"
        strokeWidth="1.25"
        className="fill-none text-input"
      />
      <text
        x={PANEL.x + 20}
        y={PANEL.y + 30}
        fontSize="13"
        fontWeight="600"
        className="fill-current text-foreground"
      >
        {t.heading}
      </text>
      <path
        d={`M${PANEL.x} ${PANEL.y + 46} H ${PANEL.x + PANEL.width}`}
        stroke="currentColor"
        strokeWidth="1"
        className="text-border"
      />
      <text
        x={PANEL.x + 20}
        y={PANEL.y + 70}
        fontSize="12"
        className="fill-current text-foreground"
      >
        {t.intro}
      </text>

      {t.suggestions.map((item, i) => {
        const y = rowY(i);
        const first = i === 0;
        return (
          <g key={item.action}>
            <rect
              x={ROW.x}
              y={y}
              width={ROW.width}
              height={ROW.height}
              rx="8"
              stroke="currentColor"
              strokeWidth={first ? 2 : 1.25}
              className={
                first ? "fill-accent text-primary" : "fill-none text-input"
              }
            />
            <text
              x={ROW.x + 14}
              y={y + 27}
              fontSize="12"
              className={
                first
                  ? "fill-current text-accent-foreground"
                  : "fill-current text-foreground"
              }
            >
              {item.action}
            </text>
            <text
              x={ROW.x + ROW.width - 14}
              y={y + 27}
              fontSize="11"
              textAnchor="end"
              className={
                first
                  ? "fill-current text-accent-foreground"
                  : "fill-current text-muted-foreground"
              }
            >
              {item.why}
            </text>
          </g>
        );
      })}

      <rect
        x={ROW.x}
        y={inputY}
        width={ROW.width}
        height={44}
        rx="8"
        stroke="currentColor"
        strokeWidth="1.25"
        className="fill-muted text-input"
      />
      <text
        x={ROW.x + 14}
        y={inputY + 27}
        fontSize="12"
        className="fill-current text-muted-foreground"
      >
        {t.input}
      </text>
    </Diagram>
  );
}
