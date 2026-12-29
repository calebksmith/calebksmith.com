"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn, Icon } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { FeatureCards, type FeatureStudy } from "./feature-cards";
import styles from "./map.module.css";
import { MapLabelView } from "./map-label";
import { PICTURE } from "./picture";
import { PipelinePanel } from "./pipeline-panel";
import {
  AREAS,
  isOpenArea,
  type Area,
  type Era,
  type FeatureId,
  type OpenArea,
  type Pick,
} from "./places";
import { createStage, type MapHit, type Stage } from "./stage";
import { existsIn, visibleLabels, type MapState } from "./visible-labels";

const WHOLE: MapState = { area: null, era: "now", pick: null, over: null };

const areaInUrl = (): OpenArea | null => {
  const hash = window.location.hash.slice(1);
  return isOpenArea(hash) ? hash : null;
};

/**
 * The homepage: a map of the work that fills the window.
 *
 * Everything is reachable three ways: the buttons that stay in one place, the
 * labels on the map, and the map itself. Only the buttons and the panel are in
 * the tab order, because the labels repeat them. An area that opens has its own
 * address (`/#features`), so Back, sharing and opening in a new tab all work.
 * The studio doesn't open here: it's a link to its own site, in a new tab.
 *
 * It renders complete on the server: the introduction, the still picture and
 * both panels, links included. Without JavaScript an area button is a
 * plain link to its panel. See `stage.ts` for how the picture moves, and ADR
 * 0011 for why it's built this way.
 */
export function HomeMap({
  copy,
  studies,
  pipelineStudy,
  studio,
  home,
  children,
  menu,
}: {
  copy: Messages["map"];
  studies: Record<FeatureId, FeatureStudy>;
  /** The study the pipeline's own button opens. */
  pipelineStudy: { name: string; href: string };
  /** The studio's own site, and the words that say it opens in a new tab. */
  studio: { href: string; opens: string };
  /** This page's own address, under its locale. */
  home: string;
  /** The introduction. */
  children: ReactNode;
  /** The links and settings beside the area buttons. */
  menu: ReactNode;
}) {
  const router = useRouter();
  const [state, setState] = useState(WHOLE);
  const [live, setLive] = useState(false);
  /** Labels are placed by script, so they only exist once it's running. */
  const [started, setStarted] = useState(false);
  const { area, era, pick, over } = state;

  const stage = useRef<Stage | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLDivElement>(null);
  const labelElements = useRef(new Map<string, HTMLElement>());

  const change = useCallback((next: Partial<MapState>) => {
    setState((before) => ({ ...before, ...next }));
  }, []);

  /** Opens an area, or the whole map, and gives it its own address. */
  const go = useCallback(
    (next: OpenArea | null, then: Pick | null = null) => {
      if (next !== areaInUrl()) {
        window.history.pushState(null, "", next ? `#${next}` : home);
      }
      // The switch to how it ran before AI lives in the pipeline, so leaving
      // the pipeline comes back to now.
      setState((before) => ({
        area: next,
        era: next === "pipeline" ? before.era : "now",
        pick: then,
        over: null,
      }));
      if (next) {
        requestAnimationFrame(() => {
          panels.current
            ?.querySelector<HTMLElement>(`#${next} h2`)
            ?.focus({ preventScroll: true });
        });
      }
    },
    [home],
  );

  const reset = () => {
    stage.current?.straighten();
    go(null);
  };

  // Whatever closed an area (Reset, Escape or the browser's Back button), focus
  // may have been inside it. It goes back out to the button that area opens
  // from, or on to the area that took its place.
  const from = useRef<OpenArea | null>(null);
  useLayoutEffect(() => {
    const last = from.current;
    from.current = area;
    if (!document.activeElement?.closest("[inert]")) return;
    const next = area
      ? panels.current?.querySelector<HTMLElement>(`#${area} h2`)
      : controls.current?.querySelector<HTMLElement>(`[data-area="${last}"]`);
    next?.focus({ preventScroll: true });
  }, [area]);

  // A click on the map: into an area, then onto a step, or into a study.
  const onHit = (hit: MapHit) => {
    if (hit.area === "studio") {
      window.open(studio.href, "_blank", "noreferrer,noopener");
    } else if (hit.area !== area) {
      go(hit.area);
    } else if (area === "pipeline" && hit.pick) {
      change({ pick: pick === hit.pick ? null : hit.pick });
    } else if (hit.feature) {
      router.push(studies[hit.feature].href, {
        transitionTypes: ["nav-forward"],
      });
    }
  };
  const hit = useRef(onHit);
  useLayoutEffect(() => {
    hit.current = onHit;
  });

  useEffect(() => {
    if (!root.current || !picture.current) return;
    const made = createStage(
      {
        root: root.current,
        picture: picture.current,
        fixed: () => [
          ...(controls.current?.querySelectorAll<HTMLElement>("[data-fixed]") ??
            []),
          // Inert while an area is open, and faded out with it.
          ...(intro.current && !intro.current.inert ? [intro.current] : []),
        ],
      },
      {
        onHit: (found) => hit.current(found),
        onOver: (next) =>
          setState((before) =>
            before.over === next ? before : { ...before, over: next },
          ),
        onLive: setLive,
      },
    );
    stage.current = made;
    // An address that names an area opens on it.
    const follow = () =>
      setState((before) => {
        const next = areaInUrl();
        return before.area === next ? before : { ...WHOLE, area: next };
      });
    follow();
    setStarted(true);
    window.addEventListener("popstate", follow);
    window.addEventListener("hashchange", follow);
    return () => {
      window.removeEventListener("popstate", follow);
      window.removeEventListener("hashchange", follow);
      made.dispose();
      stage.current = null;
    };
  }, []);

  const labels = started ? visibleLabels(state) : [];

  // After each render, hand the map its labels and the panel's real height.
  useLayoutEffect(() => {
    const panel =
      area && panels.current?.querySelector<HTMLElement>(`#${area}`);
    stage.current?.show(
      state,
      labels.flatMap((label) => {
        const element = labelElements.current.get(label.id);
        return element ? [{ label, element }] : [];
      }),
      panel ? panel.offsetHeight : 0,
    );
  });

  // Escape steps back out: from a picked step to the area, then to the map.
  useEffect(() => {
    if (!area) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector(":popover-open")) return;
      if (pick) change({ pick: null });
      else go(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [area, pick, change, go]);

  const setEra = (next: Era) =>
    change({ era: next, pick: pick && existsIn(next, pick) ? pick : null });

  /**
   * A closed panel is out of reach while it slides away. Only once script is
   * running: without it, the address opens a panel, and its links have to work.
   */
  const closed = (id: OpenArea) => started && area !== id;

  /** Pointing at an area's button or name brings that area forward. */
  const pointing = (id: Area) => ({
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType !== "touch") change({ over: id });
    },
    onPointerLeave: () => change({ over: null }),
  });

  return (
    <div
      data-slot="map"
      data-area={area ?? undefined}
      data-era={era}
      data-live={live || undefined}
      className={styles.map}
    >
      <div ref={root} className={styles.stage}>
        <div ref={picture} className={styles.picture}>
          <Image
            src={live ? PICTURE.src.now : PICTURE.src[era]}
            alt={copy.alt}
            width={PICTURE.width}
            height={PICTURE.height}
            sizes="(max-width: 860px) 96vw, 75vw"
            loading="eager"
            fetchPriority="high"
            draggable={false}
          />
        </div>
      </div>

      <div ref={intro} className={styles.intro} inert={area !== null}>
        {children}
      </div>

      <div className={styles.labels} aria-hidden="true">
        {labels.map((label) => (
          <MapLabelView
            key={label.id}
            ref={(element) => {
              if (element) labelElements.current.set(label.id, element);
              else labelElements.current.delete(label.id);
            }}
            label={label}
            era={era}
            copy={copy}
            picked={pick}
            away={area !== null && label.kind === "area" && label.area !== over}
            studies={studies}
            studio={studio.href}
            onArea={go}
            onPick={(next) => change({ pick: pick === next ? null : next })}
            pointing={pointing}
          />
        ))}
      </div>

      <div ref={controls} className={styles.controls}>
        <button
          type="button"
          inert={!area}
          data-fixed={area ? "" : undefined}
          className={cn(styles.glass, styles.reset)}
          onClick={reset}
        >
          <Icon name="undo" />
          <span>{copy.reset}</span>
        </button>
        <nav
          aria-label={copy.areasLabel}
          data-fixed=""
          className={cn(styles.glass, styles.bar, styles.areas)}
        >
          {AREAS.map((id) =>
            id === "studio" ? (
              <a
                key={id}
                href={studio.href}
                target="_blank"
                rel="noreferrer noopener"
                {...pointing(id)}
              >
                {copy.areas[id]}
                <Icon name="external" />
                <span className="sr-only"> {studio.opens}</span>
              </a>
            ) : (
              <a
                key={id}
                href={`#${id}`}
                data-area={id}
                aria-current={area === id ? "true" : undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  if (area === id) change({ pick: null });
                  else go(id);
                }}
                {...pointing(id)}
              >
                {copy.areas[id]}
              </a>
            ),
          )}
        </nav>
        {menu}
      </div>

      <p className={styles.hint} aria-hidden={area !== null}>
        {live ? copy.hint.turns : copy.hint.still}
      </p>

      <div ref={panels}>
        <section
          id="pipeline"
          aria-label={copy.areas.pipeline}
          inert={closed("pipeline")}
          data-open={area === "pipeline" || undefined}
          className={cn(styles.panel, styles.sheet)}
        >
          <div className={styles.scroll}>
            <PipelinePanel
              copy={copy}
              era={era}
              pick={pick}
              study={pipelineStudy}
              onEra={setEra}
              onPick={(next) => change({ pick: pick === next ? null : next })}
            />
          </div>
        </section>
        <section
          id="features"
          aria-label={copy.areas.features}
          inert={closed("features")}
          data-open={area === "features" || undefined}
          className={styles.panel}
        >
          <h2 tabIndex={-1} className="sr-only">
            {copy.areas.features}
          </h2>
          <FeatureCards
            copy={copy.features}
            studies={studies}
            open={area === "features"}
          />
        </section>
      </div>
    </div>
  );
}
