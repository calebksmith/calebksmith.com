import {
  Bone,
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from "three";

import type { Area, SourceId, StationId } from "../places";
import { HATS, paint, SKIN } from "./palette";

/**
 * The parts the map is made of.
 *
 * Each function hangs a shape off a parent and paints it. Nothing here is ever
 * drawn as it stands: `bake.ts` folds every shape into a few large ones, which
 * is what keeps a scene of a thousand parts down to about twenty drawing steps.
 *
 * Sizes are in map units. `at` is where the middle of a shape's base goes,
 * because most things stand on something.
 */

/** Which of the baked shapes a part joins; each is one material. */
export type Layer = "solid" | "flow" | "rails" | "pool" | "clear";

export type Paint =
  | string
  | {
      color: string;
      /** Light it gives off, and how much. Its own color unless named. */
      glow?: number;
      glowColor?: string;
      /** Drawn as a flat color that no light changes. */
      flat?: boolean;
      /** Only read in the `clear` layer. */
      opacity?: number;
    };

/** What a click on this part, or anything inside it, means. */
export type Target = { area?: Area; station?: StationId; source?: SourceId };

/** Vertices that can be repainted after the bake. Filled in by `bake`. */
export type Swatch = { start: number; count: number };

export type PartData = {
  paint: Paint;
  layer: Layer;
  swatch?: Swatch;
  /** One color per vertex, for the few parts with a gradient. */
  gradient?: Float32Array;
};

export type Part = Mesh<BufferGeometry> & { userData: PartData };

type At = readonly [x: number, y: number, z: number];

/** Parts are never drawn directly, so they all share a stand-in. */
const standIn = new MeshBasicMaterial();

/** Shapes used at many sizes are made once, at size 1, and scaled. */
const shapes = new Map<string, BufferGeometry>();
function shape(key: string, make: () => BufferGeometry) {
  let found = shapes.get(key);
  if (!found) shapes.set(key, (found = make()));
  return found;
}

/** Hangs any shape off a parent. `at` is its own origin here, not its base. */
export function part(
  parent: Object3D,
  geometry: BufferGeometry,
  color: Paint,
  at: At = [0, 0, 0],
  { layer = "solid" }: Partial<PartData> = {},
): Part {
  const mesh = new Mesh(geometry, standIn) as unknown as Part;
  mesh.userData = { paint: color, layer };
  mesh.position.set(...at);
  parent.add(mesh);
  return mesh;
}

export function box(
  parent: Object3D,
  [w, h, d]: readonly [w: number, h: number, d: number],
  color: Paint,
  [x, y, z]: At,
  options?: Partial<PartData>,
) {
  const geometry = shape("box", () => new BoxGeometry(1, 1, 1));
  const mesh = part(parent, geometry, color, [x, y + h / 2, z], options);
  mesh.scale.set(w, h, d);
  return mesh;
}

export function cylinder(
  parent: Object3D,
  [radius, height]: readonly [radius: number, height: number],
  color: Paint,
  [x, y, z]: At,
  sides = 12,
) {
  const geometry = shape(
    `cylinder ${sides}`,
    () => new CylinderGeometry(1, 1, 1, sides),
  );
  const mesh = part(parent, geometry, color, [x, y + height / 2, z]);
  mesh.scale.set(radius, height, radius);
  return mesh;
}

export function cone(
  parent: Object3D,
  [radius, height]: readonly [radius: number, height: number],
  color: Paint,
  [x, y, z]: At,
  sides = 7,
) {
  const geometry = shape(`cone ${sides}`, () => new ConeGeometry(1, 1, sides));
  const mesh = part(parent, geometry, color, [x, y + height / 2, z]);
  mesh.scale.set(radius, height, radius);
  return mesh;
}

export function sphere(
  parent: Object3D,
  radius: number,
  color: Paint,
  at: At,
  [across, down] = [10, 8],
) {
  const geometry = shape(
    `sphere ${across} ${down}`,
    () => new SphereGeometry(1, across, down),
  );
  const mesh = part(parent, geometry, color, at);
  mesh.scale.setScalar(radius);
  return mesh;
}

export function ring(
  parent: Object3D,
  [radius, tube]: readonly [radius: number, tube: number],
  color: Paint,
  at: At,
  arc = Math.PI * 2,
) {
  return part(parent, new TorusGeometry(radius, tube, 8, 20, arc), color, at);
}

/** Doubles a thin shape so it can be seen from inside as well as out. */
export function bothSides(geometry: BufferGeometry) {
  const inside = geometry.clone();
  const index = inside.index;
  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const last = index.getX(i + 2);
      index.setX(i + 2, index.getX(i + 1));
      index.setX(i + 1, last);
    }
  }
  return [geometry, inside];
}

/** A gable, running front to back. */
export function prism(
  parent: Object3D,
  [w, h, d]: readonly [w: number, h: number, d: number],
  color: Paint,
  at: At,
) {
  const gable = new Shape();
  gable.moveTo(-w / 2, 0);
  gable.lineTo(w / 2, 0);
  gable.lineTo(0, h);
  gable.closePath();
  const geometry = new ExtrudeGeometry(gable, {
    depth: d,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -d / 2);
  return part(parent, geometry, color, at);
}

const UP = new Vector3(0, 1, 0);

/** A round bar between two points. */
export function bar(
  parent: Object3D,
  from: Vector3,
  to: Vector3,
  radius: number,
  color: Paint,
) {
  const along = to.clone().sub(from);
  const length = along.length();
  const mesh = cylinder(parent, [radius, length], color, [0, 0, 0], 8);
  mesh.position.copy(from).addScaledVector(along, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, along.normalize());
  return mesh;
}

/** The triangle on a video. */
export function playMark(parent: Object3D, radius: number, at: At) {
  const mark = part(
    parent,
    shape("play", () => new CircleGeometry(1, 3)),
    { color: paint.white, glow: 0.4 },
    at,
  );
  mark.scale.setScalar(radius);
  return mark;
}

/** Somewhere to hang parts that belong together. Holds still. */
export function group(
  parent: Object3D,
  [x, y, z]: At = [0, 0, 0],
  target?: Target,
) {
  const made = new Group();
  made.position.set(x, y, z);
  if (target) made.userData = target;
  parent.add(made);
  return made;
}

/**
 * Like a group, but it can move once the map is running. Everything below it
 * moves with it, at no extra drawing cost.
 */
export function joint(
  parent: Object3D,
  [x, y, z]: At = [0, 0, 0],
  target?: Target,
) {
  const made = new Bone();
  made.position.set(x, y, z);
  if (target) made.userData = target;
  parent.add(made);
  return made;
}

/** Marks a part whose color changes while the map runs. */
export function repaintable(mesh: Part): Swatch {
  const swatch = { start: -1, count: 0 };
  mesh.userData.swatch = swatch;
  return swatch;
}

/** Someone in a hard hat. */
export function person(
  parent: Object3D,
  at: At,
  {
    color = paint.coal,
    size = 1,
    skin = paint.skin,
    hat = paint.hat,
    layer = "solid",
  }: {
    color?: Paint;
    size?: number;
    skin?: Paint;
    hat?: Paint | null;
    layer?: Layer;
  } = {},
) {
  const who = group(parent, at);
  const body = part(
    who,
    shape("body", () => new CapsuleGeometry(0.22, 0.5, 4, 8)),
    color,
    [0, 0.48 * size, 0],
    { layer },
  );
  body.scale.setScalar(size);
  const head = part(
    who,
    shape("head", () => new SphereGeometry(0.2, 12, 10)),
    skin,
    [0, 1.12 * size, 0],
    { layer },
  );
  head.scale.setScalar(size);
  if (hat) {
    const dome = part(
      who,
      shape(
        "hat",
        () => new SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      ),
      hat,
      [0, 1.16 * size, 0],
      { layer },
    );
    dome.scale.setScalar(size);
  }
  return who;
}

export type Worker = { who: Group; body: Bone; arms: [Bone, Bone] };

/**
 * A field worker: hard hat, vest with a reflective band, and arms that swing
 * from the shoulder. An arm at 0 hangs down; at π it points straight up.
 */
export function worker(
  parent: Object3D,
  at: At,
  {
    look = 0,
    vest = paint.orange,
    size = 1.15,
    arms = [0.25, 0.25],
    turn = 0,
  }: {
    /** Picks their skin tone and hat from the crew's mix. */
    look?: number;
    vest?: string;
    size?: number;
    arms?: [left: number, right: number];
    turn?: number;
  } = {},
): Worker {
  const skin = SKIN[look % SKIN.length];
  const stand = group(parent, at);
  stand.rotation.y = turn;
  const body = joint(stand);
  person(body, [0, 0, 0], {
    color: vest,
    size,
    skin,
    hat: HATS[look % HATS.length],
  });
  cylinder(body, [0.232 * size, 0.07 * size], paint.paper, [0, 0.5 * size, 0]);
  const arm = (side: -1 | 1, angle: number) => {
    const shoulder = joint(body, [side * 0.22 * size, 0.82 * size, 0]);
    box(shoulder, [0.11 * size, 0.4 * size, 0.11 * size], vest, [
      0,
      -0.4 * size,
      0,
    ]);
    sphere(shoulder, 0.075 * size, skin, [0, -0.45 * size, 0], [8, 6]);
    shoulder.rotation.z = side * angle;
    return shoulder;
  };
  return { who: stand, body, arms: [arm(-1, arms[0]), arm(1, arms[1])] };
}
