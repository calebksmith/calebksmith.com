import { describe, expect, it } from "vitest";

import { createQuality, type Quality } from "./quality";

function run(ms: number, frames: number, ratio = 2) {
  const quality = createQuality(ratio);
  const steps: Quality[] = [];
  for (let i = 0; i < frames; i++) {
    const next = quality.note(ms);
    if (next) steps.push(next);
  }
  return { steps, now: quality.now() };
}

describe("map quality", () => {
  it("leaves a smooth map alone", () => {
    expect(run(16.7, 2000).steps).toEqual([]);
  });

  it("keeps the 3D map on a phone that is saving battery at 30 frames", () => {
    const { now } = run(33.4, 2000);
    expect(now).toEqual({ ratio: 1.5, shadows: "live" });
  });

  it("drops pixels, then live shadows, then the 3D map", () => {
    expect(run(80, 2000).steps).toEqual([
      { ratio: 1.5, shadows: "live" },
      { ratio: 1, shadows: "still" },
      "picture",
    ]);
  });

  it("gives up on the 3D map within three seconds when it can't keep up", () => {
    // Even when every frame is as long as the gap of a tab coming back.
    for (const ms of [120, 400, 1200]) {
      const { steps } = run(ms, Math.ceil(3000 / ms) + 2);
      expect(steps, `${ms} ms a frame`).toEqual(["picture"]);
    }
  });

  it("ignores the gap when a tab comes back", () => {
    const quality = createQuality(2);
    for (let visit = 0; visit < 50; visit++) {
      expect(quality.note(5000)).toBeNull();
      for (let i = 0; i < 100; i++) expect(quality.note(16.7)).toBeNull();
    }
  });

  it("never draws more pixels than the screen has, or more than twice", () => {
    expect(run(16, 1, 1).now).toMatchObject({ ratio: 1 });
    expect(run(16, 1, 3).now).toMatchObject({ ratio: 2 });
  });
});
