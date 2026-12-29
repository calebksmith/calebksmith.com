import {
  HOME_TURN,
  groundAt,
  project,
  restingView,
  scaleOf,
  sheetGap,
  type View,
  type Viewport,
} from "./camera";
import { openCanvas } from "./capable";
import { spread, type LabelBox } from "./labels";
import { PICTURE } from "./picture";
import {
  areaAt,
  featureAt,
  isStation,
  onPlate,
  type Area,
  type FeatureId,
  type Pick,
} from "./places";
import { createQuality, type Quality } from "./quality";
import type { MapScene } from "./scene";
import type { MapLabel, MapState } from "./visible-labels";

/** What a click on the map landed on. */
export type MapHit = { area: Area; pick?: Pick; feature?: FeatureId };

type Parts = {
  /** The map's own box: the whole window. It takes the pointer. */
  root: HTMLElement;
  picture: HTMLElement;
  /** What labels must keep clear of: the controls and the introduction. */
  fixed: () => HTMLElement[];
};

type Events = {
  onHit: (hit: MapHit) => void;
  onOver: (area: Area | null) => void;
  /** The 3D map took over from the picture, or gave it back. */
  onLive: (live: boolean) => void;
};

export type Stage = {
  /** Shows a new state, with its labels' elements and the panel's height. */
  show: (
    state: MapState,
    labels: { label: MapLabel; element: HTMLElement }[],
    panel: number,
  ) => void;
  /** Turns the map back to where it started. */
  straighten: () => void;
  dispose: () => void;
};

type Pinned = LabelBox & { label: MapLabel; element: HTMLElement };

/**
 * The scene outlives the page, so coming back from a case study is instant.
 * Only one exists, and only one stage draws it at a time.
 */
let kept: Promise<MapScene | null> | null = null;

/** Waits until the page itself is done and the browser has a quiet moment. */
function whenQuiet(signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const rest = () => {
      if (signal.aborted) return;
      if ("requestIdleCallback" in window) {
        requestIdleCallback(() => resolve(), { timeout: 1500 });
      } else setTimeout(resolve, 200);
    };
    if (document.readyState === "complete") rest();
    else window.addEventListener("load", rest, { once: true, signal });
  });
}

async function loadScene(still: boolean) {
  const opened = openCanvas();
  if (!opened) return null;
  const { createScene } = await import("./scene");
  return createScene({ ...opened, still });
}

const stillness = "(prefers-reduced-motion: reduce)";
const wantsStill = () =>
  window.matchMedia(stillness).matches ||
  document.documentElement.dataset.motion === "reduce";

const pageColor = () =>
  getComputedStyle(document.documentElement)
    .getPropertyValue("--ck-background")
    .trim();

/**
 * Runs the map: where the camera is, where the labels sit, what a click means,
 * and which picture is showing. It works from the first moment with the still
 * picture and swaps in the 3D scene when that's ready, at the same angle and
 * size. React renders the labels and panels; this only moves them, so a frame
 * never waits on a render.
 */
export function createStage(parts: Parts, events: Events): Stage {
  const { root, picture } = parts;
  const gone = new AbortController();
  const { signal } = gone;

  let state: MapState = { area: null, era: "now", pick: null, over: null };
  let viewport: Viewport = { width: 1, height: 1 };
  let panel = 0;
  let pins: Pinned[] = [];
  let fixed: LabelBox[] = [];

  let still = wantsStill();
  let scene: MapScene | null = null;
  const quality = createQuality(window.devicePixelRatio);
  let view: View = { ...restingView(state, viewport), turn: HOME_TURN };
  /** Turning back to the opening angle, after Reset. */
  let homing = false;
  let first = true;

  let request = 0;
  let last = 0;
  let drawn = 0;
  let time = 0;
  let awakeUntil = 0;

  // -- Moving ---------------------------------------------------------------

  /** Moves the view toward its goal. Returns whether it's still on its way. */
  const follow = (seconds: number) => {
    // Close up, the picture would only blur, so there it stays on the area.
    const goal = restingView(
      scene ? state : { area: state.area, pick: null },
      viewport,
      panel,
    );
    const pull = still || first ? 1 : 1 - 0.0015 ** seconds;
    let far = 0;
    const toward = (from: number, to: number, close: number) => {
      const next = from + (to - from) * pull;
      if (Math.abs(to - next) < close) return to;
      far++;
      return next;
    };
    const { target, shift } = view;
    view = {
      target: {
        x: toward(target.x, goal.target.x, 0.002),
        y: toward(target.y, goal.target.y, 0.002),
        z: toward(target.z, goal.target.z, 0.002),
      },
      zoom: toward(view.zoom, goal.zoom, 0.0005),
      shift: {
        x: toward(shift.x, goal.shift.x, 0.05),
        y: toward(shift.y, goal.shift.y, 0.05),
      },
      turn: homing ? toward(view.turn, HOME_TURN, 0.001) : view.turn,
    };
    if (view.turn === HOME_TURN) homing = false;
    first = false;
    return far > 0;
  };

  /** Pins each label just above its spot, on screen and clear of the rest. */
  const pin = () => {
    const { width, height } = viewport;
    const lip = height - (panel ? panel + sheetGap(viewport) : 0);
    const near: Pinned[] = [];
    for (const label of pins) {
      const spot = project(label.label.at, view, viewport);
      const half = label.w / 2 + 8;
      const { kind } = label.label;
      const onScreen = spot.x > -half && spot.x < width + half;
      label.x = onScreen
        ? Math.min(width - half, Math.max(half, spot.x))
        : spot.x;
      label.y = spot.y - label.h / 2 - (kind === "tag" ? 10 : 5);
      if (state.area) {
        // Half under the panel: sit just above it instead.
        const lowest = lip - label.h / 2 - 6;
        if (label.y > lowest && label.y < lip + 6) label.y = lowest;
        // Another area's name stays in sight along the top edge.
        if (onScreen && kind === "area" && label.y < 100 && label.y > -height) {
          label.y = 100;
        }
      }
      if (onScreen) near.push(label);
    }
    spread([...fixed.map((box) => ({ ...box })), ...near]);
    for (const { element, x, y, w, h } of pins) {
      const left = (x - w / 2).toFixed(1);
      const top = (y - h / 2).toFixed(1);
      element.style.transform = `translate(${left}px, ${top}px)`;
    }
  };

  /** Moves the still picture as the camera would, from where CSS laid it. */
  const placePicture = () => {
    const at = (from: View) => {
      const scale = scaleOf(from, viewport);
      const middle = project(PICTURE.around, from, viewport);
      const { left, up, width } = PICTURE.units;
      return {
        x: middle.x - left * scale,
        y: middle.y - up * scale,
        wide: width * scale,
      };
    };
    const laid = restingView({ area: null, pick: null }, viewport);
    const rest = at({ ...laid, turn: HOME_TURN });
    const now = at({ ...view, turn: HOME_TURN });
    const x = (now.x - rest.x).toFixed(1);
    const y = (now.y - rest.y).toFixed(1);
    const by = (now.wide / rest.wide).toFixed(4);
    picture.style.transform = `translate(${x}px, ${y}px) scale(${by})`;
  };

  const tick = (now: number) => {
    request = 0;
    const gap = last ? now - last : 0;
    last = now;
    const live = scene && !still;
    const seconds = Math.min(0.05, gap / 1000);
    const moving = follow(seconds) || dragging;
    // On a fast screen, only movement someone asked for gets every frame.
    if (live && !moving && now - drawn < 14) return wake();
    if (moving || now < awakeUntil) pin();
    if (!scene) placePicture();
    else {
      const step = drawn ? Math.min(0.05, (now - drawn) / 1000) : 0;
      time += step;
      scene.draw({
        view,
        viewport,
        area: state.area,
        over: state.over,
        picked: state.pick && isStation(state.pick) ? state.pick : null,
        step,
        time,
      });
      if (live) {
        const next = quality.note(gap);
        if (next) setQuality(next);
      }
    }
    drawn = now;
    if (live || moving || now < awakeUntil) wake();
  };

  /** Asks for a frame. `awhile` keeps them coming while things settle. */
  const wake = (awhile = 0) => {
    if (awhile) {
      awakeUntil = performance.now() + awhile;
      if (!request) last = 0;
    }
    if (!request && !signal.aborted) request = requestAnimationFrame(tick);
  };

  // -- The 3D scene ----------------------------------------------------------

  const giveUp = () => {
    if (!scene) return;
    scene.canvas.removeEventListener("webglcontextlost", giveUp);
    scene.canvas.remove();
    scene.discard();
    scene = null;
    kept = Promise.resolve(null);
    view = { ...view, turn: HOME_TURN };
    placePicture();
    events.onLive(false);
    wake(900);
  };

  const setQuality = (next: Quality) => {
    if (next === "picture") giveUp();
    else {
      // The panes over a map that's already hard work stop blurring it too.
      root.toggleAttribute("data-eased", true);
      scene?.resize(viewport, next);
    }
  };

  const goLive = async () => {
    await whenQuiet(signal);
    kept ??= loadScene(still).catch(() => null);
    const ready = await kept;
    if (!ready || signal.aborted) return;
    scene = ready;
    const now = quality.now();
    if (now === "picture") return giveUp();
    scene.canvas.addEventListener("webglcontextlost", giveUp, { signal });
    scene.setStill(still);
    scene.setEra(state.era);
    scene.setPage(pageColor());
    scene.resize(viewport, now);
    root.append(scene.canvas);
    drawn = 0;
    wake(900);
    // One frame first, so the picture never gives way to an empty canvas.
    requestAnimationFrame(() => {
      if (!scene || signal.aborted) return;
      // For the budget check in e2e/budget.spec.ts.
      root.dataset.drawCalls = String(scene.drawCalls());
      events.onLive(true);
    });
  };

  // -- The pointer -----------------------------------------------------------

  let press: { x: number; y: number; turn: number } | null = null;
  let dragging = false;
  /** Whether the last press turned the map, so the click after it is nothing. */
  let turned = false;

  const spotOf = (event: MouseEvent) => {
    const box = root.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const hitAt = (event: MouseEvent): MapHit | null => {
    const pixel = spotOf(event);
    const ground = groundAt(pixel, view, viewport);
    const hit = scene?.hit(pixel, view, viewport);
    const area = hit?.area ?? (onPlate(ground) ? areaAt(ground) : null);
    if (!area) return null;
    return {
      area,
      pick: hit?.station ?? hit?.source,
      feature: area === "features" ? featureAt(ground) : undefined,
    };
  };

  const setDragging = (on: boolean) => {
    dragging = on;
    turned ||= on;
    root.toggleAttribute("data-dragging", on);
  };

  root.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      press = { x: event.clientX, y: event.clientY, turn: view.turn };
      homing = false;
      turned = false;
      root.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  root.addEventListener(
    "pointermove",
    (event) => {
      if (press) {
        const across = event.clientX - press.x;
        // The picture can't turn, so there it's a click however far it slid.
        if (scene && Math.abs(across) > 4 && !dragging) setDragging(true);
        if (dragging) {
          view = { ...view, turn: press.turn - across * 0.006 };
          wake(300);
        }
        return;
      }
      if (event.pointerType === "touch") return;
      const hit = hitAt(event);
      const elsewhere = !!hit && hit.area !== state.area;
      const inside =
        (state.area === "pipeline" && !!hit?.pick) || !!hit?.feature;
      root.toggleAttribute("data-hot", elsewhere || inside);
      events.onOver(elsewhere ? hit.area : null);
    },
    { signal },
  );
  root.addEventListener("pointerleave", () => events.onOver(null), { signal });
  for (const end of ["pointerup", "pointercancel"] as const) {
    root.addEventListener(
      end,
      () => {
        press = null;
        setDragging(false);
      },
      { signal },
    );
  }
  // A real click, because that's what every browser lets open a new tab.
  root.addEventListener(
    "click",
    (event) => {
      const hit = turned ? null : hitAt(event);
      if (hit) events.onHit(hit);
    },
    { signal },
  );

  // -- What the page around it does -------------------------------------------

  const measure = () => {
    for (const label of pins) {
      label.w = label.element.offsetWidth;
      label.h = label.element.offsetHeight;
    }
    const box = root.getBoundingClientRect();
    fixed = parts.fixed().map((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return {
        x: left - box.left + width / 2,
        y: top - box.top + height / 2,
        w: width,
        h: height,
        fixed: true,
      };
    });
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = root;
    if (!width || !height) return;
    viewport = { width, height };
    first = true;
    const now = quality.now();
    if (now !== "picture") scene?.resize(viewport, now);
    measure();
    follow(0);
    pin();
    if (!scene) placePicture();
    wake(300);
  };
  const watch = new ResizeObserver(resize);
  watch.observe(root);
  // Labels change size when their font arrives.
  document.fonts?.ready.then(() => {
    if (!signal.aborted) resize();
  });

  const restyle = () => {
    scene?.setPage(pageColor());
    const next = wantsStill();
    if (next !== still) {
      still = next;
      scene?.setStill(still);
    }
    wake(500);
  };
  const attributes = new MutationObserver(restyle);
  attributes.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-mode", "data-motion"],
  });
  for (const query of ["(prefers-color-scheme: dark)", stillness]) {
    window.matchMedia(query).addEventListener("change", restyle, { signal });
  }

  goLive();

  return {
    show(next, labels, height) {
      if (next.era !== state.era) scene?.setEra(next.era);
      state = next;
      panel = height;
      pins = labels.map((entry) => ({ ...entry, x: 0, y: 0, w: 0, h: 0 }));
      measure();
      if (still) follow(0);
      pin();
      wake(1200);
    },
    straighten() {
      homing = true;
      wake(1200);
    },
    dispose() {
      gone.abort();
      cancelAnimationFrame(request);
      watch.disconnect();
      attributes.disconnect();
      scene?.canvas.remove();
    },
  };
}
