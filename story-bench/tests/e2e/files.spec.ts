import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TEST_STORY } from "../../playwright.config.ts";

test("a changed file appears by itself, and a broken file destroys nothing", async ({ page }) => {
  const file = join(TEST_STORY, "codex", "codex.json");
  const good = readFileSync(file, "utf8");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "The Old Dog", exact: true })).toBeVisible();
  try {
    writeFileSync(file, good.replace('"The Old Dog"', '"The Renamed Dog"'));
    await expect(page.getByRole("heading", { name: "The Renamed Dog", exact: true })).toBeVisible({ timeout: 1000 });

    const broken = good.replace('"tier": "lead"', '"tier": "queen"');
    writeFileSync(file, broken);
    await expect(page.getByRole("alert")).toContainText("char_hero > tier");
    await expect(page.getByRole("heading", { name: "The Renamed Dog", exact: true })).toBeVisible();
    expect(readFileSync(file, "utf8")).toBe(broken);

    await page.getByText("Reader", { exact: true }).click();
    await expect(page.getByRole("alert")).not.toContainText("char_hero");
    await page.reload();
    await expect(page.getByRole("alert")).toContainText("could not be opened");
    await page.screenshot({ path: "tests/screenshots/broken-file.png" });
  } finally { writeFileSync(file, good); }
  await expect(page.getByRole("heading", { name: "The Old Dog", exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("my positions stay after a reload, after a new version of the story, and in the file", async ({ page }) => {
  const file = join(TEST_STORY, "codex", "board.json"), story = join(TEST_STORY, "codex", "codex.json"), good = readFileSync(story, "utf8");
  const dog = page.locator('.react-flow__node[data-id="char_dog"]');
  const saved = () => JSON.parse(readFileSync(file, "utf8")).positions as Record<string, [number, number]>;
  await page.goto("/");
  await expect(dog).toBeVisible();
  await expect.poll(() => { try { return Object.keys(saved()).length; } catch { return 0; } }).toBeGreaterThan(20);
  const before = saved();
  await dog.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+ArrowRight");
  const mine = { ...before, char_dog: [before.char_dog![0] + 60, before.char_dog![1]] };
  await expect.poll(saved).toEqual(mine);
  const place = () => dog.evaluate((e) => (e as HTMLElement).style.transform);
  const here = await place();
  expect(here).toContain(`${mine.char_dog[0]}px`);
  try {
    writeFileSync(story, good.replace('"The Old Dog"', '"The Renamed Dog"'));
    await expect(page.getByRole("heading", { name: "The Renamed Dog", exact: true })).toBeVisible();
    expect(await place()).toBe(here);
  } finally { writeFileSync(story, good); }
  await page.reload();
  await expect(dog).toBeVisible();
  expect(await place()).toBe(here);
  expect(saved()).toEqual(mine);
});

test("I decide a fact, change it, take it back, and nothing else in the file moves", async ({ page }) => {
  const story = join(TEST_STORY, "codex", "codex.json"), good = readFileSync(story, "utf8");
  const hero = () => JSON.parse(readFileSync(story, "utf8")).characters[0];
  try {
    await page.goto("/people/char_hero");
    await page.getByRole("button", { name: "Decide this: Fear" }).click();
    await page.getByRole("textbox", { name: "Fear" }).fill("Test fear");
    await page.getByLabel("How sure").selectOption("for-now");
    await page.getByLabel("Who may know it").selectOption("chapter");
    await page.getByLabel("Chapter", { exact: true }).fill("7");
    await page.keyboard.press("Control+Enter");
    await expect(page.locator(".saved")).toContainText("Saved.");
    expect(hero().fear).toEqual({ text: "Test fear", status: "for-now", reveal: 7 });
    await expect(page.getByText("Reader learns it in chapter 7")).toBeVisible();
    await expect(page.getByText("1 edit not in the wiki yet")).toBeVisible();

    await page.getByRole("button", { name: "Add: Habits" }).click();
    await page.getByRole("textbox", { name: "Habits" }).fill("Test habit");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect.poll(() => hero().habits.length).toBe(2);
    await expect(page.getByText("2 edits not in the wiki yet")).toBeVisible();

    await page.keyboard.press("Control+z");
    await expect.poll(() => hero().habits.length).toBe(1);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect.poll(() => hero().fear).toBeNull();
    await expect(page.getByText("not in the wiki yet")).toHaveCount(0);
    expect(JSON.parse(readFileSync(story, "utf8"))).toEqual(JSON.parse(good));
  } finally { writeFileSync(story, good); }
});

test("undo pressed while a save is still on its way takes back that save, not the one before", async ({ page }) => {
  const story = join(TEST_STORY, "codex", "codex.json"), good = readFileSync(story, "utf8");
  const hero = () => JSON.parse(readFileSync(story, "utf8")).characters[0];
  try {
    await page.goto("/people/char_hero");
    await page.getByRole("button", { name: "Decide this: Fear" }).click();
    await page.getByRole("textbox", { name: "Fear" }).fill("First edit");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator(".saved")).toContainText("Saved.");
    // The file is written, but the app hears it a second later.
    await page.route("/api/codex/*", async (r) => { const answer = await r.fetch(); await new Promise((ok) => setTimeout(ok, 1000)); await r.fulfill({ response: answer }); }, { times: 1 });
    await page.getByRole("button", { name: "Add: Habits" }).click();
    await page.getByRole("textbox", { name: "Habits" }).fill("Second edit");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect.poll(() => hero().habits.length).toBe(2);
    await page.keyboard.press("Control+z");
    await expect(page.locator(".saved")).toContainText("The last edit is undone.");
    expect(hero().habits.length).toBe(1);
    expect(hero().fear.text).toBe("First edit");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect.poll(() => hero().fear).toBeNull();
  } finally { writeFileSync(story, good); }
});

test("when the writer changes the same fact while I type, both versions are shown", async ({ page }) => {
  const story = join(TEST_STORY, "codex", "codex.json"), good = readFileSync(story, "utf8");
  const file = () => JSON.parse(readFileSync(story, "utf8"));
  const writer = (change: (c: any) => void) => { const c = file(); change(c); writeFileSync(story, JSON.stringify(c, null, 2)); };
  const theirs = { text: "Writer's fear", status: "confirmed", reveal: "author" };
  try {
    await page.goto("/people/char_hero");
    await page.getByRole("button", { name: "Decide this: Fear" }).click();
    await page.getByRole("textbox", { name: "Fear" }).fill("My fear");
    // Another fact changed: no problem, both are kept.
    writer((c) => { c.characters[0].look = { ...theirs, text: "Writer's look" }; });
    await expect(page.getByText("Writer's look")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Fear" })).toHaveValue("My fear");
    // The same fact changed.
    writer((c) => { c.characters[0].fear = theirs; });
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator(".edit").getByRole("alert")).toContainText("In the file now: Writer's fear");
    expect(file().characters[0].fear).toEqual(theirs);
    await page.screenshot({ path: "tests/screenshots/people-conflict.png" });
    await page.getByRole("button", { name: "Save mine instead" }).click();
    await expect.poll(() => file().characters[0].fear.text).toBe("My fear");
    expect(file().characters[0].look.text).toBe("Writer's look");
  } finally { writeFileSync(story, good); }
});

test("pictures: add, keep versions, choose the main one, hidden from readers until I say so", async ({ page }) => {
  const story = join(TEST_STORY, "codex", "codex.json"), good = readFileSync(story, "utf8");
  const images = () => JSON.parse(readFileSync(story, "utf8")).characters[1].images as { src: string; reveal: unknown }[];
  try {
    await page.goto("/people/char_girl");
    const picture = (color: string) => page.evaluate((c) => { const k = document.createElement("canvas"); k.width = 40; k.height = 50; const x = k.getContext("2d")!; x.fillStyle = c; x.fillRect(0, 0, 40, 50); return k.toDataURL("image/png").split(",")[1]!; }, color);
    const [one, two] = [await picture("#8fc1b5"), await picture("#f08a3c")];
    await page.getByLabel("Choose a picture").setInputFiles({ name: "one.png", mimeType: "image/png", buffer: Buffer.from(one, "base64") });
    await expect.poll(() => images().length).toBe(1);
    await expect(page.locator(".frame img")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add a picture" })).toBeEnabled();
    // The second one is dropped on the frame.
    const data = await page.evaluateHandle((b64) => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], "two.png", { type: "image/png" })); return d; }, two);
    await page.locator(".frame").dispatchEvent("drop", { dataTransfer: data });
    await expect.poll(() => images().length).toBe(2);
    const [newest, oldest] = images().map((i) => i.src);
    await expect(page.locator(".frame img")).toHaveAttribute("src", `/api/small/600/${newest}.webp`);
    expect(await page.locator(".frame img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(40);
    await page.getByRole("button", { name: /^Picture 2/ }).click();
    await page.screenshot({ path: "tests/screenshots/people-pictures.png" });
    await page.getByRole("button", { name: "Make it the main one" }).click();
    await expect.poll(() => images().map((i) => i.src)).toEqual([oldest, newest]);

    await page.goto("/people/char_girl?as=reader&chapter=1");
    await expect(page.locator(".who")).toBeVisible();
    await expect(page.locator("main img")).toHaveCount(0);
    await page.goto("/people/char_girl");
    await page.getByRole("button", { name: "Picture details" }).click();
    await page.getByLabel("Who may know it").selectOption("public");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect.poll(() => images()[0]!.reveal).toBe("public");
    await page.goto("/people/char_girl?as=reader&chapter=1");
    await expect(page.locator(".frame img")).toBeVisible();
    await expect(page.locator(".versions")).toHaveCount(0);

    await page.goto("/people/char_girl");
    await page.getByLabel("Choose a picture").setInputFiles({ name: "bad.png", mimeType: "image/png", buffer: Buffer.from("not a picture") });
    await expect(page.getByRole("alert")).toContainText("not a PNG, JPG or WebP");
    expect(images()).toHaveLength(2);
  } finally { writeFileSync(story, good); }
});

test("I decide facts on an event page and on a chapter, and take them back", async ({ page }) => {
  const story = join(TEST_STORY, "codex", "codex.json"), good = readFileSync(story, "utf8");
  const file = () => JSON.parse(readFileSync(story, "utf8"));
  try {
    await page.goto("/events/event_dog");
    await page.getByRole("button", { name: "Decide this: What the reader wrongly believes" }).click();
    await page.getByRole("textbox", { name: "What the reader wrongly believes" }).fill("Test belief");
    await page.keyboard.press("Control+Enter");
    await expect.poll(() => file().events.find((e: any) => e.id === "event_dog").readerBelieves?.text).toBe("Test belief");
    await page.goto("/arcs?show=rhythm");
    await page.getByRole("button", { name: "Decide this: Chapter 1, turn" }).click();
    await page.getByRole("textbox", { name: "Chapter 1, turn" }).fill("Test turn");
    await page.keyboard.press("Control+Enter");
    await expect.poll(() => file().chapters[0].rhythm?.turn?.text).toBe("Test turn");
    await expect(page.locator(".saved")).toContainText("Saved.");
    await page.keyboard.press("Control+z");
    await expect.poll(() => file().chapters[0].rhythm.turn).toBeNull();
  } finally { writeFileSync(story, good); }
});

test("the full loop: the writer changes a fact, I change one, and the sync brings mine to the wiki", async ({ page }) => {
  const at = (f: string) => join(TEST_STORY, "codex", f), story = at("codex.json"), good = readFileSync(story, "utf8");
  const wiki = join(TEST_STORY, "wiki"), hints = join(wiki, "hints.json"), clues = '{"hints":[]}';
  const codex = () => JSON.parse(readFileSync(story, "utf8")), sync = (...a: string[]) => execFileSync(process.execPath, ["scripts/sync.ts", ...a], { env: { ...process.env, STORY_DIR: TEST_STORY }, encoding: "utf8" });
  rmSync(at("changes.json"), { force: true });
  mkdirSync(wiki, { recursive: true });
  writeFileSync(join(wiki, "characters.md"), "# The Girl\n- Fear: not decided\n");
  writeFileSync(hints, clues);
  try {
    // 1. The writer changes a fact while the wall is open.
    await page.goto("/");
    await expect(page.locator('.react-flow__node[data-id="char_dog"]')).toBeVisible();
    await expect.poll(() => { try { return Object.keys(JSON.parse(readFileSync(at("board.json"), "utf8")).positions).length; } catch { return 0; } }).toBeGreaterThan(20);
    const board = readFileSync(at("board.json"), "utf8"), next = codex();
    next.characters.find((c: any) => c.id === "char_dog").look = { text: "Test: grey around the nose", status: "confirmed", reveal: "public" };
    writeFileSync(story, JSON.stringify(next, null, 2));
    // 2. The app shows it within one second, with a yellow pin until I open the card.
    await expect(page.locator('[data-id="char_dog"] .pin[data-fresh="true"]')).toBeVisible({ timeout: 1000 });
    await page.goto("/desk");
    await expect(page.locator(".news")).toContainText("The Old Dog");
    await page.locator(".news a").click();
    await expect(page.getByText("Test: grey around the nose")).toBeVisible();
    await page.goto("/desk");
    await expect(page.getByText("Nothing new.")).toBeVisible();

    // 3. I change a fact. It is not news to me, and it waits for the wiki.
    await page.goto("/people/char_girl");
    await page.getByRole("button", { name: "Decide this: Fear" }).click();
    await page.getByRole("textbox", { name: "Fear" }).fill("Test: the sound of a motor");
    await page.keyboard.press("Control+Enter");
    await page.getByRole("link", { name: "1 edit not in the wiki yet" }).click();
    await expect(page.locator(".edits li")).toContainText("Test: the sound of a motor");
    await page.screenshot({ path: "tests/screenshots/loop-changes.png" });

    // 4. SYNC: my edit goes into the wiki line, then it is marked, then the codex follows the wiki.
    const list = sync("edits"), ids = /ids: +(.+)/.exec(list)![1]!.trim().split(" ");
    expect(list).toContain("The Girl (char_girl), Fear");
    writeFileSync(join(wiki, "characters.md"), "# The Girl\n- Fear: Test: the sound of a motor\n- Job: Test: helps in the workshop\n");
    expect(sync("applied", ...ids)).toContain("1 marked");
    await expect(page.getByText("The wiki has all my edits.")).toBeVisible({ timeout: 2000 });
    const proposal = join(TEST_STORY, "proposal.json"), fromWiki = codex();
    fromWiki.characters.find((c: any) => c.id === "char_girl").job = { text: "Test: helps in the workshop", status: "confirmed", reveal: "unset" };
    writeFileSync(proposal, JSON.stringify(fromWiki));
    const table = sync("compare", proposal), version = /writing: (\w+)/.exec(table)![1]!;
    expect(table).toMatch(/ADDED: 0[\s\S]*CHANGED: 1[\s\S]*The Girl[\s\S]*helps in the workshop[\s\S]*REMOVED: 0/);
    expect(sync("write", proposal, version)).toContain("Written: 1");
    expect(sync("open")).toContain("Not decided yet:");

    // 5. Everything is where I left it.
    await page.goto("/people/char_girl");
    await expect(page.getByText("Test: helps in the workshop")).toBeVisible();
    await expect(page.getByText("Test: the sound of a motor")).toBeVisible();
    expect(readFileSync(at("board.json"), "utf8")).toBe(board);
    expect(readFileSync(hints, "utf8")).toBe(clues);
  } finally { writeFileSync(story, good); rmSync(at("changes.json"), { force: true }); rmSync(wiki, { recursive: true, force: true }); }
});

test("I take one edit back from the list, and undo also works on the wall", async ({ page }) => {
  const story = join(TEST_STORY, "codex", "codex.json"), good = readFileSync(story, "utf8");
  const girl = () => JSON.parse(readFileSync(story, "utf8")).characters.find((c: any) => c.id === "char_girl");
  const decide = async () => { await page.goto("/people/char_girl"); await page.getByRole("button", { name: "Decide this: Fear" }).click(); await page.getByRole("textbox", { name: "Fear" }).fill("Test fear"); await page.keyboard.press("Control+Enter"); await expect.poll(() => girl().fear?.text).toBe("Test fear"); };
  try {
    await decide();
    await page.goto("/changes");
    await page.getByRole("button", { name: "Take back: The Girl, Fear" }).click();
    await expect.poll(() => girl().fear).toBeNull();
    await expect(page.getByText("The wiki has all my edits.")).toBeVisible();
    await decide();
    await page.getByRole("link", { name: "Wall", exact: true }).click();
    await expect(page.locator(".react-flow__node").first()).toBeVisible();
    await page.keyboard.press("Control+z");
    await expect.poll(() => girl().fear).toBeNull();
  } finally { writeFileSync(story, good); }
});
