import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test as base, type Page } from "@playwright/test";

import { en } from "@/lib/i18n/messages/en";

export { expect, en };

const WORK = join(__dirname, "..", "src/content/work/en");

/** Every case study, with its slides in order, read from its own file. */
export const STUDIES = readdirSync(WORK).map((file) => ({
  slug: file.replace(/\.mdx$/, ""),
  slides: [
    ...readFileSync(join(WORK, file), "utf8").matchAll(
      /<Slide\s[^>]*?\bid="([^"]+)"/g,
    ),
  ].map((match) => match[1]),
}));

/**
 * What Safari's engine calls an error when a page is left while Next is still
 * fetching the pages it links to. Nothing failed; the fetch was called off. It
 * arrives as a console message or as an exception.
 */
const CALLED_OFF = /[?&]_rsc=\S+ due to access control checks/;

/**
 * Every test also fails on anything the page complains about: an error in the
 * console, an exception, or a file that isn't there.
 */
export const test = base.extend<{ complaints: string[] }>({
  complaints: [
    async ({ page }, use) => {
      const complaints: string[] = [];
      const complain = (text: string) => {
        if (!CALLED_OFF.test(text)) complaints.push(text);
      };
      page.on("pageerror", (error) => complain(String(error)));
      page.on("console", (message) => {
        if (message.type() === "error") complain(message.text());
      });
      page.on("response", (response) => {
        if (response.status() >= 400) {
          complaints.push(`${response.status()} ${response.url()}`);
        }
      });
      await use(complaints);
      expect(complaints).toEqual([]);
    },
    { auto: true },
  ],
});

/** Nothing sticks out past the side of the window. */
export async function fitsAcross(page: Page) {
  const [content, screen] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(content).toBeLessThanOrEqual(screen);
}

/** Opens a case study and waits until its slides answer to a key or a tap. */
export async function openStudy(page: Page, address: string) {
  await page.goto(`/work/${address}`);
  await expect(page.locator('[data-slot="deck"][data-ready]')).toBeVisible();
}

/** The slide on screen, in slides view. */
export const slideNow = (page: Page) =>
  page.locator('[data-slot="deck"] section[data-state="now"]');
