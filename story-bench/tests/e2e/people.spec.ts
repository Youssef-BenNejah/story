import { expect, test, type Page } from "@playwright/test";
import { firstCodex, secretTexts } from "../helpers.ts";

const everything = (page: Page) => page.evaluate(() => [document.title, location.href, document.documentElement.textContent, ...[...document.querySelectorAll("*")].flatMap((e) => [...e.attributes].map((a) => a.value))].join("\n").toLowerCase());
const HIDDEN = ["char_love", "char_spouse_infected", "char_spouse_hiding", "group_love", "group_infectors", "event_boat", "event_silence", "rel_003", "rel_011"];

test("the cast: everybody, sorted and filtered", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto("/people");
  await expect(page.locator(".cast .photo")).toHaveCount(11);
  await expect(page).toHaveTitle("People, Workbench");
  await page.getByRole("combobox", { name: "Group" }).selectOption({ label: "In no group" });
  await expect(page.locator(".cast .photo")).toHaveCount(5);
  await page.getByLabel("State").selectOption({ label: "Missing" });
  await expect(page.locator(".cast .photo")).toHaveCount(1);
  await page.goto("/people?sort=decided");
  await expect(page.locator(".cast h4").last()).toHaveText("The Hero");
  await page.getByRole("link", { name: "The Hero", exact: true }).click();
  await expect(page).toHaveURL(/people\/char_hero$/);
  await expect(page).toHaveTitle("The Hero, Workbench");
  await page.goBack();
  await expect(page).toHaveURL(/sort=decided/);
  expect(problems).toEqual([]);
});

test("a page shows every field, also the empty ones", async ({ page }) => {
  await page.goto("/people/char_sibling");
  for (const label of ["Age", "Job", "Group", "Look", "Habits", "Likes", "Dislikes", "Favourite food", "Love", "Family", "Want", "Fear", "Secret", "False belief", "Contradiction", "Wound", "Skills", "Weaknesses", "Never does", "Way of speaking", "Weapon", "State now"])
    await expect(page.locator("dt").getByText(label, { exact: true }), label).toBeVisible();
  expect(await page.getByRole("button", { name: /^Decide this/ }).count()).toBeGreaterThan(15);
  await expect(page.locator(".around")).toContainText("The Hero and The Hero's Brother or Sister: family");
});

for (const chapter of [1, 100]) test(`leak test on every person: reader at chapter ${chapter}`, async ({ page }) => {
  test.setTimeout(45_000);
  const codex = firstCodex(), secrets = secretTexts(codex, chapter), q = `as=reader&chapter=${chapter}`;
  const check = async (where: string) => {
    const seen = await everything(page);
    expect(secrets.filter((s) => seen.includes(s.toLowerCase())), where).toEqual([]);
    expect(HIDDEN.filter((id) => seen.includes(id)), where).toEqual([]);
    const read = (await page.locator("body").innerText()).toLowerCase();
    for (const word of ["author only", "hidden", "secret", "not decided yet", "turned", "bitten", "of 22", "edit", "decide this", "add a picture", "not in the wiki", "nothing yet", "none in"]) expect(read, where).not.toContain(word);
    await expect(page.locator("main .soft"), where).toHaveCount(0);
  };
  // Addresses copied from Author mode.
  await page.goto(`/people?${q}&sort=decided&group=group_love&state=turned`);
  await expect(page).not.toHaveURL(/group=|sort=|state=/);
  await expect(page.locator(".cast .photo")).toHaveCount(8);
  await check("cast");
  for (const p of codex.characters) {
    await page.goto(`/people/${p.id}?${q}`);
    if (HIDDEN.includes(p.id)) { await expect(page).toHaveURL(new RegExp(`/people\\?as=reader`)); await expect(page.locator(".cast")).not.toHaveCount(0); }
    else await expect(page.locator(".who")).toBeVisible();
    await check(p.id);
  }
  await page.goto(`/people/compare?${q}&a=char_love&b=char_girl`);
  await expect(page).not.toHaveURL(/char_love/);
  await expect(page.locator(".compare h3")).toHaveCount(2);
  await check("compare");
});

test("from Author to Reader on a hidden person's page, the page closes", async ({ page }) => {
  await page.goto("/people/char_love");
  await expect(page.locator(".who")).toHaveText("His True Love");
  await page.getByText("Reader", { exact: true }).click();
  await expect(page).toHaveURL(/\/people\?as=reader&chapter=1$/);
  expect(await everything(page)).not.toContain("true love");
});

test("compare: two people side by side, and equal answers are marked", async ({ page }) => {
  const codex = firstCodex(), want = { text: "Test only", status: "confirmed" as const, reveal: "public" as const };
  for (const id of ["char_hero", "char_girl"]) codex.characters.find((c) => c.id === id)!.want = want;
  await page.route("/api/codex", (r) => r.fulfill({ json: { codex, version: "test", waiting: 0 } }));
  await page.goto("/people/char_hero");
  await page.getByRole("link", { name: "Compare" }).click();
  await page.getByLabel("Second person").selectOption({ label: "The Girl" });
  await expect(page).toHaveURL(/a=char_hero&b=char_girl/);
  await expect(page.getByRole("region", { name: "Want" })).toContainText("The same for both");
  await expect(page.locator(".same")).toHaveCount(1);
});

test("keyboard only: open a fact, leave it, and keep my place", async ({ page }) => {
  await page.goto("/people/char_hero");
  await expect(page.getByRole("button", { name: "Edit this card: The Hero" })).toHaveCSS("opacity", "1");
  const edit = page.getByRole("button", { name: "Edit: Want" });
  await expect(edit).toHaveCSS("opacity", "0");
  await page.getByText("To protect the people he loves").hover();
  await expect(edit).toHaveCSS("opacity", "1");
  await page.mouse.move(2, 2);
  await edit.focus();
  await expect(edit).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Want" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(edit).toBeFocused();
});

for (const width of [1920, 1280, 390]) for (const [name, path] of [["cast", "people"], ["hero", "people/char_hero"], ["hero-reader", "people/char_hero?as=reader&chapter=1"], ["compare", "people/compare?a=char_hero&b=char_girl"]] as const) {
  test(`people fit and photograph: ${name} at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : width === 1280 ? 720 : 1080 });
    await page.goto(`/${path}`);
    await expect(page.locator("main")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() => [...document.querySelectorAll("button, select, .screen, .choice")].filter((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
    expect(small).toEqual([]);
    const tiny = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main *")].filter((e) => e.offsetParent && !e.closest(".sr-only") && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.textContent));
    expect(tiny).toEqual([]);
    await page.screenshot({ path: `tests/screenshots/people-${name}-${width}.png` });
    await page.screenshot({ path: `tests/screenshots/people-${name}-${width}-full.png`, fullPage: true });
  });
}

test("the model sheet: views and faces, and a reader never gets the hidden ones", async ({ page }) => {
  const c = firstCodex(), h = c.characters.find((x) => x.id === "char_hero")!, f = (text: string, reveal: "public" | "unset") => ({ text, status: "confirmed" as const, reveal });
  h.images = [
    { src: "char_hero/a.webp", alt: "Main", kind: "portrait", reveal: "public", label: null, note: null, chapters: [], onPages: null, people: [] },
    { src: "char_hero/b.webp", alt: "From behind", kind: "full-body", reveal: "public", label: "Back", note: null, chapters: [], onPages: null, people: [] },
    { src: "char_hero/c.webp", alt: "Fear", kind: "expression", reveal: "public", label: "Afraid", note: f("Presses the zircon", "unset"), chapters: [], onPages: null, people: [] },
    { src: "char_hero/d.webp", alt: "Eyes down", kind: "expression", reveal: "unset", label: "Lying", note: null, chapters: [], onPages: null, people: [] },
  ];
  h.details = [{ area: "look", title: "Hair", facts: [f("Dark", "public")] }, { area: "look", title: "Pocket", facts: [f("A zircon", "unset")] }];
  await page.route("/api/codex", (r) => r.fulfill({ json: { codex: c, version: "test", waiting: 0 } }));
  await page.route(/\/api\/(images|small)\//, (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>' }));
  await page.goto("/people/char_hero");
  await expect(page.locator(".views li")).toHaveCount(1); await expect(page.locator(".faces li")).toHaveCount(2);
  await expect(page.locator(".versions")).toHaveCount(0);
  await page.getByRole("button", { name: "Picture details: Lying" }).click();
  await expect(page.getByLabel("What it shows")).toHaveValue("Eyes down");
  await page.goto("/people/char_hero?as=reader&chapter=100");
  await expect(page.locator(".faces li")).toHaveCount(1);
  const html = (await page.content()).toLowerCase();
  for (const secret of ["zircon", "lying", "pocket", "eyes down"]) expect(html).not.toContain(secret);
});
