import { HOME_TURN, scaleOf, type View } from "../../components/map/camera";
import { PICTURE } from "../../components/map/picture";
import type { Era } from "../../components/map/places";
import { createScene } from "../../components/map/scene";

/**
 * Draws the map once on black and once on white. Where the two agree the map
 * is solid; where they differ, the page shows through by that much. That gives
 * a clean edge, which reading the canvas's own transparency doesn't.
 */
async function capture(era: Era) {
  // The same boxes on the dock every time, so a new picture only differs
  // where the scene does.
  let seed = 7;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const { width, height, units, around } = PICTURE;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context) throw new Error("This browser has no WebGL.");
  const scene = await createScene({ canvas, context, still: true });
  scene.setEra(era);

  // Drawn at twice the size and halved, for smoother edges.
  const viewport = { width: width * 2, height: height * 2 };
  scene.resize(viewport, { ratio: 1, shadows: "live" });
  const perUnit = viewport.width / units.width;
  const view: View = {
    target: around,
    zoom: perUnit / scaleOf({ zoom: 1 }, viewport),
    turn: HOME_TURN,
    shift: {
      x: units.left * perUnit - viewport.width / 2,
      y: units.up * perUnit - viewport.height / 2,
    },
  };
  const shoot = (page: string) => {
    scene.setPage(page);
    for (let i = 0; i < 2; i++) {
      scene.draw({
        view,
        viewport,
        area: null,
        over: null,
        picked: null,
        step: 0.05,
        time: 1,
      });
    }
    const copy = new OffscreenCanvas(width, height);
    const pen = copy.getContext("2d", { willReadFrequently: true });
    if (!pen) throw new Error("No 2D canvas.");
    pen.imageSmoothingQuality = "high";
    pen.drawImage(canvas, 0, 0, width, height);
    return { copy, pen, image: pen.getImageData(0, 0, width, height) };
  };

  const black = shoot("#000000");
  const white = shoot("#ffffff");
  const { data } = black.image;
  for (let i = 0; i < data.length; i += 4) {
    const through = white.image.data[i + 1] - data[i + 1];
    const solid = Math.min(1, Math.max(0, 1 - through / 255));
    for (let k = 0; k < 3 && solid > 0; k++) data[i + k] /= solid;
    data[i + 3] = solid * 255;
  }
  black.pen.putImageData(black.image, 0, 0);
  const file = await black.copy.convertToBlob({
    type: "image/webp",
    quality: 0.86,
  });
  return [...new Uint8Array(await file.arrayBuffer())];
}

Object.assign(window, { capture });
