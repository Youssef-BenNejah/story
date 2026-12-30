import { expect, test, type Page } from "@playwright/test";
import { PAPERS, PAPERS2 } from "../papers.ts";
const open = async (page: Page, url: string, files: unknown = PAPERS) => { await page.route("**/api/papers", (r) => r.fulfill({ json: { files } })); await page.goto(url); };

test("the draft shows its pages, its speakers, and clues only when I ask", async ({ page }) => {
  await open(page, "/drafts");
  await expect(page.getByRole("heading", { name: "A Test Title" })).toBeVisible();
  await expect(page.getByText("First draft. Not approved.")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByRole("article", { name: "Page 1" })).toContainText("Hello?");
  await expect(page.getByText("TEST SECRET")).toHaveCount(0);
  await page.getByLabel("Show the clues").click();
  await expect(page.getByLabel("Show the clues")).toBeChecked();
  await expect(page.getByText("TEST SECRET").first()).toBeVisible();
  await page.getByRole("link", { name: "Page 3" }).click();
  await expect(page.getByRole("article", { name: "Page 3" })).toBeFocused();
  await expect(page.getByRole("article", { name: "Page 3" })).toBeInViewport();
});
test("the blueprint and the reader test are drawn, and a clue leads to its page", async ({ page }) => {
  await open(page, "/drafts/1/blueprint");
  await expect(page.getByText("to sleep")).toBeVisible();
  await expect(page.getByText("A test fact on two lines.")).toBeVisible();
  await page.getByRole("link", { name: "Clue 1, page 2" }).click();
  await expect(page).toHaveURL(/draft#p-2$/);
  await expect(page.getByRole("article", { name: "Page 2" })).toBeFocused();
  await page.getByRole("link", { name: "Reader test" }).click();
  await expect(page.getByText("7/10")).toBeVisible();
  await expect(page.getByText("Faster")).toBeVisible();
});
test("a narrator, dates, a plan without places and two tests are drawn", async ({ page }) => {
  await open(page, "/drafts/1/draft", PAPERS2);
  await expect(page.getByRole("group", { name: "Narrator" })).toContainText("A dry fact.");
  await expect(page.getByText("NARRATOR", { exact: true })).toHaveCount(0);
  await open(page, "/drafts/1/blueprint", PAPERS2);
  await expect(page.locator(".dr-scene")).toHaveCount(2);
  await expect(page.locator(".dr-chain")).toHaveCount(2);
  await open(page, "/drafts/1/test", PAPERS2);
  await expect(page.getByText("8.5/10")).toBeVisible();
  await expect(page.getByText("Old words.")).toBeHidden();
  await page.getByText("Older test: The first test").click();
  await expect(page.getByText("Old words.")).toBeVisible();
});
test("a reader never sees or asks for a draft", async ({ page }) => {
  let asked = 0;
  page.on("request", (r) => { if (r.url().includes("/api/papers")) asked++; });
  await open(page, "/drafts/1/blueprint?as=reader&chapter=1");
  await expect(page).toHaveURL(/\/chapters\?/);
  await expect(page.getByRole("link", { name: "Drafts" })).toHaveCount(0);
  expect(asked).toBe(0);
});
test("without a draft the page says how one appears", async ({ page }) => { await open(page, "/drafts", []); await expect(page.getByText("No chapter has a draft yet.")).toBeVisible(); });
test("on a phone nothing sticks out", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const v of ["draft", "blueprint", "test"]) { await open(page, `/drafts/1/${v}`); await expect(page.locator(".dr-head")).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390); }
});
