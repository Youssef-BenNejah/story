// Phase 8: my edits, the sync job, yellow pins, search and the safe file.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, test } from "vitest";
import { StoryFiles } from "../../server/story-files.ts";
import { buildGraph, pathBetween } from "../../src/board/graph.ts";
import { wrap } from "../../src/board/picture.ts";
import { compareCodex, difference, editsOf, sayPath, sayValue, type LoggedEdit } from "../../src/data/changes.ts";
import { Codex } from "../../src/data/schema.ts";
import { commandsFor, docsOf, pathWords, searcher } from "../../src/data/search.ts";
import { newsOf, printsOf } from "../../src/data/seen.ts";
import { sharedAt, sharePage } from "../../src/data/share.ts";
import { storyFor } from "../../src/data/time.ts";
import { bigCodex } from "../big-codex.ts";
import { firstCodex, secretTexts } from "../helpers.ts";

const full = () => Codex.parse(firstCodex());
const fact = (text: string) => ({ text, status: "confirmed" as const, reveal: "public" as const });
const edit = (id: string, path: (string | number)[], oldValue: unknown, newValue: unknown, applied = false): LoggedEdit => ({ id, date: `2026-12-28T00:00:0${id}`, entityId: "char_hero", path, oldValue, newValue, applied });

describe("my edits", () => {
  it("joins edits of one field, and drops one that I took back", () => {
    const log = [edit("1", ["fear"], null, "a"), edit("2", ["fear"], "a", "b"), edit("3", ["want"], "x", "y"), edit("4", ["want"], "y", "x"), edit("5", ["look"], 1, 2, true)];
    expect(editsOf(log, false).map((e) => [e.path[0], e.from, e.to, e.ids])).toEqual([["fear", null, "b", ["1", "2"]]]);
    expect(editsOf(log, true).map((e) => e.path[0])).toEqual(["look"]);
  });
  it("says a field and a value in words", () => {
    expect(sayPath(["storyCircle", 0, "steps", 2])).toBe("Story circle, step 3");
    expect(sayValue(null)).toBe("Not decided yet");
    expect(sayValue({ text: "A", status: "for-now", reveal: 3 })).toBe("A (for now, readers know it from chapter 3)");
    expect(difference(["a", "b"], ["a", "c"])).toEqual([["b"], ["c"]]);
  });
  it("lists what a new version adds, changes and removes", () => {
    const now = full(), next = structuredClone(now);
    next.characters[0]!.fear = fact("New"); const gone = next.rules.pop()!; next.tips.push({ ...structuredClone(now.tips[0] ?? {}), id: "tip_new" } as never);
    expect(compareCodex(now, next).map((d) => [d.what, d.id])).toEqual(expect.arrayContaining([["changed", "char_hero"], ["removed", gone.id], ["added", "tip_new"]]));
    expect(compareCodex(now, now)).toEqual([]);
  });
});

describe("the sync job", () => {
  let dir: string, files: StoryFiles;
  const read = (f: string) => JSON.parse(readFileSync(join(dir, "codex", f), "utf8"));
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "sync-")); mkdirSync(join(dir, "codex")); mkdirSync(join(dir, "wiki")); writeFileSync(join(dir, "codex", "codex.json"), JSON.stringify(firstCodex())); writeFileSync(join(dir, "codex", "board.json"), '{"positions":{"char_hero":[1,2]}}'); files = new StoryFiles(dir); });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const now = () => files.readCodex();

  it("writes a new version with a backup, and leaves the positions alone", async () => {
    const { version } = await now(), next = read("codex.json");
    next.characters[0].fear = fact("From the wiki");
    expect((await files.writeCodex(next, version)).map((d) => d.id)).toEqual(["char_hero"]);
    expect(read("codex.json").characters[0].fear.text).toBe("From the wiki");
    expect(readdirSync(join(dir, "codex", "backups"))).toHaveLength(1);
    expect(read("board.json")).toEqual({ positions: { char_hero: [1, 2] } });
  });
  it("refuses an old comparison, a lost ID and a broken version", async () => {
    const { version } = await now(), before = readFileSync(join(dir, "codex", "codex.json"), "utf8"), next = read("codex.json");
    await expect(files.writeCodex(next, "old")).rejects.toThrow("changed since the comparison");
    const gone = next.rules.pop();
    await expect(files.writeCodex(next, version)).rejects.toThrow(gone.id);
    next.characters[0].tier = "queen";
    await expect(files.writeCodex(next, version)).rejects.toThrow("schema");
    expect(readFileSync(join(dir, "codex", "codex.json"), "utf8")).toBe(before);
    next.characters[0].tier = "lead";
    expect(await files.writeCodex(next, version, [gone.id])).toHaveLength(1);
  });
  it("refuses to undo an edit of mine that the wiki does not have", async () => {
    const wiki = read("codex.json");
    await files.patchEntity("char_hero", (await now()).version, [{ path: ["fear"], value: fact("Mine") }]);
    await expect(files.writeCodex(wiki, (await now()).version)).rejects.toThrow("not in the wiki yet: char_hero, Fear");
    expect(await files.countWaiting()).toBe(1);
    await files.markApplied((await files.readChanges()).map((e) => e.id));
    expect(await files.countWaiting()).toBe(0);
    expect(await files.writeCodex(wiki, (await now()).version)).toHaveLength(1);
  });
  it("marks nothing when an edit is unknown", async () => {
    await files.patchEntity("char_hero", (await now()).version, [{ path: ["fear"], value: fact("Mine") }]);
    await expect(files.markApplied([read("changes.json")[0].id, "nope"])).rejects.toThrow("nope");
    expect(await files.countWaiting()).toBe(1);
  });
});

it("knows what is new, field by field", () => {
  const codex = full(), seen = printsOf(codex), next = structuredClone(codex);
  expect(newsOf(codex, seen).cards.size).toBe(0);
  next.characters[0]!.fear = fact("New"); next.rules.pop(); next.characters.push({ ...structuredClone(codex.characters[1]!), id: "char_new" });
  const news = newsOf(next, seen);
  expect([...news.cards]).toEqual([["char_hero", ["fear"]], ["char_new", null]]);
  expect(news.removed).toBe(1);
  expect(JSON.stringify(seen)).not.toContain(codex.characters[0]!.label);
});

describe("search", () => {
  const find = searcher(docsOf(full(), [{ id: "hint_1", truth: "Zyx truth", surface: "Zyx surface" } as never], ""));
  it("finds names, facts and clues, the exact name first", () => {
    expect(find("the girl")[0]!.id).toBe("char_girl");
    expect(find("old dog")[0]!.id).toBe("char_dog");
    expect(find("zyx")[0]!.kind).toBe("Clue");
    expect(find("qqqq")).toEqual([]);
  });
  it("understands the commands of the specification", () => {
    expect(commandsFor("go to chapter 12", true, "")[0]).toMatchObject({ chapter: 12 });
    expect(commandsFor("show love lens", true, "")[0]!.go).toBe("/?lens=love");
    expect(commandsFor("show love lens", false, "?as=reader&chapter=3")[0]!.go).toBe("/?as=reader&chapter=3&lens=love");
    expect(pathWords("path from the friend to the girl")).toEqual(["the friend", "the girl"]);
  });
  it("offers a reader none of my papers", () => {
    const all = ["desk", "clues", "decided", "decisions", "edits", "share", "secrets"].flatMap((w) => commandsFor(w, false, ""));
    expect(all).toEqual([]);
  });
  it("answers in less than 50 ms, also in a huge story", () => {
    const big = searcher(docsOf(Codex.parse(bigCodex()), [], ""));
    big("test");
    const times = ["test person 7", "action", "relation 39", "perzon"].map((w) => { const t = performance.now(); big(w); return performance.now() - t; });
    expect(Math.max(...times)).toBeLessThan(50);
  });
});

test.each([1, 3, 10])("search and the safe file give a reader of chapter %i no secret", (chapter) => {
  const codex = full(), secrets = secretTexts(codex, chapter), docs = JSON.stringify(docsOf(storyFor(codex, { mode: "reader", chapter }), [], "")).toLowerCase();
  // The warning beside a card may quote a secret: only I see it, and it never goes into the file.
  const file = JSON.stringify([sharedAt(codex, chapter).map((p) => p.items.map((i) => ({ ...i, warning: null }))), sharePage(sharedAt(codex, chapter), chapter, new Map())]).toLowerCase();
  const inside = (all: string) => secrets.filter((s) => all.includes(JSON.stringify(s).slice(1, -1).toLowerCase()));
  expect(secrets.length).toBeGreaterThan(20);
  expect(inside(docs)).toEqual([]);
  expect(inside(file)).toEqual([]);
  expect(file).not.toMatch(/https?:|<script|not decided yet|for now|author only/);
});
it("keeps samples out, and makes every text harmless", () => {
  const codex = full(), evil = "<img src=x onerror=alert(1)>";
  codex.characters[1]!.reveal = "public"; codex.characters[1]!.name = evil; codex.characters[2]!.sample = true;
  const parts = sharedAt(codex, 1), page = sharePage(parts, 1, new Map());
  expect(page).not.toContain("<img");
  expect(JSON.stringify(parts)).not.toContain(codex.characters[2]!.id);
  expect(parts.filter((p) => p.items.some((i) => i.planning)).map((p) => p.kind)).toEqual(expect.arrayContaining(["rules"]));
});

it("finds the shortest path between two cards", () => {
  const graph = buildGraph(full(), null), way = pathBetween(graph, "char_friend", "char_girl")!;
  expect(way.cards).toEqual(["char_friend", "char_hero", "char_girl"]);
  expect(way.threads).toHaveLength(2);
  expect(pathBetween(graph, "char_friend", "nobody")).toBeNull();
});
it("wraps text for the picture, and says when it is cut", () => {
  const width = (t: string) => t.length;
  expect(wrap("one two three four", 9, 3, width)).toEqual(["one two", "three", "four"]);
  expect(wrap("one two three four", 9, 2, width)).toEqual(["one two", "three…"]);
});
