import { expect, test } from "@playwright/test";
test("the top bar stays on one row on a small laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/people");
  await page.evaluate(() => document.fonts.ready);
  expect((await page.locator("header").first().boundingBox())!.height).toBeLessThan(80);
});
test("the bar stays on one row while edits wait for the wiki", async ({ page }) => {
  await page.route("**/api/codex", async (route) => { const r = await route.fetch(), body = await r.json(); await route.fulfill({ response: r, json: { ...body, waiting: 12 } }); });
  for (const width of [1280, 1440, 1600, 1700, 1856, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/people");
    await expect(page.getByRole("link", { name: "12 edits not in the wiki yet" })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect((await page.locator("header").first().boundingBox())!.height, `at ${width}`).toBeLessThan(80);
  }
});
