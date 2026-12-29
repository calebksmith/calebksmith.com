import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix3,
  Vector3,
  type Bone,
  type Object3D,
} from "three";

import type { Layer, Part, PartData, Swatch, Target } from "./kit";

/**
 * Folds a tree of parts into a few large shapes.
 *
 * The map is about a thousand boxes, cylinders and figures. Drawn one by one
 * that is a thousand steps for the graphics chip on every frame, and twice
 * that with shadows, which is what makes a scene stutter on a phone. Baked,
 * every part keeps its place and its paint in one shared list of points, and
 * the chip draws the list.
 *
 * Parts hung on a `joint` stay movable: each point remembers its joint, the
 * same way a character's skin follows its bones.
 */

export type Pickable = Target & { box: Box3 };

type Chunk = {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  glow: Float32Array;
  uv: Float32Array | null;
  joint: Uint16Array;
  index: Uint32Array;
};

export class Bakery {
  /** Every joint, in the order points refer to them. */
  readonly joints: Bone[] = [];
  /** What can be pointed at, and what it means. */
  readonly pickables: Pickable[] = [];
  private readonly chunks = new Map<string, Chunk[]>();
  private readonly counts = new Map<string, number>();

  /** Takes in every part under `root`, and removes them from the tree. */
  add(root: Object3D) {
    root.updateWorldMatrix(true, true);
    const parts: Part[] = [];
    root.traverse((node) => {
      if ("isMesh" in node) parts.push(node as Part);
    });
    for (const part of parts) this.addPart(part);
    for (const part of parts) part.removeFromParent();
  }

  private addPart(part: Part) {
    const data = part.userData;
    const { joint, target } = this.trace(part);
    const key = `${data.layer} ${joint >= 0 ? "moving" : "still"}`;
    const start = this.counts.get(key) ?? 0;
    const chunk = this.toWorld(part, joint);
    const count = chunk.position.length / 3;
    for (let i = 0; i < chunk.index.length; i++) chunk.index[i] += start;
    if (data.swatch) Object.assign(data.swatch, { start, count });
    this.counts.set(key, start + count);
    const list = this.chunks.get(key);
    if (list) list.push(chunk);
    else this.chunks.set(key, [chunk]);

    if (target.area || target.station || target.source) {
      const box = new Box3().setFromArray(chunk.position);
      this.pickables.push({ ...target, box });
    }
  }

  /** The nearest joint above a part, and the nearest thing a click means. */
  private trace(part: Object3D) {
    let joint = -1;
    const target: Target = {};
    for (let node = part.parent; node; node = node.parent) {
      if (joint < 0 && "isBone" in node) {
        joint = this.joints.indexOf(node as Bone);
        if (joint < 0) joint = this.joints.push(node as Bone) - 1;
      }
      const { area, station, source } = node.userData as Target;
      target.area ??= area;
      target.station ??= station;
      target.source ??= source;
    }
    return { joint, target };
  }

  private toWorld(part: Part, joint: number): Chunk {
    const { geometry, matrixWorld } = part;
    const from = geometry.attributes;
    const count = from.position.count;
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    const turned = new Matrix3().getNormalMatrix(matrixWorld);
    const point = new Vector3();
    for (let i = 0; i < count; i++) {
      point.fromBufferAttribute(from.position, i).applyMatrix4(matrixWorld);
      point.toArray(position, i * 3);
      point.fromBufferAttribute(from.normal, i).applyNormalMatrix(turned);
      point.toArray(normal, i * 3);
    }
    const index = new Uint32Array(geometry.index?.count ?? count);
    for (let i = 0; i < index.length; i++) {
      index[i] = geometry.index ? geometry.index.getX(i) : i;
    }
    const needsUv = part.userData.layer !== "solid";
    return {
      position,
      normal,
      ...colorsOf(part.userData, count),
      uv: needsUv && from.uv ? new Float32Array(from.uv.array) : null,
      joint: new Uint16Array(count).fill(Math.max(0, joint)),
      index,
    };
  }

  /** Everything taken in for one layer, as a single shape. */
  shape(layer: Layer, kind: "still" | "moving") {
    const key = `${layer} ${kind}`;
    const chunks = this.chunks.get(key) ?? [];
    this.chunks.delete(key);
    const geometry = new BufferGeometry();
    const join = (field: "position" | "normal" | "color" | "glow") =>
      new BufferAttribute(concat(Float32Array, chunks, field), 3);
    geometry.setAttribute("position", join("position"));
    geometry.setAttribute("normal", join("normal"));
    geometry.setAttribute("color", join("color"));
    geometry.setAttribute("glow", join("glow"));
    if (chunks.some((chunk) => chunk.uv)) {
      const uv = concat(Float32Array, chunks, "uv");
      geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    }
    if (kind === "moving") {
      const joints = concat(Uint16Array, chunks, "joint");
      const bones = new Uint16Array(joints.length * 4);
      const weights = new Uint8Array(joints.length * 4);
      joints.forEach((joint, i) => {
        bones[i * 4] = joint;
        weights[i * 4] = 255;
      });
      geometry.setAttribute("skinIndex", new BufferAttribute(bones, 4));
      geometry.setAttribute(
        "skinWeight",
        new BufferAttribute(weights, 4, true),
      );
    }
    geometry.setIndex(
      new BufferAttribute(concat(Uint32Array, chunks, "index"), 1),
    );
    return geometry;
  }
}

const scratch = new Color();

function colorsOf({ paint, gradient }: PartData, count: number) {
  const color = new Float32Array(count * 3);
  const glow = new Float32Array(count * 3);
  const style = typeof paint === "string" ? { color: paint } : paint;
  const [lit, given] = shades(style);
  for (let i = 0; i < count; i++) {
    lit.toArray(color, i * 3);
    given.toArray(glow, i * 3);
  }
  if (gradient) color.set(gradient);
  return { color, glow };
}

/** The color light falls on, and the light the part gives off itself. */
function shades(style: Exclude<PartData["paint"], string>): [Color, Color] {
  if (style.flat) return [new Color(0, 0, 0), new Color(style.color)];
  const glow = scratch
    .set(style.glowColor ?? style.color)
    .multiplyScalar(style.glow ?? 0)
    .clone();
  return [new Color(style.color), glow];
}

function concat<A extends Float32Array | Uint16Array | Uint32Array>(
  Type: new (length: number) => A,
  chunks: Chunk[],
  field: keyof Chunk,
): A {
  const lists = chunks.map((chunk) => chunk[field] as A | null);
  const size = lists.reduce((sum, list) => sum + (list?.length ?? 0), 0);
  const joined = new Type(size);
  let at = 0;
  for (const list of lists) {
    if (!list) continue;
    joined.set(list, at);
    at += list.length;
  }
  return joined;
}

/** Repaints one part of a baked shape, uploading only the points it covers. */
export function repaint(
  geometry: BufferGeometry,
  { start, count }: Swatch,
  color: Color,
  glow?: Color,
) {
  write(geometry, "color", start, count, color);
  if (glow) write(geometry, "glow", start, count, glow);
}

function write(
  geometry: BufferGeometry,
  name: "color" | "glow",
  start: number,
  count: number,
  color: Color,
) {
  const attribute = geometry.getAttribute(name) as BufferAttribute;
  for (let i = start; i < start + count; i++) {
    color.toArray(attribute.array, i * 3);
  }
  touch(attribute, start, count);
}

/** Marks some points of an attribute as changed. */
export function touch(
  attribute: BufferAttribute,
  start: number,
  count: number,
) {
  attribute.addUpdateRange(start * 3, count * 3);
  attribute.needsUpdate = true;
}

/** Folds one small tree into one shape, standing where its root does. */
export function fold(root: Object3D) {
  const bakery = new Bakery();
  bakery.add(root);
  return bakery.shape("solid", "still");
}
