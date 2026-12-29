import { ShapeGeometry, type Object3D } from "three";

import { PLATE, ROW } from "../places";
import { box, cylinder, group, joint, part } from "./kit";
import { LINEAR_MARK } from "./marks";
import { readOutline } from "./outline";
import { paint } from "./palette";

/** The lane beside the dock, and where on it the truck stops and waits. */
const LANE = -25.7;
const PARKED = ROW.back - 0.3;
const AWAY = -PLATE.depth / 2 - 3;
/** The truck comes back once the dock is down to this many. */
const REORDER_AT = 2;

/** Where a box leaves the truck. */
export const TAILGATE = { x: LANE + 0.6, y: 1.5, z: PARKED - 0.7 } as const;

/**
 * Linear's delivery truck. It brings the work in: it pulls up beside the dock,
 * its load hops off, and the line takes it from there. It arrives over the
 * back edge of the map, where the shader holds back whatever isn't on it yet.
 */
export function buildTruck(map: Object3D) {
  const lane = PLATE.depth / 2 - 7.4;
  box(map, [3.1, 0.07, lane], paint.asphalt, [LANE, 0, -7.4 - lane / 2]);

  const truck = joint(map, [LANE, 0.07, AWAY], { area: "pipeline" });
  box(truck, [1.6, 0.2, 4.3], paint.belt, [0, 0.42, 0]);
  box(truck, [1.8, 1.75, 2.9], paint.ink, [0, 0.62, -0.7]);
  box(truck, [1.84, 0.08, 2.94], paint.belt, [0, 2.37, -0.7]);
  box(truck, [1.6, 0.75, 1.25], paint.paper, [0, 0.55, 1.5]);
  box(truck, [1.5, 0.62, 0.95], paint.paper, [0, 1.3, 1.36]);
  box(truck, [1.3, 0.44, 0.04], paint.glass, [0, 1.38, 1.84]);
  box(truck, [1.54, 0.4, 0.55], paint.glass, [0, 1.4, 1.42]);
  for (const x of [-0.55, 0.55]) {
    box(truck, [0.24, 0.16, 0.05], paint.lamp, [x, 0.72, 2.12]);
  }
  for (const x of [-0.78, 0.78]) {
    for (const z of [-1.5, 1.35]) {
      for (const [radius, width, color] of [
        [0.36, 0.24, paint.ink],
        [0.16, 0.27, paint.ash],
      ] as const) {
        const wheel = cylinder(truck, [radius, width], color, [0, 0, 0], 14);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, 0.38, z);
      }
    }
  }
  const mark = new ShapeGeometry(LINEAR_MARK.map(readOutline));
  mark.translate(-12, 12, 0);
  mark.scale(0.05, 0.05, 0.05);
  for (const side of [-1, 1]) {
    const face = group(truck, [side * 0.915, 1.5, -0.7]);
    face.rotation.y = (side * Math.PI) / 2;
    part(face, mark, { color: paint.white, flat: true });
  }

  let state: "away" | "in" | "unloading" | "out" = "away";
  let clock = 0;
  const enter = (next: typeof state, from = 0) => {
    state = next;
    clock = from;
  };

  return {
    park() {
      truck.position.z = PARKED;
    },
    /** `unload` puts one box on the dock, and says whether there was room. */
    step(seconds: number, waiting: number, unload: () => boolean) {
      clock += seconds;
      if (state === "away") {
        if (waiting <= REORDER_AT) enter("in");
      } else if (state === "in") {
        const share = Math.min(1, clock / 1.7);
        truck.position.z = AWAY + (PARKED - AWAY) * (1 - (1 - share) ** 3);
        if (share === 1) enter("unloading");
      } else if (state === "unloading") {
        if (clock <= 0.32) return;
        clock = 0;
        if (!unload()) enter("out", -0.5);
      } else {
        const share = Math.min(1, Math.max(0, clock / 1.5));
        truck.position.z = PARKED + (AWAY - PARKED) * share * share;
        if (share === 1) enter("away");
      }
    },
  };
}
