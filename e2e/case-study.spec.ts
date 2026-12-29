import type { Locator } from "@playwright/test";

import {
  STUDIES,
  en,
  expect,
  fitsAcross,
  openStudy,
  slideNow,
  test,
} from "./site";

for (const { slug, slides } of STUDIES) {
  test.describe(slug, () => {
    test("every slide is one step from the last, and has an address", async ({
      page,
    }) => {
      await openStudy(page, slug);
      await expect(slideNow(page)).toHaveId(slides[0]);

      for (const id of slides.slice(1)) {
        await page.keyboard.press("ArrowRight");
        await expect(slideNow(page)).toHaveId(id);
        await expect(page).toHaveURL(new RegExp(`#${id}$`));
        // A slide clips what doesn't fit, so its heading has to.
        await expect(
          slideNow(page).getByRole("heading").first(),
        ).toBeInViewport({ ratio: 0.97 });
        await fitsAcross(page);
      }
      await page.keyboard.press("ArrowLeft");
      await expect(slideNow(page)).toHaveId(slides[slides.length - 2]);
    });

    test("an address opens its slide, and the timeline goes anywhere", async ({
      page,
    }) => {
      await openStudy(page, `${slug}#impact`);
      await expect(slideNow(page)).toHaveId("impact");
      await page
        .getByRole("list", { name: en.deck.timeline })
        .getByRole("button")
        .first()
        .click();
      await expect(slideNow(page)).toHaveId(slides[0]);
    });

    test("reads as one page", async ({ page }) => {
      await openStudy(page, slug);
      await page.getByRole("button", { name: en.deck.asPageLong }).click();
      for (const id of slides) {
        const slide = page.locator(`#${id}`);
        await slide.scrollIntoViewIfNeeded();
        await expect(slide.getByRole("heading").first()).toBeVisible();
      }
      await fitsAcross(page);
    });
  });
}

test("a screen too narrow for slides gets the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const { slug, slides } of STUDIES) {
    await page.goto(`/work/${slug}`);
    await expect(page.locator(`#${slides.at(-1)}`)).toBeVisible();
    await expect(
      page.getByRole("list", { name: en.deck.timeline }),
    ).toBeHidden();
    await fitsAcross(page);
  }
});

test("Back leaves the case study, however many slides went by", async ({
  page,
}) => {
  await page.goto("/about");
  await openStudy(page, "daily-movement");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/#reminder$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/about$/);
});

test("the last slide leads to the next case study", async ({ page }) => {
  await openStudy(page, "daily-movement#impact");
  await page
    .locator('[data-slot="deck"]')
    .getByRole("button", { name: /^Next case study/ })
    .click();
  await expect(page).toHaveURL(/\/work\/content-sharing$/);
  await expect(slideNow(page)).toHaveId("overview");
});

test("following one person skips the slides about someone else", async ({
  page,
}) => {
  await openStudy(page, "daily-movement");
  await page
    .getByRole("group", { name: en.deck.follow })
    .getByRole("button", { name: en.deck.people.desk })
    .click();
  await expect(
    page.getByRole("button", {
      name: en.deck.stopFollowing.replace("{name}", en.deck.people.desk),
    }),
  ).toBeVisible();
  const seen: string[] = [];
  for (let i = 0; i < 4; i++) {
    seen.push((await slideNow(page).getAttribute("id")) ?? "");
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(100);
  }
  expect(seen).toContain("desk");
  expect(seen).not.toContain("crew-meeting");
});

test("focus is picked up when the button it's on goes away", async ({
  page,
}) => {
  const { prize } = en.scenes;
  const main = page
    .locator('[data-slot="deck"]')
    .getByRole("button", { name: /^Next/ });
  const press = async (button: Locator) => {
    await button.focus();
    await page.keyboard.press("Enter");
  };

  // The slide leaves with it.
  await openStudy(page, "daily-movement");
  await press(
    slideNow(page).getByRole("button", { name: en.deck.people.desk }),
  );
  await expect(main).toBeFocused();
  await press(
    page.getByRole("button", {
      name: en.deck.stopFollowing.replace("{name}", en.deck.people.desk),
    }),
  );
  await expect(main).toBeFocused();

  // The scene presses it first.
  await openStudy(page, "daily-movement#prize");
  await slideNow(page).getByRole("button", { name: prize.award }).focus();
  await expect(slideNow(page).getByText(prize.awarded)).toBeVisible();
  await expect(main).toBeFocused();
});

test("clearing a filter puts focus on the type that's on", async ({ page }) => {
  const { searchRetest: search } = en.scenes;
  // A shorter window leaves the filters out.
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStudy(page, "content-sharing#iterations");
  const clear = slideNow(page).getByRole("button", {
    name: search.clear.replace("{name}", "heat"),
  });
  await clear.focus();
  await page.keyboard.press("Enter");
  await expect(clear).toBeHidden();
  await expect(
    slideNow(page)
      .getByRole("group", { name: search.kind })
      .last()
      .getByRole("button", { name: search.kinds.all }),
  ).toBeFocused();
});

test("a feature goes through the design gate, then the UX review", async ({
  page,
}) => {
  const { gate, review } = en.scenes.build;
  const picked = (letter: string) =>
    page.getByRole("button", {
      name: review.version.replace("{letter}", letter),
    });

  await openStudy(page, "design-system#design-gate");
  await page.getByRole("button", { name: gate.fixAll }).click();
  await expect(page.getByText(gate.passed)).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(slideNow(page)).toHaveId("ux-review");
  await expect(page.getByText(review.advice)).toBeVisible();
  // A phone shows one version at a time.
  if (await picked("B").isVisible()) await picked("B").click();
  const [, better] = en.scenes.build.features.signIn.versions;
  await page
    .getByRole("button", {
      name: review.shipNamed.replace("{name}", better.name),
    })
    .click();
  await expect(
    page.getByRole("button", { name: review.fits.again }),
  ).toBeVisible();
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing on a slide keeps moving", async ({ page }) => {
    await openStudy(page, "daily-movement#crew-meeting");
    await expect(slideNow(page)).toHaveId("crew-meeting");
    // Named, so a failure says what was moving.
    const moving = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .filter((animation) => animation.playState === "running")
          .map((animation) => {
            const { target } = animation.effect as KeyframeEffect;
            const what =
              animation instanceof CSSAnimation
                ? animation.animationName
                : animation instanceof CSSTransition
                  ? animation.transitionProperty
                  : "from script";
            return `${what} on ${target?.className}`;
          }),
      );
    await expect.poll(moving, { timeout: 3000 }).toEqual([]);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const { slug, slides } of STUDIES) {
    test(`${slug} is an ordinary page`, async ({ page }) => {
      await page.goto(`/work/${slug}`);
      for (const id of slides) {
        await expect(
          page.locator(`#${id}`).getByRole("heading").first(),
        ).toBeVisible();
      }
      await fitsAcross(page);
    });
  }
});
