import { expect, test, type Page } from "@playwright/test";
import { firstCodex, secretTexts } from "../helpers.ts";
import type { Codex } from "../../src/data/schema.ts";
import { demoLamp } from "../../src/objects/lamp.ts";

const give = (page: Page, codex: Codex) => page.route("/api/codex", (r) => r.fulfill({ json: { codex, version: "test", waiting: 0 } }));
const everything = (page: Page) => page.evaluate(() => [document.title, location.href, document.documentElement.textContent, ...[...document.querySelectorAll("*")].flatMap((e) => [...e.attributes].map((a) => a.value))].join("\n").toLowerCase());
const fact = (text: string, reveal: "public" | "author" | "unset" | number) => ({ text, status: "confirmed" as const, reveal });
const withDemo = () => { const c = firstCodex(); c.weapons.push(demoLamp); return c; };
const drawn = (page: Page) => expect(page.locator(".stage[data-frames]")).toBeVisible({ timeout: 15_000 });
/** React Three Fiber itself makes three.js print one warning about its clock. */
const listen = (page: Page) => { const out: string[] = []; page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/THREE\.Clock/.test(m.text())) out.push(m.text()); }); page.on("pageerror", (e) => out.push(e.message)); return out; };

test("tool wall: my weapon has an empty outline, and the demo waits behind its switch", async ({ page }) => {
  const problems = listen(page);
  await give(page, withDemo());
  await page.goto("/weapons");
  await expect(page.locator(".tool-wall > li")).toHaveCount(1);
  await page.getByText("Demo", { exact: true }).click();
  await expect(page.locator(".tool-wall > li")).toHaveCount(2);
  await page.getByRole("link", { name: "The Hero's Signature Weapon" }).click();
  await expect(page.getByText("This weapon has no design yet.")).toBeVisible();
  await expect(page.locator(".five li")).toHaveCount(5);
  await expect(page.locator(".five li[data-done=true]")).toHaveCount(1);
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("weapon page: apart, look inside, choose a part by keyboard, and the drawing", async ({ page }) => {
  const problems = listen(page);
  await give(page, withDemo());
  await page.goto("/weapons/weapon_demo_lamp");
  await drawn(page);
  const before = await page.locator(".stage canvas").screenshot();
  await page.getByLabel("Take it apart").focus();
  await page.keyboard.press("End");
  await expect(page.getByRole("img", { name: /taken apart/ })).toBeVisible();
  expect((await page.locator(".stage canvas").screenshot()).equals(before)).toBe(false);
  await page.locator(".parts button", { hasText: "Battery" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".chosen")).toContainText("The radio has no power");
  await expect(page.locator("[data-pin=battery]")).toHaveAttribute("data-on", "true");
  for (const name of ["X-ray", "Section", "Next to a hand", "Next to a notebook"]) await page.getByText(name, { exact: true }).click();
  await page.getByText("Workshop drawing", { exact: true }).click();
  await expect(page.getByRole("img", { name: /Workshop drawing/ })).toBeVisible();
  expect(problems).toEqual([]);
});

test("creature page: before and after, weak point, and it moves only while I ask", async ({ page }) => {
  const problems = listen(page);
  await page.goto("/creatures/creature_rock");
  await drawn(page);
  const frames = async () => Number(await page.locator(".stage").getAttribute("data-frames"));
  await page.waitForTimeout(500);
  const still = await frames(); await page.waitForTimeout(500);
  expect(await frames()).toBe(still);
  await page.getByRole("button", { name: "Show how it walks" }).click();
  await expect.poll(frames).toBeGreaterThan(still + 10);
  await page.getByRole("button", { name: "Stop" }).click();
  await page.waitForTimeout(200);
  const stopped = await frames(); await page.waitForTimeout(500);
  expect(await frames()).toBe(stopped);
  await page.getByRole("button", { name: "Light the weak point" }).click();
  await expect(page.locator(".chosen")).toContainText("The joints. Stiff joints");
  await page.goto("/creatures/creature_animals");
  await expect(page.getByText("Animals have a table, not a figure.")).toBeVisible();
  expect(problems).toEqual([]);
});

test("every other type: its slider, its movement, and only a weak point that the story gives", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = listen(page);
  for (const [id, move, place] of [["chemical", "walks", "Everything that is soaked."], ["fast", "runs", "The whole body."], ["crowd", "moves", null], ["whale", "moves", null]] as const) {
    await page.goto(`/creatures/creature_${id}`);
    await drawn(page);
    const after = await page.locator(".stage canvas").screenshot();
    await page.locator(".apart input").focus(); await page.keyboard.press("Home"); await page.waitForTimeout(200);
    expect((await page.locator(".stage canvas").screenshot()).equals(after), id).toBe(false);
    await page.keyboard.press("End");
    const frames = async () => Number(await page.locator(".stage").getAttribute("data-frames")), still = await frames();
    await page.getByRole("button", { name: `Show how it ${move}` }).click();
    await expect.poll(frames).toBeGreaterThan(still + 8);
    await page.getByRole("button", { name: "Stop", exact: true }).click();
    const light = page.getByRole("button", { name: "Light the weak point" });
    await expect(light).toHaveCount(place ? 1 : 0);
    if (place) { await light.click(); await expect(page.locator(".chosen")).toContainText(place); }
  }
  await page.goto("/creatures");
  await drawn(page);
  await expect(page.locator("[data-pin]")).toHaveCount(5);
  await page.getByRole("button", { name: "Zoom out to the colossal types" }).click();
  await expect(page.locator("[data-pin]")).toHaveText(["Of human size", "Colossal: the Crowd", "Colossal: the Whale"]);
  expect(problems).toEqual([]);
});

test("names in the size line never cover each other on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/creatures");
  await drawn(page); await page.waitForTimeout(400);
  for (const far of [false, true]) {
    if (far) { await page.getByRole("button", { name: /Zoom out/ }).click(); await page.waitForTimeout(400); }
    const covered = await page.evaluate(() => { const r = [...document.querySelectorAll("[data-pin]")].map((e) => e.getBoundingClientRect()); return r.flatMap((a, i) => r.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1)).length; });
    expect(covered).toBe(0);
  }
});

test("without 3D, the drawing and the words stay", async ({ page }) => {
  await page.addInitScript(() => { const old = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith("webgl") ? null : (old as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as never; });
  await give(page, withDemo());
  await page.goto("/weapons/weapon_demo_lamp");
  await expect(page.getByText("This browser cannot show 3D here")).toBeVisible();
  await expect(page.getByRole("img", { name: /Workshop drawing/ })).toBeVisible();
  await page.goto("/creatures");
  await expect(page.locator(".figure-drawing")).toHaveCount(5);
  await page.getByRole("button", { name: /Zoom out/ }).click();
  await expect(page.locator(".figure-drawing")).toHaveCount(7);
});

test("when the 3D code cannot be loaded, the page stays", async ({ page }) => {
  await give(page, withDemo());
  await page.route(/src\/three\//, (r) => r.abort());
  for (const [path, title] of [["/weapons/weapon_demo_lamp", "Demo: a hand lamp"], ["/creatures/creature_rock", "Rock"]] as const) {
    await page.goto(path);
    await expect(page.getByText("The 3D view could not be loaded")).toBeVisible();
    await expect(page.locator(".who")).toHaveText(title);
  }
});

test("3D is loaded only where it is needed", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (r) => files.push(r.url()));
  await page.goto("/weapons");
  await expect(page.locator(".tool-wall > li")).toHaveCount(1);
  expect(files.filter((f) => /three|fiber|drei/.test(f))).toEqual([]);
});

for (const chapter of [1, 100]) test(`leak test on weapons and creatures: reader at chapter ${chapter}`, async ({ page }) => {
  test.setTimeout(60_000);
  const codex = withDemo(), w = codex.weapons[0]!;
  Object.assign(w, { model: "demo-lamp", lostInEventId: "event_boat", weakness: fact("Zyx weakness", "author"), parts: demoLamp.parts.map((p, i) => ({ ...p, name: `Zyx ${p.name}`, from: fact(i ? "Zyx from" : "Zyx open", i ? "author" : "public") })), matchups: [{ creatureId: "creature_classic", effect: "dangerous", why: fact("Zyx why", "author") }, { creatureId: "creature_rock", effect: "strong", why: fact("Zyx rock", "public") }] });
  await give(page, codex);
  const secrets = [...secretTexts(codex, chapter), "zyx", "hand lamp", "not decided yet", "hidden, chapter", "author only", "no figure yet", "only a drawing", "colossal", "whale", "crowd", "the figure appears", "becomes a type", "step by step", "finds a home", "body-becomes", "horde-finds"].map((s) => s.toLowerCase());
  const q = `as=reader&chapter=${chapter}`, ids = codex.creatures.filter((c) => c.reveal !== "public").map((c) => c.id);
  for (const path of ["/weapons", "/weapons?demo=on&against=creature_rock", "/weapons/weapon_signature", "/creatures", "/creatures/creature_classic", ...ids.map((id) => `/creatures/${id}`), "/weapons/weapon_demo_lamp"]) {
    await page.goto(`${path}${path.includes("?") ? "&" : "?"}${q}`);
    await expect(page.locator("main h2").first()).toBeAttached();
    if (path.startsWith("/creatures/") && ids.some((id) => path.endsWith(id))) await expect(page).toHaveURL(/\/creatures\?as=reader/);
    if (path.endsWith("demo_lamp")) await expect(page).toHaveURL(/\/weapons\?as=reader/);
    if (path.includes("demo=on")) await expect(page).not.toHaveURL(/creature_rock|demo/);
    const seen = await everything(page);
    expect(secrets.filter((s) => seen.includes(s)), path).toEqual([]);
    expect(ids.filter((id) => seen.includes(id)), path).toEqual([]);
  }
});

for (const [width, height] of [[1920, 1080], [1280, 800], [390, 844]] as const) test(`objects fit at ${width} px`, async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width, height });
  await give(page, withDemo());
  for (const [name, path] of [["tools", "/weapons?demo=on"], ["signature", "/weapons/weapon_signature"], ["lamp", "/weapons/weapon_demo_lamp"], ["creatures", "/creatures"], ["classic", "/creatures/creature_classic"], ["rock", "/creatures/creature_rock"], ["chemical", "/creatures/creature_chemical"], ["fast", "/creatures/creature_fast"], ["crowd", "/creatures/creature_crowd"], ["whale", "/creatures/creature_whale"]] as const) {
    await page.goto(path);
    await expect(page.locator("main h2").first()).toBeAttached();
    if (!["tools", "signature"].includes(name)) await drawn(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
    const bad = await page.evaluate(() => {
      const shown = (e: Element) => (e as HTMLElement).offsetParent !== null;
      const small = [...document.querySelectorAll("main button, main select, main input[type=range], main .choice")].filter(shown).map((e) => [e.textContent || e.getAttribute("aria-label"), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => (h as number) < 44);
      const tiny = [...document.querySelectorAll("main *")].filter((e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.textContent);
      return { small, tiny };
    });
    expect(bad, name).toEqual({ small: [], tiny: [] });
    await page.screenshot({ path: `tests/screenshots/objects-${name}-${width}.png`, fullPage: true });
  }
});

test("lesson: a type opens its own step, every step explains itself, and nothing goes to the internet", async ({ page }) => {
  const problems = listen(page), away: string[] = [];
  page.on("request", (r) => { if (/^http/.test(r.url()) && new URL(r.url()).hostname !== "127.0.0.1") away.push(r.url()); });
  await give(page, firstCodex());
  await page.goto("/creatures/creature_rock");
  await page.getByRole("link", { name: "See it step by step" }).click();
  await expect(page).toHaveURL(/\/creatures\?lesson=body-becomes-type.4/);
  const frame = page.frameLocator("iframe").first(), title = frame.locator(".guide__title");
  await expect(title).toHaveText("Rock: hard, but stiff"); await expect(page.locator("iframe").first()).toBeInViewport();
  await frame.getByRole("button", { name: "Next" }).filter({ visible: true }).click();
  await expect(title).toHaveText("Chemical: soaked at the port");
  await title.press("ArrowRight"); await expect(title).toHaveText("Fast: weeks of running");
  await title.press("ArrowRight"); await expect(title).toHaveText("The body becomes what it goes through");
  await expect(frame.locator(".look")).toHaveCount(4);
  expect(await frame.locator("body").innerText()).not.toMatch(/bone|colossal|whale|crowd/i);
  expect(problems).toEqual([]); expect(away).toEqual([]);
});

test("lesson about the missing part: a reader sees it, without my notes", async ({ page }) => {
  const problems = listen(page);
  await give(page, firstCodex());
  await page.goto("/weapons?as=reader&chapter=1");
  await expect(page.locator("iframe")).toHaveCount(1);
  await page.locator("iframe").scrollIntoViewIfNeeded();
  const frame = page.frameLocator("iframe"), title = frame.locator(".guide__title");
  for (const words of ["One battery", "A problem", "The group decides", "The part moves", "It buys time", "The day it fails"]) { await expect(title).toHaveText(words); if (words !== "The day it fails") await frame.getByRole("button", { name: "Next" }).filter({ visible: true }).click(); }
  await expect(page.getByText("only a drawing")).toHaveCount(0);
  await page.goto("/weapons?as=author"); await expect(page.getByText(/The weapon is a closed box/)).toBeVisible();
  expect(problems).toEqual([]);
});

test("speed: 3D pages", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await give(page, withDemo());
  for (const path of ["/weapons/weapon_demo_lamp", "/creatures/creature_rock", "/creatures/creature_chemical", "/creatures/creature_crowd", "/creatures/creature_whale", "/creatures", "/creatures?far"]) {
    await page.goto(path);
    await drawn(page);
    if (path.endsWith("far")) await page.getByRole("button", { name: /Zoom out/ }).click();
    await page.waitForTimeout(800);
    if (path.includes("creature_")) await page.getByRole("button", { name: /Show how it/ }).click();
    const box = (await page.locator(".stage").boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height * 0.8;
    await page.evaluate(() => { const w = window as never as { t0: number; f0: number }; w.t0 = performance.now(); w.f0 = Number(document.querySelector<HTMLElement>(".stage")!.dataset.frames); });
    await page.mouse.move(x, y); await page.mouse.down();
    const end = Date.now() + 2000;
    for (let i = 0; Date.now() < end; i++) await page.mouse.move(x + Math.sin(i / 25) * 250, y);
    const r = await page.evaluate(() => { const w = window as never as { t0: number; f0: number }, d = document.querySelector<HTMLElement>(".stage")!.dataset; return { fps: Math.round((1000 * (Number(d.frames) - w.f0)) / (performance.now() - w.t0)), calls: Number(d.calls) }; });
    await page.mouse.up();
    console.log(`SPEED 3D ${path}: ${r.fps} fps while turning, ${r.calls} draw calls`);
    expect(r.calls).toBeLessThan(150);
    expect(r.fps).toBeGreaterThanOrEqual(50);
  }
});
