import {
  Euler,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";

import { WORK_ICONS, WORK_KINDS, type WorkKind } from "../work-kinds";
import { fold } from "./bake";
import { box, part } from "./kit";
import { readOutline } from "./outline";
import { paint } from "./palette";

/** Something on the line: a kind of work, or the feature it turns into. */
export type Item = {
  kind: WorkKind | "feature";
  at: Vector3;
  scale: number;
  /** Turned this far from facing the reader. */
  turn: number;
  /** Knocked over, on the heap. */
  tilt: number;
  /** From the prototype on, it stands on a sheet of screen. */
  draft: boolean;
  hidden: boolean;
};

const UNIT = 0.98 / 24;
/** More of one kind than the map ever shows. */
const MOST = 72;

function workShape(kind: WorkKind) {
  const root = new Group();
  for (const [i, { d, color, raised = 0 }] of WORK_ICONS[kind].entries()) {
    const lit = { color, glow: 0.15 };
    if (kind === "idea") {
      part(root, bulb(i === 0), lit);
      continue;
    }
    const depth = 5 + raised;
    const geometry = new ExtrudeGeometry(d.map(readOutline), {
      depth,
      bevelEnabled: false,
      curveSegments: 6,
    });
    geometry.translate(-12, 22, -depth / 2);
    geometry.scale(UNIT, UNIT, UNIT);
    geometry.translate(0, -0.2, 0);
    part(root, geometry, lit);
  }
  return fold(root);
}

/** A light bulb is round, so it's turned on a lathe instead of cut out. */
function bulb(glass: boolean) {
  const profile = glass
    ? [
        [0, 18],
        [3.7, 18],
        [4.2, 16.4],
        [5.6, 14.8],
        [7.3, 12.4],
        [8, 9.6],
        [7.7, 7],
        [6, 4.4],
        [3.2, 2.5],
        [0, 2],
      ]
    : [
        [0, 22],
        [2.2, 22],
        [3.4, 21],
        [3.4, 18],
        [0, 18],
      ];
  const points = profile.map(
    ([x, y]) => new Vector2(x * UNIT, (22 - y) * UNIT - 0.2),
  );
  return new LatheGeometry(points, 16);
}

function featureShape() {
  const root = new Group();
  const white = { color: paint.white, glow: 0.05 };
  box(root, [0.85, 0.6, 0.85], white, [0, -0.3, 0]);
  box(root, [0.87, 0.14, 0.87], paint.blue, [0, -0.07, 0]);
  return fold(root);
}

function sheetShape() {
  const root = new Group();
  const white = { color: paint.white, glow: 0.05 };
  box(root, [0.86, 0.1, 0.86], white, [0, -0.19, 0]);
  box(root, [0.86, 0.04, 0.16], paint.silver, [0, -0.1, -0.34]);
  return fold(root);
}

/**
 * Every item on the map, drawn as copies of six shapes. The list changes as
 * work arrives and ships; `write` puts each item's place into its shape's list
 * of copies once a frame.
 */
export class Items {
  private readonly all = new Set<Item>();
  private readonly meshes: Record<Item["kind"] | "sheet", InstancedMesh>;

  constructor(map: Object3D, material: Material) {
    const copies = (geometry: BufferGeometry) => {
      const mesh = new InstancedMesh(geometry, material, MOST);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      map.add(mesh);
      return mesh;
    };
    const [request, idea, bug, refinement] = WORK_KINDS.map((kind) =>
      copies(workShape(kind)),
    );
    const [feature, sheet] = [copies(featureShape()), copies(sheetShape())];
    this.meshes = { request, idea, bug, refinement, feature, sheet };
  }

  add(kind: Item["kind"], at: Vector3, extra: Partial<Item> = {}): Item {
    const item: Item = {
      kind,
      at: at.clone(),
      scale: 1,
      turn: 0,
      tilt: 0,
      draft: false,
      hidden: false,
      ...extra,
    };
    this.all.add(item);
    return item;
  }

  remove(item: Item) {
    this.all.delete(item);
  }

  /** Places every copy. Work faces the reader, whichever way the map turns. */
  write(facing: number) {
    const counts = { ...EMPTY };
    const copy = (shape: keyof typeof counts, drafted = false) => {
      matrix.compose(spot, spin, size);
      if (drafted) matrix.multiply(DRAFTED);
      const mesh = this.meshes[shape];
      if (counts[shape] < MOST) mesh.setMatrixAt(counts[shape]++, matrix);
    };
    for (const item of this.all) {
      if (item.hidden) continue;
      spot.copy(item.at);
      size.setScalar(item.scale);
      if (item.draft) {
        spin.identity();
        copy("sheet");
      }
      const turn = item.kind === "feature" ? 0 : facing + item.turn;
      spin.setFromEuler(euler.set(item.tilt, turn, item.tilt * 0.8));
      copy(item.kind, item.draft);
    }
    for (const shape of Object.keys(counts) as (keyof typeof counts)[]) {
      const mesh = this.meshes[shape];
      mesh.count = counts[shape];
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

const EMPTY = {
  request: 0,
  idea: 0,
  bug: 0,
  refinement: 0,
  feature: 0,
  sheet: 0,
};

/** An icon on its sheet stands a little higher and smaller. */
const DRAFTED = new Matrix4().compose(
  new Vector3(0, 0.12, 0),
  new Quaternion(),
  new Vector3(0.85, 0.85, 0.85),
);

const matrix = new Matrix4();
const spot = new Vector3();
const spin = new Quaternion();
const size = new Vector3();
const euler = new Euler();
