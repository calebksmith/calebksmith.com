#!/usr/bin/env node
/**
 * Draws the map's still picture from the 3D scene, so the two can't drift.
 * Run it after changing anything in `components/map/scene`:
 *
 *   npm run capture:map
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const server = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  server: { port: 4199, hmr: false, watch: null },
});
await server.listen();
const browser = await chromium.launch({
  // A software renderer is slow and exact, and works on any machine.
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [era, name] of [
    ["now", "map.webp"],
    ["before", "map-before.webp"],
  ]) {
    const page = await browser.newPage();
    page.on("pageerror", (error) => console.error(error));
    await page.goto("http://localhost:4199/scripts/capture-map/index.html");
    await page.waitForFunction(() => "capture" in window);
    const bytes = await page.evaluate((which) => window.capture(which), era);
    const file = new URL(`../public/media/map/${name}`, import.meta.url);
    await writeFile(file, Buffer.from(bytes));
    console.log(`${name}, ${Math.round(bytes.length / 1024)} KB`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
