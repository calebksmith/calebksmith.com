import { Path, Shape } from "three";

/**
 * Reads an SVG path into a shape, with any later outlines as holes in the
 * first. Only the commands the map's marks use: absolute M, L, H, V, C and Z.
 * SVG counts down the page and the map counts up, so y flips.
 */
export function readOutline(d: string) {
  const outlines: Path[] = [];
  let path = new Path();
  let x = 0;
  let y = 0;
  for (const [, command, rest] of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (command === "M") {
      path = new Path();
      outlines.push(path);
      [x, y] = n;
      path.moveTo(x, -y);
    } else if (command === "L") {
      for (let i = 0; i < n.length; i += 2) {
        [x, y] = [n[i], n[i + 1]];
        path.lineTo(x, -y);
      }
    } else if (command === "H") {
      for (x of n) path.lineTo(x, -y);
    } else if (command === "V") {
      for (y of n) path.lineTo(x, -y);
    } else if (command === "C") {
      for (let i = 0; i < n.length; i += 6) {
        const [ax, ay, bx, by, ex, ey] = n.slice(i, i + 6);
        path.bezierCurveTo(ax, -ay, bx, -by, ex, -ey);
        [x, y] = [ex, ey];
      }
    }
  }
  const [edge, ...holes] = outlines;
  const shape = new Shape();
  shape.curves = edge.curves;
  shape.holes = holes;
  return shape;
}

/** An outline's holes, filled in: the V set into Vimocity's drop. */
export function inlay({ holes }: Shape) {
  return holes.map((hole) => {
    const filled = new Shape();
    filled.curves = hole.curves;
    return filled;
  });
}
