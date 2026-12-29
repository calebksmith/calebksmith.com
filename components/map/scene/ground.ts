import { ExtrudeGeometry, type Object3D } from "three";

import { BACKLOG, PLATE, ROW } from "../places";
import { box, group, joint, part } from "./kit";
import { DELIVERIES, DOOR, ROUTE, type Spot } from "./line";
import { VIMOCITY_DROP, VIMOCITY_LETTERS } from "./marks";
import { readOutline } from "./outline";
import { paint } from "./palette";

/** The factory's walls, on the plate. */
const FACTORY = { left: -19, right: 1, back: -13, front: 2 } as const;
const WIDTH = FACTORY.right - FACTORY.left;
const DEPTH = FACTORY.front - FACTORY.back;
const MIDDLE = {
  x: (FACTORY.left + FACTORY.right) / 2,
  z: (FACTORY.back + FACTORY.front) / 2,
};
/** Half the width of a doorway. */
const GAP = 1.4;

/** The plate everything stands on, and the slabs under each area. */
export function buildPlate(map: Object3D) {
  const { width, depth, x } = PLATE;
  box(map, [width, 0.5, depth], paint.grass, [x, -0.5, 0]);
  box(map, [width, 1.6, depth], paint.soil, [x, -2.1, 0]);
  box(map, [width - 0.01, 0.35, depth - 0.01], paint.bedrock, [x, -2.45, 0]);
  box(map, [23, 0.06, 16], paint.concrete, [-10, 0, -6]);
  box(map, [35.5, 0.06, 9.5], paint.concrete, [-0.5, 0, 9.5]);
  box(map, [1.6, 0.07, 4.6], paint.curb, [DOOR, 0, 2.6]);
}

/**
 * The factory. The roof is off, so the line shows from the first view. The two
 * far walls stand at full height, with windows; the two near ones stop at the
 * knee.
 */
export function buildFactory(map: Object3D) {
  const factory = group(map, [0, 0, 0], { area: "pipeline" });
  box(factory, [WIDTH, 0.08, DEPTH], paint.floor, [MIDDLE.x, 0.06, MIDDLE.z]);

  const wall = (from: Spot, to: Spot, height: number) => {
    const w = to[0] - from[0];
    const d = to[1] - from[1];
    const x = (from[0] + to[0]) / 2;
    const z = (from[1] + to[1]) / 2;
    const size = w ? ([w, height, 0.3] as const) : ([0.3, height, d] as const);
    const cap = w
      ? ([w + 0.1, 0.14, 0.4] as const)
      : ([0.4, 0.14, d + 0.1] as const);
    box(factory, size, paint.paper, [x, 0, z]);
    box(factory, cap, paint.coal, [x, height, z]);
  };
  const { left, right, back, front } = FACTORY;
  const TALL = 2.7;
  const LOW = 0.6;
  wall([left, back], [right, back], TALL);
  wall([right, back], [right, front], TALL);
  // The near walls, each split around a door: shipping in front, receiving on
  // the left.
  wall([left, front], [DOOR - GAP, front], LOW);
  wall([DOOR + GAP, front], [right, front], LOW);
  wall([left, back], [left, ROW.back - GAP], LOW);
  wall([left, ROW.back + GAP], [left, front], LOW);

  buildWindows(factory);
  buildSign(factory);
  buildLine(factory, map);
  return factory;
}

function buildWindows(factory: Object3D) {
  const glass = { color: paint.window, glow: 0.25 };
  const back = 17;
  const side = 11.5;
  box(factory, [back, 1.05, 0.34], glass, [MIDDLE.x, 1.15, FACTORY.back]);
  for (let k = 0; k <= 10; k++) {
    const x = MIDDLE.x - back / 2 + (k * back) / 10;
    box(factory, [0.09, 1.05, 0.38], paint.coal, [x, 1.15, FACTORY.back]);
  }
  box(factory, [0.34, 1.05, side], glass, [FACTORY.right, 1.15, MIDDLE.z]);
  for (let k = 0; k <= 7; k++) {
    const z = MIDDLE.z - side / 2 + (k * side) / 7;
    box(factory, [0.38, 1.05, 0.09], paint.coal, [FACTORY.right, 1.15, z]);
  }
}

/** Vimocity's logo on the front wall, low enough to see the line over it. */
function buildSign(factory: Object3D) {
  const width = 6.3;
  const height = 1.65;
  const x = DOOR + 1.5 + width / 2;
  const z = FACTORY.front + 0.35;
  box(factory, [width, height, 0.9], paint.coal, [x, 0, z - 0.45]);

  const scale = 5.3 / 107;
  const sign = group(factory, [x - 2.65, height / 2 + 12 * scale, z]);
  sign.scale.setScalar(scale);
  for (const outline of [...VIMOCITY_LETTERS, VIMOCITY_DROP]) {
    const geometry = new ExtrudeGeometry(readOutline(outline), {
      depth: 1.2,
      bevelEnabled: false,
      curveSegments: 8,
    });
    part(sign, geometry, { color: paint.white, flat: true });
  }
}

/** The belts, the floor they cross, and the docks at either end. */
function buildLine(factory: Object3D, map: Object3D) {
  const belt = (parent: Object3D, a: Spot, b: Spot) => {
    const alongX = a[0] !== b[0];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.9;
    box(
      parent,
      alongX ? [length, 0.22, 0.9] : [0.9, 0.22, length],
      paint.belt,
      [(a[0] + b[0]) / 2, 0.08, (a[1] + b[1]) / 2],
    );
  };
  for (let i = 1; i < ROUTE.length; i++) belt(factory, ROUTE[i - 1], ROUTE[i]);
  for (const { path } of DELIVERIES) {
    [ROUTE[ROUTE.length - 1], ...path].forEach((spot, i, all) => {
      if (i) belt(map, all[i - 1], spot);
    });
  }

  // The run to internal tools isn't finished: a bare frame, no belt.
  for (let x = 2.4; x < 12.4; x += 0.95) {
    box(map, [0.14, 0.12, 0.9], paint.silver, [x, 0.06, 4.6]);
  }
  for (const z of [4.2, 5]) {
    box(map, [9.9, 0.1, 0.08], paint.silver, [7, 0.1, z]);
  }

  // One backlog in the middle of the floor: what the sorter or the user tests
  // turn away waits here.
  const backlog = group(factory, [BACKLOG.x, 0, BACKLOG.z]);
  box(backlog, [2.9, 0.1, 1.5], paint.ash, [0, 0.02, 0]);
  box(backlog, [2.6, 0.16, 1.1], paint.wood, [0, 0.12, 0]);

  // The receiving dock, outside the left wall.
  box(map, [4.2, 0.2, 4], paint.curb, [-21.4, 0, ROW.back]);
}

/**
 * Rails on both sides of the belt while a change is code, from Code through
 * Developer review: the guardrails. They rise out of the floor with AI.
 */
export function buildRails(factory: Object3D) {
  const rails = joint(factory, [0, 0.1, ROW.middle], { source: "guardrails" });
  const from = -16.1;
  const length = 14.6;
  // Each post takes its color from its place along the rail, so the moving
  // gradient reads as one piece.
  const rail = (
    size: readonly [number, number, number],
    at: readonly [number, number, number],
  ) => {
    const mesh = box(rails, size, paint.vimui, at, { layer: "rails" });
    mesh.geometry = mesh.geometry.clone();
    const { position, uv } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      uv.setX(i, (at[0] + position.getX(i) * size[0] - from) / length);
    }
  };
  for (const z of [-0.6, 0.6]) {
    rail([length, 0.2, 0.12], [from + length / 2, 0.62, z]);
    rail([length, 0.14, 0.1], [from + length / 2, 0.3, z]);
    for (let k = 0; k <= 10; k++) {
      rail([0.16, 0.78, 0.16], [from + (length * k) / 10, 0, z]);
    }
  }
  return rails;
}
