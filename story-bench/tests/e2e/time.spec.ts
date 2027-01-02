import { expect, test, type Page } from "@playwright/test";
import { bigCodex } from "../big-codex.ts";
import { firstCodex, secretTexts } from "../helpers.ts";
import type { Codex } from "../../src/data/schema.ts";

const give = (page: Page, codex: Codex) => page.route("/api/codex", (r) => r.fulfill({ json: { codex, version: "test", waiting: 0 } }));
const ownBoard = async (page: Page) => { let board = "{}"; await page.route("/api/board", (r) => { if (r.request().method() === "PUT") { board = r.request().postData()!; return r.fulfill({ json: { saved: true } }); } return r.fulfill({ body: board, contentType: "application/json" }); }); };
const everything = (page: Page) => page.evaluate(() => [document.title, location.href, document.documentElement.textContent, ...[...document.querySelectorAll("*")].flatMap((e) => [...e.attributes].map((a) => a.value))].join("\n").toLowerCase());
const HIDDEN = ["char_love", "char_spouse_infected", "char_spouse_hiding", "group_love", "group_infectors", "event_boat", "event_silence", "event_call", "arc_2", "rel_003"];
const fact = (text: string, reveal: "public" | "author" | "unset" | number) => ({ text, status: "confirmed" as const, reveal });
/** Test values for every new kind of secret. They exist only here. */
function loaded(): Codex {
  const c = firstCodex(), at = (id: string) => c.events.find((e) => e.id === id)!;
  Object.assign(at("event_dog"), { readerBelieves: fact("Zyx belief", "public"), truth: fact("Zyx truth", "author"), peopleBelieve: fact("Zyx people", "unset"), dateText: fact("Zyx day", 60), clueIds: ["hint_zyx"], structure: { classic: "climax", tryFail: "worst" } });
  Object.assign(c.chapters[0]!, { tension: 7, pages: 77, rhythm: { introduce: fact("Zyx rhythm", "author"), develop: null, turn: null, resolve: null } });
  c.chapters.push({ ...structuredClone(c.chapters[0]!), id: "chapter_250", label: "Chapter 250", name: "Zyx chapter", number: 250 });
  c.events.push({ ...structuredClone(at("event_dog")), id: "event_zyx", label: "Zyx later", chapters: [250] });
  return c;
}

test("timeline: both tracks, filters, and an event page and back", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto("/time");
  await expect(page.locator(".tracks .etag")).toHaveCount(7);
  await expect(page.locator(".told")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Not placed yet" })).toBeVisible();
  await page.getByLabel("Person").selectOption({ label: "The Old Dog" });
  await expect(page.locator(".etag")).toHaveCount(1);
  await page.locator(".etag").click();
  await expect(page).toHaveURL(/events\/event_dog$/);
  await expect(page.getByRole("img", { name: /Seen from above/ })).toBeVisible();
  await expect(page.locator(".present li")).toHaveCount(3);
  await page.goBack();
  await expect(page).toHaveURL(/person=char_dog/);
  expect(problems).toEqual([]);
});

test("walk through causes and results", async ({ page }) => {
  await page.goto("/events/event_call");
  await page.locator(".chain a", { hasText: "The boat never comes back" }).click();
  await expect(page.locator(".who")).toHaveText("The boat never comes back");
  await page.locator(".chain a", { hasText: "He stays silent" }).click();
  await expect(page.locator(".who")).toHaveText("He stays silent");
  await expect(page.getByRole("heading", { name: "Twists and clues" })).toBeVisible();
});

test("the slider moves the author through the story, and stays on every screen", async ({ page }) => {
  const codex = firstCodex();
  codex.events.find((e) => e.id === "event_dog")!.chapters = [3];
  await give(page, codex); await ownBoard(page);
  await page.goto("/?depth=all");
  const dog = page.locator('.react-flow__node[data-id="event_dog"]');
  await expect(dog).toBeVisible();
  await page.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/at=1/);
  await expect(dog).toHaveCount(0);
  await expect(page.locator(".drawer summary")).toHaveText("11 events are not placed in a chapter yet");
  await page.locator(".drawer summary").click();
  await expect(page.locator(".drawer .etag")).toHaveCount(11);
  await page.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight");
  await expect(dog).toBeVisible();
  await page.getByRole("link", { name: "People", exact: true }).click();
  await expect(page).toHaveURL(/people\?at=3/);
  await page.getByText("Reader", { exact: true }).click();
  await expect(page).toHaveURL(/as=reader&chapter=3/);
  await page.getByRole("slider").fill("40");
  await expect(page).toHaveURL(/chapter=40/);
});

test("compare: belief on the left, truth on the right, and both halves move together", async ({ page }) => {
  await give(page, loaded()); await ownBoard(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/?depth=all");
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await page.getByText("Compare with the reader").click();
  await expect(page).toHaveURL(/compare=on/);
  const left = page.getByRole("region", { name: "What the reader believes" }), right = page.getByRole("region", { name: "The truth" });
  await expect(right.locator('[data-id="char_love"]')).toBeVisible();
  await expect(left.locator('[data-id="char_hero"]')).toBeVisible();
  await expect(left.locator('[data-id="char_love"]')).toHaveCount(0);
  await expect(right.locator('[data-id="char_love"] .hung')).toHaveAttribute("data-unseen", "true");
  await expect(right.locator('[data-id="char_hero"] .hung')).toHaveAttribute("data-unseen", "false");
  await expect(left.locator('[data-id="event_dog"]')).toContainText("Zyx belief");
  const view = (half: typeof left) => half.locator(".react-flow__viewport").evaluate((e) => (e as HTMLElement).style.transform);
  for (const half of [left, right]) {
    const before = await view(right), box = (await half.locator(".wall").boundingBox())!;
    await page.mouse.move(box.x + 30, box.y + box.height - 60);
    await page.mouse.down(); await page.mouse.move(box.x + 130, box.y + box.height - 160, { steps: 5 }); await page.mouse.up();
    await expect.poll(() => view(right)).not.toBe(before);
    await expect.poll(async () => (await view(left)) === (await view(right))).toBe(true);
  }
  await page.locator(".drawer summary").click();
  await expect(page.locator(".drawer")).toContainText("The truth: Zyx truth");
});

test("chapters: layers, tension and balance", async ({ page }) => {
  await give(page, loaded());
  await page.goto("/arcs");
  await expect(page.locator(".section")).toHaveCount(7);
  await expect(page.getByRole("img", { name: /chapter 1, 7 of 10/ })).toBeVisible();
  await expect(page.locator(".layer")).toHaveCount(0);
  await page.getByText("Rhythm of a chapter").click();
  await expect(page.locator("#chapter-1")).toContainText("Zyx rhythm");
  await page.getByText("Shape of the arc").click();
  await expect(page.locator('.steps li[data-on="true"]').first()).toContainText("Climax");
  await expect(page).toHaveURL(/show=rhythm/);
  await expect(page.getByRole("heading", { name: "Balance" })).toBeVisible();
});

for (const chapter of [1, 100]) test(`leak test on the time screens: reader at chapter ${chapter}`, async ({ page }) => {
  test.setTimeout(45_000);
  const codex = loaded(), q = `as=reader&chapter=${chapter}`;
  // "Zyx belief" is public by mistake: it must stay hidden all the same.
  // "Zyx day" is revealed in chapter 60, so only the early reader must not see it.
  const secrets = [...secretTexts(codex, chapter), "Zyx belief", "Zyx truth", "Zyx people", "Zyx rhythm", "Zyx chapter", "Zyx later", "hint_zyx", "event_zyx", "Told later", ...(chapter < 60 ? ["Zyx day"] : [])];
  await give(page, codex); await ownBoard(page);
  const check = async (where: string) => {
    const seen = await everything(page);
    expect(secrets.filter((s) => seen.includes(s.toLowerCase())), where).toEqual([]);
    expect(HIDDEN.filter((id) => seen.includes(id)), where).toEqual([]);
    const read = (await page.locator("body").innerText()).toLowerCase();
    for (const word of ["author only", "hidden", "not decided", "not placed", "yet", "wrongly", "truth", "climax", "tension", "balance", "twists", "77", "250", "edit", "decide this", "for now: "]) expect(read, `${where}: ${word}`).not.toContain(word === "yet" ? "yet." : word);
    await expect(page.locator("main .soft"), where).toHaveCount(0);
  };
  await page.goto(`/time?${q}&person=char_love&arc=arc_2&step=climax`);
  await expect(page.locator(".etag").first()).toBeVisible();
  await expect(page).not.toHaveURL(/person=|arc=|step=/);
  await check("time");
  await page.goto(`/arcs?${q}&show=classic,rhythm`);
  await expect(page.locator(".chapter")).toHaveCount(1);
  await expect(page).not.toHaveURL(/show=/);
  await check("chapters");
  await page.goto(`/?${q}&compare=on&depth=all`);
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await expect(page.locator(".half, .drawer")).toHaveCount(0);
  await check("wall");
  for (const e of codex.events) {
    await page.goto(`/events/${e.id}?${q}`);
    const known = ["event_dog", "event_birds", "event_signs"].includes(e.id);
    if (known) await expect(page.locator(".who")).toBeVisible(); else await expect(page).toHaveURL(/\/time\?as=reader/);
    await check(e.id);
  }
});

test("each arc holds its own chapters, and an old address still finds one", async ({ page }) => {
  const c = loaded(); c.chapters.push({ ...structuredClone(c.chapters[0]!), id: "chapter_020", label: "Chapter 20", name: "Second arc", number: 20, arcId: "arc_2" });
  await give(page, c); await page.goto("/chapters#chapter-1");
  await expect(page).toHaveURL(/\/arcs#chapter-1$/);
  const first = page.locator("#arc_1"), second = page.locator("#arc_2"), third = page.locator("#arc_3");
  await expect(first.locator(".chapter")).toHaveCount(2); await expect(second.locator(".chapter")).toHaveCount(1); await expect(second.locator(".chapter")).toContainText("Second arc");
  await expect(third.getByRole("button")).toHaveAttribute("aria-expanded", "false"); await expect(third).toContainText("No chapter yet");
  await third.getByRole("button").click(); await expect(third).toContainText("No chapter is planned yet.");
  await first.getByRole("button", { name: /2 chapters/ }).click(); await expect(first.locator(".chapter")).toHaveCount(0);
});

test("an edit on an event page and a chapter opens a form", async ({ page }) => {
  await page.goto("/events/event_birds");
  await page.getByRole("button", { name: "Decide this: What the reader wrongly believes" }).click();
  await expect(page.getByRole("textbox", { name: "What the reader wrongly believes" })).toBeFocused();
  await page.goto("/arcs");
  await page.getByRole("button", { name: "Decide this: Chapter 1, goal" }).click();
  await expect(page.getByRole("textbox", { name: "Chapter 1, goal" })).toBeFocused();
});

test("changing the chapter is fast, also in a very large story", async ({ page }) => {
  await give(page, bigCodex()); await ownBoard(page);
  for (const [path, ready] of [["/time", ".etag"], ["/people", ".cast .photo"], ["/", ".react-flow__node"]] as const) {
    await page.goto(`${path}?as=reader&chapter=30`);
    await expect(page.locator(ready).first()).toBeVisible({ timeout: 15_000 });
    const ms = await page.evaluate(async () => {
      const el = document.querySelector<HTMLInputElement>("input[type=range]")!, times: number[] = [];
      for (const n of [31, 60, 90]) {
        const start = performance.now();
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, String(n));
        el.dispatchEvent(new Event("input", { bubbles: true }));
        while (!location.search.includes(`chapter=${n}`)) await new Promise((r) => setTimeout(r, 1));
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        times.push(Math.round(performance.now() - start));
      }
      return times;
    });
    console.log(`SLIDER ${path}: ${ms.join(", ")} ms`);
  }
});

for (const width of [1920, 1280, 390]) for (const [name, path] of [["timeline", "time"], ["timeline-reader", "time?as=reader&chapter=1"], ["event", "events/event_dog"], ["event-reader", "events/event_dog?as=reader&chapter=1"], ["chapters", "arcs"], ["wall-compare", "?compare=on&at=1"]] as const) {
  test(`time screens fit and photograph: ${name} at ${width}`, async ({ page }) => {
    await ownBoard(page);
    await page.setViewportSize({ width, height: width === 390 ? 844 : width === 1280 ? 720 : 1080 });
    await page.goto(`/${path}`);
    await expect(page.locator(name === "wall-compare" ? ".react-flow__node" : "main").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => [...document.querySelectorAll("button, select, summary, .screen, .choice, .etag, .stop a, input[type=range]")].filter((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().height < 43.5 && !e.closest(".react-flow")).map((e) => e.textContent))).toEqual([]);
    if (name !== "wall-compare") expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main *:not(svg *)")].filter((e) => e.offsetParent && !e.closest(".sr-only") && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.textContent))).toEqual([]);
    await page.screenshot({ path: `tests/screenshots/time-${name}-${width}.png`, fullPage: name !== "wall-compare" });
  });
}
