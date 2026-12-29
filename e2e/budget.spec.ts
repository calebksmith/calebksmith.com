import { gzipSync } from "node:zlib";

import type { Page, Response } from "@playwright/test";

import { STUDIES, expect, test } from "./site";

/**
 * What the site is allowed to cost. The map is the heavy part, so the page has
 * to be complete before any of it downloads, and the drawing itself has to stay
 * light enough for a phone. ADR 0011 has the reasoning behind each number.
 */
const KB = 1024;
const BUDGET = {
  /** Script a page needs before it works, compressed. */
  script: 200 * KB,
  /** The first picture, as a phone gets it. */
  picture: 100 * KB,
  /** The 3D code, compressed. */
  map: 200 * KB,
  /** Drawing steps in one frame of the map. */
  steps: 40,
};

/** Collects every script and image a page downloads, with its size. */
function weigh(page: Page) {
  const files: { url: string; type: string; size: Promise<number> }[] = [];
  page.on("response", (response: Response) => {
    const type = response.request().resourceType();
    if (type !== "script" && type !== "image") return;
    const size = response
      .body()
      .then((body) => (type === "script" ? gzipSync(body).length : body.length))
      .catch(() => 0);
    files.push({ url: response.url(), type, size });
  });
  const total = async (among: typeof files) =>
    (await Promise.all(among.map(({ size }) => size))).reduce(
      (sum, size) => sum + size,
      0,
    );
  return { files, total };
}

for (const path of ["/", ...STUDIES.map(({ slug }) => `/work/${slug}`)]) {
  test(`${path} is light to open`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { files, total } = weigh(page);
    await page.goto(`${path}?map=picture`);

    const inPage = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLScriptElement>("script[src]")]
        .filter((script) => !script.noModule)
        .map((script) => script.src),
    );
    const scripts = files.filter(({ url }) => inPage.includes(url));
    expect(scripts.length).toBeGreaterThan(0);
    expect(await total(scripts)).toBeLessThan(BUDGET.script);

    const first = await page
      .locator("img[fetchpriority=high]")
      .evaluate((image: HTMLImageElement) => image.currentSrc);
    const picture = files.filter(({ url }) => url === first);
    expect(picture.length).toBeGreaterThan(0);
    expect(await total(picture)).toBeLessThan(BUDGET.picture);
  });
}

test("the 3D map stays inside its budget", async ({ page }) => {
  const { files, total } = weigh(page);
  await page.goto("/?map=picture");
  await page.waitForLoadState("networkidle");
  const without = new Set(files.map(({ url }) => url));

  files.length = 0;
  await page.goto("/?map=3d");
  const stage = page.locator("[data-draw-calls]");
  await expect(stage).toBeAttached({ timeout: 30_000 });

  const map = files.filter(
    ({ url, type }) => type === "script" && !without.has(url),
  );
  expect(map.length, "the 3D code is its own download").toBeGreaterThan(0);
  expect(await total(map)).toBeLessThan(BUDGET.map);

  const steps = Number(await stage.getAttribute("data-draw-calls"));
  expect(steps).toBeGreaterThan(0);
  expect(steps).toBeLessThanOrEqual(BUDGET.steps);
});

test("saving data never downloads the 3D code", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", {
      value: { saveData: true },
    });
  });
  const { files } = weigh(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2000);
  await expect(page.locator("canvas")).toHaveCount(0);
  const sizes = await Promise.all(
    files.filter(({ type }) => type === "script").map(({ size }) => size),
  );
  // The 3D library is one file far bigger than anything else.
  expect(Math.max(...sizes)).toBeLessThan(100 * KB);
});
