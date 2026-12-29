import { expect, test } from "@playwright/test";

import { en } from "./site";

// On its own, because these pages are meant to answer 404, which the other
// tests treat as a failure.
for (const path of ["/nothing-here", "/work/nothing-here"]) {
  test(`${path} says so, and offers a way back`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      en.notFound.title,
    );
    await expect(page.locator('main a[href="/"]')).toBeVisible();
  });
}
