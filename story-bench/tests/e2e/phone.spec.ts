// The Workbench on a phone and a tablet: everything fits, and the menu opens every screen.
import { expect, test } from "@playwright/test";

const SCREENS = ["/", "/desk", "/people", "/people/char_hero", "/time", "/arcs", "/drafts/1", "/images", "/weapons", "/creatures", "/map", "/groups", "/rules", "/clues", "/undecided", "/list"];
const SIZES = [{ width: 320, height: 640 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 768, height: 1024 }];
test.use({ hasTouch: true, isMobile: true });

for (const size of SIZES) test(`nothing is wider than a screen of ${size.width} by ${size.height}`, async ({ page }) => {
  await page.setViewportSize(size);
  for (const url of SCREENS) {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Workbench" })).toBeVisible();
    await expect(page.getByText("Opening the story data…")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), url).toBeLessThanOrEqual(0);
    expect((await page.locator("header.top-bar").boundingBox())!.height, url).toBeLessThan(110);
  }
});

test("the menu holds every screen and closes after a choice", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/people");
  const menu = page.getByRole("button", { name: "Menu" }), screens = page.getByRole("navigation", { name: "Screens" });
  await expect(screens).toBeHidden();
  await menu.tap();
  await expect(screens.getByRole("link")).toHaveCount(11);
  await expect(page.getByText("Reader", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(screens).toBeHidden(); await expect(menu).toBeFocused();
  await menu.tap(); await screens.getByRole("link", { name: "Time" }).tap();
  await expect(page).toHaveURL(/\/time/); await expect(screens).toBeHidden();
});
