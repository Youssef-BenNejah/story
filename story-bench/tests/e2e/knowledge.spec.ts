import { expect, test, type Page } from "@playwright/test";
import { secretTexts } from "../helpers.ts";
import { clues, fullCodex } from "../knowledge-sample.ts";

const give = async (page: Page) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); }); page.on("pageerror", (e) => problems.push(e.message));
  await page.route("/api/codex", (r) => r.fulfill({ json: { codex: fullCodex(), version: "test", waiting: 0 } }));
  await page.route("/api/hints", (r) => r.fulfill({ json: { hints: clues } }));
  return problems;
};
const everything = (page: Page) => page.evaluate(() => [document.title, location.href, document.documentElement.textContent, ...[...document.querySelectorAll("*")].flatMap((e) => [...e.attributes].map((a) => a.value))].join("\n").toLowerCase());
const PAGES = ["map", "groups", "groups/group_neighbours", "rules", "clues", "twists/twist_test", "questions", "undecided", "decisions", "love", "distant", "notebook"];
const PAPERS = ["clues", "twists/twist_test", "undecided", "decisions"];

for (const [w, h] of [[1920, 1080], [1280, 800], [390, 844]] as const) test(`every screen at ${w}: a title, nothing too wide, no errors`, async ({ page }) => {
  test.setTimeout(60_000);
  const problems = await give(page); await page.setViewportSize({ width: w, height: h });
  for (const p of PAGES) {
    await page.goto(`/${p}`);
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Knowledge", exact: true })).toHaveAttribute("aria-current", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `tests/screenshots/knowledge-${p.replace("/", "-")}-${w}.png` });
  }
  expect(problems).toEqual([]);
});

test("map: a place opens its panel, and the slider moves the horde", async ({ page }) => {
  await give(page); await page.goto("/map?at=2");
  await expect(page.locator(".chart-name.horde")).toHaveCount(0);
  await page.goto("/map?at=3");
  await expect(page.locator(".chart-name.horde")).toHaveCount(1);
  const place = fullCodex().places.find((p) => p.x !== null)!;
  await page.goto(`/map?at=3&place=${place.id}`);
  await expect(page.locator(".place-panel")).toContainText("Xylophone horde");
});

test("clues: every line, its warning, and a link to the twist with both meanings", async ({ page }) => {
  await give(page); await page.goto("/clues");
  await expect(page.locator(".clue-tracks li")).toHaveCount(3);
  await expect(page.locator(".note")).toContainText("Long silence");
  await page.locator("summary", { hasText: "The dog growls at the leg" }).click();
  await expect(page.getByText("The leg is ill")).toBeVisible();
  await page.locator("main").getByRole("link", { name: "Zugzwang twist" }).first().click();
  await expect(page).toHaveURL(/\/twists\/twist_test/);
  await expect(page.locator(".again .second")).toBeVisible();
});

test("reader questions follow the slider, and rules can be searched", async ({ page }) => {
  await give(page);
  await page.goto("/questions?as=reader&chapter=1"); expect(await everything(page)).not.toContain("bell ring");
  await page.goto("/questions?as=reader&chapter=3"); await expect(page.locator("main")).toContainText("Why does the bell ring?"); expect(await everything(page)).not.toContain("wombat");
  await page.goto("/questions?as=reader&chapter=5"); await expect(page.locator("main")).toContainText("Because of the wombat");
  await page.goto("/rules"); await page.getByLabel("Search the rules").fill("zzzz");
  await expect(page.locator("main").getByRole("status").first()).toContainText("No rule fits");
});

test("a question is copied as a prompt", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await give(page); await page.goto("/undecided");
  await page.getByRole("button", { name: /Copy as prompt/ }).first().click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain("I want to decide one open question");
});

test("a group on the wall opens its own page", async ({ page }) => {
  await give(page); await page.goto("/people/char_hero");
  await page.getByRole("link", { name: "The Neighbours" }).first().click();
  await expect(page).toHaveURL(/\/groups\/group_neighbours/);
  await expect(page.getByRole("heading", { name: "Their side of the story" })).toBeVisible();
  await page.goto("/groups/nobody"); await expect(page.locator("main")).toBeVisible();
});

test("a reader is sent away from my working papers, and learns no secret anywhere", async ({ page }) => {
  test.setTimeout(60_000);
  await give(page);
  for (const p of PAPERS) { await page.goto(`/${p}?as=reader&chapter=100`); await expect(page).toHaveURL(/\/map\?as=reader&chapter=100/); }
  for (const chapter of [1, 100]) {
    const secrets = secretTexts(fullCodex(), chapter).map((s) => s.toLowerCase()).filter((s) => s.length > 3);
    expect(secrets.length).toBeGreaterThan(20);
    for (const p of [...PAGES, "people/char_hero"]) {
      await page.goto(`/${p}?as=reader&chapter=${chapter}`);
      await expect(page.locator("main").first()).toBeVisible();
      const all = await everything(page);
      expect(secrets.filter((s) => all.includes(s)), `${p} at ${chapter}`).toEqual([]);
      for (const c of clues) expect(all).not.toContain(c.surface!.toLowerCase());
    }
  }
});
