/**
 * Keeps the map smooth. It watches how long frames take and steps the drawing
 * down when they run slow, in the order people notice least: fewer pixels,
 * then shadows that stand still, then the still picture. It never steps back
 * up, because a picture that keeps changing sharpness is worse than either.
 */

export type Drawing = {
  /** Canvas pixels per window pixel. */
  ratio: number;
  /** Shadows follow what moves, or are drawn once and left. */
  shadows: "live" | "still";
};
export type Quality = Drawing | "picture";

/**
 * How slow frames can get at each level before the next one down, in
 * milliseconds. A phone saving battery runs at 30 frames a second, 33 ms each,
 * on purpose, so that alone must never cost it the 3D map.
 */
const LIMITS = [24, 38, 50];
/**
 * How much to watch before deciding: this many frames, or this long if they're
 * slow enough that so many would take longer. And what to skip first, while a
 * change settles.
 */
const WATCH = { frames: 60, ms: 1500 };
const SETTLE = { frames: 20, ms: 400 };
/** Past this, fewer pixels won't save it: go straight to the picture. */
const HOPELESS = 100;
/** One gap this long is a tab coming back. Two in a row are slow frames. */
const AWAY = 250;

export function createQuality(screenRatio: number) {
  const sharp = Math.min(screenRatio, 2);
  const levels: Quality[] = [
    { ratio: sharp, shadows: "live" },
    { ratio: Math.min(sharp, 1.5), shadows: "live" },
    { ratio: 1, shadows: "still" },
    "picture",
  ];
  let level = 0;
  let settling = true;
  let frames = 0;
  let total = 0;
  let wasAway = false;

  const start = (settle: boolean) => {
    settling = settle;
    frames = 0;
    total = 0;
  };

  return {
    now: () => levels[level],
    /** Takes one frame's time. Returns the new level when it changes. */
    note(ms: number): Quality | null {
      if (level === levels.length - 1) return null;
      const away = ms > AWAY && !wasAway;
      wasAway = ms > AWAY;
      if (away) return null;

      frames++;
      total += ms;
      const enough = settling ? SETTLE : WATCH;
      if (frames < enough.frames && total < enough.ms) return null;

      const average = total / frames;
      const slow = !settling && average > LIMITS[level];
      start(slow);
      if (!slow) return null;
      level = average > HOPELESS ? levels.length - 1 : level + 1;
      return levels[level];
    },
  };
}
