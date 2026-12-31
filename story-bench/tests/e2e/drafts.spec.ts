import { expect, test, type Page } from "@playwright/test";
import { FINALS, PAPERS, PAPERS2 } from "../papers.ts";
const open = async (page: Page, url: string, files: unknown = PAPERS) => { await page.route("**/api/papers", (r) => r.fulfill({ json: { files } })); await page.goto(url); };

test("the draft shows its pages, its speakers, and clues only when I ask", async ({ page }) => {
  await open(page, "/drafts");
  await expect(page.getByRole("heading", { name: "A Test Title" })).toBeVisible();
  await expect(page.getByText("First draft. Not approved.")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByRole("article", { name: "Page 1" })).toContainText("Hello?");
  await expect(page.getByText("TEST SECRET")).toHaveCount(0);
  await page.getByLabel("Show the clues").click();
  await expect(page.getByLabel("Show the clues")).toBeChecked();
  await expect(page.getByText("TEST SECRET").first()).toBeVisible();
  await page.getByRole("link", { name: "Page 3" }).click();
  await expect(page.getByRole("article", { name: "Page 3" })).toBeFocused();
  await expect(page.getByRole("article", { name: "Page 3" })).toBeInViewport();
});
test("the blueprint and the reader test are drawn, and a clue leads to its page", async ({ page }) => {
  await open(page, "/drafts/1/blueprint");
  await expect(page.getByText("to sleep")).toBeVisible();
  await expect(page.getByText("A test fact on two lines.")).toBeVisible();
  await page.getByRole("link", { name: "Clue 1, page 2" }).click();
  await expect(page).toHaveURL(/draft#p-2$/);
  await expect(page.getByRole("article", { name: "Page 2" })).toBeFocused();
  await page.getByRole("link", { name: "Reader test" }).click();
  await expect(page.getByText("7/10")).toBeVisible();
  await expect(page.getByText("Faster")).toBeVisible();
});
test("a narrator, dates, a plan without places and two tests are drawn", async ({ page }) => {
  await open(page, "/drafts/1/draft", PAPERS2);
  await expect(page.getByRole("group", { name: "Narrator" })).toContainText("A dry fact.");
  await expect(page.getByText("NARRATOR", { exact: true })).toHaveCount(0);
  await open(page, "/drafts/1/blueprint", PAPERS2);
  await expect(page.locator(".dr-scene")).toHaveCount(2);
  await expect(page.locator(".dr-chain")).toHaveCount(2);
  await open(page, "/drafts/1/test", PAPERS2);
  await expect(page.getByText("8.5/10")).toBeVisible();
  await expect(page.getByText("Old words.")).toBeHidden();
  await page.getByText("Older test: The first test").click();
  await expect(page.getByText("Old words.")).toBeVisible();
});
test("a reader never sees or asks for a draft", async ({ page }) => {
  let asked = 0;
  page.on("request", (r) => { if (r.url().includes("/api/papers")) asked++; });
  await open(page, "/drafts/1/blueprint?as=reader&chapter=1");
  await expect(page).toHaveURL(/\/arcs\?/);
  await expect(page.getByRole("link", { name: "Drafts" })).toHaveCount(0);
  expect(asked).toBe(0);
});
test("without a draft the page says how one appears", async ({ page }) => { await open(page, "/drafts", []); await expect(page.getByText("No chapter has a draft yet.")).toBeVisible(); });
test("on a phone nothing sticks out", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const v of ["draft", "blueprint", "test"]) { await open(page, `/drafts/1/${v}`); await expect(page.locator(".dr-head")).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390); }
});
test("the book opens, turns with keys, buttons and the mouse, and keeps my place", async ({ page }) => {
  await open(page, "/drafts/1", FINALS);
  await page.getByRole("navigation", { name: "Final versions" }).getByRole("link", { name: "Book" }).click();
  await expect(page).toHaveURL(/\/drafts\/1\/book$/);
  const book = page.getByRole("group", { name: "Book: A Test Title" }), at = page.locator(".bk-slide").getByRole("status");
  await expect(page.getByRole("region", { name: "Cover" })).toContainText("A Test Title");
  await page.getByRole("button", { name: "Open the book" }).click();
  await expect(at).toContainText("The title page");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("region", { name: "Page 1" })).toContainText('It was a "test".');
  await page.getByRole("button", { name: /The Second Part/ }).click();
  // While a sheet turns, it shows its words on every strip.
  await expect(page.locator(".bk-leaf")).toHaveCount(0);
  await expect(page.getByText("Dear diary.")).toBeVisible();
  await expect(at).toContainText("2. The Second Part");
  const before = (await at.textContent())!;
  await page.reload();
  await expect(at).toHaveText(before);
  await page.keyboard.press("Home");
  await expect(at).toHaveText("The cover");
  await expect(page.locator(".bk-leaf")).toHaveCount(0);
  const box = (await book.boundingBox())!;
  await page.mouse.move(box.x + box.width - 8, box.y + 80); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.3, box.y + 90, { steps: 6 });
  await expect(page.locator(".bk-leaf")).toHaveCount(1);
  await page.mouse.up();
  await expect(at).toHaveText("The title page");
});
test("every line of the chapter is on a page, once, and no page is too full", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/drafts/1/book", FINALS);
  const next = page.getByRole("button", { name: /^(Next|Open the book)$/ }), lines: string[] = [];
  await expect(next).toBeEnabled();
  while (await next.isEnabled()) {
    await next.click();
    lines.push(...await page.locator(".bk-page .bk-words").evaluateAll((all) => all.map((p) => { if (p.scrollHeight > p.clientHeight + 3) throw new Error("A page is too full."); return p.textContent!; })));
  }
  expect([...lines.join("").matchAll(/Line (\d+) is/g)].map((m) => Number(m[1]))).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
});
test("the book has as many pages as the manga", async ({ page }) => {
  const long = FINALS.map((f) => f.path === "final/chapter-01-manga.md" ? { ...f, text: f.text + Array.from({ length: 6 }, (_, i) => `\n**Page ${i + 2}**\n\nThe dock.\n`).join("") } : f);
  await open(page, "/drafts/1/book", long);
  await page.getByRole("button", { name: "Open the book" }).click(); await page.keyboard.press("ArrowRight");
  await expect(page.locator(".bk-slide").getByRole("status")).toContainText("of 7");
});
test("the manga version shows its own words, and a missing version says so", async ({ page }) => {
  await open(page, "/drafts/1/manga", FINALS);
  await expect(page.getByRole("article", { name: "Page 1" })).toContainText("Final hello?");
  await open(page, "/drafts/1/book");
  await expect(page.getByText("Chapter 1 has no book version yet.")).toBeVisible();
});
test("on a phone the book shows one page, and a finger turns it", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, baseURL: test.info().project.use.baseURL }), page = await context.newPage();
  await open(page, "/drafts/1/book", FINALS);
  await page.getByRole("button", { name: "Open the book" }).tap();
  await expect(page.locator(".bk-side")).toHaveCount(1);
  await page.getByRole("button", { name: "Next" }).tap();
  await expect(page.getByRole("heading", { name: "Contents" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await context.close();
});
test("a chapter becomes a PDF: the book page by page, the others without buttons", async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { document.documentElement.dataset.asked = document.title; }; });
  const asked = page.locator("html[data-asked]"), pagesOf = (pdf: Buffer) => pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
  await open(page, "/drafts/1/book", FINALS);
  await page.getByRole("button", { name: "Save as PDF" }).click();
  await expect(asked).toHaveAttribute("data-asked", "A Test Title, chapter 1, Book");
  const sheets = page.locator(".bk-sheet"), words = page.locator(".bk-sheet .bk-words");
  const lines = (await words.evaluateAll((all) => all.map((p) => { if (p.scrollHeight > p.clientHeight + 3) throw new Error("A page is too full."); return p.textContent!; }))).join("");
  expect([...lines.matchAll(/Line (\d+) is/g)].map((m) => Number(m[1]))).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
  const count = await sheets.count();
  expect(pagesOf(await page.pdf({ preferCSSPageSize: true }))).toBe(count);
  // After printing, the paper is gone and the book is still there.
  await expect(sheets).toHaveCount(0); await expect(page.getByRole("button", { name: "Save as PDF" })).toBeEnabled(); await expect(page).toHaveTitle(/^Chapter 1, book/);
  await open(page, "/drafts/1/manga", FINALS);
  await expect(page.getByRole("button", { name: "Save as PDF" })).toBeEnabled();
  await page.keyboard.press("Control+p");
  await expect(asked).toHaveAttribute("data-asked", "A Test Title, chapter 1, Manga");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("article", { name: "Page 1" })).toBeVisible(); await expect(page.locator("main button:visible, main nav:visible, header .screen:visible")).toHaveCount(0);
  await open(page, "/drafts/1/book");
  await expect(page.getByText("has no book version yet.")).toBeVisible(); await expect(page.locator(".dr-pdf")).toHaveCount(0);
});
