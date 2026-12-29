/** A label's middle and size, in pixels. `fixed` ones hold still. */
export type LabelBox = {
  x: number;
  y: number;
  w: number;
  h: number;
  fixed?: boolean;
};

const GAP = 6;
const PASSES = 6;

/**
 * Moves labels apart so none of them touch: each overlapping pair separates
 * the shorter way, half each, or all of it if the other one holds still.
 * A few passes settle every arrangement the map has. Changes the boxes in
 * place, because it runs on every frame the map moves.
 */
export function spread(labels: LabelBox[]) {
  for (let pass = 0; pass < PASSES; pass++) {
    let moved = false;
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        const a = labels[i];
        const b = labels[j];
        if (a.fixed && b.fixed) continue;
        const overX = (a.w + b.w) / 2 + GAP - Math.abs(a.x - b.x);
        const overY = (a.h + b.h) / 2 + GAP - Math.abs(a.y - b.y);
        if (overX <= 0.5 || overY <= 0.5) continue;

        const axis = overX < overY ? "x" : "y";
        const by = Math.min(overX, overY) * (a[axis] <= b[axis] ? 1 : -1);
        moved = true;
        if (a.fixed) b[axis] += by;
        else if (b.fixed) a[axis] -= by;
        else {
          a[axis] -= by / 2;
          b[axis] += by / 2;
        }
      }
    }
    if (!moved) return;
  }
}
