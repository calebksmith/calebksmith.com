import {
  BACKLOG,
  LINE,
  ROW,
  STATIONS,
  STATION_IDS,
  type Era,
  type StationId,
} from "../places";

/**
 * How work moves through the factory: the route, how long each step holds an
 * item, and what gets turned away. Plain arithmetic over time, so it runs (and
 * is tested) without drawing anything.
 */

/** A spot on the floor. */
export type Spot = readonly [x: number, z: number];

/** The shipping door on the front wall. */
export const DOOR = -10;

const spotOf = (id: StationId): Spot => [STATIONS[id].x, STATIONS[id].z];
const spots = Object.fromEntries(
  STATION_IDS.map((id) => [id, spotOf(id)]),
) as Record<StationId, Spot>;

/** The belt, in order. Stations sit on it. */
export const ROUTE: readonly Spot[] = [
  [-23, ROW.back],
  spots.sorter,
  spots.prototype,
  spots.tests,
  [-0.8, ROW.back],
  spots.handoff,
  [-0.8, ROW.middle],
  spots.code,
  spots.gate,
  spots.review,
  [-17, ROW.middle],
  spots.qa,
  [-17, ROW.front],
  spots.release,
  [DOOR, ROW.front],
  [DOOR, 4.6],
];

const stationAt = (spot: Spot) => STATION_IDS.find((id) => spots[id] === spot);

/**
 * Outside the door the line splits: each feature turns off to the group it was
 * built for, and joins the stack there.
 */
export const DELIVERIES: readonly { path: readonly Spot[]; pallet: Spot }[] = [
  {
    path: [
      [-13.4, 4.6],
      [-13.4, 6.9],
    ],
    pallet: [-13.4, 8.2],
  },
  {
    path: [
      [1.2, 4.6],
      [1.2, 8.3],
    ],
    pallet: [1.2, 9.6],
  },
];

/** Belt speed, how long a step takes, and the gap between new items. */
export const PACE: Record<Era, { speed: number; hold: number; every: number }> =
  {
    now: { speed: 3.2, hold: 0.8, every: 2.6 },
    before: { speed: 1.7, hold: 2.2, every: 3.6 },
  };

/** The closest two items may ride. */
export const SPACE = 1.2;

export type Leg = {
  from: Spot;
  to: Spot;
  start: number;
  end: number;
  /** How far along the whole trip this leg begins, and its own length. */
  behind: number;
  length: number;
  /** Set while an item is held at a station. */
  station?: StationId;
  /** The gate blocked this one until it was fixed. */
  redo?: boolean;
  /** Off the belt, down to the backlog. */
  drop?: boolean;
};

export type Trip = {
  legs: Leg[];
  end: number;
  /** The station that turned it away, if one did. */
  rejectedBy: StationId | null;
  /** The delivery it joins, or null if it never ships. */
  delivery: number | null;
};

const distance = (a: Spot, b: Spot) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** The chance an item is turned away, at the two places that can. */
const TURNED_AWAY: Partial<Record<StationId, number>> = {
  sorter: 0.32,
  tests: 0.2,
};

/** One item's whole trip, as a timeline. */
export function planTrip(
  era: Era,
  delivery: number,
  random: () => number = Math.random,
): Trip {
  const { speed, hold } = PACE[era];
  const legs: Leg[] = [];
  let time = 0;
  let behind = 0;
  const add = (
    from: Spot,
    to: Spot,
    takes: number,
    extra: Pick<Leg, "station" | "redo" | "drop"> = {},
  ) => {
    const length = distance(from, to);
    legs.push({
      from,
      to,
      start: time,
      end: time + takes,
      behind,
      length,
      ...extra,
    });
    time += takes;
    behind += length;
  };

  // Stations that don't exist in this era are only corners of the belt.
  for (let i = 1; i < ROUTE.length; i++) {
    const [from, to] = [ROUTE[i - 1], ROUTE[i]];
    add(from, to, distance(from, to) / speed);
    const station = stationAt(to);
    if (!station || !LINE[era].includes(station)) continue;

    const redo = station === "gate" && random() < 0.4;
    add(to, to, redo ? hold * 2.4 : hold, { station, redo });

    if (random() < (TURNED_AWAY[station] ?? 0)) {
      const pallet: Spot = [
        BACKLOG.x + (random() - 0.5) * 2.1,
        BACKLOG.z + (random() - 0.5) * 0.7,
      ];
      const takes = Math.max(0.9, distance(to, pallet) / speed);
      add(to, pallet, takes, { drop: true });
      return { legs, end: time + 0.6, rejectedBy: station, delivery: null };
    }
  }

  let from = ROUTE[ROUTE.length - 1];
  for (const to of DELIVERIES[delivery].path) {
    add(from, to, distance(from, to) / speed);
    from = to;
  }
  return { legs, end: time, rejectedBy: null, delivery };
}

export const ROUTE_LENGTH = ROUTE.reduce(
  (sum, spot, i) => (i ? sum + distance(ROUTE[i - 1], spot) : 0),
  0,
);

/** Slow in, slow out. */
export const glide = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** Every straight run of belt, for the marks that ride it. */
export type Run = { from: Spot; length: number; way: Spot; start: number };

export function beltRuns(): Run[] {
  const runs: Run[] = [];
  let start = 0;
  const add = (from: Spot, to: Spot) => {
    const length = distance(from, to);
    const way: Spot = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    runs.push({ from, length, way, start });
    start += length;
  };
  for (let i = 1; i < ROUTE.length; i++) add(ROUTE[i - 1], ROUTE[i]);
  const door = start;
  for (const { path } of DELIVERIES) {
    start = door;
    [ROUTE[ROUTE.length - 1], ...path].forEach((spot, i, all) => {
      if (i) add(all[i - 1], spot);
    });
  }
  return runs;
}
