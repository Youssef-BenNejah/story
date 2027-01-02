import { expect, test, type Page } from "@playwright/test";
import { fullCodex } from "../knowledge-sample.ts";

const say = (text: string, reveal: "public" | "author" = "public") => ({ text, status: "confirmed" as const, reveal });
const shot = (src: string, more: object = {}) => ({ src, alt: `Alt of ${src}`, kind: "scene" as const, reveal: "public" as const, label: null, note: say(`About ${src}`), chapters: [1], onPages: null, people: [], ...more });
/** Three pictures of chapter 1, one of chapter 2, one model, and one that only the author may see. */
const give = async (page: Page) => {
  const problems: string[] = []; page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); }); page.on("pageerror", (e) => problems.push(e.message));
  const codex = fullCodex(), [hero, girl] = ["char_hero", "char_girl"].map((id) => codex.characters.find((c) => c.id === id)!), place = codex.places.find((p) => p.reveal === "public")!;
  for (const c of [hero!, girl!]) c.images = [shot(`${c.id}/p.webp`, { kind: "portrait", chapters: [], note: null }), shot(`${c.id}/s.webp`, { kind: "full-body", chapters: [], label: "Front", note: null })];
  place.images = [
    shot("place_a/late.webp", { onPages: "40-42", people: [{ characterId: "char_girl", how: say("She waits here.") }] }),
    shot("place_a/early.webp", { onPages: "9", people: [{ characterId: "char_hero", how: say("He works here.") }, { characterId: "char_girl", how: say("She helps.") }] }),
    shot("place_a/zircon.webp", { reveal: "author", onPages: "50", people: [{ characterId: "char_hero", how: say("The zircon") }] }),
    shot("place_a/next.webp", { chapters: [2], reveal: 2 }), shot("place_a/model.webp", { chapters: [] })];
  await page.route("/api/codex", (r) => r.fulfill({ json: { codex, version: "test", waiting: 0 } }));
  await page.route(/\/api\/(images|small)\//, (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="teal"/></svg>' }));
  return problems;
};
const notes = (page: Page) => page.locator(".gal-note").allInnerTexts();

test("a chapter in pictures: in the order of the pages, one person, and a large picture", async ({ page }) => {
  const problems = await give(page); await page.goto("/images");
  await expect(page.getByRole("heading", { name: "Chapter 1 in pictures" })).toBeVisible();
  await expect(page.locator(".gal-person")).toHaveCount(2);
  expect(await notes(page)).toEqual(["early", "late", "zircon", "model"].map((n) => `About place_a/${n}.webp`));
  await page.locator(".gal-face").nth(2).click(); await expect(page).toHaveURL(/with=char_girl/);
  await expect(page.locator(".gal-one")).toBeVisible(); await expect(page.locator(".gal-scene")).toHaveCount(2);
  await page.locator(".gal-photo").first().click();
  const large = page.getByRole("dialog"); await expect(large.getByRole("img", { name: "early" })).toBeVisible();
  await page.keyboard.press("ArrowRight"); await expect(large.getByRole("img", { name: "late" })).toBeVisible();
  await page.keyboard.press("Escape"); await expect(large).toHaveCount(0);
  await page.getByRole("button", { name: "Everyone" }).click(); await expect(page.locator(".gal-person")).toHaveCount(2);
  await page.getByRole("button", { name: "Chapter 2" }).click(); await expect.poll(async () => (await notes(page))[0]).toBe("About place_a/next.webp");
  expect(problems).toEqual([]);
});

test("a reader sees no hidden picture, no model and no later chapter", async ({ page }) => {
  await give(page); await page.goto("/images?as=reader&chapter=1");
  await expect(page.locator(".gal-scene")).toHaveCount(2);
  const all = (await page.locator("main").innerHTML()).toLowerCase();
  for (const word of ["zircon", "model", "next.webp", "chapter 2", "no chapter yet", "author only"]) expect(all).not.toContain(word);
});

for (const width of [1920, 1280, 768, 390]) test(`the pictures fit at ${width}`, async ({ page }) => {
  await give(page); await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  for (const url of ["/images", "/images?with=char_hero"]) { await page.goto(url); await expect(page.locator(".gal-scene").first()).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(width); }
});
