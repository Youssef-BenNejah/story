import { expect, test } from "@playwright/test";
import { firstCodex, secretTexts } from "../helpers.ts";

test("lists every entity, with the right stamps", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto("/list");
  await expect(page.getByText("122 entries")).toBeVisible();
  await expect(page.locator("main li")).toHaveCount(122);
  await expect(page.locator("main li", { has: page.getByRole("heading", { name: "The Friend", exact: true }) }).locator(".stamp")).toHaveText("FOR NOW");
  await expect(page.locator("main li", { has: page.getByRole("heading", { name: "The Port City" }) }).locator(".stamp")).toHaveText("NOT DECIDED");
  await expect(page.locator("main li", { has: page.getByRole("heading", { name: "The Hero", exact: true }) }).locator(".stamp")).toHaveCount(0);
  await expect(page.locator("main li", { has: page.getByRole("heading", { name: "The Girl", exact: true }) })).toContainText("This line: Hidden, chapter not set");
  const pins = await page.locator(".pin").evaluateAll((all) => all.map((p) => getComputedStyle(p).backgroundColor));
  expect(pins.filter((c) => c === "rgba(0, 0, 0, 0)")).toEqual([]);
  expect(problems).toEqual([]);
});

for (const chapter of [1, 100]) test(`leak test: reader at chapter ${chapter}`, async ({ page }) => {
  const codex = firstCodex();
  const secrets = secretTexts(codex, chapter);
  await page.goto(`/list?as=reader&chapter=${chapter}`);
  await expect(page.locator("#characters")).toBeVisible();
  const everything = async () => page.evaluate(() => [document.title, location.href, document.documentElement.textContent, ...[...document.querySelectorAll("*")].flatMap((e) => [...e.attributes].map((a) => a.value))].join("\n").toLowerCase());
  for (const status of ["All", "Confirmed", "For now", "Proposed", "Not decided", "To check"]) {
    await page.getByText(status, { exact: true }).first().click();
    const seen = await everything();
    expect(secrets.filter((s) => seen.includes(s.toLowerCase()))).toEqual([]);
    const read = (await page.locator("body").innerText()).toLowerCase(); // words only: class names also say "hidden"
    for (const word of ["author only", "hidden", "secret:", "reader learns"]) expect(read).not.toContain(word);
    await expect(page.locator("main .soft")).toHaveCount(0); // no empty places either
  }
});

test("keyboard only: skip link, switch to Reader, change chapter", async ({ page }) => {
  await page.goto("/list");
  await expect(page.locator("#characters")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to the list" })).toBeFocused();
  for (const name of ["Wall", "Desk", "People", "Time", "Arcs", "Drafts", "Images", "Weapons", "Creatures", "Knowledge", "List"]) { await page.keyboard.press("Tab"); await expect(page.getByRole("link", { name, exact: true })).toBeFocused(); }
  await page.keyboard.press("Tab"); await expect(page.getByRole("button", { name: "Search" })).toBeFocused();
  await page.keyboard.press("Tab"); await expect(page.getByRole("button", { name: "اقرأ بالعربية" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/as=reader&chapter=1/);
  await expect(page.getByRole("spinbutton", { name: "Chapter" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("slider")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("spinbutton", { name: "Chapter" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page).toHaveURL(/chapter=2/);
});

for (const width of [1920, 1280, 390]) for (const [name, query] of [["author", ""], ["reader", "?as=reader&chapter=1"]]) {
  test(`fits and photographs: ${name} at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1080 });
    await page.goto(`/list${query}`);
    await expect(page.locator("#characters")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() => [...document.querySelectorAll("button, nav a, .choice, input[type=number]")].filter((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
    expect(small).toEqual([]);
    await page.screenshot({ path: `tests/screenshots/list-${name}-${width}.png` });
    await page.screenshot({ path: `tests/screenshots/list-${name}-${width}-full.png`, fullPage: true });
  });
}
