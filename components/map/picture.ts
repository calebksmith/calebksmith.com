import { HOME_TURN, axes } from "./camera";
import type { Point } from "./places";

/**
 * The still picture of the map: what shows before the 3D code arrives, and
 * instead of it where a browser is better off without. It's the scene itself,
 * drawn once by `npm run capture:map` on a clear ground, so one file suits
 * every theme and its edges line up with the 3D map's.
 */
export const PICTURE = {
  src: { now: "/media/map/map.webp", before: "/media/map/map-before.webp" },
  /** The file's size, in pixels. */
  width: 2000,
  height: 1174,
  /** What it covers, in map units either side of the spot below. */
  units: { left: 31.5, up: 17.5, width: 60.5, height: 35.5 },
  /** The spot the numbers above are measured from: the resting view's own. */
  around: { x: -1.2, y: 0, z: 0 } satisfies Point,
} as const;

/** Where a spot on the map is in the picture, as shares of its sides. */
export function onPicture(point: Point) {
  const { right, up } = axes(HOME_TURN);
  const { around, units } = PICTURE;
  const [x, y, z] = [
    point.x - around.x,
    point.y - around.y,
    point.z - around.z,
  ];
  const across = x * right.x + y * right.y + z * right.z;
  const above = x * up.x + y * up.y + z * up.z;
  return {
    x: (units.left + across) / units.width,
    y: (units.up - above) / units.height,
  };
}
