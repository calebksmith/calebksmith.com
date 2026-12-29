/**
 * Where everything stands on the map, in map units.
 *
 * Shared by the 3D scene, which builds things at these spots, and by the
 * interface over it, which puts a label at the same spot whether or not the 3D
 * code ever loads. So it is plain data: nothing here imports three.js.
 *
 * x runs left to right, z runs back to front, y is height.
 */

export type Point = { x: number; y: number; z: number };

export const AREAS = ["pipeline", "features", "studio"] as const;
export type Area = (typeof AREAS)[number];

/** The areas that open on the map. The studio is a link to its own site. */
export type OpenArea = Exclude<Area, "studio">;

/** Whether an address's hash names an area that opens. */
export function isOpenArea(value: string): value is OpenArea {
  return value !== "studio" && (AREAS as readonly string[]).includes(value);
}

/** How the factory ran before AI, and how it runs now. */
export type Era = "before" | "now";

/** The three rows of the line, back to front. */
export const ROW = { back: -10.6, middle: -2.8, front: 0.6 } as const;

export const STATION_IDS = [
  "sorter",
  "prototype",
  "tests",
  "code",
  "gate",
  "review",
  "release",
  "handoff",
  "qa",
] as const;
export type StationId = (typeof STATION_IDS)[number];

/** Each station's spot on the floor. The last two only ran before AI. */
export const STATIONS: Record<
  StationId,
  {
    x: number;
    z: number;
    /** Uses AI now, so it glows. */
    ai?: true;
    /** Only there before AI, on a short run between rows, turned to face out. */
    beforeOnly?: true;
    /** The top of the machine in each era, where its label sits. */
    top: Record<Era, number>;
  }
> = {
  sorter: { x: -17.8, z: ROW.back, top: { before: 2.53, now: 2.53 } },
  prototype: {
    x: -10.2,
    z: ROW.back,
    ai: true,
    top: { before: 3.16, now: 2.83 },
  },
  tests: { x: -2.6, z: ROW.back, ai: true, top: { before: 1.93, now: 1.93 } },
  code: { x: -2.7, z: ROW.middle, ai: true, top: { before: 2.18, now: 2.18 } },
  gate: { x: -9.9, z: ROW.middle, ai: true, top: { before: 1.9, now: 2.64 } },
  review: {
    x: -15.2,
    z: ROW.middle,
    ai: true,
    top: { before: 2, now: 2.77 },
  },
  release: { x: -11.6, z: ROW.front, top: { before: 1.63, now: 1.35 } },
  handoff: {
    x: -0.8,
    z: (ROW.back + ROW.middle) / 2,
    beforeOnly: true,
    top: { before: 1.9, now: 1.9 },
  },
  qa: {
    x: -17,
    z: (ROW.middle + ROW.front) / 2,
    beforeOnly: true,
    top: { before: 1.75, now: 1.75 },
  },
};

/** The order work moves through the stations. */
export const LINE: Record<Era, readonly StationId[]> = {
  now: ["sorter", "prototype", "tests", "code", "gate", "review", "release"],
  before: [
    "sorter",
    "prototype",
    "tests",
    "handoff",
    "code",
    "gate",
    "review",
    "qa",
    "release",
  ],
};

/** The three things that power the line. */
export const SOURCE_IDS = ["vimui", "guardrails", "agents"] as const;
export type SourceId = (typeof SOURCE_IDS)[number];

/** Which sources each AI step runs on. */
export const FEEDS: Partial<Record<StationId, readonly SourceId[]>> = {
  prototype: ["vimui", "agents"],
  tests: ["agents"],
  code: ["vimui", "guardrails", "agents"],
  gate: ["guardrails", "agents"],
  review: ["agents"],
};

/** The power yard beside the factory: one line, parallel with its side wall. */
export const POWER = {
  vimui: { x: -24.1, z: -4.3 },
  agents: { x: -24.1, z: 1.1 },
} as const;

/** Something picked in the pipeline: a step on the line or a source. */
export type Pick = StationId | SourceId;

export function isStation(pick: Pick): pick is StationId {
  return (STATION_IDS as readonly string[]).includes(pick);
}

/** The backlog's pallet, in the middle of the factory floor. */
export const BACKLOG = { x: -5.5, z: -8.3 } as const;

/** The yard's three pads: two shipped features and one still being built. */
export const PADS = [
  { x: -12.7, z: 10, width: 9.6 },
  { x: 0.6, z: 10, width: 12 },
  { x: 12.7, z: 10, width: 7.4 },
] as const;

/** The two features a study covers, on the first two pads. */
export const FEATURE_IDS = ["daily-movement", "content-sharing"] as const;
export type FeatureId = (typeof FEATURE_IDS)[number];

/** The feature whose pad a spot on the ground is on, give or take a step. */
export function featureAt({ x, z }: { x: number; z: number }) {
  return FEATURE_IDS.find((_, i) => {
    const pad = PADS[i];
    return Math.abs(x - pad.x) < 6.2 && Math.abs(z - pad.z) < 5;
  });
}

/** The plate everything stands on. */
export const PLATE = { width: 51.3, depth: 31, x: -2.65 } as const;

/** Where one area ends and the next starts, on the ground. */
export const EDGE = { front: 4, side: 2.3 } as const;

export function areaAt({ x, z }: { x: number; z: number }): Area {
  if (z > EDGE.front) return "features";
  return x > EDGE.side ? "studio" : "pipeline";
}

/** Whether a spot on the ground is on the plate at all. */
export function onPlate({ x, z }: { x: number; z: number }) {
  return (
    Math.abs(x - PLATE.x) <= PLATE.width / 2 && Math.abs(z) <= PLATE.depth / 2
  );
}

const at = (x: number, y: number, z: number): Point => ({ x, y, z });

/** Where each label is pinned. */
export const LABELS = {
  areas: {
    pipeline: at(-14, 2.9, -13),
    features: at(2.5, 4.8, 8),
    studio: at(12, 6.6, -8),
  } satisfies Record<Area, Point>,
  sources: {
    // Off the tower's lower left, clear of its logo and of the truck's dock.
    vimui: at(POWER.vimui.x - 4.3, 1.5, POWER.vimui.z + 1.1),
    guardrails: at(-6.2, 0.85, ROW.middle),
    agents: at(POWER.agents.x, 2.7, POWER.agents.z),
  } satisfies Record<SourceId, Point>,
  backlog: {
    now: at(BACKLOG.x, 1.2, BACKLOG.z),
    before: at(BACKLOG.x, 2.8, BACKLOG.z),
  } satisfies Record<Era, Point>,
  features: {
    "daily-movement": at(-12.4, 3.4, 9.6),
    "content-sharing": at(1.6, 4.6, 10),
  } satisfies Record<FeatureId, Point>,
  soon: at(PADS[2].x, 3.6, PADS[2].z - 0.2),
} as const;

export function stationLabel(id: StationId, era: Era): Point {
  const { x, z, top } = STATIONS[id];
  return at(x, top[era], z);
}

/** Where each case study lives on the map. */
export const STUDY_SPOTS: Record<string, Point> = {
  "daily-movement": at(PADS[0].x, 1, PADS[0].z),
  "content-sharing": at(PADS[1].x, 1, PADS[1].z),
  "design-system": at(POWER.vimui.x, 1, POWER.vimui.z),
};
