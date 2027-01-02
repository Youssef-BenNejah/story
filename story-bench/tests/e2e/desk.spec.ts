import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { firstCodex, secretTexts } from "../helpers.ts";

const reader = "as=reader&chapter=3";
const secrets = secretTexts(firstCodex(), 3).map((s) => s.toLowerCase()).filter((s) => s.length > 3);
const clean = (text: string) => expect(secrets.filter((s) => text.toLowerCase().includes(s))).toEqual([]);
const search = async (page: Page, words: string) => { await expect(page.getByRole("button", { name: "Search" })).toBeVisible(); const box = page.getByRole("combobox", { name: "Search" }); await expect(box).toHaveCount(0); await page.keyboard.press("Control+k"); await expect(box).toBeFocused(); await box.fill(words); };
const file = async (page: Page, press: () => Promise<void>) => { const wait = page.waitForEvent("download"); await press(); const d = await wait; return { name: d.suggestedFilename(), path: await d.path() }; };

test("the Desk says what blocks the most work, and what to check", async ({ page }) => {
  await page.goto("/desk");
  await expect(page.getByRole("heading", { name: "What should I do next?" })).toBeVisible();
  await expect(page.locator(".next li")).toHaveCount(5);
  await expect(page.locator(".next li").first()).toContainText("Holds up:");
  await expect(page.getByText("Nothing new.")).toBeVisible();
  await expect(page.getByText("The wiki has all my edits.")).toBeVisible();
  await page.goto("/people/char_girl");
  await expect(page.locator(".who")).toBeVisible();
  await page.goto("/desk");
  await expect(page.locator(".last a")).toHaveText(["The Girl"]);
});

test("a reader has no Desk, no edits and no share screen", async ({ page }) => {
  for (const to of ["desk", "changes", "share"]) {
    await page.goto(`/${to}?${reader}`);
    await expect(page).toHaveURL(new RegExp(`/\\?${reader}`));
    await expect(page.getByRole("link", { name: "Desk" })).toHaveCount(0);
  }
});

test("search opens with the keyboard, finds, goes there and gives the keyboard back", async ({ page }) => {
  await page.goto("/people");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("combobox", { name: "Search" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Search" })).toBeFocused();
  await search(page, "old dog");
  await expect(page.getByRole("option").first()).toContainText("The Old Dog");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/people\/char_dog$/);
  await expect(page.getByRole("heading", { name: "The Old Dog" }).first()).toBeVisible(); // the new page has its own search box
  await search(page, "go to chapter 12"); await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/at=12/);
  await search(page, "show love lens"); await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/lens=love/);
});

test("the path between two people shows only its own threads", async ({ page }) => {
  await page.goto("/");
  await search(page, "path from the friend to the girl");
  await expect(page.locator(".way ol li")).toHaveCount(2);
  await page.keyboard.press("Enter");
  await expect(page.locator(".path-note")).toContainText("From The Friend to The Girl");
  await expect(page.locator(".react-flow__edge")).toHaveCount(2);
  await page.getByRole("button", { name: "Show the whole wall" }).click();
  await expect(page.locator(".path-note")).toHaveCount(0);
  await page.goto("/?path=char_hero~nobody");
  await expect(page).not.toHaveURL(/path/);
});

test("a search result shows the line on a long page", async ({ page }) => {
  await page.goto("/");
  await search(page, "hordes always follow");
  await page.getByRole("option", { name: /Rule/ }).first().click();
  await expect(page).toHaveURL(/rules#rule_/);
  await expect(page.locator(".pointed")).toBeInViewport();
});

test("a reader's search says nothing about secrets", async ({ page }) => {
  await page.goto(`/?${reader}`);
  for (const words of ["a", "the", "friend", "hidden", "secret", "enemy", "truth", "virus", "path from the friend to the girl"]) {
    await search(page, words);
    await page.waitForTimeout(80);
    clean(await page.locator(".finder").innerText());
    await page.keyboard.press("Escape");
  }
});

test("the wall becomes a picture, and a reader's picture has no secret", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await page.getByText("Save as picture").click();
  const mine = await file(page, () => page.getByRole("button", { name: "SVG" }).click());
  expect(mine.name).toBe("wall-all.svg");
  expect(readFileSync(mine.path, "utf8")).toContain("The Girl");
  const png = await file(page, () => page.getByRole("button", { name: "PNG" }).click());
  expect(readFileSync(png.path).subarray(1, 4).toString()).toBe("PNG");
  expect(readFileSync(png.path).length).toBeGreaterThan(100_000);

  await page.goto(`/?${reader}&depth=all`);
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await page.getByText("Save as picture").click();
  const theirs = readFileSync((await file(page, () => page.getByRole("button", { name: "SVG" }).click())).path, "utf8").replace(/base64,[^)"]+/g, "");
  expect(theirs).toContain("as a reader knows it in chapter 3");
  // Long texts are broken into lines, so the lines are joined again before the comparison.
  clean([...theirs.matchAll(/<text[^>]*>([^<]*)/g)].map((m) => m[1]).join(" ").replaceAll("&#39;", "'"));
  expect(theirs).not.toMatch(/FOR NOW|Author only|Hidden|Not decided|https?:\/\/(?!www\.w3\.org)/);
});

test("the safe file holds only the ticked cards of one chapter", async ({ page }) => {
  await page.goto("/share?at=3");
  await expect(page.locator(".share-list li").first()).toBeVisible();
  // A warning quotes the hidden fact for me. Everything else on the list is what the reader knows.
  clean((await page.locator(".share-list li label, .share-lines p:not(.share-warning)").allInnerTexts()).join("\n"));
  await page.getByRole("checkbox", { name: "The Old Dog", exact: true }).uncheck();
  const saved = await file(page, () => page.getByRole("button", { name: "Save the file" }).click()), html = readFileSync(saved.path, "utf8");
  expect(saved.name).toBe("story-up-to-chapter-3.html");
  clean(html);
  expect(html).toContain("<h3>The Girl</h3>");
  expect(html).not.toContain("<h3>The Old Dog</h3>");
  expect(html).not.toContain("<h2>Rules</h2>");
});

test("a person prints without buttons, and a reader's page stays clean on paper", async ({ page }) => {
  await page.goto("/people/char_hero");
  await expect(page.locator(".who")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText("Author's copy. It contains secrets.")).toBeVisible();
  await expect(page.locator(".dossier button:visible, header.z-10:visible")).toHaveCount(0);
  await page.goto(`/people/char_hero?${reader}`);
  await expect(page.getByText("What a reader knows in chapter 3.")).toBeVisible();
  clean(await page.locator("main").innerText());
});

for (const [w, h] of [[1920, 1080], [1280, 800], [390, 844]] as const) test(`new screens fit at ${w}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  for (const to of ["desk", "changes", "share"]) {
    await page.goto(`/${to}`);
    await expect(page.locator("main h2").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const small = await page.locator("main button:visible, main select:visible, main .act:visible").evaluateAll((l) => l.filter((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
    expect(small).toEqual([]);
    await page.screenshot({ path: `tests/screenshots/${to}-${w}.png` });
  }
});
