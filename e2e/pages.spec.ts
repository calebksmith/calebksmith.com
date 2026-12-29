import { en, expect, fitsAcross, test } from "./site";

for (const [path, heading] of [
  ["/about", en.about.title],
  ["/style-guide", en.styleGuide.title],
] as const) {
  test(`${path} opens and fits`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await fitsAcross(page);
  });
}

test("old addresses still lead somewhere", async ({ page }) => {
  for (const [from, to] of [
    ["/resume", "/about"],
    ["/experience", "/about"],
    ["/colophon", "/about#site"],
    ["/themes", "/style-guide"],
    ["/work/challenges", "/work/daily-movement"],
    ["/work/playlists", "/work/content-sharing"],
    ["/work/vimui", "/work/design-system"],
  ]) {
    await page.goto(from);
    expect(page.url().endsWith(to), `${from} → ${page.url()}`).toBe(true);
  }
});

test("the theme is remembered from one page to the next", async ({ page }) => {
  await page.goto("/about");
  await page.getByRole("button", { name: en.header.menu }).click();
  await page
    .locator("label")
    .filter({ hasText: en.themeSwitcher.choices.dark })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
});

test("the menu closes with Escape and hands focus back", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a phone has no Escape key");
  await page.goto("/work/daily-movement");
  const button = page.getByRole("button", { name: en.header.menu });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("radio", { name: en.themeSwitcher.choices.light }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("radio", { name: en.themeSwitcher.choices.light }),
  ).toBeHidden();
  await expect(button).toBeFocused();
});

test("the inspector names what it's on, and leaves with the page", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "the inspector follows a pointer or Tab");
  await page.goto("/style-guide");
  const toggle = page.getByRole("button", { name: en.styleGuide.inspect });
  await toggle.click();
  const panel = page.getByRole("complementary", { name: en.inspector.title });
  await expect(panel).toBeVisible();
  await page.getByRole("heading", { level: 1 }).hover();
  await expect(panel.getByText("page-title")).toBeVisible();
  await page.getByRole("link", { name: en.header.about }).first().click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(panel).toBeHidden();
});
