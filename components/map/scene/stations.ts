import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  Mesh,
  PlaneGeometry,
  TorusGeometry,
  type Bone,
  type MeshBasicMaterial,
  type Object3D,
} from "three";

import { STATIONS, STATION_IDS, type StationId } from "../places";
import {
  bothSides,
  box,
  cone,
  cylinder,
  group,
  joint,
  part,
  person,
  repaintable,
  ring,
  sphere,
  type Swatch,
} from "./kit";
import { paint } from "./palette";

/** What a station is doing right now: how far through, and how it's going. */
export type Activity = { progress: number; failed: boolean; redo: boolean };

/** A light's state, or a sign that something changed color. */
export type Signal = "off" | "pass" | "fail";

export type Tick = {
  activity: Activity | null;
  /** Seconds since the map started. */
  time: number;
  /** Seconds since the last frame. */
  step: number;
  /** Reduced motion: hold still. */
  still: boolean;
  signal: (light: Swatch, state: Signal) => void;
};

export type Station = {
  id: StationId;
  root: Bone;
  /** What only stands here now, and what only stood here before AI. */
  now: Bone;
  before: Bone;
  /** The part that lights up when the step is picked, and its usual color. */
  arch: Swatch;
  archColor: string;
  animate: (tick: Tick) => void;
};

/** The height of the arch over the belt, and of the ledge on top of it. */
const ARCH = 1.25;
const LEDGE = ARCH + 0.28;
/** Where people stand, just off the slab. */
const FLOOR = 0.02;

type Parts = Pick<Station, "root" | "now" | "before">;
type Build = (parts: Parts) => ((tick: Tick) => void) | void;

/**
 * Every station on the line. Each is an arch over the belt with a machine or a
 * person that shows the step, and most changed when AI arrived.
 */
export function buildStations(factory: Object3D): Station[] {
  return STATION_IDS.map((id) => buildStation(factory, id));
}

function buildStation(factory: Object3D, id: StationId): Station {
  const { x, z, ai, beforeOnly } = STATIONS[id];
  const root = joint(factory, [x, 0.1, z], { station: id });
  if (beforeOnly) root.rotation.y = -Math.PI / 2;
  const now = joint(root);
  const before = joint(root);

  // The design gate and the release pipeline replaced their arch with a
  // machine of their own. Handoff and QA are gone altogether.
  const replaced = id === "gate" || id === "release";
  const lasting = beforeOnly ? before : root;
  const arched = replaced ? before : lasting;
  for (const side of [-0.85, 0.85]) {
    box(arched, [1.4, ARCH, 0.35], paint.plaster, [0, 0, side]);
  }
  const beam = box(arched, [1.6, 0.28, 2.1], paint.plaster, [0, ARCH, 0]);

  if (ai) {
    if (!replaced) {
      const cap = [1.66, 0.34, 2.16] as const;
      box(now, cap, paint.vimui, [0, ARCH - 0.03, 0], { layer: "flow" });
    }
    const pool = part(
      root,
      new PlaneGeometry(6.4, 5.6),
      paint.white,
      [0, 0.06, 0.1],
      { layer: "pool" },
    );
    pool.rotation.x = -Math.PI / 2;
  }

  const animate = BUILD[id]({ root: lasting, now, before }) ?? (() => {});
  return {
    id,
    root,
    now,
    before,
    arch: repaintable(beam),
    archColor: paint.plaster,
    animate,
  };
}

/** A monitor facing out, with something drawn on it. */
function screen(
  parent: Object3D,
  at: readonly [number, number, number],
  [w, h]: readonly [w: number, h: number],
  draw: (face: Object3D, w: number, h: number, base: number) => void,
) {
  const monitor = group(parent, at);
  box(monitor, [0.12, 0.5, 0.12], paint.steel, [0, 0, -0.05]);
  box(monitor, [w, h, 0.1], paint.ink, [0, 0.5, -0.05]);
  const [inner, tall] = [w - 0.12, h - 0.12];
  box(monitor, [inner, tall, 0.02], paint.white, [0, 0.56, 0.01]);
  draw(monitor, inner, tall, 0.56);
}

function desk(parent: Object3D) {
  box(parent, [1.8, 0.08, 0.8], paint.wood, [0, 0.7, 1.75]);
  for (const x of [-0.8, 0.8]) {
    box(parent, [0.08, 0.7, 0.7], paint.woodDark, [x, 0, 1.75]);
  }
}

/** Something flat held in front of someone: a phone or a clipboard. */
function held(
  parent: Object3D,
  what: "phone" | "clipboard",
  at: readonly [number, number, number],
) {
  const item =
    what === "phone"
      ? box(parent, [0.22, 0.36, 0.05], paint.ink, at)
      : box(parent, [0.34, 0.44, 0.04], paint.white, at);
  item.rotation.x = -0.6;
  return item;
}

const light = (parent: Object3D, x: number, y = LEDGE, height = 0.3) =>
  repaintable(box(parent, [0.3, height, 0.3], paint.belt, [x, y, 0]));

const verdict = (done: boolean, failed = false): Signal =>
  !done ? "off" : failed ? "fail" : "pass";

const BUILD: Record<StationId, Build> = {
  /** A hopper, a paddle that turns work away, and a "why?" sign. */
  sorter({ root }) {
    for (const side of bothSides(
      new CylinderGeometry(0.75, 0.25, 0.9, 10, 1, true),
    )) {
      part(root, side, paint.stone, [0, LEDGE + 0.45, 0]);
    }
    const paddle = joint(root, [0.75, 0.35, -0.55]);
    box(paddle, [0.9, 0.35, 0.08], paint.hat, [0.45, -0.17, 0]);
    person(root, [-0.3, FLOOR, 1.7], { size: 0.9 });
    box(root, [0.5, 0.5, 0.06], paint.ink, [0.45, 1.35, 1.65]);
    box(root, [0.12, 0.22, 0.07], paint.hat, [0.45, 1.5, 1.66]);
    box(root, [0.12, 0.06, 0.07], paint.hat, [0.45, 1.41, 1.66]);

    return ({ activity, step }) => {
      const open = activity?.failed && activity.progress > 0.4 ? -0.9 : 0;
      paddle.rotation.y += (open - paddle.rotation.y) * Math.min(1, step * 8);
    };
  },

  /** Now a robot arm drafts the layout. Before, someone drew it in Figma. */
  prototype({ now, before }) {
    cylinder(now, [0.3, 0.2], paint.blue, [0, LEDGE, 0]);
    const lower = joint(now, [-0.22, LEDGE + 0.7, 0]);
    lower.rotation.z = 0.5;
    box(lower, [0.18, 1, 0.18], paint.blue, [0, -0.5, 0]);
    const upper = joint(now, [-0.55, LEDGE + 0.95, 0]);
    upper.rotation.z = -1.1;
    box(upper, [0.16, 0.8, 0.16], paint.blueLift, [0, -0.4, 0]);
    const tip = joint(now, [-0.05, LEDGE + 0.7, 0]);
    box(tip, [0.22, 0.22, 0.22], paint.hat, [0, -0.11, 0]);
    screen(now, [0.2, 0, 1.75], [1.3, 0.9], (face, w, h, y) => {
      box(face, [w * 0.9, 0.1, 0.03], paint.blue, [0, y + h * 0.86, 0.02]);
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * w * 0.3;
        box(face, [w * 0.26, h * 0.42, 0.03], paint.sky, [x, y + 0.13, 0.02]);
      }
    });
    person(now, [-0.75, FLOOR, 1.75], { size: 0.85 });

    desk(before);
    screen(before, [0, 0.78, 1.55], [1.3, 0.85], (face, w, h, y) => {
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * w * 0.31;
        box(face, [w * 0.24, h * 0.7, 0.03], paint.mist, [x, y + 0.1, 0.02]);
        box(face, [w * 0.17, 0.12, 0.03], paint.silver, [x, y + 0.36, 0.03]);
      }
    });
    person(before, [0, FLOOR, 2.5], { size: 0.85 });
    const pencil = group(before, [0, LEDGE + 0.12, 0]);
    pencil.rotation.z = -0.5;
    cylinder(pencil, [0.13, 1.1], paint.hat, [0, 0.3, 0], 6);
    cone(pencil, [0.13, 0.3], paint.skin, [0, 0, 0]).rotation.x = Math.PI;
    cylinder(pencil, [0.13, 0.14], paint.red, [0, 1.4, 0], 6);

    return ({ time, still }) => {
      if (still) return;
      const wave = Math.sin(time * 2.2) * 0.12;
      lower.rotation.z = 0.5 + wave;
      upper.rotation.z = -1.1 - wave * 1.5;
      tip.position.x = -0.05 + wave * 1.2;
    };
  },

  /** Now AI personas try it first. Before, people ran every test by hand. */
  tests({ now, before }) {
    const personas = (
      [
        [-0.45, 1.6, 0.9],
        [-1.2, 1.55, 0.8],
        [-0.85, 2.35, 0.8],
      ] as const
    ).map(([x, z, size]) => {
      const float = joint(now, [x, FLOOR, z]);
      const look = { color: paint.blueLift, glow: 0.35, glowColor: paint.blue };
      person(float, [0, 0, 0], {
        color: look,
        skin: look,
        hat: look,
        size,
        layer: "clear",
      });
      return float;
    });
    const base = { color: paint.blueLift, glow: 0.8 };
    ring(now, [0.4, 0.04], base, [-0.45, 0.06, 1.6]).rotation.x = -Math.PI / 2;
    person(now, [0.55, FLOOR, 1.7], { color: paint.orange, size: 0.95 });
    held(now, "phone", [0.55, 0.8, 2]);
    const [personasPass, peoplePass] = [light(now, -0.4), light(now, 0.4)];

    person(before, [-0.5, FLOOR, 1.7], { size: 0.9 });
    held(before, "clipboard", [-0.5, 0.62, 2]);
    person(before, [0.55, FLOOR, 1.7], { color: paint.orange, size: 0.95 });
    held(before, "phone", [0.55, 0.8, 2]);
    const byHand = light(before, 0);

    return ({ activity, time, still, signal }) => {
      const { progress = 0, failed = false } = activity ?? {};
      signal(personasPass, verdict(progress > 0.2));
      signal(peoplePass, verdict(progress > 0.6, failed));
      signal(byHand, verdict(progress > 0.5, failed));
      if (still) return;
      personas.forEach((float, k) => {
        float.position.y = FLOOR + Math.sin(time * 2 + k * 1.3) * 0.05;
      });
    };
  },

  /** A developer at a desk, with an AI helper overhead now. */
  code({ root, now, before }) {
    desk(root);
    screen(root, [0, 0.78, 1.55], [1.2, 0.8], (face, w, h, y) => {
      const lines = [
        [0.3, 0, paint.blue],
        [0.67, 0.08, paint.silver],
        [0.54, 0, paint.teal],
        [0.41, 0.08, paint.silver],
        [0.78, 0, paint.amber],
      ] as const;
      lines.forEach(([share, indent, color], k) => {
        const x = -w * 0.45 + (w * share) / 2 + indent;
        const top = y + h * (0.85 - k * 0.17) - 0.03;
        box(face, [w * share, 0.06, 0.03], color, [x, top, 0.02]);
      });
    });
    person(root, [0, FLOOR, 2.45], { size: 0.85 });

    const helper = joint(now, [0, LEDGE + 0.225, 0]);
    const lit = { color: paint.blue, glow: 0.35 };
    box(helper, [0.45, 0.45, 0.45], lit, [0, -0.225, 0]);

    person(before, [-1.35, FLOOR, 1.9], { color: paint.denim, size: 0.85 });
    for (let k = 0; k < 3; k++) {
      const color = k % 2 ? paint.mist : paint.white;
      const at = [0, LEDGE + k * 0.06, 0] as const;
      box(before, [0.7, 0.05, 0.9], color, at).rotation.y = k * 0.25;
    }

    return ({ time, still }) => {
      if (!still) {
        helper.position.y = LEDGE + 0.225 + Math.sin(time * 1.6) * 0.08;
      }
    };
  },

  /** Now a scanner checks every change. Before, it was me with a clipboard. */
  gate({ now, before }) {
    for (const z of [-1.05, 1.05]) {
      box(now, [0.32, 1.9, 0.32], paint.blue, [0, 0, z], { layer: "flow" });
    }
    box(now, [0.4, 0.34, 2.42], paint.blue, [0, 1.9, 0], { layer: "flow" });
    const lamp = repaintable(
      box(now, [0.4, 0.3, 0.4], paint.belt, [0, 2.24, 0]),
    );
    const rules = group(now, [0.3, 0, 1.9]);
    box(rules, [0.1, 0.9, 0.1], paint.steel, [0, 0, 0]);
    box(rules, [1.1, 0.8, 0.06], paint.white, [0, 0.9, 0]);
    for (let k = 0; k < 3; k++) {
      const y = 1.5 - k * 0.24;
      box(rules, [0.14, 0.14, 0.07], paint.vimui, [-0.35, y, 0.01]);
      box(rules, [0.55, 0.06, 0.07], paint.silver, [0.12, y, 0.01]);
    }

    box(before, [0.1, 0.9, 0.1], paint.steel, [0.75, 0, 1.9]);
    box(before, [1.2, 0.9, 0.06], paint.white, [0.75, 0.9, 1.9]);
    box(before, [0.42, 0.55, 0.07], paint.sky, [0.47, 1.06, 1.91]);
    box(before, [0.42, 0.55, 0.07], paint.mist, [1.01, 1.06, 1.91]);
    box(before, [0.24, 0.24, 0.08], paint.red, [1, 1.4, 1.93]);
    person(before, [-0.3, FLOOR, 1.75], { size: 0.95 });
    held(before, "clipboard", [-0.3, 0.65, 2.06]);

    return ({ activity, signal }) => {
      const { progress = 0, redo = false } = activity ?? {};
      const checked = !!activity && progress > (redo ? 0.15 : 0.5);
      signal(lamp, verdict(checked, blocked(activity)));
    };
  },

  /** A developer with a magnifier. Now Codex goes first, on the arch. */
  review({ root, now }) {
    person(root, [0.1, FLOOR, 1.55], { size: 0.95 });
    const magnifier = joint(root, [0.1, 1.5, 1.05]);
    magnifier.rotation.x = -0.9;
    magnifier.scale.setScalar(1.7);
    part(magnifier, new TorusGeometry(0.28, 0.06, 8, 24), paint.ink);
    const glass = new CircleGeometry(0.26, 24);
    part(magnifier, glass, paint.sky, [0, 0, 0], { layer: "clear" });
    const handle = box(magnifier, [0.08, 0.45, 0.08], paint.ink, [0, 0, 0]);
    handle.position.set(0.12, -0.5, 0);
    handle.rotation.z = 0.4;

    // The findings, two of them already fixed
    box(now, [0.9, 0.6, 0.05], paint.white, [-0.9, 0.9, 1.9]);
    for (let k = 0; k < 3; k++) {
      const [mark, line] =
        k < 2 ? [paint.green, paint.ash] : [paint.amber, paint.belt];
      const y = 1.32 - k * 0.17;
      box(now, [0.12, 0.1, 0.06], mark, [-1.2, y, 1.93]);
      box(now, [0.5, 0.06, 0.06], line, [-0.82, y + 0.02, 1.93]);
    }

    const bot = joint(now, [0, LEDGE + 0.06, -0.35]);
    box(bot, [0.85, 0.6, 0.6], paint.white, [0, 0.12, 0]);
    box(bot, [0.66, 0.3, 0.04], paint.ink, [0, 0.28, 0.31]);
    box(bot, [0.5, 0.12, 0.44], paint.silver, [0, 0, 0]);
    const beam = { color: paint.scan, glow: 0.9 };
    for (const x of [-0.16, 0.16]) {
      box(bot, [0.11, 0.11, 0.03], beam, [x, 0.375, 0.335]);
    }
    box(bot, [0.05, 0.24, 0.05], paint.steel, [0, 0.72, 0]);
    sphere(bot, 0.08, { color: paint.agents, glow: 0.8 }, [0, 1, 0], [8, 6]);
    const scan = joint(now, [0, 0.24, 0]);
    box(scan, [0.1, 0.04, 0.95], beam, [0, -0.02, 0]);

    return ({ time, still }) => {
      if (still) return;
      magnifier.position.x = 0.1 + Math.sin(time * 1.3) * 0.35;
      bot.rotation.y = Math.sin(time * 0.9) * 0.35;
      scan.position.x = Math.sin(time * 1.8) * 0.62;
    };
  },

  /** A tunnel of tests that light one by one. Before, people and lists. */
  release({ now, before }) {
    for (const side of bothSides(
      new CylinderGeometry(1, 1, 2.6, 16, 1, true, 0, Math.PI),
    )) {
      const tunnel = part(now, side, paint.tunnel, [0, 0.1, 0]);
      tunnel.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    }
    const tests = [-0.8, 0, 0.8].map((x) => light(now, x, 1.05, 0.2));

    for (const [x, color] of [
      [-0.55, paint.coal],
      [0.6, paint.denim],
    ] as const) {
      person(before, [x, FLOOR, 1.45], { color, size: 0.9 });
      held(before, "clipboard", [x, 0.62, 1.76]);
    }

    return ({ activity, signal }) => {
      tests.forEach((test, k) => {
        signal(test, verdict(!!activity && activity.progress > (k + 1) / 4));
      });
    };
  },

  /** Someone reading measurements off a mockup. */
  handoff({ before }) {
    const board = group(before, [0.75, 0, 1.75]);
    board.rotation.y = 1.05;
    box(board, [0.1, 0.8, 0.1], paint.steel, [0, 0, -0.04]);
    box(board, [1.3, 1, 0.06], paint.white, [0, 0.8, 0]);
    box(board, [0.62, 0.46, 0.05], paint.blueLift, [-0.1, 1, 0.03]);
    for (const [w, h, x, y] of [
      [0.62, 0.04, -0.1, 1.58],
      [0.04, 0.12, -0.41, 1.54],
      [0.04, 0.12, 0.21, 1.54],
      [0.04, 0.46, 0.4, 1],
      [0.12, 0.04, 0.4, 1],
      [0.12, 0.04, 0.4, 1.44],
    ]) {
      box(board, [w, h, 0.05], paint.red, [x, y, 0.05]);
    }
    person(before, [-0.35, FLOOR, 1.9], { color: paint.denim, size: 0.9 });
  },

  /** A tester with a phone, and a checklist with one thing failing. */
  qa({ before }) {
    const board = group(before, [0.85, 0, 1.25]);
    board.rotation.y = 1.05;
    box(board, [0.1, 0.7, 0.1], paint.steel, [0, 0, -0.04]);
    box(board, [1, 0.95, 0.06], paint.white, [0, 0.7, 0]);
    for (let k = 0; k < 3; k++) {
      const y = 1.38 - k * 0.26;
      const color = k === 1 ? paint.red : paint.green;
      box(board, [0.14, 0.14, 0.07], color, [-0.3, y, 0.01]);
      box(board, [0.5, 0.06, 0.07], paint.silver, [0.14, y + 0.04, 0.01]);
    }
    person(before, [-0.35, FLOOR, 1.4], { size: 0.9 });
    held(before, "phone", [-0.1, 0.72, 1.62]).rotation.y = 0.8;
  },
};

/** The gate holds a change with a violation until it's fixed. */
export const blocked = (activity: Activity | null) =>
  !!activity?.redo && activity.progress < 0.7;

export const SIGNALS: Record<Signal, { color: Color; glow: Color }> = {
  off: { color: new Color(paint.belt), glow: new Color(0, 0, 0) },
  pass: {
    color: new Color(paint.green),
    glow: new Color(paint.green).multiplyScalar(0.7),
  },
  fail: {
    color: new Color(paint.red),
    glow: new Color(paint.red).multiplyScalar(0.7),
  },
};

/** The design gate's curtain of light, which reddens around a violation. */
export function hangCurtain(gate: Station, material: MeshBasicMaterial) {
  const curtain = new Mesh(new PlaneGeometry(1.9, 1.7), material);
  curtain.rotation.y = Math.PI / 2;
  curtain.position.y = 1;
  gate.now.add(curtain);
  const clear = new Color(paint.curtain);
  const alarmed = new Color(paint.blush);
  return (activity: Activity | null) => {
    material.opacity = activity ? 0.45 : 0.24;
    material.color.copy(blocked(activity) ? alarmed : clear);
  };
}
