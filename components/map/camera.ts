import {
  LABELS,
  POWER,
  ROW,
  STATIONS,
  isStation,
  type OpenArea,
  type Pick,
  type Point,
} from "./places";

/**
 * The map's camera, as arithmetic.
 *
 * It looks straight at the plate from above and to one side, with no
 * perspective, so a spot on the map lands on the screen through a turn, a scale
 * and an offset. Keeping that here rather than in three.js means one set of
 * numbers places the labels, the still picture, and the 3D scene, and all three
 * line up to the pixel, including before the 3D code has loaded.
 */

/** The angle the map opens at, and always comes back to. */
export const HOME_TURN = -0.52;
const TILT = 0.62;
const HOME = { x: -1.2, y: 0, z: 0 };
const HOME_ZOOM = 0.92;

export type View = {
  target: Point;
  zoom: number;
  /** The camera's angle around the plate, in radians. */
  turn: number;
  /** How far the picture sits off centre, in pixels, clear of the text. */
  shift: { x: number; y: number };
};

export type Viewport = { width: number; height: number };

/** The layout changes to its phone form at and below this width. */
export const PHONE = 860;
/** A window shorter than this has no room for the text above the picture. */
const SHORT = 620;

export const isPhone = ({ width }: Viewport) => width <= PHONE;

/** The panel's gap from the bottom: on a phone, the area buttons sit under it. */
export const sheetGap = (viewport: Viewport) => (isPhone(viewport) ? 76 : 24);

/**
 * How many map units fit in the window's height at a zoom of 1. On a tall
 * window, step back until the whole plate fits across.
 */
export function unitsHigh({ width, height }: Viewport) {
  const ratio = width / height;
  return ratio > 1.2 ? 48 : Math.max(68, 58 / ratio);
}

/** Pixels per map unit. */
export function scaleOf(view: { zoom: number }, viewport: Viewport) {
  return (viewport.height * view.zoom) / unitsHigh(viewport);
}

const AREA_VIEW: Record<OpenArea, { target: Point; zoom: number }> = {
  pipeline: { target: { x: -12, y: 1, z: -5.6 }, zoom: 1.6 },
  features: { target: { x: 0, y: 1, z: 9 }, zoom: 1.6 },
};

const SOURCE_VIEW = {
  vimui: {
    target: { x: POWER.vimui.x + 0.4, y: 1.6, z: POWER.vimui.z },
    zoom: 3.6,
  },
  guardrails: {
    target: { x: LABELS.sources.guardrails.x - 3, y: 0.6, z: ROW.middle + 1.2 },
    zoom: 2.9,
  },
  agents: {
    target: { x: POWER.agents.x + 0.4, y: 1, z: POWER.agents.z },
    zoom: 3.6,
  },
};

/** Where the camera settles: the whole plate, an area, or what's picked in it. */
export function restingView(
  { area, pick }: { area: OpenArea | null; pick: Pick | null },
  viewport: Viewport,
  /** The open panel's height in pixels, which the picture stays above. */
  panel = 0,
): Omit<View, "turn"> {
  const { width, height } = viewport;
  const phone = isPhone(viewport);

  if (!area) {
    const short = height < SHORT;
    // Right of the text on a wide window, below it on a phone.
    return {
      target: HOME,
      zoom: HOME_ZOOM,
      shift: phone
        ? { x: 0, y: height * 0.155 }
        : {
            x: width * (short ? 0.15 : 0.06),
            y: height * (short ? 0.03 : width < 1100 ? 0.125 : 0.085),
          },
    };
  }

  const shift = { x: 0, y: panel ? -(panel + sheetGap(viewport)) / 2 : 0 };
  if (area === "pipeline" && pick) {
    if (!isStation(pick)) return { ...SOURCE_VIEW[pick], shift };
    const { x, z } = STATIONS[pick];
    return { target: { x, y: 1, z: z + 0.8 }, zoom: 3.4, shift };
  }
  const { target, zoom } = AREA_VIEW[area];
  // Step back in a short window, so every label on the line clears the panel.
  const back = area === "pipeline" && height < 760 && !phone ? 0.92 : 1;
  return { target, zoom: zoom * back, shift };
}

/** The camera's own axes for a turn: right, up, and the way it looks from. */
export function axes(turn: number) {
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  const sinT = Math.sin(TILT);
  const cosT = Math.cos(TILT);
  return {
    right: { x: cos, y: 0, z: -sin },
    up: { x: -sinT * sin, y: cosT, z: -sinT * cos },
    from: { x: cosT * sin, y: sinT, z: cosT * cos },
  };
}

const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y + a.z * b.z;

/** A spot on the map, in window pixels. */
export function project(point: Point, view: View, viewport: Viewport) {
  const { right, up } = axes(view.turn);
  const scale = scaleOf(view, viewport);
  const from = {
    x: point.x - view.target.x,
    y: point.y - view.target.y,
    z: point.z - view.target.z,
  };
  return {
    x: viewport.width / 2 + view.shift.x + dot(from, right) * scale,
    y: viewport.height / 2 + view.shift.y - dot(from, up) * scale,
  };
}

/** The line of sight through a pixel: a point on it, and the way it runs. */
export function sightLine(
  pixel: { x: number; y: number },
  view: View,
  viewport: Viewport,
) {
  const { right, up, from } = axes(view.turn);
  const scale = scaleOf(view, viewport);
  const across = (pixel.x - viewport.width / 2 - view.shift.x) / scale;
  const above = (viewport.height / 2 + view.shift.y - pixel.y) / scale;
  const far = 120;
  const along = (axis: "x" | "y" | "z") =>
    view.target[axis] +
    right[axis] * across +
    up[axis] * above +
    from[axis] * far;
  return {
    origin: { x: along("x"), y: along("y"), z: along("z") },
    direction: { x: -from.x, y: -from.y, z: -from.z },
  };
}

/** The spot on the ground under a pixel. */
export function groundAt(
  pixel: { x: number; y: number },
  view: View,
  viewport: Viewport,
) {
  const { origin, direction } = sightLine(pixel, view, viewport);
  const t = -origin.y / direction.y;
  return { x: origin.x + direction.x * t, z: origin.z + direction.z * t };
}
