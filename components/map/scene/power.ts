import {
  Color,
  ExtrudeGeometry,
  Shape,
  type Bone,
  type BufferAttribute,
  type BufferGeometry,
  type Object3D,
} from "three";

import { POWER, ROW } from "../places";
import { touch } from "./bake";
import {
  box,
  group,
  joint,
  part,
  repaintable,
  sphere,
  type Part,
  type Swatch,
} from "./kit";
import { glide, type Spot } from "./line";
import { VIMOCITY_DROP } from "./marks";
import { inlay, readOutline } from "./outline";
import { paint } from "./palette";

/** A part whose color drains away in the version before AI. */
type Dye = {
  swatch: Swatch;
  /** Its colors now: one for the whole part, or one per point. */
  colors: Float32Array;
  drained: Color;
  /** Which of the baked colors it is drawn with. */
  channel: "color" | "glow";
};

export type Power = {
  /** `charge` runs from 0, before AI, to 1, now. */
  animate: (tick: {
    charge: number;
    time: number;
    still: boolean;
    turn: number;
  }) => void;
  /** Repaints the parts that lose their color. Only needed as charge moves. */
  dye: (geometry: BufferGeometry, charge: number) => void;
};

/**
 * The power yard. Two sources stand outside the factory and feed the AI steps:
 * the design system, in blue, and the coding agents, in coral.
 */
export function buildPower(map: Object3D): Power {
  const yard = group(map, [0, 0, 0], { area: "pipeline" });
  box(yard, [5.4, 0.07, 9.6], paint.concrete, [POWER.vimui.x, 0, -1.6]);
  const tower = buildTower(yard);
  const agents = buildAgents(yard);
  const cables = buildCables(map);

  return {
    animate({ charge, time, still, turn }) {
      const on = charge > 0.5 ? 1 : 0;
      cables.root.scale.setScalar(on);
      agents.root.scale.set(charge && 1, charge, 1);
      tower.upper.position.y = -1.35 * (1 - charge);

      // The logo faces the reader, then takes one eased turn every few seconds.
      const lap = (time % 7) / 1.8;
      const spin = still || charge < 1 || lap >= 1 ? 0 : glide(lap);
      tower.drop.rotation.y = turn + spin * Math.PI * 2;

      agents.cursors.forEach((cursor, k) => {
        const shown = still || Math.sin(time * 4 + k * 2) > -0.3;
        cursor.scale.setScalar(shown ? 1 : 0);
      });
      for (const pulse of cables.pulses) pulse(still ? 0.3 : time * 0.12);
    },
    dye(geometry, charge) {
      for (const dye of tower.dyes) soak(geometry, dye, charge);
      const lit = new Color(paint.vimui).multiplyScalar(0.7 * charge);
      const glow = geometry.getAttribute("glow") as BufferAttribute;
      for (const { start, count } of tower.seams) {
        for (let i = start; i < start + count; i++) {
          lit.toArray(glow.array, i * 3);
        }
        touch(glow, start, count);
      }
    },
  };
}

function soak(geometry: BufferGeometry, dye: Dye, charge: number) {
  const attribute = geometry.getAttribute(dye.channel) as BufferAttribute;
  const { start, count } = dye.swatch;
  const drained = dye.drained.toArray();
  const kept = 0.25 + 0.75 * charge;
  for (let i = 0; i < count * 3; i++) {
    const full = dye.colors[i % dye.colors.length];
    const gone = drained[i % 3];
    attribute.array[start * 3 + i] = gone + (full - gone) * kept;
  }
  touch(attribute, start, count);
}

/**
 * VimUI: three tiers with its tokens on the front and the logo on top. One
 * gradient runs across the whole stack. Before AI it was a Figma library, so
 * it stands lower and has lost its color.
 */
function buildTower(yard: Object3D) {
  const { x, z } = POWER.vimui;
  const tower = joint(yard, [x, 0.07, z], { source: "vimui" });
  const upper = joint(tower);
  const dyes: Dye[] = [];

  const [deep, light] = [new Color(paint.logo), new Color(paint.logoLight)];
  const tier = (
    parent: Object3D,
    [w, h, d]: readonly [number, number, number],
    y: number,
  ) => {
    const lit = { color: paint.white, glow: 0.3, glowColor: paint.logo };
    const mesh = box(parent, [w, h, d], lit, [0, y, 0]);
    const { position } = mesh.geometry.attributes;
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const across = (position.getX(i) * w + 1.45) / 2.9;
      const down = (2.44 - (y + h / 2 + position.getY(i) * h)) / 2.32;
      const at = Math.min(1, Math.max(0, across * 0.6 + down * 0.4));
      deep
        .clone()
        .lerp(light, at)
        .toArray(colors, i * 3);
    }
    mesh.userData.gradient = colors;
    dyes.push({
      swatch: repaintable(mesh),
      colors,
      drained: new Color(paint.dull),
      channel: "color",
    });
  };
  box(tower, [4.2, 0.12, 3.4], paint.vimuiPale, [0, 0, 0]);
  tier(tower, [2.9, 0.7, 2.3], 0.12);
  tier(upper, [2.2, 0.7, 1.75], 0.98);
  tier(upper, [1.5, 0.6, 1.2], 1.84);

  const seam = { color: paint.dullSeam, glow: 0.7, glowColor: paint.vimui };
  const seams = [
    box(upper, [2.5, 0.16, 1.95], seam, [0, 0.82, 0]),
    box(upper, [1.8, 0.16, 1.4], seam, [0, 1.68, 0]),
  ].map(repaintable);

  const tokens = [
    paint.blue,
    paint.blueLift,
    paint.blueSoft,
    paint.hat,
    paint.white,
  ];
  tokens.forEach((color, k) => {
    box(tower, [0.34, 0.34, 0.06], color, [-0.92 + k * 0.46, 0.3, 1.17]);
  });

  const { drop, body, mark } = buildDrop(upper);
  const flat = (mesh: Part, now: string, drained: string): Dye => ({
    swatch: repaintable(mesh),
    colors: Float32Array.from(new Color(now).toArray()),
    drained: new Color(drained),
    channel: "glow",
  });
  dyes.push(flat(body, paint.logo, paint.dullLogo));
  dyes.push(flat(mark, paint.white, paint.dullMark));

  return { upper, drop, dyes, seams };
}

/** Vimocity's drop: one flat blue, rounded at the edge, with a white V in it. */
function buildDrop(parent: Object3D) {
  const drop = joint(parent, [0, 3.45, 0]);
  drop.scale.setScalar(1.6);
  const unit = 1 / 24;
  const flesh = group(drop, [-95.05 * unit, 12 * unit, -0.7 * unit]);
  flesh.scale.setScalar(unit);

  const outline = readOutline(VIMOCITY_DROP);
  const edge = new Shape();
  edge.curves = outline.curves;
  const round = 2.6;
  const body = part(
    flesh,
    new ExtrudeGeometry(edge, {
      depth: 1.4,
      bevelEnabled: true,
      bevelThickness: round,
      bevelSize: round,
      bevelOffset: -round,
      bevelSegments: 4,
      curveSegments: 10,
    }),
    { color: paint.logo, flat: true },
  );
  const mark = part(
    flesh,
    new ExtrudeGeometry(inlay(outline), {
      depth: 1.4 + 2 * round + 0.3,
      bevelEnabled: false,
      curveSegments: 8,
    }),
    { color: paint.white, flat: true },
    [0, 0, -round - 0.15],
  );
  return { drop, body, mark };
}

/** Claude Code and Codex, as two terminals on one coral base. */
function buildAgents(yard: Object3D) {
  const { x, z } = POWER.agents;
  // The slab is there in both versions, and empty before.
  box(yard, [4.5, 0.12, 3], paint.mist, [x, 0.07, z]);
  const root = joint(yard, [x, 0.19, z], { source: "agents" });
  box(root, [4.3, 0.03, 2.8], paint.agentsPale, [0, 0, 0]);
  box(root, [4.1, 0.35, 1.5], paint.agents, [0, 0.03, 0]);

  const terminal = (at: number, ink: string) => {
    box(root, [1.8, 1.95, 0.9], paint.ink, [at, 0.38, 0]);
    box(root, [1.9, 0.14, 1], ink, [at, 2.33, 0]);
    const line = (
      parent: Object3D,
      width: number,
      [dx, y, dz]: readonly [number, number, number],
      color: string,
    ) => box(parent, [width, 0.1, 0.03], { color, glow: 0.6 }, [dx, y, dz]);
    line(root, 0.38, [at - 0.56, 1.85, 0.46], ink).rotation.z = -0.7;
    line(root, 0.38, [at - 0.56, 1.63, 0.46], ink).rotation.z = 0.7;
    line(root, 0.95, [at - 0.2, 1.2, 0.46], paint.silver);
    line(root, 0.65, [at - 0.35, 0.95, 0.46], paint.scan);
    line(root, 1.1, [at - 0.12, 0.7, 0.46], paint.silver);
    const cursor = joint(root, [at - 0.08, 1.62, 0.46]);
    line(cursor, 0.32, [0, -0.05, 0], ink);
    return cursor;
  };
  const cursors: Bone[] = [
    terminal(-1, paint.agents),
    terminal(1, paint.paper),
  ];
  return { root, cursors };
}

/**
 * From each source, through the wall, along the middle of the floor, to every
 * step it feeds. Light runs along each one.
 */
function buildCables(map: Object3D) {
  const root = joint(map);
  const middle = (ROW.back + ROW.middle) / 2;
  const sources = [
    {
      color: paint.vimui,
      spark: paint.vimuiSpark,
      bus: middle - 0.16,
      end: -2.85,
      lift: 0,
      trunk: [
        [POWER.vimui.x + 1.2, POWER.vimui.z],
        [-20.05, POWER.vimui.z],
        [-20.05, middle - 0.16],
      ] as Spot[],
      taps: [
        [-10.2, ROW.back + 0.9],
        [-2.85, ROW.middle - 0.9],
      ] as Spot[],
    },
    {
      color: paint.agents,
      spark: paint.agentsSpark,
      bus: middle + 0.16,
      end: -2.5,
      lift: 0.012,
      trunk: [
        [POWER.agents.x + 1.5, POWER.agents.z],
        [-19.65, POWER.agents.z],
        [-19.65, middle + 0.16],
      ] as Spot[],
      taps: [
        [-9.9, ROW.back + 0.9],
        [-2.5, ROW.back + 0.9],
        [-2.5, ROW.middle - 0.9],
        [-9.75, ROW.middle - 1.1],
        [-15.1, ROW.middle - 0.9],
      ] as Spot[],
    },
  ];

  const pulses: ((at: number) => void)[] = [];
  for (const { color, spark, bus, end, lift, trunk, taps } of sources) {
    const run = (a: Spot, b: Spot, raise: number) => {
      const w = Math.abs(b[0] - a[0]) + 0.15;
      const d = Math.abs(b[1] - a[1]) + 0.15;
      const at = [(a[0] + b[0]) / 2, 0.08 + raise, (a[1] + b[1]) / 2] as const;
      box(root, [w, 0.12, d], { color, glow: 0.35 }, at);
    };
    [...trunk, [end, bus] as Spot].forEach((spot, k, all) => {
      if (k) run(all[k - 1], spot, lift);
    });
    taps.forEach((tap, k) => {
      const turn: Spot = [tap[0], bus];
      run(turn, tap, 0.02 + lift);
      for (let half = 0; half < 2; half++) {
        const ball = joint(root);
        sphere(ball, 0.15, { color: spark, glow: 0.9 }, [0, 0, 0]);
        const ahead = (half + k * 0.31 + lift * 40) / 2;
        const travel = along([...trunk, turn, tap]);
        pulses.push((at) => {
          const [x, z] = travel((at + ahead) % 1);
          ball.position.set(x, 0.24, z);
        });
      }
    });
  }
  return { root, pulses };
}

/** A way to walk a bent line: 0 is its start, 1 its end. */
function along(spots: Spot[]) {
  const lengths = spots
    .slice(1)
    .map((spot, i) => Math.hypot(spot[0] - spots[i][0], spot[1] - spots[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  return (at: number): Spot => {
    let left = at * total;
    let i = 0;
    while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
    const share = left / (lengths[i] || 1);
    const [a, b] = [spots[i], spots[i + 1]];
    return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
  };
}
