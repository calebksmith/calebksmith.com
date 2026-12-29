import { Vector3 } from "three";

import { BACKLOG, LINE, STATIONS, type Era, type StationId } from "../places";
import { WORK_KINDS, type WorkKind } from "../work-kinds";
import type { Item, Items } from "./items";
import {
  DELIVERIES,
  PACE,
  ROUTE_LENGTH,
  SPACE,
  glide,
  planTrip,
  type Trip,
} from "./line";
import type { Activity } from "./stations";
import { TAILGATE, type buildTruck } from "./truck";
import type { Screen } from "./yard";

/** An item part way along its trip. */
type Rider = Trip & {
  item: Item;
  age: number;
  /** How far along the belt, or Infinity once it's off it. */
  distance: number;
  /** Where on the dock it started. */
  from: Vector3;
  /** Held up behind the item ahead. */
  queued: boolean;
};

type Flight = {
  item: Item;
  from: Vector3;
  to: Vector3;
  time: number;
  takes: number;
  arc: number;
  grow: [from: number, to: number];
  done: () => void;
};

type Stack = {
  slots: (Item | null)[];
  screens: Screen[];
  /** The next screen to light, and the wait before the next one goes. */
  turn: number;
  wait: number;
};

/** The dock's five spots. */
const DOCK = [
  [-22.4, -11.6],
  [-22.6, -10],
  [-21.6, -11.8],
  [-22.2, -10.8],
  [-21.4, -9.5],
].map(([x, z]) => new Vector3(x, 0.42, z));

/** How a delivery's boxes stack: four on the pallet and two on top. */
const STACK = [
  [-0.42, -0.42, 0],
  [0.42, -0.42, 0],
  [-0.42, 0.42, 0],
  [0.42, 0.42, 0],
  [-0.3, -0.05, 1],
  [0.5, 0.1, 1],
] as const;
const STACK_SCALE = 0.86;
/** How full a stack gets, and what stays when the rest goes to work. */
const ROOM: Record<Era, number> = { now: 6, before: 2 };
const KEEP: Record<Era, number> = { now: 4, before: 1 };

const lift = (kind: WorkKind) => (kind === "refinement" ? 0.1 : 0);

/**
 * Everything that moves through the factory. Linear's truck fills the dock,
 * the line takes the item that has waited longest, and what survives becomes
 * a feature, joins a stack in the yard, and lights a screen when it's used.
 */
export class Floor {
  /** What each station is doing, read by its machine. */
  readonly activity = new Map<StationId, Activity>();
  /** How brightly each screen in the yard glows, from 0 to 1. */
  readonly glow = new Map<Screen, number>();

  private readonly riders: Rider[] = [];
  private readonly flights: Flight[] = [];
  /** What stands still on the line under reduced motion. */
  private readonly arranged: Item[] = [];
  private readonly stacks: Stack[];
  private readonly dock: (Item | null)[] = DOCK.map(() => null);
  private readonly waiting: { item: Item; spot: number; ready: boolean }[] = [];
  private lastKind: WorkKind | null = null;
  private nextDelivery = 0;
  private untilNext = 0;

  constructor(
    private readonly items: Items,
    private readonly truck: ReturnType<typeof buildTruck>,
    screens: Screen[][],
    private era: Era,
    private readonly random: () => number = Math.random,
  ) {
    this.stacks = screens.map((group) => {
      for (const screen of group) this.glow.set(screen, 0);
      return { slots: STACK.map(() => null), screens: group, turn: 0, wait: 0 };
    });
  }

  /** Clears the line and starts again, as it runs in an era. */
  restart(era: Era, still: boolean) {
    this.era = era;
    const docked = new Set(this.waiting.map(({ item }) => item));
    for (const { item, to } of this.flights) {
      // Whatever was hopping off the truck lands on the dock.
      if (docked.has(item)) item.at.copy(to);
      else this.items.remove(item);
    }
    for (const { item } of this.riders) this.items.remove(item);
    for (const item of this.arranged) this.items.remove(item);
    for (const stack of this.stacks) {
      stack.wait = 0;
      for (const item of stack.slots) if (item) this.items.remove(item);
      stack.slots.fill(null);
    }
    for (const held of this.waiting) held.ready = true;
    this.riders.length = 0;
    this.flights.length = 0;
    this.arranged.length = 0;
    this.activity.clear();
    this.untilNext = 0;
    this.fillStacks(still ? (era === "now" ? 5 : 1) : KEEP[era]);
    if (still) this.arrange();
  }

  /** Reduced motion: one still item at each step, and a full dock. */
  private arrange() {
    this.dock.forEach((item, spot) => {
      if (!item) this.stock(spot);
    });
    this.truck.park();
    const line = LINE[this.era];
    line.forEach((id, i) => {
      const { x, z } = STATIONS[id];
      const made = i >= line.indexOf("code");
      const work = made ? "feature" : WORK_KINDS[i];
      const draft = id === "prototype" || id === "tests";
      const at = new Vector3(x, made ? 0.6 : 0.5, z);
      this.arranged.push(this.items.add(work, at, { draft }));
    });
    for (const { path } of DELIVERIES) {
      const at = new Vector3(path[0][0], 0.6, 5.6);
      this.arranged.push(this.items.add("feature", at));
    }
  }

  step(seconds: number) {
    this.truck.step(seconds, this.waiting.length, () => {
      const spot = this.dock.indexOf(null);
      if (spot < 0) return false;
      this.stock(spot, true);
      return true;
    });
    this.holdQueue();
    this.release(seconds);
    this.ride(seconds);
    this.fly(seconds);
    this.use(seconds);
  }

  // -- The dock -------------------------------------------------------------

  /** Never two alike in a row. */
  private pickKind(): WorkKind {
    const kinds = WORK_KINDS.filter((kind) => kind !== this.lastKind);
    this.lastKind = kinds[Math.floor(this.random() * kinds.length)];
    return this.lastKind;
  }

  private stock(spot: number, offTruck = false) {
    const kind = this.pickKind();
    const to = DOCK[spot].clone();
    to.y += lift(kind);
    const { x, y, z } = TAILGATE;
    const item = this.items.add(kind, offTruck ? new Vector3(x, y, z) : to);
    const held = { item, spot, ready: !offTruck };
    this.dock[spot] = item;
    this.waiting.push(held);
    if (offTruck) {
      this.send(item, to, {
        takes: 0.55,
        arc: 1.1,
        done: () => (held.ready = true),
      });
    }
  }

  // -- The line -------------------------------------------------------------

  /** Nothing rides into the item ahead: when one is held, the rest wait. */
  private holdQueue() {
    this.riders.forEach((rider, i) => {
      rider.queued =
        rider.distance < ROUTE_LENGTH &&
        this.riders.some((ahead, j) => {
          const gap = ahead.distance - rider.distance;
          return j < i && gap >= 0 && gap < SPACE;
        });
    });
  }

  /** The item that has waited longest goes next. */
  private release(seconds: number) {
    this.untilNext -= seconds;
    const next = this.waiting[0];
    if (this.untilNext > 0 || !next?.ready) return;
    if (this.riders.some((rider) => rider.distance < SPACE)) return;
    this.untilNext = PACE[this.era].every;
    this.waiting.shift();
    this.dock[next.spot] = null;
    const trip = planTrip(this.era, this.nextDelivery, this.random);
    if (trip.delivery !== null) {
      this.nextDelivery = (this.nextDelivery + 1) % DELIVERIES.length;
    }
    this.riders.push({
      ...trip,
      item: next.item,
      age: 0,
      distance: 0,
      from: next.item.at.clone(),
      queued: false,
    });
  }

  private ride(seconds: number) {
    this.activity.clear();
    for (let i = this.riders.length - 1; i >= 0; i--) {
      const rider = this.riders[i];
      const { item, legs } = rider;
      if (!rider.queued) rider.age += seconds;
      const last = legs[legs.length - 1];
      const leg = legs.find(({ end }) => rider.age < end) ?? last;
      const share = Math.min(
        1,
        Math.max(0, (rider.age - leg.start) / (leg.end - leg.start)),
      );
      const moved = leg.station ? 0 : glide(share);
      const x = leg.from[0] + (leg.to[0] - leg.from[0]) * moved;
      const z = leg.from[1] + (leg.to[1] - leg.from[1]) * moved;
      const onHeap = this.era === "before" ? 1.5 * share : 0;
      const y = leg.drop
        ? 0.55 + onHeap + 1.6 * Math.sin(share * Math.PI)
        : item.kind === "feature"
          ? 0.6
          : 0.5;
      item.at.set(x, y, z);
      rider.distance = leg.drop ? Infinity : leg.behind + leg.length * moved;

      if (leg.station) {
        this.activity.set(leg.station, {
          progress: share,
          failed: rider.rejectedBy === leg.station,
          redo: !!leg.redo,
        });
        if (share > 0.5) this.change(item, leg.station);
      }
      if (rider.age < 0.45) {
        // Up from the dock onto the belt
        const hop = rider.age / 0.45;
        item.at.lerpVectors(rider.from, item.at.clone(), glide(hop));
        item.at.y += 0.5 * Math.sin(hop * Math.PI);
      }
      if (rider.age > last.end) {
        item.scale = Math.max(0, 1 - (rider.age - last.end) / 0.6);
      }
      if (rider.age >= rider.end) {
        this.riders.splice(i, 1);
        if (rider.delivery === null) this.items.remove(item);
        else this.arrive(this.stacks[rider.delivery], item, rider.delivery);
      }
    }
  }

  /** The prototype puts work on a screen, and code makes it a feature. */
  private change(item: Item, station: StationId) {
    if (station === "prototype" && item.kind !== "feature") item.draft = true;
    if (station === "code" && item.kind !== "feature") {
      item.kind = "feature";
      item.draft = false;
    }
  }

  // -- The yard -------------------------------------------------------------

  private slotAt(delivery: number, slot: number) {
    const [x, z] = DELIVERIES[delivery].pallet;
    const [dx, dz, level] = STACK[slot];
    return new Vector3(x + dx, 0.6 + level * 0.52, z + dz);
  }

  private fillStacks(count: number) {
    this.stacks.forEach((stack, delivery) => {
      for (let slot = 0; slot < count; slot++) {
        const at = this.slotAt(delivery, slot);
        stack.slots[slot] = this.items.add("feature", at, {
          scale: STACK_SCALE,
        });
      }
    });
  }

  private arrive(stack: Stack, item: Item, delivery: number) {
    item.scale = 1;
    const slot = stack.slots.indexOf(null);
    if (slot < 0 || slot >= ROOM[this.era]) {
      this.putToUse(stack, item);
      return;
    }
    stack.slots[slot] = item;
    this.send(item, this.slotAt(delivery, slot), {
      takes: 0.7,
      arc: 0.7,
      scale: STACK_SCALE,
      done: () => {
        const full = stack.slots.slice(0, ROOM[this.era]).every(Boolean);
        if (full) stack.wait = 1.2;
      },
    });
  }

  /** A feature flies into one of its group's screens, which lights up. */
  private putToUse(stack: Stack, item: Item) {
    const screen = stack.screens[stack.turn++ % stack.screens.length];
    this.send(item, screen.at, {
      takes: 1,
      arc: 1.3,
      scale: 0.12,
      done: () => {
        this.items.remove(item);
        this.glow.set(screen, 1);
      },
    });
  }

  private use(seconds: number) {
    for (const stack of this.stacks) {
      if (stack.wait > 0 && (stack.wait -= seconds) <= 0) {
        const top = stack.slots.findLastIndex(Boolean);
        const item = stack.slots[top];
        if (item && top >= KEEP[this.era]) {
          stack.slots[top] = null;
          this.putToUse(stack, item);
          if (top > KEEP[this.era]) stack.wait = 0.5;
        }
      }
    }
    for (const [screen, glow] of this.glow) {
      if (glow > 0) this.glow.set(screen, Math.max(0, glow - seconds / 1.4));
    }
  }

  // -- Things in the air ----------------------------------------------------

  private send(
    item: Item,
    to: Vector3,
    {
      takes,
      arc,
      scale = item.scale,
      done,
    }: { takes: number; arc: number; scale?: number; done: () => void },
  ) {
    this.flights.push({
      item,
      from: item.at.clone(),
      to,
      time: 0,
      takes,
      arc,
      grow: [item.scale, scale],
      done,
    });
  }

  private fly(seconds: number) {
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const flight = this.flights[i];
      const { item, from, to, arc, grow } = flight;
      flight.time = Math.min(1, flight.time + seconds / flight.takes);
      const share = glide(flight.time);
      item.at.lerpVectors(from, to, share);
      item.at.y += arc * Math.sin(share * Math.PI);
      item.scale = grow[0] + (grow[1] - grow[0]) * share;
      if (flight.time >= 1) {
        this.flights.splice(i, 1);
        flight.done();
      }
    }
  }
}

/**
 * The backlog: a handful of items now, and a heap about to spill off the
 * pallet before AI. `size` runs from 0 to 1 as one replaces the other.
 */
export class Backlog {
  private readonly parts: { item: Item; rest: Vector3; era: Era }[] = [];

  constructor(items: Items) {
    const add = (
      era: Era,
      kind: WorkKind,
      [x, y, z]: readonly [number, number, number],
      turn: number,
      tilt = 0,
    ) => {
      const rest = new Vector3(x, y, z);
      const item = items.add(kind, rest, {
        turn: Math.max(-0.5, Math.min(0.5, turn * 0.4)),
        tilt,
      });
      this.parts.push({ item, rest, era });
    };

    add("now", "idea", [-0.9, 0.22, -0.25], -1.8);
    add("now", "request", [-0.3, 0.22, 0.2], -0.6);
    add("now", "bug", [0.35, 0.22, -0.2], 0.7);
    add("now", "refinement", [0.95, 0.22, 0.15], 1.9);
    add("now", "request", [-0.4, 0.62, 0.05], -0.8);

    const mix: WorkKind[] = [
      "request",
      "idea",
      "refinement",
      "request",
      "bug",
      "idea",
      "request",
      "refinement",
      "bug",
    ];
    const noise = (n: number) => {
      const value = Math.sin(n * 12.9898) * 43758.5453;
      return value - Math.floor(value) - 0.5;
    };
    let n = 0;
    const LAYERS = [
      [6, 3],
      [5, 3],
      [5, 2],
      [3, 2],
      [2, 1],
    ];
    LAYERS.forEach(([across, deep], layer) => {
      for (let a = 0; a < across; a++) {
        for (let b = 0; b < deep; b++, n++) {
          const x = (a - (across - 1) / 2) * 0.47 + noise(n) * 0.12;
          const z = (b - (deep - 1) / 2) * 0.44 + noise(n + 50) * 0.12;
          const tilt = layer ? noise(n + 20) * 0.5 : 0;
          const kind = mix[(n * 4 + layer) % mix.length];
          const at = [x, 0.2 + layer * 0.36, z] as const;
          add("before", kind, at, noise(n + 9) * 2, tilt);
        }
      }
    });
    // Three hanging over the edge
    add("before", "request", [1.42, 0.3, 0.3], 0.4, 0.45);
    add("before", "request", [-1.42, 0.32, 0.1], -0.5, -0.45);
    add("before", "bug", [0.5, 0.3, 0.74], 0.8, 0.4);
  }

  /** `charge` runs from 0, before AI, to 1, now. */
  settle(charge: number) {
    for (const { item, rest, era } of this.parts) {
      const size = era === "now" ? charge : 1 - charge;
      item.hidden = size < 0.02;
      item.scale = 0.72 * size;
      item.at.set(
        BACKLOG.x + rest.x * size,
        0.3 + rest.y * size,
        BACKLOG.z + rest.z * size,
      );
    }
  }
}
