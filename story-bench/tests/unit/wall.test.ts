import { createRequire } from "node:module";
import { describe, expect, it, test } from "vitest";
import { visibleCodex } from "../../src/data/visibility.ts";
import { buildGraph, fold, LENSES, look, throughLens, within, type Graph, type Lens } from "../../src/board/graph.ts";
import { boxOf, firstLayout, plainLayout, shelve, tarpBox, type Box } from "../../src/board/layout.ts";
import { DASH, hang, LOOK } from "../../src/board/threads.ts";
import { bigCodex } from "../big-codex.ts";
import { firstCodex, secretTexts } from "../helpers.ts";

const Elk = createRequire(import.meta.url)("elkjs");
const codex = firstCodex();
const graph = buildGraph(codex, null);
const ids = (g: { threads: { id: string }[] }) => g.threads.map((t) => t.id).sort();
const lensed = (lens: Lens) => throughLens(graph, lens);

describe("what hangs on the wall", () => {
  it("has a card for every character, group and event", () => expect(graph.cards.size).toBe(codex.characters.length + codex.groups.length + codex.events.length));
  it("turns the lost boat into one tag with a thread to each person", () => {
    expect(ids(graph)).not.toContain("rel_002");
    const boat = graph.threads.filter((t) => t.eventId === "event_boat" && t.kind === "part");
    expect(boat.map((t) => [t.from, t.to, t.blood])).toEqual([["char_hero", "event_boat", true], ["event_boat", "char_father", true], ["event_boat", "char_girl", true], ["event_boat", "char_mother", true]]);
  });
  it("keeps lasting relations as direct threads", () => expect(ids(graph)).toEqual(expect.arrayContaining(["rel_001", "rel_003", "rel_009"])));
  it("draws a cause once, also when both events name it", () => expect(graph.threads.filter((t) => t.kind === "cause").map((t) => t.id)).toEqual(["event_call>event_boat", "event_boat>event_silence"]));
  it("shows the newest state, and only the state a reader knows", () => {
    expect(graph.cards.get("char_mother")!.life).toBe("turned");
    expect(buildGraph(visibleCodex(codex, { mode: "reader", chapter: 1 }), 1).cards.get("char_mother")!.life).toBe("alive");
  });
  it("leaves demo objects out", () => {
    const c = firstCodex(); c.characters[0]!.sample = true;
    const g = buildGraph(c, null);
    expect(g.cards.has("char_hero")).toBe(false);
    expect(g.threads.some((t) => t.from === "char_hero" || t.to === "char_hero")).toBe(false);
  });
  it("puts a person who left a group outside it", () => {
    const c = firstCodex(); c.characters[0]!.groups = [{ groupId: "group_neighbours", from: 1, to: 5, role: null }];
    expect(buildGraph(c, 5).cards.get("char_hero")!.groupId).toBe("group_neighbours");
    expect(buildGraph(c, 6).cards.get("char_hero")!.groupId).toBeNull();
  });
});

describe("lenses", () => {
  it.each([["family", ["rel_004", "rel_005", "rel_006", "rel_007"]], ["love", ["event_refusal~char_love~affected", "rel_008", "rel_009", "rel_012"]], ["causes", ["event_boat>event_silence", "event_call>event_boat"]]] as [Lens, string[]][])("%s", (lens, expected) => expect(ids(lensed(lens))).toEqual(expected));
  it("blood shows the loss, the betrayal and who was affected", () => {
    const v = lensed("blood");
    expect(ids(v)).toContain("rel_011");
    for (const id of ["char_father", "char_girl", "char_mother", "char_spouse_infected"]) expect(v.cards.has(id)).toBe(true);
  });
  it("mystery shows what is missing or unknown", () => expect([...lensed("mystery").cards]).toEqual(expect.arrayContaining(["char_father", "char_sibling", "char_neighbour_hills"])));
  it("never has a thread without both its cards", () => {
    for (const lens of LENSES) for (const depth of [1, 2, 3, Infinity]) for (const focus of [null, ...graph.cards.keys()]) {
      const { shown, lit } = look(graph, { lens, depth, focus });
      for (const v of [shown, lit]) for (const t of v?.threads ?? []) expect(v!.cards.has(t.from) && v!.cards.has(t.to)).toBe(true);
      for (const id of lit?.cards ?? []) expect(shown.cards.has(id)).toBe(true);
    }
  });
});

describe("focus and depth", () => {
  const all = { cards: new Set(graph.cards.keys()), threads: graph.threads };
  it("opens on the two leads and their direct relations", () => {
    const { shown, lit } = look(graph, { lens: "all", depth: 1, focus: null });
    expect(lit).toBeNull();
    for (const id of ["char_hero", "char_girl", "char_father", "char_friend", "event_boat"]) expect(shown.cards.has(id)).toBe(true);
    for (const id of ["char_spouse_infected", "group_bait", "event_birds"]) expect(shown.cards.has(id)).toBe(false);
  });
  it("from an event, one step is its people, its cause and its result", () => expect([...within(["event_boat"], 1, all).cards].sort()).toEqual(["char_father", "char_girl", "char_hero", "char_mother", "event_boat", "event_call", "event_silence"]));
  it("reaches further with every step", () => {
    const n = [1, 2, 3].map((d) => within(["char_sibling"], d, all).cards.size);
    expect(n[0]).toBe(2); expect(n[1]).toBeGreaterThan(n[0]!); expect(n[2]).toBeGreaterThanOrEqual(n[1]!);
  });
  it("folds a group: members leave, their threads go to the tarp", () => {
    const v = fold(graph, all, new Set(["group_neighbours"]));
    expect(v.cards.has("char_hero")).toBe(false);
    expect(v.threads.find((t) => t.id === "rel_008")).toMatchObject({ from: "group_neighbours", to: "char_love" });
    expect(ids(v)).not.toContain("rel_001"); // both ends are inside
  });
});

test.each([1, 100])("the reader's wall holds no secret at chapter %i, through any lens", (chapter) => {
  const g = buildGraph(visibleCodex(codex, { mode: "reader", chapter }), chapter);
  const seen = LENSES.map((lens) => { const v = look(g, { lens, depth: Infinity, focus: null }).shown; return JSON.stringify([[...v.cards].map((id) => g.cards.get(id)), v.threads]); }).join().toLowerCase();
  expect(secretTexts(codex, chapter).filter((s) => seen.includes(JSON.stringify(s).slice(1, -1).toLowerCase()))).toEqual([]);
  expect(throughLens(g, "secrets").threads).toEqual([]);
});

describe("layout", async () => {
  const places = await firstLayout(graph, new Elk());
  const box = (g: Graph, id: string, at = places): Box => { const c = g.cards.get(id)!; return c.kind === "tarp" ? tarpBox(g, c, at, false, () => true) : boxOf(c, at[id]!); };
  const big = buildGraph(bigCodex(), null);
  it.each([["the layout engine", graph, places], ["the plain layout", graph, plainLayout(graph)], ["the plain layout, very large story", big, plainLayout(big)]] as const)("%s places everything, and nothing covers anything else", (_, g, at) => {
    const cards = [...g.cards.values()], hits: string[] = [];
    for (const [i, a] of cards.entries()) for (const b of cards.slice(i + 1)) {
      if (a.groupId === b.id || b.groupId === a.id) continue;
      const p = box(g, a.id, at), q = box(g, b.id, at);
      if (p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h) hits.push(`${a.id} ${b.id}`);
    }
    expect(hits).toEqual([]);
  });
  it("runs causes from left to right", () => { expect(places.event_call!.x).toBeLessThan(places.event_boat!.x); expect(places.event_boat!.x).toBeLessThan(places.event_silence!.x); });
  it("puts a new card on the shelf, and moves no other card", () => {
    const { char_dog: _gone, ...old } = places;
    const { all, shelf } = shelve(graph, old);
    expect([...shelf]).toEqual(["char_dog"]);
    for (const [id, p] of Object.entries(old)) expect(all[id]).toEqual(p);
    expect(all.char_dog!.y).toBeGreaterThan(Math.max(...Object.values(old).map((p) => p.y)));
  });
});

describe("threads", () => {
  const from = { x: -110, y: 0, w: 220, h: 312 }, to = { x: 690, y: 0, w: 220, h: 312 };
  const at = (more = {}) => hang({ a: { x: 0, y: 0 }, b: { x: 800, y: 0 }, from, to, fan: 0, loose: false, ...more }, "solid");
  it("hangs down in the middle, more when it is longer", () => {
    expect(at().middle.y).toBeGreaterThan(20);
    expect(hang({ a: { x: 0, y: 0 }, b: { x: 300, y: 0 }, from: null, to: null, fan: 0, loose: false }, "solid").middle.y).toBeLessThan(at().middle.y);
  });
  it("puts the arrowhead outside the card", () => expect(at().tip.x).toBeLessThanOrEqual(690));
  it("spreads threads like a fan", () => expect(at({ fan: 1 }).middle.y).toBeGreaterThan(at().middle.y + 20));
  it("keeps its label off other cards", () => { const c = { x: 330, y: 0, w: 140, h: 200 }, p = at({ avoid: [c] }).middle; expect(p.x < 330 || p.x > 470).toBe(true); });
  it("never draws nonsense, even between two pins at one place", () => { for (const k of Object.values(LOOK)) expect(hang({ a: { x: 5, y: 5 }, b: { x: 5, y: 5 }, from, to, fan: 0, loose: true }, k.pattern).paths.join()).not.toMatch(/NaN|Infinity/); });
  it("tells kinds apart without colour", () => {
    const same = [["kills", "causes-loss", "betrays"], ["friend", "protects", "saves"], ["distrusts", "owes"], ["leads", "belongs"]];
    const looks = Object.entries(LOOK).filter(([k]) => !same.some((s) => s.slice(1).includes(k))).map(([, l]) => [l.pattern, DASH[l.pattern], l.symbol, l.width].join());
    expect(new Set(looks).size).toBe(looks.length);
  });
});
