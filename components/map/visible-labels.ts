import {
  AREAS,
  FEATURE_IDS,
  LABELS,
  LINE,
  SOURCE_IDS,
  isStation,
  stationLabel,
  type Area,
  type Era,
  type FeatureId,
  type OpenArea,
  type Pick,
  type Point,
  type SourceId,
  type StationId,
} from "./places";

/** What the page is showing: the open area, the era, and what's picked. */
export type MapState = {
  area: OpenArea | null;
  era: Era;
  pick: Pick | null;
  /** The area under the pointer, on the map or on its button. */
  over: Area | null;
};

export type MapLabel = { id: string; at: Point } & (
  | { kind: "area"; area: Area }
  | { kind: "station"; station: StationId; step: number }
  | { kind: "source"; source: SourceId }
  | { kind: "feature"; feature: FeatureId }
  | { kind: "tag"; tag: "backlog" | "soon" }
);

const tag = (name: "backlog" | "soon", at: Point) =>
  ({ id: `tag-${name}`, kind: "tag", tag: name, at }) as const;

/** The labels on the map for a state, in the order they stack. */
export function visibleLabels({ area, era, pick }: MapState): MapLabel[] {
  // The other areas keep their names, so the map itself says where to go.
  const labels: MapLabel[] = AREAS.filter((id) => id !== area && !pick).map(
    (id) => ({
      id: `area-${id}`,
      kind: "area",
      area: id,
      at: LABELS.areas[id],
    }),
  );
  if (area === "pipeline") {
    LINE[era].forEach((station, i) => {
      if (pick && pick !== station) return;
      labels.push({
        id: `station-${station}`,
        kind: "station",
        station,
        step: i + 1,
        at: stationLabel(station, era),
      });
    });
    for (const source of SOURCE_IDS) {
      if (era === "before" && source !== "vimui") continue;
      if (pick && pick !== source) continue;
      labels.push({
        id: `source-${source}`,
        kind: "source",
        source,
        at: LABELS.sources[source],
      });
    }
    if (!pick) labels.push(tag("backlog", LABELS.backlog[era]));
  }
  if (area === "features") {
    for (const feature of FEATURE_IDS) {
      labels.push({
        id: `feature-${feature}`,
        kind: "feature",
        feature,
        at: LABELS.features[feature],
      });
    }
    labels.push(tag("soon", LABELS.soon));
  }
  return labels;
}

/** Whether something can be picked in an era: not everything was there. */
export function existsIn(era: Era, pick: Pick) {
  return isStation(pick)
    ? LINE[era].includes(pick)
    : era === "now" || pick === "vimui";
}
