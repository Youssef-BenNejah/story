import { expect, test, type Page } from "@playwright/test";
import { PICTURE } from "../../src/data/atlas.ts";
import type { Codex } from "../../src/data/schema.ts";
import gps from "../gps-sample.json" with { type: "json" };
import { fullCodex } from "../knowledge-sample.ts";

const HOUSES: Record<string, string> = { place_dock: "Quay", place_flat: "Window flat", place_neighbour_home: "Brown house", place_bar: "Corner bar", place_church: "Chapel", place_lift: "Cabin" };
/** Invented cards on the real points of the houses. */
const story = (): Codex => {
  const c = fullCodex(), like = c.places[0]!;
  for (const [id, name] of Object.entries(HOUSES)) c.places.push({ ...structuredClone(like), id, name, label: name, kind: "home", reveal: "public", status: "confirmed", residents: [], x: null, y: null, images: Object.values(PICTURE).filter((src) => src.includes(`${id}/`)).map((src, i) => ({ src, alt: `${name} view ${i + 1}`, kind: "scene" as const, reveal: "public" as const, label: null, note: null, chapters: [], onPages: null, people: [] })) });
  c.places.find((p) => p.id === "place_flat")!.residents = [{ characterId: "char_girl", role: "lives" }];
  return c;
};
const give = async (page: Page, codex = story(), file: unknown = gps) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/THREE\.Clock|GPU stall/.test(m.text())) problems.push(m.text()); }); page.on("pageerror", (e) => problems.push(e.message));
  await page.route("/api/codex", (r) => r.fulfill({ json: { codex, version: "test", waiting: 0 } }));
  await page.route("/api/gps", (r) => r.fulfill({ json: file }));
  await page.route(/\/api\/(images|small)\//, (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="teal"/></svg>' }));
  return problems;
};
const drawn = (page: Page) => expect(page.locator('.map-pin:not([data-show="no"])').first()).toBeVisible({ timeout: 20_000 });
const everything = (page: Page) => page.evaluate(() => [document.title, location.href, document.documentElement.textContent, ...[...document.querySelectorAll("*")].flatMap((e) => [...e.attributes].map((a) => a.value))].join("\n").toLowerCase());
const panel = (page: Page) => page.locator(".place-panel");
test.beforeEach(() => test.setTimeout(60_000));

test("a place opens from the map, from the list and from the search, with its picture and its point", async ({ page }) => {
  const problems = await give(page); await page.goto("/map"); await drawn(page);
  await page.locator("#pin-place_flat").click();
  await expect(panel(page)).toContainText("Window flat"); await expect(panel(page)).toContainText("44.4047424, 8.8985314"); await expect(panel(page)).toContainText("Step 165, on the right");
  await expect(panel(page).getByRole("img", { name: "Window flat view 1" })).toBeVisible(); await expect(panel(page).locator(".homes-here a")).toHaveCount(1);
  await panel(page).getByRole("button", { name: "See it large" }).click(); await expect(page.getByRole("dialog")).toBeVisible(); await page.keyboard.press("Escape");
  await panel(page).getByRole("button", { name: "Close" }).click(); await expect(panel(page)).toHaveCount(0); await expect(page).not.toHaveURL(/place=/);
  for (const [id, name] of Object.entries(HOUSES)) { await page.locator("[aria-labelledby=all-places] button", { hasText: name }).click(); await expect(panel(page).locator(".place-name")).toHaveText(name); await expect(page).toHaveURL(new RegExp(`place=${id}`)); }
  const find = page.getByRole("searchbox", { name: "Find on the map" });
  await find.fill("chap"); await find.press("Enter"); await expect(panel(page).locator(".place-name")).toHaveText("Chapel");
  await find.fill("nothing like this"); await expect(page.getByText("Nothing found")).toBeVisible();
  expect(problems).toEqual([]);
});

test("the address opens the same view again, and a wrong one is ignored", async ({ page }) => {
  const problems = await give(page); await page.goto("/map?view=0,60,90,0.4,1&light=night"); await drawn(page);
  await expect(page.getByRole("button", { name: "Night" })).toHaveAttribute("aria-pressed", "true"); await expect(page.locator(".step-number")).toHaveText("Step 120");
  await page.getByRole("button", { name: "City", exact: true }).click(); await expect(page).toHaveURL(/view=1180/, { timeout: 15_000 });
  await page.goto("/map?view=rubbish,1,2&place=place_nowhere"); await drawn(page); await expect(panel(page)).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("keyboard: the map moves, and the ruler walks the steps", async ({ page }) => {
  await give(page); await page.goto("/map"); await drawn(page);
  const number = page.locator(".step-number"), before = await number.textContent();
  await page.getByRole("region", { name: "Map of the places" }).focus(); await page.keyboard.press("ArrowUp"); await expect(number).not.toHaveText(before!);
  const ruler = page.getByRole("slider", { name: "Move along the steps" }); await ruler.focus(); await page.keyboard.press("End"); await expect(number).toHaveText("Step 212"); await expect(page.locator(".step-says")).toContainText("33.0 m above the sea");
  await page.keyboard.press("Home"); await expect(number).toHaveText("Step 0");
});

test("the mouse drags and zooms the map", async ({ page }) => {
  await give(page); await page.goto("/map"); await drawn(page); await expect(page).toHaveURL(/view=0.0/, { timeout: 15_000 }); const start = page.url();
  const box = (await page.locator(".map-world canvas").boundingBox())!, x = box.x + 120, y = box.y + box.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 90, y + 60, { steps: 6 }); await page.mouse.up();
  await expect.poll(() => page.url(), { timeout: 15_000 }).not.toBe(start); await expect(page).not.toHaveURL(/place=/); const one = page.url();
  await page.mouse.wheel(0, -400); await expect.poll(() => page.url(), { timeout: 15_000 }).not.toBe(one);
});

test("the mouse is free: it turns all the way round, tilts, and a drag may begin on a picture", async ({ page }) => {
  const problems = await give(page); await page.goto("/map"); await drawn(page);
  const view = () => (new URL(page.url()).searchParams.get("view") ?? "0,44,176,0.1,0.98").split(",").map(Number), box = (await page.locator(".map-world canvas").boundingBox())!, y = box.y + box.height / 2;
  let round = 0, old = view()[3]!;
  for (let i = 0; i < 4; i++) { const url = page.url(); await page.mouse.move(box.x + 150, y); await page.mouse.down({ button: "right" }); await page.mouse.move(box.x + 450, y, { steps: 8 }); await page.mouse.up({ button: "right" }); await expect.poll(() => page.url(), { timeout: 15_000 }).not.toBe(url); await page.waitForTimeout(600); const now = view()[3]!; round += Math.atan2(Math.sin(now - old), Math.cos(now - old)); old = now; }
  expect(Math.abs(round)).toBeGreaterThan(Math.PI * 2); const level = view();
  await page.mouse.move(box.x + 150, y); await page.mouse.down({ button: "middle" }); await page.mouse.move(box.x + 150, y - 150, { steps: 8 }); await page.mouse.up({ button: "middle" }); await expect.poll(() => view()[4], { timeout: 15_000 }).toBeGreaterThan(level[4]! + 0.2);
  await page.goto("/map"); await drawn(page); const pin = (await page.locator("#pin-place_flat .pin-photo").boundingBox())!, x = pin.x + pin.width / 2, top = pin.y + pin.height / 2;
  await page.mouse.move(x, top); await page.mouse.down(); await page.mouse.move(x - 120, top + 80, { steps: 10 }); await page.mouse.up(); await expect.poll(() => Math.abs(view()[0]!), { timeout: 15_000 }).toBeGreaterThan(8); await expect(panel(page)).toHaveCount(0);
  const far = view()[2]!; const again = (await page.locator("#pin-place_flat .pin-photo").boundingBox())!; await page.mouse.move(again.x + 20, again.y + 20); await page.mouse.wheel(0, -500); await expect.poll(() => view()[2], { timeout: 15_000 }).toBeLessThan(far);
  await page.locator("#pin-place_flat").click(); await expect(panel(page)).toContainText("Window flat"); expect(problems).toEqual([]);
});

test("measure, and what can be seen from a window", async ({ page }) => {
  const problems = await give(page); await page.goto("/map?map=flat");
  await page.getByRole("button", { name: "Measure" }).click(); await page.locator("#pin-place_dock").click(); await expect(page.locator(".map-says")).toContainText("Now click the second place.");
  await page.locator("#pin-place_bar").click(); await expect(page.locator(".map-says")).toContainText("210 steps"); await expect(page.locator(".map-says")).toContainText("31.5 metres higher"); await expect(panel(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Measure" }).click(); await page.locator("#pin-place_flat").click(); await page.getByRole("button", { name: "What can be seen from here?" }).click();
  await expect(page.locator(".sights li", { hasText: "Brown house" })).toHaveAttribute("data-free", "true"); await expect(page.locator(".sights li", { hasText: "Chapel" })).toHaveAttribute("data-free", "false");
  expect(problems).toEqual([]);
});

test("a camera flies to its point and opens its picture", async ({ page }) => {
  const problems = await give(page); await page.goto("/map?cameras=on"); await drawn(page);
  expect(await page.locator(".pin-eye").count()).toBeGreaterThan(5);
  await page.locator('.pin-eye[aria-label*="view"]:not(:has(span))').first().dispatchEvent("click");
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 15_000 }); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0); await expect(page.locator(".map-pins")).toBeVisible();
  expect(problems).toEqual([]);
});

test("the slider moves the horde", async ({ page }) => {
  await give(page); await page.goto("/map?at=2"); await drawn(page); await expect(page.locator(".pin-flag.horde")).toHaveCount(0);
  await page.goto("/map?at=3"); await expect(page.locator(".pin-flag.horde")).toHaveCount(1);
  const place = fullCodex().places.find((p) => p.x !== null)!; await page.goto(`/map?at=3&place=${place.id}`); await expect(panel(page)).toContainText("Xylophone horde");
});

test("without positions, and without 3D, the page still works", async ({ page }) => {
  await give(page, story(), null); await page.goto("/map"); await expect(page.getByRole("alert")).toContainText("gps.json"); await page.locator(".unplaced", { hasText: "Chapel" }).click(); await expect(panel(page)).toContainText("Chapel");
  const other = await page.context().newPage(); await other.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return /webgl/.test(kind) ? null : (get as any).call(this, kind, ...rest); } as any; });
  const problems = await give(other); await other.goto("/map"); await expect(other.locator(".flat")).toBeVisible(); await expect(other.getByRole("button", { name: "Flat map" })).toHaveCount(0);
  await other.locator("#pin-place_church").click(); await expect(panel(other)).toContainText("Chapel"); expect(problems).toEqual([]);
});

test("names never cover each other", async ({ page }) => {
  await give(page);
  for (const path of ["/map", "/map?view=1180,760,6300,0,0.86", "/map?map=flat"]) {
    await page.goto(path); await drawn(page); await page.waitForTimeout(1200);
    const over = await page.evaluate(() => { const all = [...document.querySelectorAll(".map-pin:not([data-show=no]) .pin-name")].filter((e) => getComputedStyle(e).visibility !== "hidden").map((e) => ({ t: e.textContent, b: e.getBoundingClientRect() })); return all.flatMap((a, i) => all.slice(i + 1).filter((c) => a.b.left < c.b.right - 1 && c.b.left < a.b.right - 1 && a.b.top < c.b.bottom - 1 && c.b.top < a.b.bottom - 1).map((c) => `${a.t} / ${c.t}`)); });
    expect(over, path).toEqual([]);
  }
});

for (const [w, h] of [[1920, 1080], [1280, 800], [768, 1024], [390, 844]] as const) test(`at ${w}: nothing too wide, and every button has a name`, async ({ page }) => {
  const problems = await give(page); await page.setViewportSize({ width: w, height: h });
  for (const path of ["/map?place=place_flat&cameras=on", "/map?map=flat&place=place_flat"]) {
    await page.goto(path); await expect(panel(page)).toBeVisible(); await drawn(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => [...document.querySelectorAll(".map-page button")].filter((b) => !(b.getAttribute("aria-label") ?? b.textContent)!.trim()).length)).toBe(0);
  }
  expect(problems).toEqual([]);
});

test("a reader learns no hidden place, camera, picture or person", async ({ page }) => {
  const codex = story(), flat = codex.places.find((p) => p.id === "place_flat")!, cabin = codex.places.find((p) => p.id === "place_lift")!; flat.reveal = 5; flat.name = flat.label = "Zyxflat"; flat.images.forEach((i) => { i.alt = `zyxview ${i.src}`; }); cabin.reveal = "author"; cabin.name = cabin.label = "Zyxcabin";
  await give(page, codex);
  for (const path of ["/map?cameras=on&", "/map?map=flat&", "/map?place=place_flat&"]) {
    await page.goto(`${path}as=reader&chapter=1`); await drawn(page);
    const seen = (await everything(page)).replace(/https?:\S*/g, ""); for (const word of ["zyx", "place_flat", "place_lift", "lift shaft", "lanterna", "neighbours' house", "not decided yet"]) expect(seen, `${path} ${word}`).not.toContain(word);
  }
  await expect(panel(page)).toHaveCount(0);
  const find = page.getByRole("searchbox", { name: "Find on the map" }); await find.fill("zyx"); await expect(page.getByText("Nothing found")).toBeVisible();
  await page.goto("/map?map=flat&place=place_neighbour_home&as=reader&chapter=1"); await page.getByRole("button", { name: "What can be seen from here?" }).click(); expect(await everything(page)).not.toContain("zyx");
});

test("speed: the map stays smooth while I drag it", async ({ browser }) => {
  test.skip(process.platform === "linux", "needs a graphics card");
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); await give(page); await page.goto("/map"); await drawn(page); await page.waitForTimeout(1500);
  const box = (await page.locator(".map-world canvas").boundingBox())!, x = box.x + 250, y = box.y + 250; await page.mouse.move(x, y); await page.mouse.down();
  const counting = page.evaluate(() => new Promise<{ fps: number; calls: number }>((ok) => { let n = 0; const t0 = performance.now(), f = (t: number) => { n++; if (t - t0 > 2000) ok({ fps: (n * 1000) / (t - t0), calls: n }); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  for (let i = 0; i < 110; i++) { await page.mouse.move(x + 120 * Math.sin(i / 14), y + 50 * Math.cos(i / 12)); await page.waitForTimeout(14); }
  await page.mouse.up(); const { fps } = await counting; console.log(`map: ${fps.toFixed(0)} frames a second`); expect(fps).toBeGreaterThan(20); await page.close();
});

const seenView = (page: Page) => page.evaluate(() => (new URLSearchParams(location.search).get("view") ?? "").split(",").map(Number));
test.describe("on a phone", () => {
test.use({ hasTouch: true, isMobile: true });
test("fingers move, zoom, turn and lean the map, also after a lost finger and from a picture", async ({ page }) => {
  await give(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/map?view=0,44,330,0.1,0.98");
  await expect(page.locator('.map-pin[data-show="full"]').first()).toBeVisible({ timeout: 20_000 });
  const d = await page.context().newCDPSession(page), box = (await page.locator(".map-view").boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
  type At = [number, number];
  const touch = (type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel", at: At[] = []) => d.send("Input.dispatchTouchEvent", { type, touchPoints: at.map(([px, py], id) => ({ x: px, y: py, id })) });
  /** Gives back the view before and after. The address follows when the map rests. */
  const slide = async (from: At[], to: At[]) => {
    const before = await seenView(page); await touch("touchStart", from);
    for (let i = 1; i <= 8; i++) { await touch("touchMove", from.map(([a, b], k) => [a + ((to[k]![0] - a) * i) / 8, b + ((to[k]![1] - b) * i) / 8])); await page.waitForTimeout(16); }
    await touch("touchEnd"); await expect.poll(() => seenView(page)).not.toEqual(before); await page.waitForTimeout(900); return [before, await seenView(page)] as const;
  };
  for (let i = 0; i < 4; i++) { const k = i % 2 ? 1 : -1, [a, b] = await slide([[x, y]], [[x + 70 * k, y + 50 * k]]); expect(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!)).toBeGreaterThan(5); }
  let [a, b] = await slide([[x - 40, y], [x + 40, y]], [[x - 120, y], [x + 120, y]]); expect(b[2]!).toBeLessThan(a[2]! * 0.6);
  [a, b] = await slide([[x - 120, y], [x + 120, y]], [[x - 40, y], [x + 40, y]]); expect(b[2]!).toBeGreaterThan(a[2]! * 1.6);
  [a, b] = await slide([[x - 80, y], [x + 80, y]], [[x - 40, y - 70], [x + 40, y + 70]]); expect(Math.abs(b[3]! - a[3]!)).toBeGreaterThan(0.4);
  [a, b] = await slide([[x - 80, y], [x + 80, y]], [[x - 80, y + 90], [x + 80, y + 90]]); expect(Math.abs(b[4]! - a[4]!)).toBeGreaterThan(0.1);
  await touch("touchStart", [[x, y]]); await touch("touchCancel");
  await slide([[x, y]], [[x - 80, y + 20]]);
  // A drag that begins on a picture moves the map. It does not open the place.
  await page.goto("/map?view=0,44,330,0.1,0.98");
  const pin = page.locator("#pin-place_dock"); await expect(pin).toBeVisible({ timeout: 20_000 }); await page.waitForTimeout(800);
  const p = (await pin.boundingBox())!, at: At = [p.x + p.width / 2, p.y + p.height / 2];
  await slide([at], [[at[0] - 60, at[1] - 90]]); await expect(page).not.toHaveURL(/place=/);
});
});
