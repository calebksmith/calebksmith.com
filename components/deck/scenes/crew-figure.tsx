import { cn } from "@/components/cksui";

import styles from "./crew-meeting.module.css";

/**
 * Five people, so no two match: height, hair, skin and shirt. These are
 * drawing colors, like the ones on the homepage map. Nothing is written on
 * them, and they stay the same in every theme.
 */
export const CREW = [
  { shirt: "#8daae6", skin: "#8a5a3c", height: 0.98, late: 0 },
  { shirt: "#3d63c4", skin: "#e3b48f", height: 0.91, late: 90, tail: true },
  { shirt: "#5b82dc", skin: "#c58a5f", height: 1, late: 30 },
  { shirt: "#aec4f1", skin: "#f0c9a8", height: 0.94, late: 130 },
  { shirt: "#2f55bd", skin: "#6b4430", height: 0.88, late: 60, tail: true },
];

/** What everyone on the crew wears. */
export const GEAR = {
  "--pants": "#2a3b66",
  "--gear": "#f2c14e",
  "--ridge": "#f9dc92",
  "--brim": "#d99f2b",
  "--stripe": "#fff8e2",
  "--boot": "#6b4a35",
  "--locks": "#3a2a22",
};

type Limb = {
  /** Which joint this is, for the poses in the stylesheet. */
  joint: "leftArm" | "rightArm" | "leftLeg" | "rightLeg";
  x: number;
  y: number;
  /** The upper half's length, then the lower half's. */
  upper: number;
  lower: number;
  width: number;
  children: React.ReactNode;
};

/** An arm or a leg: two halves that each turn around their own joint. */
function Limb({ joint, x, y, upper, lower, width, children }: Limb) {
  const bend = y + upper;
  return (
    <g
      className={cn(styles.joint, styles[joint])}
      style={{ transformOrigin: `${x}px ${y}px` }}
    >
      <path d={`M${x} ${y}v${upper}`} strokeWidth={width} />
      <g
        className={cn(styles.joint, styles[`${joint}Bend`])}
        style={{ transformOrigin: `${x}px ${bend}px` }}
      >
        <path d={`M${x} ${bend}v${lower}`} strokeWidth={width} />
        {children}
      </g>
    </g>
  );
}

/** One of the crew, drawn as jointed limbs so a stylesheet can pose them. */
export function CrewFigure({ tail }: { tail?: boolean }) {
  const arm = (joint: "leftArm" | "rightArm", x: number) => (
    <Limb joint={joint} x={x} y={103} upper={30} lower={28} width={14}>
      <circle className={styles.skin} cx={x} cy={164} r="7.5" />
    </Limb>
  );
  const leg = (joint: "leftLeg" | "rightLeg", x: number, toe: number) => (
    <Limb joint={joint} x={x} y={166} upper={44} lower={42} width={18}>
      <path className={styles.shoe} d={`M${x} 254h${toe}`} />
    </Limb>
  );

  return (
    <svg viewBox="0 0 160 270">
      <ellipse className={styles.shadow} cx="80" cy="264" rx="44" ry="4.5" />
      <g className={styles.body}>
        {leg("leftLeg", 71, -7)}
        {leg("rightLeg", 89, 7)}
        <g
          className={cn(styles.joint, styles.torso)}
          style={{ transformOrigin: "80px 166px" }}
        >
          <path
            className={styles.vest}
            d="M68 95h24q13 0 12 12l-3 57q-1 8-9 8H68q-8 0-9-8l-3-57q-1-12 12-12z"
          />
          <path className={styles.collar} d="M70 94l10 24 10-24z" />
          <path className={styles.stripes} d="M80 118v53M59 143h42" />
          <g
            className={cn(styles.joint, styles.head)}
            style={{ transformOrigin: "80px 92px" }}
          >
            {tail ? (
              <>
                <path
                  className={styles.hair}
                  d="M61 64h38v16q0 5-4 5H65q-4 0-4-5z"
                />
                <path className={styles.tail} d="M98 74q13 4 9 26" />
              </>
            ) : null}
            <circle className={styles.skin} cx="80" cy="73" r="16" />
            <path className={styles.hat} d="M61 64q0-27 19-27t19 27z" />
            <path className={styles.ridge} d="M80 38v22" />
            <path className={styles.brim} d="M58 65q22-7 44 0" />
          </g>
          {arm("leftArm", 62)}
          {arm("rightArm", 98)}
        </g>
      </g>
    </svg>
  );
}
