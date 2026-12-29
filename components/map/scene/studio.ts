import type { Object3D } from "three";

import { box, cone, cylinder, group, prism } from "./kit";
import { paint } from "./palette";

/** The same scattered numbers every time, so the forest never moves. */
const scatter = (n: number, salt: number, size: number) => {
  const value = Math.sin(n * salt) * size;
  return value - Math.floor(value);
};

/** The studio: a cabin in a clearing, a workbench, and a campfire. */
export function buildStudio(map: Object3D) {
  const zone = group(map, [0, 0, 0], { area: "studio" });
  box(zone, [15, 0.05, 13], paint.meadow, [12.5, 0, -6.5]);

  // An A-frame cabin
  const cabin = group(zone, [12, 0, -8]);
  box(cabin, [5.2, 0.4, 6.4], paint.stone, [0, 0.05, 0]);
  prism(cabin, [5.6, 4.6, 6], paint.roof, [0, 0.45, 0]);
  prism(cabin, [4.6, 3.8, 0.1], paint.plank, [0, 0.45, 3]);
  const window = { color: paint.hat, glow: 0.55, glowColor: paint.amber };
  box(cabin, [1.4, 1.8, 0.08], window, [0, 0.45, 3.08]);
  box(cabin, [0.9, 0.08, 1.4], paint.stone, [0, 0.05, 3.9]);

  // A workbench outside, with a pattern on the go
  const bench = group(zone, [15.5, 0, -1.5]);
  box(bench, [3.2, 0.12, 1.4], paint.wood, [0, 1, 0]);
  for (const x of [-1.4, 1.4]) {
    for (const z of [-0.5, 0.5]) {
      box(bench, [0.12, 1, 0.12], paint.woodDark, [x, 0, z]);
    }
  }
  const tiles = [paint.blue, paint.amber, paint.teal, paint.coal, paint.mist];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      const color = tiles[(i * 3 + j * 2) % tiles.length];
      const at = [-0.8 + i * 0.54, 1.25 + j * 0.54, -0.55] as const;
      const tile = box(bench, [0.5, 0.5, 0.06], color, at);
      tile.rotation.z = ((i + j) % 2) * (Math.PI / 4);
    }
  }

  for (let k = 0; k < 7; k++) {
    const at = [9 + Math.cos(k) * 0.6, 0, -1.2 + Math.sin(k) * 0.6] as const;
    box(zone, [0.3, 0.2, 0.3], paint.chevron, at);
  }

  plantForest(zone);
  for (const [x, z, size] of [
    [21, 12, 1],
    [-20.5, 13, 0.9],
    [-21, 6.5, 0.7],
  ]) {
    plantTree(map, x, z, size);
  }
}

/** Trees along the clearing's edges, open in front for the way in. */
function plantForest(zone: Object3D) {
  const edge: [x: number, z: number][] = [];
  for (let z = -14.3; z < 1.4; z += 1.75) edge.push([3.1, z], [4.6, z + 0.85]);
  for (let x = 6.4; x < 21; x += 1.7) edge.push([x, -14.6], [x + 0.8, -13.3]);
  for (let z = -13.8; z < 1.6; z += 1.8) edge.push([21.9, z], [20.6, z + 0.9]);
  for (const x of [5.9, 15.2, 16.7, 18.2, 19.7]) edge.push([x, 1.7]);
  edge.forEach(([x, z], k) => {
    const a = scatter(k, 12.9898, 43758.5453);
    const b = scatter(k, 78.233, 12543.123);
    const size = (z > 1 ? 0.6 : 0.8) + a * 0.5;
    plantTree(zone, x + (a - 0.5) * 0.7, z + (b - 0.5) * 0.7, size);
  });
}

function plantTree(parent: Object3D, x: number, z: number, size: number) {
  const tree = group(parent, [x, 0, z]);
  tree.scale.setScalar(size);
  cylinder(tree, [0.18, 0.7], paint.soil, [0, 0, 0], 6);
  cone(tree, [1, 2.2], paint.pine, [0, 0.6, 0]);
  cone(tree, [0.78, 1.7], paint.pineLight, [0, 1.6, 0]);
}
