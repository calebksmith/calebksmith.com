import {
  CylinderGeometry,
  Group,
  QuadraticBezierCurve3,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Object3D,
} from "three";

import { PADS } from "../places";
import {
  bar,
  box,
  cone,
  cylinder,
  group,
  part,
  person,
  playMark,
  repaintable,
  ring,
  sphere,
  worker,
  type Swatch,
  type Worker,
} from "./kit";
import { DELIVERIES } from "./line";
import { paint, SKIN } from "./palette";

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A video playing somewhere on the yard. It lights up as a feature arrives. */
export type Screen = { swatch: Swatch; at: Vector3 };

export type Yard = {
  /** The people who stretch along with the video. */
  crew: Worker[];
  /** The screens each delivery feeds. */
  screens: [Screen[], Screen[]];
};

const VIDEO = { color: paint.blue, glow: 0.35 };

/** The top of a pad, where everything on it stands. */
const PAD_TOP = 0.18;

/** The features yard: what the factory ships, in use. */
export function buildYard(map: Object3D): Yard {
  const yard = group(map, [0, 0, 0], { area: "features" });
  const [movement, sharing, tools] = PADS.map(({ x, z, width }, i) => {
    const tint = i === 2 ? paint.mist : paint.sky;
    box(yard, [width, 0.12, 7.4], tint, [x, 0.06, z]);
    return group(yard, [x, 0, z]);
  });
  for (const { pallet } of DELIVERIES) {
    const [x, z] = pallet;
    for (const slat of [-0.7, 0, 0.7]) {
      box(yard, [0.16, 0.08, 1.7], paint.woodDark, [x + slat, 0.18, z]);
    }
    box(yard, [1.75, 0.08, 1.7], paint.wood, [x, 0.26, z]);
  }

  const { crew, phone } = buildMovement(movement);
  const { tablet, desk } = buildSharing(sharing);
  buildScaffold(tools);
  return { crew, screens: [[phone], [tablet, desk]] };
}

const onMap = (parent: Object3D, x: number, y: number, z: number) =>
  v(parent.position.x + x, y, parent.position.z + z);

/** Daily movement: a crew follows the video, and a team wins the challenge. */
function buildMovement(pad: Group) {
  const at = { x: -2.9, z: -2.4 };
  box(pad, [1.8, 3.4, 0.35], paint.ink, [at.x, PAD_TOP, at.z]);
  const face = box(pad, [1.55, 3, 0.04], VIDEO, [at.x, 0.38, at.z + 0.19]);
  const phone = {
    swatch: repaintable(face),
    at: onMap(pad, at.x, 1.9, at.z + 0.3),
  };
  playMark(pad, 0.32, [at.x + 0.04, 2, at.z + 0.22]);

  const crew = (
    [
      [-3.7, 0.6],
      [-2.2, 0.35],
      [-0.7, 0.1],
      [-3, 2.3],
      [-1.4, 2.1],
    ] as const
  ).map(([x, z], i) =>
    worker(pad, [x, PAD_TOP, z], {
      look: i,
      vest: i % 2 ? paint.lime : paint.orange,
      arms: [2.5, 2.5],
      turn: Math.PI,
    }),
  );

  buildTrophy(pad, 2.8, -0.5);
  return { crew, phone };
}

function buildTrophy(pad: Group, x: number, z: number) {
  const gold = { color: paint.gold, glow: 0.35, glowColor: paint.goldGlow };
  box(pad, [2, 0.35, 2], paint.white, [x, PAD_TOP, z]);
  box(pad, [1.4, 0.4, 1.4], paint.blue, [x, 0.53, z]);
  const cup = group(pad, [x, 0.93, z]);
  for (const [top, bottom, height, y] of [
    [0.36, 0.44, 0.18, 0.09],
    [0.1, 0.2, 0.5, 0.43],
    [0.66, 0.24, 0.95, 1.15],
    [0.72, 0.72, 0.1, 1.66],
  ]) {
    part(cup, new CylinderGeometry(top, bottom, height, 16), gold, [0, y, 0]);
  }
  for (const side of [-1, 1]) {
    ring(cup, [0.3, 0.07], gold, [side * 0.66, 1.25, 0]);
  }
  for (const [i, [dx, dz, turn, left, right]] of [
    [-1.75, 0.5, 0.9, 2.6, 0.4],
    [-0.75, 1.75, 0.35, 2.7, 2.7],
    [0.75, 1.75, -0.35, 0.4, 2.6],
    [1.6, 0.3, -0.9, 2.7, 2.7],
    [-1.1, -1.5, 2.4, 2.5, 2.5],
  ].entries()) {
    worker(pad, [x + dx, PAD_TOP, z + dz], {
      look: i + 2,
      vest: i % 2 ? paint.orange : paint.lime,
      arms: [left, right],
      turn,
    });
  }
}

/**
 * Content sharing: one video, on a crew's tablet beside the truck and on a
 * safety leader's screen in the office.
 */
function buildSharing(pad: Group) {
  const poles = { x: [-5.3, -0.4, 4.9], z: -3.1 };
  buildPowerLines(pad, poles);
  buildTruck(pad, v(-3.1, 0, -0.7), v(-1.2, 3.55, poles.z + 1.15));

  // The ground crew, watching on a tablet
  const stand = { x: -2.3, z: 1.5 };
  box(pad, [0.12, 1, 0.12], paint.steel, [stand.x, PAD_TOP, stand.z]);
  box(pad, [0.7, 0.08, 0.5], paint.steel, [stand.x, PAD_TOP, stand.z]);
  const held = group(pad, [stand.x, 1.55, stand.z]);
  held.rotation.x = -0.25;
  box(held, [1.35, 0.95, 0.1], paint.ink, [0, -0.47, 0]);
  const face = box(held, [1.18, 0.78, 0.03], VIDEO, [0, -0.39, 0.055]);
  playMark(held, 0.17, [0.02, 0, 0.08]);
  const tablet = {
    swatch: repaintable(face),
    at: onMap(pad, stand.x, 1.55, stand.z + 0.1),
  };
  worker(pad, [stand.x - 1.35, PAD_TOP, stand.z + 0.9], {
    look: 3,
    vest: paint.lime,
    turn: 2.3,
  });
  worker(pad, [stand.x + 1.2, PAD_TOP, stand.z + 1], { look: 2, turn: -2.5 });
  for (const [x, z] of [
    [-5.3, 0.6],
    [-5.3, 2],
    [-0.9, 0.7],
  ]) {
    cone(pad, [0.2, 0.55], paint.orange, [x, 0.2, z]);
    box(pad, [0.42, 0.05, 0.42], paint.orange, [x, PAD_TOP, z]);
  }

  return { tablet, desk: buildOffice(pad, 3.6, 0.2) };
}

function buildPowerLines(pad: Group, poles: { x: number[]; z: number }) {
  for (const x of poles.x) {
    cylinder(pad, [0.13, 5], paint.woodDark, [x, PAD_TOP, poles.z], 8);
    for (const y of [4.6, 3.9]) {
      box(pad, [0.12, 0.12, 1.7], paint.woodDark, [x, y, poles.z]);
      for (const side of [-0.72, 0.72]) {
        const at = [x, y + 0.12, poles.z + side] as const;
        cylinder(pad, [0.07, 0.2], paint.ash, at, 8);
      }
    }
  }
  const transformer = [poles.x[0] + 0.34, 2.9, poles.z + 0.1] as const;
  cylinder(pad, [0.26, 0.75], paint.silver, transformer);
  for (let k = 1; k < poles.x.length; k++) {
    for (const y of [4.82, 4.12]) {
      for (const side of [-0.72, 0.72]) {
        const from = v(poles.x[k - 1], y, poles.z + side);
        const to = v(poles.x[k], y, poles.z + side);
        const sag = from.clone().lerp(to, 0.5);
        sag.y -= 0.7;
        const curve = new QuadraticBezierCurve3(from, sag, to);
        part(pad, new TubeGeometry(curve, 16, 0.028, 5), paint.coal);
      }
    }
  }
}

/** A bucket truck, cab to the left, with someone up at the middle pole. */
function buildTruck(pad: Group, at: Vector3, bucket: Vector3) {
  const truck = group(pad, [at.x, 0, at.z]);
  for (const x of [-1.25, 0.6, 1.4]) {
    for (const z of [-0.68, 0.68]) {
      for (const [radius, width, color] of [
        [0.36, 0.24, paint.ink],
        [0.16, 0.26, paint.ash],
      ] as const) {
        const wheel = cylinder(truck, [radius, width], color, [0, 0, 0], 14);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(x, 0.54, z);
      }
    }
  }
  box(truck, [4, 0.2, 1.3], paint.belt, [0, 0.6, 0]);
  // The cab: hood and doors, roof, windshield, side windows, lights, beacon
  box(truck, [1, 0.7, 1.4], paint.white, [-1.6, 0.75, 0]);
  box(truck, [0.85, 0.65, 1.3], paint.white, [-1.45, 1.45, 0]);
  box(truck, [0.04, 0.45, 1.1], paint.glass, [-1.89, 1.52, 0]);
  box(truck, [0.55, 0.42, 1.34], paint.glass, [-1.4, 1.54, 0]);
  for (const z of [-0.45, 0.45]) {
    box(truck, [0.06, 0.16, 0.24], paint.lamp, [-2.11, 0.95, z]);
  }
  box(truck, [0.24, 0.12, 0.6], paint.amber, [-1.45, 2.1, 0]);
  // The service body, with its tool doors
  box(truck, [2.7, 0.75, 1.4], paint.white, [0.45, 0.8, 0]);
  box(truck, [2.72, 0.14, 1.42], paint.orange, [0.45, 0.95, 0]);
  for (const x of [-0.35, 0.45, 1.25]) {
    box(truck, [0.62, 0.34, 0.03], paint.ash, [x, 1.14, 0.71]);
  }
  cylinder(truck, [0.3, 0.4], paint.steel, [0.9, 1.55, 0]);

  const base = v(at.x + 0.9, 1.9, at.z);
  const elbow = v(at.x - 0.1, 3.35, at.z - 0.5);
  bar(pad, base, elbow, 0.13, paint.orange);
  bar(pad, elbow, bucket, 0.1, paint.white);
  sphere(pad, 0.18, paint.steel, elbow.toArray());
  worker(pad, [bucket.x, bucket.y - 0.15, bucket.z], {
    look: 1,
    size: 0.95,
    arms: [0.6, 2.3],
    turn: Math.PI,
  });
  const basket = [bucket.x, bucket.y - 0.25, bucket.z] as const;
  box(pad, [0.66, 0.62, 0.66], paint.paper, basket);
}

/** A cubicle with an L-shaped desk, and a safety leader at it. */
function buildOffice(pad: Group, x: number, z: number): Screen {
  const office = group(pad, [x, 0, z]);
  const HEIGHT = 1.75;
  box(office, [4, 0.05, 3.7], paint.carpet, [0, PAD_TOP, 0]);
  for (const [w, d, dx, dz] of [
    [4, 0.12, 0, -1.8],
    [0.12, 3.7, 1.95, 0],
    [0.12, 1.3, -1.95, -1.2],
  ]) {
    box(office, [w, HEIGHT, d], paint.partition, [dx, PAD_TOP, dz]);
    const cap = [dx, PAD_TOP + HEIGHT, dz] as const;
    box(office, [w + 0.04, 0.08, d + 0.04], paint.paper, cap);
  }
  box(office, [3.6, 0.09, 0.95], paint.white, [0, 0.95, -1.25]);
  box(office, [0.9, 0.09, 1.9], paint.white, [1.43, 0.95, 0.1]);
  box(office, [0.08, 0.77, 0.85], paint.silver, [-1.7, PAD_TOP, -1.25]);
  box(office, [0.8, 0.77, 0.08], paint.silver, [1.43, PAD_TOP, 1]);

  box(office, [0.5, 0.05, 0.3], paint.steel, [-0.75, 1.04, -1.4]);
  box(office, [0.1, 0.35, 0.08], paint.steel, [-0.75, 1.06, -1.45]);
  box(office, [1.75, 1.05, 0.1], paint.ink, [-0.75, 1.32, -1.42]);
  const face = box(office, [1.6, 0.9, 0.03], VIDEO, [-0.75, 1.395, -1.355]);
  playMark(office, 0.2, [-0.73, 1.845, -1.33]);

  // Keyboard, mug, pinned notes, and paperwork
  box(office, [0.7, 0.04, 0.24], paint.ash, [-0.4, 1.04, -0.95]);
  cylinder(office, [0.09, 0.18], paint.blue, [0.75, 1.04, -1.1], 10);
  for (const [dx, y, color] of [
    [0.75, 1.5, paint.lamp],
    [1.1, 1.42, paint.note],
    [0.95, 1.12, paint.pinned],
  ] as const) {
    box(office, [0.26, 0.26, 0.02], color, [dx, y, -1.73]);
  }
  box(office, [0.45, 0.1, 0.6], paint.paper, [1.45, 1.04, 0.3]);
  box(office, [0.42, 0.06, 0.56], paint.note, [1.45, 1.14, 0.3]);

  seatLeader(office);
  return {
    swatch: repaintable(face),
    at: onMap(pad, x - 0.75, 1.85, z - 1.3),
  };
}

/** The safety leader, turned to the screen so the headset shows. */
function seatLeader(office: Group) {
  const seat = { x: 0.25, z: -0.05 };
  cylinder(office, [0.34, 0.06], paint.coal, [seat.x, 0.22, seat.z]);
  cylinder(office, [0.05, 0.34], paint.steel, [seat.x, 0.26, seat.z]);
  box(office, [0.62, 0.1, 0.6], paint.coal, [seat.x, 0.6, seat.z]);

  const who = person(office, [seat.x, 0.62, seat.z], {
    color: paint.denim,
    size: 1.05,
    skin: SKIN[2],
    hat: paint.hair,
  });
  who.rotation.y = -2.2;
  const band = new TorusGeometry(0.26, 0.045, 8, 20, Math.PI);
  part(who, band, paint.paper, [0, 1.18, 0]);
  for (const side of [-1, 1]) {
    const ear = cylinder(who, [0.12, 0.11], paint.paper, [0, 0, 0]);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(side * 0.25, 1.17, 0);
    const shoulder = v(side * 0.23, 0.78, 0.05);
    bar(who, shoulder, v(side * 0.2, 0.5, 0.48), 0.055, paint.denim);
  }
  bar(who, v(-0.26, 1.12, 0.02), v(-0.1, 1.03, 0.27), 0.02, paint.paper);
  sphere(who, 0.045, paint.paper, [-0.1, 1.03, 0.27], [8, 6]);

  const back = group(office, [seat.x, 0.7, seat.z]);
  back.rotation.y = who.rotation.y;
  box(back, [0.56, 0.5, 0.08], paint.coal, [0, 0.02, -0.3]);
}

/** Internal tools aren't built yet, so their pad is a construction site. */
function buildScaffold(pad: Group) {
  for (const x of [-1.6, 1.6]) {
    for (const z of [-1.4, 1]) {
      box(pad, [0.14, 3, 0.14], paint.silver, [x, PAD_TOP, z]);
    }
  }
  for (const y of [1.6, 3.1]) {
    for (const z of [-1.4, 1]) {
      box(pad, [3.34, 0.12, 0.12], paint.silver, [0, y, z]);
    }
    for (const x of [-1.6, 1.6]) {
      box(pad, [0.12, 0.12, 2.5], paint.silver, [x, y, -0.2]);
    }
  }
  box(pad, [3.2, 0.08, 2.4], paint.wood, [0, 1.68, -0.2]);
  box(pad, [1, 1, 1], paint.white, [-0.6, PAD_TOP, -0.4]);
  box(pad, [1.02, 0.18, 1.02], paint.blue, [-0.6, 0.6, -0.4]);
  for (const [x, z] of [
    [2.6, 2.2],
    [-2.6, 2.2],
    [0, 2.6],
  ]) {
    cone(pad, [0.22, 0.6], paint.orange, [x, PAD_TOP, z], 10);
  }
  person(pad, [2.4, PAD_TOP, -0.2], { color: paint.hat, size: 1.1 });
}
