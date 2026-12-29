import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PCFShadowMap,
  Quaternion,
  Ray,
  Scene,
  Shape,
  ShapeGeometry,
  Skeleton,
  SkinnedMesh,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from "three";

import {
  axes,
  groundAt,
  sightLine,
  unitsHigh,
  type View,
  type Viewport,
} from "../camera";
import {
  AREAS,
  STATIONS,
  areaAt,
  onPlate,
  type Area,
  type Era,
  type OpenArea,
  type SourceId,
  type StationId,
} from "../places";
import type { Drawing } from "../quality";
import { Bakery, repaint, type Pickable } from "./bake";
import { Backlog, Floor } from "./floor";
import { buildFactory, buildPlate, buildRails } from "./ground";
import { Items } from "./items";
import type { Layer } from "./kit";
import { PACE, beltRuns } from "./line";
import { createLook, createMaterials } from "./materials";
import { paint } from "./palette";
import { buildPower } from "./power";
import {
  SIGNALS,
  buildStations,
  hangCurtain,
  type Signal,
  type Station,
} from "./stations";
import { buildStudio } from "./studio";
import { buildTruck } from "./truck";
import { buildYard, type Yard } from "./yard";

/** What the page wants drawn. */
export type Frame = {
  view: View;
  viewport: Viewport;
  /** The area that's open. The others fade, except the one pointed at. */
  area: OpenArea | null;
  over: Area | null;
  picked: StationId | null;
  /** Seconds since the last frame, and since the map started. */
  step: number;
  time: number;
};

/** What's under a pixel. */
export type Hit = { area: Area; station?: StationId; source?: SourceId };

export type MapScene = {
  canvas: HTMLCanvasElement;
  resize: (viewport: Viewport, quality: Drawing) => void;
  setPage: (color: string) => void;
  setEra: (era: Era) => void;
  /** Reduced motion: a still scene that only changes when asked to. */
  setStill: (still: boolean) => void;
  draw: (frame: Frame) => void;
  hit: (
    pixel: { x: number; y: number },
    view: View,
    viewport: Viewport,
  ) => Hit | null;
  /** Drawing steps in the last frame, for the budget check. */
  drawCalls: () => number;
  /** Gives back the graphics memory. The scene can't be drawn after this. */
  discard: () => void;
};

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  context: WebGL2RenderingContext;
  still: boolean;
};

/** Hands the page back to the browser between steps, so nothing freezes. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

/**
 * Builds the map. Work is split into short steps so the page stays responsive
 * while it happens, and nothing is drawn until every shader is ready.
 */
export async function createScene({
  canvas,
  context,
  still: startStill,
}: SceneOptions): Promise<MapScene> {
  // The code itself has just run, which is a step of its own.
  await breathe();
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  await breathe();

  const scene = new Scene();
  const look = createLook();
  const materials = createMaterials(look);
  const sun = lightScene(scene);

  // Build one place at a time, folding each into the bake as it's done.
  const map = new Group();
  scene.add(map);
  const bakery = new Bakery();
  const place = async <T>(build: () => T) => {
    const built = build();
    bakery.add(map);
    await breathe();
    return built;
  };
  await place(() => buildPlate(map));
  const factory = await place(() => buildFactory(map));
  const rails = await place(() => buildRails(factory));
  const stations = await place(() => buildStations(factory));
  const power = await place(() => buildPower(map));
  const truck = await place(() => buildTruck(map));
  const yard: Yard = await place(() => buildYard(map));
  await place(() => buildStudio(map));

  const skeleton = new Skeleton(bakery.joints);
  const shape = async (layer: Layer, kind: "still" | "moving") => {
    const material =
      layer === "solid" && kind === "moving"
        ? materials.moving
        : materials[layer];
    const mesh = drawn(bakery.shape(layer, kind), material, skeleton);
    mesh.castShadow = layer === "solid" || layer === "flow";
    scene.add(mesh);
    await breathe();
    return mesh;
  };
  await shape("solid", "still");
  const moving = await shape("solid", "moving");
  await shape("flow", "moving");
  await shape("rails", "moving");
  (await shape("pool", "moving")).renderOrder = 1;
  (await shape("clear", "moving")).renderOrder = 2;

  const gate = stations.find(({ id }) => id === "gate") as Station;
  const curtain = hangCurtain(gate, materials.curtain);
  const belt = layBelt(scene, materials.chevrons);
  const items = new Items(scene, materials.solid);
  await breathe();

  const backlog = new Backlog(items);
  const floor = new Floor(items, truck, yard.screens, "now");
  floor.restart("now", startStill);
  for (let k = 0; k < 8 && !startStill; k++) {
    runAhead(floor, "now", 1 / 8);
    await breathe();
  }

  // -- State the page changes -----------------------------------------------

  let era: Era = "now";
  let still = startStill;
  /** From 0, before AI, to 1, now. */
  let charge = 1;
  let dyed = -1;
  let beltAt = 0;
  let quality: Drawing = { ratio: 1, shadows: "live" };
  let frames = 0;
  const lights = new Map<object, Signal>();
  const signal = (light: Station["arch"], state: Signal) => {
    if (lights.get(light) === state) return;
    lights.set(light, state);
    const { color, glow } = SIGNALS[state];
    repaint(moving.geometry, light, color, glow);
  };
  const picking = paintPicked(stations, moving.geometry);
  const screens = paintScreens(yard, moving.geometry);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 400);

  const animate = ({ step, time, picked, view }: Frame) => {
    const pull = (rate: number) => (still ? 1 : Math.min(1, step * rate));
    const aim = era === "now" ? 1 : 0;
    charge += (aim - charge) * pull(6);
    if (Math.abs(aim - charge) < 0.004) charge = aim;

    if (!still) {
      floor.step(step);
      beltAt += step * PACE[era].speed * 0.5;
      materials.flow.map?.offset.setX(-time * 0.12);
      materials.rails.map?.offset.setX(time * 0.06);
      for (const { body, arms } of yard.crew) {
        // They stretch together, slowly: arms overhead, then out to the sides.
        const reach = 2.2 + Math.sin(time * 0.9) * 0.6;
        arms[0].rotation.z = -reach;
        arms[1].rotation.z = reach;
        body.rotation.z = Math.sin(time * 0.45) * 0.07;
      }
    }
    belt(beltAt);
    screens(floor.glow);

    if (
      Math.abs(dyed - charge) > 0.004 ||
      (dyed !== charge && charge === aim)
    ) {
      dyed = charge;
      power.dye(moving.geometry, charge);
      backlog.settle(charge);
      look.color.value = 0.1 + 0.9 * charge;
    }
    power.animate({ charge, time, still, turn: view.turn });
    materials.pool.opacity =
      charge * (still ? 0.8 : 0.75 + Math.sin(time * 1.6) * 0.2);
    rails.scale.y = charge;

    for (const station of stations) {
      const { id, root, now, before } = station;
      const activity = floor.activity.get(id) ?? null;
      now.scale.setScalar(charge);
      before.scale.setScalar(1 - charge);
      const raised = id === picked ? 0.3 : 0.1;
      root.position.y += (raised - root.position.y) * pull(10);
      station.animate({ activity, time, step, still, signal });
      if (id === "gate") curtain(activity);
    }
    picking(picked);
    items.write(view.turn);
  };

  const fade = ({ area, over, step }: Frame) => {
    const seen = look.visible.value;
    AREAS.forEach((id, i) => {
      const to = !area || id === area || id === over ? 1 : 0.4;
      const from = seen.getComponent(i);
      const pull = still ? 1 : Math.min(1, step * 11);
      seen.setComponent(i, from + (to - from) * pull);
    });
  };

  const draw = (frame: Frame) => {
    animate(frame);
    fade(frame);
    aim(camera, frame.view, frame.viewport);
    // Moving shadows are redrawn every other frame: half the work, and no one
    // can tell on shadows this soft.
    const live = quality.shadows === "live" && !still && frames % 2 === 0;
    renderer.shadowMap.needsUpdate = live || frames < 2;
    frames++;
    renderer.render(scene, camera);
  };

  sun.target.updateMatrixWorld();
  await renderer.compileAsync(scene, camera);

  const restart = () => {
    floor.restart(era, still);
    if (!still) runAhead(floor, era);
    frames = 0;
  };

  return {
    canvas,
    resize({ width, height }, next) {
      quality = next;
      renderer.setPixelRatio(next.ratio);
      renderer.setSize(width, height, false);
      frames = 0;
    },
    setPage(color) {
      renderer.setClearColor(color);
      look.page.value.set(color).convertLinearToSRGB();
    },
    setEra(next) {
      if (next === era) return;
      era = next;
      restart();
    },
    setStill(next) {
      if (next === still) return;
      still = next;
      restart();
    },
    draw,
    hit: (pixel, view, viewport) =>
      hitTest(bakery.pickables.filter(inEra(era)), pixel, view, viewport),
    drawCalls: () => renderer.info.render.calls,
    discard() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

function lightScene(scene: Scene) {
  scene.add(new HemisphereLight("#ffffff", "#3a3328", 1.15));
  const sun = new DirectionalLight("#fff4e6", 2.8);
  sun.position.set(26, 30, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const reach = { left: -38, right: 38, top: 36, bottom: -36 };
  Object.assign(sun.shadow.camera, reach, { near: 1, far: 96 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  return sun;
}

function drawn(
  geometry: BufferGeometry,
  material: Material,
  skeleton: Skeleton,
): Mesh {
  if (!geometry.getAttribute("skinIndex")) {
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    return mesh;
  }
  const mesh = new SkinnedMesh(geometry, material);
  mesh.bind(skeleton, new Matrix4());
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** Points three.js's camera the way `camera.ts` describes the view. */
function aim(camera: OrthographicCamera, view: View, viewport: Viewport) {
  const { right, up, from } = axes(view.turn);
  const high = unitsHigh(viewport) / view.zoom;
  const wide = (high * viewport.width) / viewport.height;
  const across = (-view.shift.x / viewport.width) * wide;
  const above = (view.shift.y / viewport.height) * high;
  camera.left = across - wide / 2;
  camera.right = across + wide / 2;
  camera.top = above + high / 2;
  camera.bottom = above - high / 2;
  camera.updateProjectionMatrix();
  const { target } = view;
  const far = 120;
  camera.position.set(
    target.x + from.x * far,
    target.y + from.y * far,
    target.z + from.z * far,
  );
  basis.makeBasis(
    new Vector3(right.x, right.y, right.z),
    new Vector3(up.x, up.y, up.z),
    new Vector3(from.x, from.y, from.z),
  );
  camera.quaternion.setFromRotationMatrix(basis);
}
const basis = new Matrix4();

/** Marks that ride the belt, so its direction reads at a glance. */
function layBelt(scene: Scene, material: MeshBasicMaterial) {
  const GAP = 1.5;
  const MOST = 90;
  const mark = new Shape();
  mark.moveTo(-0.16, 0.24);
  for (const [x, y] of [
    [-0.02, 0.24],
    [0.18, 0],
    [-0.02, -0.24],
    [-0.16, -0.24],
    [0.04, 0],
  ]) {
    mark.lineTo(x, y);
  }
  const geometry = new ShapeGeometry(mark);
  geometry.rotateX(-Math.PI / 2);
  const marks = new InstancedMesh(geometry, material, MOST);
  marks.frustumCulled = false;
  scene.add(marks);

  const runs = beltRuns().map((run) => ({
    ...run,
    turn: new Quaternion().setFromAxisAngle(
      new Vector3(0, 1, 0),
      Math.atan2(-run.way[1], run.way[0]),
    ),
  }));
  const matrix = new Matrix4();
  const spot = new Vector3();
  const size = new Vector3(1, 1, 1);
  return (at: number) => {
    let count = 0;
    for (const { from, length, way, start, turn } of runs) {
      const first = (((at - start) % GAP) + GAP) % GAP;
      for (let s = first; s < length && count < MOST; s += GAP) {
        spot.set(from[0] + way[0] * s, 0.315, from[1] + way[1] * s);
        marks.setMatrixAt(count++, matrix.compose(spot, turn, size));
      }
    }
    marks.count = count;
    marks.instanceMatrix.needsUpdate = true;
  };
}

/** Starts with the line already running, not with an empty factory. */
function runAhead(floor: Floor, era: Era, share = 1) {
  const steps = (era === "now" ? 400 : 750) * share;
  for (let i = 0; i < steps; i++) floor.step(0.1);
}

/** Lights the arch of the step that's picked. */
function paintPicked(stations: Station[], geometry: BufferGeometry) {
  let shown: StationId | null = null;
  const lit = new Color(paint.blueLift);
  return (picked: StationId | null) => {
    if (picked === shown) return;
    for (const { id, arch, archColor } of stations) {
      if (id === shown) repaint(geometry, arch, new Color(archColor));
      if (id === picked) repaint(geometry, arch, lit);
    }
    shown = picked;
  };
}

/** Lights each screen in the yard as a feature reaches it. */
function paintScreens(yard: Yard, geometry: BufferGeometry) {
  const blue = new Color(paint.blue);
  const glow = new Color();
  const shown = new Map<object, number>();
  return (levels: Floor["glow"]) => {
    for (const screen of yard.screens.flat()) {
      const level = levels.get(screen) ?? 0;
      if (shown.get(screen) === level) continue;
      shown.set(screen, level);
      glow.copy(blue).multiplyScalar(0.35 + level * 1.1);
      repaint(geometry, screen.swatch, blue, glow);
    }
  };
}

/** Leaves out what isn't there in one version of the factory. */
const inEra =
  (era: Era) =>
  ({ station, source }: Pickable) =>
    era === "before"
      ? source !== "agents"
      : !(station && STATIONS[station].beforeOnly);

/** The nearest thing under a pixel that means something, or just its area. */
function hitTest(
  pickables: Pickable[],
  pixel: { x: number; y: number },
  view: View,
  viewport: Viewport,
): Hit | null {
  const { origin, direction } = sightLine(pixel, view, viewport);
  ray.origin.set(origin.x, origin.y, origin.z);
  ray.direction.set(direction.x, direction.y, direction.z);
  let nearest = Infinity;
  let found: Pickable | null = null;
  for (const pickable of pickables) {
    if (!ray.intersectBox(pickable.box, point)) continue;
    const distance = point.distanceToSquared(ray.origin);
    if (distance < nearest) {
      nearest = distance;
      found = pickable;
    }
  }
  if (found) {
    const { station, source } = found;
    const area = found.area ?? "pipeline";
    return { area, station, source };
  }
  // The ground counts too, so an area is one big target.
  const ground = groundAt(pixel, view, viewport);
  return onPlate(ground) ? { area: areaAt(ground) } : null;
}
const ray = new Ray();
const point = new Vector3();
