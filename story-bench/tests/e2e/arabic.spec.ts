import { expect, test } from "@playwright/test";

test("the button changes the language, stays after a reload, and changes back", async ({ page }) => {
  await page.goto("/people");
  await expect(page.getByRole("heading", { name: "Workbench" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "اقرأ بالعربية" }).click();
  await expect(page.getByRole("heading", { name: "طاولة العمل" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page).toHaveURL(/\/people$/);
  await page.reload();
  await expect(page.getByRole("link", { name: "الجدار", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Read in English" }).click();
  await expect(page.getByRole("heading", { name: "Workbench" })).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("dir", "rtl");
});
test("in Arabic nothing is wider than a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("workbench-language", "ar"));
  for (const url of ["/", "/people", "/time", "/arcs", "/images", "/list", "/clues"]) {
    await page.goto(url); await expect(page.getByRole("heading", { name: "طاولة العمل" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(390);
  }
});
