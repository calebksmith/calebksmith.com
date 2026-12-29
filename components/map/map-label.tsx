import Link from "next/link";
import type { PointerEvent, Ref } from "react";

import { cn, Icon } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import type { FeatureStudy } from "./feature-cards";
import styles from "./map.module.css";
import type { Area, Era, FeatureId, OpenArea, Pick } from "./places";
import type { MapLabel } from "./visible-labels";

type Pointing = (area: Area) => {
  onPointerEnter: (event: PointerEvent) => void;
  onPointerLeave: () => void;
};

/**
 * One name on the map. A label can be clicked, but not tabbed to: everything
 * it does is also in the area buttons and the panel, in a sensible order.
 */
export function MapLabelView({
  ref,
  label,
  era,
  copy,
  picked,
  away,
  studies,
  studio,
  onArea,
  onPick,
  pointing,
}: {
  ref: Ref<HTMLElement>;
  label: MapLabel;
  era: Era;
  copy: Messages["map"];
  picked: Pick | null;
  /** Names an area other than the open one, so it steps back a little. */
  away: boolean;
  studies: Record<FeatureId, FeatureStudy>;
  /** The studio's own site. */
  studio: string;
  onArea: (area: OpenArea) => void;
  onPick: (pick: Pick) => void;
  pointing: Pointing;
}) {
  const shared = { ref: ref as Ref<never>, tabIndex: -1 };

  switch (label.kind) {
    case "area": {
      const { area } = label;
      const looks = cn(styles.label, styles.areaLabel, away && styles.away);
      return area === "studio" ? (
        <a
          {...shared}
          href={studio}
          target="_blank"
          rel="noreferrer noopener"
          className={looks}
          {...pointing(area)}
        >
          <span>
            {copy.areas.studio}
            <Icon name="external" />
          </span>
        </a>
      ) : (
        <button
          {...shared}
          type="button"
          className={looks}
          onClick={() => onArea(area)}
          {...pointing(area)}
        >
          <span>{copy.areas[area]}</span>
        </button>
      );
    }
    case "station":
      return (
        <button
          {...shared}
          type="button"
          data-on={picked === label.station || undefined}
          className={cn(styles.label, styles.small, styles.step)}
          onClick={() => onPick(label.station)}
        >
          <span>
            {/* Too tight for names on a phone, so there it's the number. */}
            <b>{label.step}</b>
            <i>{copy.pipeline.steps[era][label.station]?.name}</i>
          </span>
        </button>
      );
    case "source":
      return (
        <button
          {...shared}
          type="button"
          data-on={picked === label.source || undefined}
          data-tool={label.source}
          className={cn(styles.label, styles.small, styles.tool)}
          onClick={() => onPick(label.source)}
        >
          <span>{copy.pipeline.sources[era][label.source]?.name}</span>
        </button>
      );
    case "feature":
      return (
        <Link
          {...shared}
          href={studies[label.feature].href}
          transitionTypes={["nav-forward"]}
          className={cn(styles.label, styles.small)}
        >
          <span>{studies[label.feature].name}</span>
        </Link>
      );
    case "tag":
      return (
        <span ref={ref} className={cn(styles.label, styles.tag)}>
          <span>
            {label.tag === "backlog" ? copy.backlog : copy.features.soon}
          </span>
        </span>
      );
  }
}
