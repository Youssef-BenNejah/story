// What a screen says when there is nothing to show, or when something breaks (BUILD.md 17.1).
import { expect, test, type Page } from "@playwright/test";
import { firstCodex } from "../helpers.ts";

const story = (page: Page, codex: unknown) => page.route("/api/codex", (r) => r.fulfill({ json: { codex, version: "test", waiting: 0 } }));

test("a page that breaks says what to do, and hides the reason from a reader", async ({ page }) => {
  const codex = firstCodex() as any;
  codex.events[0].structure = null;
  await story(page, codex);
  await page.goto("/time");
  await expect(page.getByRole("heading", { name: "This page broke while it was opening" })).toBeVisible();
  await expect(page.getByText("Cannot read properties")).toBeVisible();
  await page.goto("/time?as=reader&chapter=3");
  await expect(page.getByText("Cannot read properties")).toHaveCount(0);
});

test("an unknown address keeps the links to every screen", async ({ page }) => {
  await page.goto("/nowhere?as=reader&chapter=2");
  await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
  await page.getByRole("link", { name: "See the list of everything" }).click();
  await expect(page).toHaveURL(/\/list\?as=reader&chapter=2/);
});

test("the message goes away by itself when the server is back", async ({ page }) => {
  let down = false;
  await page.route("/api/codex", (r) => (down ? r.abort() : r.fulfill({ json: { codex: firstCodex(), version: "test", waiting: 0 } })));
  await page.addInitScript(() => { const Real = EventSource; (window as any).lines = []; (window as any).EventSource = class extends Real { constructor(u: string) { super(u); (window as any).lines.push(this); } }; });
  await page.goto("/people");
  await expect(page.locator(".cast .photo").first()).toBeVisible();
  const tell = (what: "onerror" | "onopen") => page.evaluate((w) => { for (const l of (window as any).lines) l[w]?.(new Event(w)); }, what);
  down = true; await tell("onerror");
  await expect(page.getByRole("alert")).toContainText("does not answer. Start it again with npm run dev.");
  await expect(page.locator(".cast .photo").first()).toBeVisible();
  down = false; await tell("onopen");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a picture file that is gone leaves the paper figure", async ({ page }) => {
  const codex = firstCodex() as any;
  codex.characters[0].images = [{ src: "gone.png", alt: "Gone", kind: "portrait", reveal: "public", label: null, note: null }];
  await story(page, codex);
  await page.goto(`/people/${codex.characters[0].id}`);
  await expect(page.locator(".frame svg")).toBeVisible();
  await expect(page.locator(".frame img")).toHaveCount(0);
});

test("new cards wait below the wall, and the keyboard brings them into view", async ({ page }) => {
  const codex = firstCodex() as any, positions = Object.fromEntries([...codex.characters, ...codex.events].filter((e: any) => e.id !== "event_dog").map((e: any, i: number) => [e.id, [(i % 8) * 340, Math.floor(i / 8) * 380]]));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("/api/board", (r) => r.fulfill({ json: r.request().method() === "PUT" ? { saved: true } : { positions } }));
  await page.goto("/");
  const waiting = page.locator('.react-flow__node[data-id="event_dog"]');
  await expect(page.getByRole("button", { name: /below the wall/ })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(waiting).not.toBeInViewport({ ratio: 0.5 });
  await page.getByRole("button", { name: /below the wall/ }).click();
  await expect(waiting).toBeInViewport({ ratio: 0.99 });
  await expect(page.getByRole("button", { name: /below the wall/ })).toHaveCount(0);
  for (let i = 0; i < 9; i++) await page.getByRole("button", { name: "Zoom in" }).click();
  await page.waitForTimeout(300);
  await page.keyboard.press("Tab");
  await waiting.focus();
  await expect(waiting).toBeInViewport({ ratio: 0.99 });
});

test("the map without a place is not an empty chart", async ({ page }) => {
  await story(page, { ...(firstCodex() as any), places: [] });
  await page.goto("/map");
  await expect(page.getByText("No places yet.")).toBeVisible();
  await expect(page.locator(".map-stage")).toHaveCount(0);
});
