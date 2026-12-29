import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Page } from "@playwright/test";

import { STUDIES, en, expect, openStudy, slideNow, test } from "./site";

/**
 * axe on what a visitor sees, rather than on what each page loads with: every
 * slide of every case study and every area of the map, in light, dark, and high
 * contrast. Lighthouse runs the same engine, but only on the first view.
 */
const AXE = readFileSync(
  join(__dirname, "..", "node_modules/axe-core/axe.min.js"),
  "utf8",
);

type Finding = { id: string; targets: string[] };
type Axe = {
  run: (
    context: { include: string[] },
    options: object,
  ) => Promise<{
    violations: { id: string; nodes: { target: string[]; html: string }[] }[];
  }>;
};

async function check(page: Page, include: string) {
  await page.evaluate(AXE);
  const found = await page.evaluate(async (scope): Promise<Finding[]> => {
    const { axe } = window as unknown as { axe: Axe };
    const { violations } = await axe.run(
      { include: [scope] },
      { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
    );
    return violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target, html }) => `${target} ${html}`),
    }));
  }, include);
  expect.soft(found, page.url()).toEqual([]);
}

const LOOKS = {
  light: [{ name: "ck-mode", value: "light" }],
  dark: [{ name: "ck-mode", value: "dark" }],
  contrast: [{ name: "ck-theme", value: "contrast" }],
};

for (const [look, cookies] of Object.entries(LOOKS)) {
  test.describe(look, () => {
    // Still, so nothing is measured halfway through a fade.
    test.use({ contextOptions: { reducedMotion: "reduce" } });

    test.beforeEach(async ({ context, baseURL }) => {
      await context.addCookies(
        cookies.map((cookie) => ({ ...cookie, url: baseURL })),
      );
    });

    for (const { slug, slides } of STUDIES) {
      test(`${slug}, every slide`, async ({ page }) => {
        await openStudy(page, slug);
        await check(page, "body");
        for (const id of slides.slice(1)) {
          await page.keyboard.press("ArrowRight");
          await expect(slideNow(page)).toHaveId(id);
          await check(page, `#${id}`);
        }
      });
    }

    test("the map, every area", async ({ page }) => {
      await page.goto("/?map=picture");
      await check(page, "body");
      for (const id of ["pipeline", "features"] as const) {
        await page
          .getByRole("navigation", { name: en.map.areasLabel })
          .getByRole("link", { name: en.map.areas[id] })
          .click();
        await check(page, "body");
      }
    });

    for (const path of ["/about", "/style-guide", "/nothing-here"]) {
      test(path, async ({ page, complaints }) => {
        await page.goto(path);
        await check(page, "body");
        // The missing page is meant to answer 404.
        if (path === "/nothing-here") complaints.length = 0;
      });
    }
  });
}
