import { expect, test, type Page } from "@playwright/test";
import { bigCodex } from "../big-codex.ts";
import { firstCodex, secretTexts } from "../helpers.ts";

/** Each test has its own board in memory, so tests at the same time do not move each other's cards. */
async function ownBoard(page: Page, start: object = {}) {
  let board = start;
  await page.route("/api/board", (r) => { if (r.request().method() === "PUT") { board = r.request().postDataJSON(); return r.fulfill({ json: { saved: true } }); } return r.fulfill({ json: board }); });
  return () => board as { positions: Record<string, [number, number]>; folded: string[] };
}
const card = (page: Page, id: string) => page.locator(`.react-flow__node[data-id="${id}"]`);
const threads = (page: Page) => page.locator(".react-flow__edge");
const ready = async (page: Page) => { await expect(card(page, "char_hero")).toBeVisible(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500); };

async function zoomTo(page: Page, level: "far" | "near") {
  for (let i = 0; i < 9 && (await page.locator(".wall").getAttribute("data-zoom")) !== level; i++) { await page.getByRole("button", { name: level === "far" ? "Zoom out" : "Zoom in" }).click(); await page.waitForTimeout(220); }
  await expect(page.locator(".wall")).toHaveAttribute("data-zoom", level);
}

test("opens on the hero, the girl and their direct relations", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  await ownBoard(page);
  await page.goto("/");
  await ready(page);
  await expect(card(page, "char_girl")).toBeVisible();
  await expect(card(page, "event_boat")).toBeVisible();
  await expect(card(page, "group_bait")).toHaveCount(0);
  await expect(threads(page)).toHaveCount(27);
  await expect(page.locator(".thread[data-kind=protects]")).toBeVisible();
  await page.getByText("Everything", { exact: true }).click();
  await expect(page.locator(".photo, .tag, .tarp")).toHaveCount(30);
  expect(problems).toEqual([]);
});

test("focus: a click keeps the relations, fades the rest, and says them in words", async ({ page }) => {
  await ownBoard(page);
  await page.goto("/");
  await ready(page);
  await card(page, "event_boat").click();
  await expect(page).toHaveURL(/focus=event_boat/);
  const lit = page.locator('.photo[data-faded="false"]');
  await expect(lit).toHaveCount(4);
  await expect(page.locator('.photo[data-faded="true"]').first()).toHaveCSS("opacity", "0.15");
  const panel = page.getByRole("complementary", { name: "About The boat never comes back" });
  await expect(panel).toContainText("The boat never comes back happens to The Girl's Father");
  await panel.getByRole("button", { name: /^The Girl's Father/ }).click();
  await expect(page).toHaveURL(/focus=char_father/);
  await page.getByText("2", { exact: true }).click();
  await expect.poll(() => lit.count()).toBeGreaterThan(4);
  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/focus/);
  await expect(page.locator('[data-faded="true"]')).toHaveCount(0);
});

test("every lens shows its own threads", async ({ page }) => {
  await ownBoard(page);
  await page.goto("/");
  await ready(page);
  for (const [name, count] of [["Love", 4], ["Blood", 5], ["Family", 4], ["Secrets", 4], ["Groups", 3], ["Mystery", 4], ["Causes", 2]] as const) {
    await page.locator(".controls").getByText(name, { exact: true }).click();
    await expect(threads(page), name).toHaveCount(count);
    await expect(page.locator(".strip:visible"), `${name}: every arrow has its word`).toHaveCount(count);
  }
});

test("keyboard only: reach a card, focus it, walk along threads, move it, change lens", async ({ page }) => {
  const saved = await ownBoard(page);
  await page.goto("/");
  await ready(page);
  await card(page, "char_hero").focus();
  await page.keyboard.press("f");
  await expect(page).toHaveURL(/focus=char_hero/);
  await page.keyboard.press("ArrowRight");
  await expect(card(page, "char_hero")).not.toBeFocused();
  const now = await page.evaluate(() => (document.activeElement as HTMLElement).dataset.id!);
  expect(now).toMatch(/^(char|event)_/);
  await page.keyboard.press("f");
  await expect(page).toHaveURL(new RegExp(`focus=${now}`));
  const before = saved().positions[now]!;
  await page.keyboard.press("Shift+ArrowDown");
  await expect.poll(() => saved().positions[now]).toEqual([before[0], before[1] + 20]);
  await page.keyboard.press("4");
  await expect(page).toHaveURL(/lens=family/);
});

test("a photo opens the person's page: double click, Enter, and the button in the panel", async ({ page }) => {
  await ownBoard(page);
  for (const act of [() => card(page, "char_girl").dblclick(), async () => { await card(page, "char_girl").focus(); await page.keyboard.press("Enter"); }, async () => { await card(page, "char_girl").click(); await page.getByRole("button", { name: "Open the full page" }).click(); }]) {
    await page.goto("/");
    await ready(page);
    await act();
    await expect(page).toHaveURL(/\/people\/char_girl$/);
    await expect(page.getByRole("heading", { name: "The Girl", exact: true, level: 2 })).toBeVisible();
  }
  await page.goBack();
  await expect(card(page, "char_girl")).toBeVisible();
});

test("dragging moves one card, and a tarp carries its members", async ({ page }) => {
  const saved = await ownBoard(page);
  // Room below the cards: a card held near the edge makes the wall scroll by itself.
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/");
  await ready(page);
  const first = structuredClone(saved().positions);
  const drag = async (x: number, y: number) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 30, y + 20, { steps: 4 }); await page.mouse.move(x + 60, y + 50, { steps: 4 }); await page.mouse.up(); };
  const dog = (await card(page, "char_dog").boundingBox())!;
  await drag(dog.x + dog.width / 2, dog.y + dog.height / 2);
  await expect.poll(() => saved().positions.char_dog).not.toEqual(first.char_dog);
  for (const [id, p] of Object.entries(first)) if (id !== "char_dog") expect(saved().positions[id], id).toEqual(p);
  await expect(page).not.toHaveURL(/focus/); // a drag is not a click

  const second = structuredClone(saved().positions);
  const tarp = (await card(page, "group_neighbours").boundingBox())!;
  await drag(tarp.x + tarp.width - 12, tarp.y + tarp.height - 12);
  await expect.poll(() => saved().positions.char_hero).not.toEqual(second.char_hero);
  const moved = Object.keys(second).filter((id) => String(second[id]) !== String(saved().positions[id])).sort();
  expect(moved).toEqual(["char_friend", "char_girl", "char_hero", "char_spouse_hiding", "char_spouse_infected"]);
  expect(new Set(moved.map((id) => String([saved().positions[id]![0] - second[id]![0], saved().positions[id]![1] - second[id]![1]]))).size).toBe(1);
});

test("Ctrl Z takes back moves, folds and Tidy up, one step at a time, and never an edit of the story", async ({ page }) => {
  const saved = await ownBoard(page), now = () => structuredClone(saved().positions);
  let edits = 0;
  page.on("request", (r) => { if (r.method() === "PATCH") edits++; });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/");
  await ready(page);
  const first = now(), note = page.locator(".saved");
  const drag = async (id: string, low = false) => { const b = (await card(page, id).boundingBox())!, x = b.x + (low ? b.width - 12 : b.width / 2), y = b.y + (low ? b.height - 12 : b.height / 2); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 30, y + 20, { steps: 4 }); await page.mouse.move(x + 50, y + 40, { steps: 4 }); await page.mouse.up(); };
  await drag("char_dog");
  await expect.poll(now).not.toEqual(first);
  const second = now();
  await drag("group_neighbours", true);
  await expect.poll(now).not.toEqual(second);
  await page.keyboard.press("Control+z");
  await expect.poll(now).toEqual(second);
  await expect(note).toContainText("The cards are back in their places.");
  await page.keyboard.press("Control+z");
  await expect.poll(now).toEqual(first);
  await expect(note).toContainText("The Old Dog is back in its place.");
  await page.keyboard.press("Control+z");
  await expect(note).toContainText("Nothing more to take back on the wall.");
  expect(now()).toEqual(first);

  await card(page, "char_dog").focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+ArrowDown");
  await expect.poll(() => now().char_dog![1]).toBe(first.char_dog![1] + 60);
  for (let i = 0; i < 3; i++) await page.keyboard.press("Control+z");
  await expect.poll(now).toEqual(first);

  await drag("char_dog");
  await expect.poll(now).not.toEqual(first);
  const messy = now();
  await page.getByRole("button", { name: "Tidy up" }).click();
  await expect(page.getByRole("button", { name: "Put the cards back" })).toBeVisible();
  await page.keyboard.press("Control+z");
  await expect.poll(now).toEqual(messy);
  await expect(page.getByRole("button", { name: "Tidy up" })).toBeVisible();
  expect(edits).toBe(0);
});

test("a folded group becomes one tarp with a number", async ({ page }) => {
  const saved = await ownBoard(page);
  await page.goto("/?focus=group_neighbours&depth=all");
  await ready(page);
  await page.getByRole("button", { name: "Fold this group" }).click();
  await expect(card(page, "char_hero")).toHaveCount(0);
  await expect(page.locator(".tarp-sign", { hasText: "The Neighbours" })).toContainText("5 members");
  expect(saved().folded).toEqual(["group_neighbours"]);
  await page.getByRole("button", { name: "Unfold this group" }).click();
  await expect(card(page, "char_hero")).toBeVisible();
});

test("a new card waits on the shelf, and an unreadable board is never overwritten", async ({ page }) => {
  const saved = await ownBoard(page);
  await page.goto("/");
  await ready(page);
  const { char_dog: _gone, ...positions } = saved().positions;
  await page.unroute("/api/board");
  await ownBoard(page, { positions });
  await page.reload();
  await expect(page.getByText("New: drag these to the wall")).toBeAttached();

  let writes = 0;
  await page.unroute("/api/board");
  await page.route("/api/board", (r) => { if (r.request().method() === "PUT") writes++; return r.fulfill({ status: 422, json: { error: "broken" } }); });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("could not be read");
  await page.waitForTimeout(500);
  expect(writes).toBe(0);
});

for (const chapter of [1, 100]) test(`leak test on the wall: reader at chapter ${chapter}`, async ({ page }) => {
  test.setTimeout(60_000);
  await ownBoard(page);
  const codex = firstCodex(), secrets = secretTexts(codex, chapter);
  const everything = () => page.evaluate(() => [document.title, location.href, document.documentElement.textContent, ...[...document.querySelectorAll("*")].flatMap((e) => [...e.attributes].map((a) => a.value))].join("\n").toLowerCase());
  const check = async (where: string) => {
    const seen = await everything();
    expect(secrets.filter((s) => seen.includes(s.toLowerCase())), where).toEqual([]);
    const hiddenIds = ["char_love", "char_spouse_infected", "char_spouse_hiding", "group_love", "group_infectors", "event_boat", "event_silence", "rel_003", "rel_011"];
    expect(hiddenIds.filter((id) => seen.includes(id)), where).toEqual([]);
    const read = (await page.locator("body").innerText()).toLowerCase();
    for (const word of ["author only", "hidden", "secret", "not decided yet", "turned", "bitten", "new:"]) expect(read, where).not.toContain(word);
    await expect(page.locator(".wall .soft"), where).toHaveCount(0); // no empty places either
  };
  // An address copied from Author mode must not keep a hidden name.
  await page.goto(`/?as=reader&chapter=${chapter}&depth=all&focus=event_boat&lens=secrets`);
  await ready(page);
  await expect(page).not.toHaveURL(/focus|lens/);
  await check("opened from an author's address");
  await zoomTo(page, "near");
  await expect(page.locator(".wall")).toHaveAttribute("data-zoom", "near");
  await check("near");
  for (const id of ["char_hero", "char_girl", "char_mother", "char_friend", "group_neighbours", "event_dog"]) { await page.goto(`/?as=reader&chapter=${chapter}&depth=all&focus=${id}`); await expect(page.getByRole("complementary")).toBeVisible(); await check(id); }
  for (const lens of ["love", "blood", "family", "groups", "mystery", "causes"]) { await page.goto(`/?as=reader&chapter=${chapter}&lens=${lens}`); await expect(page.locator(".controls")).toBeVisible(); await page.waitForTimeout(150); await check(lens); }
});

for (const width of [1920, 1280, 390]) for (const [name, query] of [["author", ""], ["reader", "?as=reader&chapter=1"], ["focus", "?focus=char_girl"]]) {
  test(`the wall fits and photographs: ${name} at ${width}`, async ({ page }) => {
    await ownBoard(page);
    await page.setViewportSize({ width, height: width === 390 ? 844 : width === 1280 ? 720 : 1080 });
    await page.goto(`/${query}`);
    await ready(page);
    expect(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight])).toEqual([0, 0]);
    const small = await page.evaluate(() => [...document.querySelectorAll("button:not(.link), .screen, .choice, input[type=number]")].filter((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
    expect(small).toEqual([]);
    // Text on the cards is 13 px or more on the screen, at the zoom it opens with.
    const tiny = await page.evaluate(() => { const z = Number(document.querySelector<HTMLElement>(".wall")!.style.getPropertyValue("--zoom")); return [...document.querySelectorAll<HTMLElement>(".wall :is(.title, .tarp-name, .strip, .line p)")].filter((e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) * z < 12.9).map((e) => `${e.textContent} ${(parseFloat(getComputedStyle(e).fontSize) * z).toFixed(1)}`); });
    expect(tiny).toEqual([]);
    await page.screenshot({ path: `tests/screenshots/wall-${name}-${width}.png` });
  });
}

test("three zoom levels", async ({ page }) => {
  await ownBoard(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/?depth=all");
  await ready(page);
  await zoomTo(page, "far");
  await expect(page.locator(".print").first()).toBeHidden();
  await page.screenshot({ path: "tests/screenshots/zoom-1-far.png" });
  await page.goto("/");
  await ready(page);
  await expect(page.locator(".wall")).toHaveAttribute("data-zoom", "middle");
  await page.screenshot({ path: "tests/screenshots/zoom-2-middle.png" });
  await zoomTo(page, "near");
  await expect(page.locator(".strip:visible").first()).toBeVisible();
  await page.mouse.move(5, 5);
  await page.screenshot({ path: "tests/screenshots/zoom-3-near.png" });
});

test.describe("speed", () => {
  for (const [name, codex, query] of [["my story", firstCodex(), "?depth=all"], ["120 people, 400 relations, 300 events: first view", bigCodex(), ""], ["the same, everything", bigCodex(), "?depth=all"]] as const) test(name, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.route("/api/codex", (r) => r.fulfill({ json: { codex, version: "test" } }));
    await ownBoard(page);
    await page.goto(`/${query}`);
    await expect(page.locator(".react-flow__node").first()).toBeVisible({ timeout: 50_000 });
    const hung = await page.evaluate(() => Math.round(performance.now()));
    await page.reload();
    await expect(page.locator(".react-flow__node").first()).toBeVisible();
    const open = await page.evaluate(() => Math.round(performance.now()));
    await page.waitForTimeout(800);
    const frames = async (act: () => Promise<void>) => {
      await page.evaluate(() => { const w = window as never as { times: number[]; on: boolean }; w.times = []; w.on = true; let last = performance.now(); const tick = (t: number) => { w.times.push(t - last); last = t; if (w.on) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      await act();
      const t = await page.evaluate(() => { const w = window as never as { times: number[]; on: boolean }; w.on = false; return w.times.slice(2); });
      return { fps: Math.round((1000 * t.length) / t.reduce((a, b) => a + b, 0)), worst: Math.round(Math.max(...t)) };
    };
    const pan = await frames(async () => { await page.mouse.move(1500, 160); await page.mouse.down(); for (let i = 0; i < 60; i++) await page.mouse.move(1500 - i * 12, 160 + i * 6); await page.mouse.up(); });
    const zoom = await frames(async () => { for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, i < 15 ? -60 : 60); await page.waitForTimeout(16); } });
    console.log(`SPEED ${name}: first hanging ${hung} ms, opening ${open} ms, pan ${pan.fps} fps (worst frame ${pan.worst} ms), zoom ${zoom.fps} fps (worst ${zoom.worst} ms), threads ${await page.locator(".react-flow__edge").count()}`);
    expect(open).toBeLessThan(name === "my story" ? 2000 : 6000);
  });
});
