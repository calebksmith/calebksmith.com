#!/usr/bin/env node
/**
 * Photographs the slides that the homepage's two feature cards flip through,
 * light and dark, so a card never shows a slide that has since changed.
 * Run it after changing one of these slides, with the site running:
 *
 *   npm run build && npm start
 *   npm run capture:stops
 */
import { writeFile } from "node:fs/promises";

import { chromium } from "@playwright/test";

const SITE = process.env.SITE ?? "http://localhost:3000";

/** Twice the size a card shows, in a card's own shape. */
const SIZE = { width: 640, height: 528 };

/**
 * What to frame in each slide's scene: the frame's width, and where its middle
 * sits, both as a share of the scene.
 */
const STOPS = {
  "daily-movement": {
    reminder: { width: 1.16, x: 0.5, y: 0.5 },
    "crew-meeting": { width: 1.14, x: 0.5, y: 0.5 },
    desk: { width: 1.04, x: 0.55, y: 0.575 },
    leaderboard: { width: 1.1, x: 0.5, y: 0.5 },
    prize: { width: 1.08, x: 0.5, y: 0.5 },
  },
  "content-sharing": {
    problem: { width: 0.62, x: 0.5, y: 0.44 },
    "find-and-share": { width: 0.54, x: 0.68, y: 0.5 },
    "edit-once": { width: 0.52, x: 0.2, y: 0.46 },
    iterations: { width: 0.52, x: 0.757, y: 0.5 },
  },
};

const browser = await chromium.launch();

/** A smaller picture from a bigger one, in the browser that took it. */
async function shrink(page, png) {
  const bytes = await page.evaluate(
    async ({ source, width, height }) => {
      const picture = await createImageBitmap(
        await (await fetch(source)).blob(),
        { resizeWidth: width, resizeHeight: height, resizeQuality: "high" },
      );
      const canvas = new OffscreenCanvas(width, height);
      canvas.getContext("2d").drawImage(picture, 0, 0);
      const blob = await canvas.convertToBlob({
        type: "image/webp",
        quality: 0.86,
      });
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    },
    { source: `data:image/png;base64,${png.toString("base64")}`, ...SIZE },
  );
  return Buffer.from(bytes);
}

async function capture(study, slide, frame, mode, canvas) {
  // Without motion, a scene opens on its finished picture.
  const page = await browser.newPage({
    viewport: { width: 1280, height: 820 },
    deviceScaleFactor: 3,
    colorScheme: mode,
    reducedMotion: "reduce",
  });
  await page.goto(`${SITE}/work/${study}#${slide}`, {
    waitUntil: "networkidle",
  });
  await page.addStyleTag({
    content: `[data-slot=deck] > div:has(> button), #${slide} > :first-child {
      visibility: hidden;
    }`,
  });
  const scene = await page
    .locator(`#${slide} > :last-child`)
    .evaluate((element) => element.getBoundingClientRect().toJSON());
  const width = scene.width * frame.width;
  const height = (width * SIZE.height) / SIZE.width;
  const png = await page.screenshot({
    clip: {
      x: scene.x + scene.width * frame.x - width / 2,
      y: scene.y + scene.height * frame.y - height / 2,
      width,
      height,
    },
  });
  await page.close();
  const name = `${study}-${slide}${mode === "dark" ? "-dark" : ""}.webp`;
  const bytes = await shrink(canvas, png);
  await writeFile(
    new URL(`../public/media/stops/${name}`, import.meta.url),
    bytes,
  );
  console.log(`${name}, ${Math.round(bytes.length / 1024)} KB`);
}

try {
  const canvas = await browser.newPage();
  for (const [study, slides] of Object.entries(STOPS)) {
    for (const [slide, frame] of Object.entries(slides)) {
      for (const mode of ["light", "dark"]) {
        await capture(study, slide, frame, mode, canvas);
      }
    }
  }
} finally {
  await browser.close();
}
