import { site } from "@/lib/site";

import { en, expect, fitsAcross, test } from "./site";

const { areas, features, pipeline } = en.map;

test("opens on who Caleb is, beside the map", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Caleb Smith",
  );
  await expect(page.getByRole("img", { name: en.map.alt })).toBeVisible();
  await fitsAcross(page);
});

test("each area opens its panel, has an address, and Back leaves it", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: en.map.areasLabel });

  for (const id of ["features", "pipeline"] as const) {
    await nav.getByRole("link", { name: areas[id] }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.getByRole("region", { name: areas[id] })).toBeVisible();
    await fitsAcross(page);
  }

  await page.goBack();
  await expect(page).toHaveURL(/#features$/);
  await expect(
    page.getByRole("region", { name: areas.features }),
  ).toBeVisible();

  await page.getByRole("button", { name: en.map.reset }).click();
  await expect(page).not.toHaveURL(/#/);
  await expect(page.getByRole("region", { name: areas.features })).toBeHidden();
});

test("the studio opens its own site in a new tab, from its button or the map", async ({
  page,
  context,
  isMobile,
}) => {
  await context.route(`${site.links.practice}/**`, (route) =>
    route.fulfill({ contentType: "text/html", body: "" }),
  );
  await page.goto("/?map=picture");
  const press = async (action: () => Promise<void>) => {
    const [tab] = await Promise.all([page.waitForEvent("popup"), action()]);
    await expect(tab).toHaveURL(new RegExp(`^${site.links.practice}`));
    await tab.close();
    // The map is where it was.
    await expect(page).toHaveURL(/\/\?map=picture$/);
  };

  await press(() =>
    page
      .getByRole("navigation", { name: en.map.areasLabel })
      .getByRole("link", { name: areas.studio })
      .click(),
  );
  // Its name on the map, then the cabin under the name.
  const name = page
    .locator(`a[tabindex="-1"][href="${site.links.practice}"]`)
    .filter({ hasText: areas.studio });
  await press(() => name.click());
  const { x, y, width, height } = (await name.boundingBox())!;
  const cabin = { x: x + width / 2, y: y + height + 16 };
  await press(() =>
    isMobile
      ? page.touchscreen.tap(cabin.x, cabin.y)
      : page.mouse.click(cabin.x, cabin.y),
  );
});

test("a step in the pipeline says what happens there", async ({ page }) => {
  await page.goto("/#pipeline");
  const panel = page.getByRole("region", { name: areas.pipeline });
  const step = pipeline.steps.now.gate;
  await panel.getByRole("button", { name: step!.name }).click();
  await expect(panel.getByText(step!.line)).toBeVisible();

  await panel.getByRole("button", { name: en.map.era.before }).click();
  await expect(
    panel.getByRole("button", { name: pipeline.steps.before.prototype!.name }),
  ).toBeVisible();
});

test("a feature card opens its case study at the stop you picked", async ({
  page,
}) => {
  const [slug, { stops }] = Object.entries(features.cards)[0];
  const { slide, name } = stops[3];
  await page.goto("/#features");
  const panel = page.getByRole("region", { name: areas.features });
  for (const { cta } of Object.values(features.cards)) {
    // A card clips what doesn't fit, so its button has to.
    await expect(panel.getByRole("link", { name: cta })).toBeInViewport({
      ratio: 0.97,
    });
  }
  await panel.getByRole("link", { name }).click();
  await expect(page).toHaveURL(new RegExp(`/work/${slug}#${slide}$`));
  await expect(page.locator(`#${slide}`)).toBeVisible();
});

test("works from the keyboard", async ({ page, isMobile, browserName }) => {
  test.skip(isMobile, "a phone has no Tab key");
  test.skip(browserName === "webkit", "Safari's Tab skips links by default");
  await page.goto("/");
  const pipelineLink = page
    .getByRole("navigation", { name: en.map.areasLabel })
    .getByRole("link", { name: areas.pipeline });
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    if (await pipelineLink.evaluate((el) => el === document.activeElement))
      break;
  }
  await expect(pipelineLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("region", { name: areas.pipeline }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: areas.pipeline })).toBeHidden();
  await expect(pipelineLink).toBeFocused();

  // The browser's Back button closes the panel too.
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: areas.pipeline }),
  ).toBeFocused();
  await page.goBack();
  await expect(pipelineLink).toBeFocused();
});

test("the 3D map takes over from the picture where it can", async ({
  page,
}) => {
  // Without a graphics chip, as on a test machine, it's drawn the slow way.
  test.slow();
  await page.goto("/?map=3d");
  const can = await page.evaluate(
    () => !!document.createElement("canvas").getContext("webgl2"),
  );
  test.skip(!can, "this browser can't draw in 3D on this machine");
  await expect(page.locator('[data-slot="map"][data-live]')).toBeAttached({
    timeout: 60_000,
  });
  await expect(page.locator("canvas")).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the picture, the words and every link are still there", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("img", { name: en.map.alt })).toBeVisible();
    await page.getByRole("link", { name: areas.features }).first().click();
    for (const slug of Object.keys(features.cards)) {
      await expect(
        page.locator(`#features a[href^="/work/${slug}"]`).first(),
      ).toBeVisible();
    }
    await fitsAcross(page);

    // Visible isn't enough: a link that can't be pressed is visible too.
    await page.locator('#features a[href="/work/content-sharing"]').click();
    await expect(page).toHaveURL(/\/work\/content-sharing$/);
  });
});
