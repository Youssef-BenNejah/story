import { expect, it } from "vitest";
import { buildGraph, look } from "../../src/board/graph.ts";
import { boxOf, type Box } from "../../src/board/layout.ts";
import { along, places, plate, routes, spread } from "../../src/board/routes.ts";
import { tidy } from "../../src/board/tidy.ts";
import { firstCodex } from "../helpers.ts";

const graph = buildGraph(firstCodex(), null), spots = await tidy(graph);
const at = (id: string): Box => boxOf(graph.cards.get(id)!, spots[id]!);
const single = [...graph.cards.values()].filter((c) => c.kind !== "tarp");
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

it("gives every card a place, and no card covers another", () => {
  expect(Object.keys(spots).sort()).toEqual([...graph.cards.values()].filter((c) => c.kind !== "tarp" || ![...graph.cards.values()].some((m) => m.groupId === c.id)).map((c) => c.id).sort());
  single.forEach((a, i) => single.slice(i + 1).forEach((b) => expect(hit(at(a.id), at(b.id)), `${a.id} and ${b.id}`).toBe(false)));
});
it("gives the same wall every time", async () => expect(await tidy(graph)).toEqual(spots));
const threads = look(graph, { lens: "all", depth: 3, focus: null }).shown.threads, ways = routes(graph, threads, at, []);
it("draws every thread, and never nonsense", () => {
  expect(ways.size).toBe(threads.length);
  expect(JSON.stringify([...ways.values()])).not.toMatch(/null/); // NaN and Infinity become null
});
it("gives each thread its own place on the edge of a card", () => {
  const ends = threads.map((t) => ({ card: t.from, p: ways.get(t.id)!.a })).concat(threads.map((t) => ({ card: t.to, p: ways.get(t.id)!.b })));
  ends.forEach((e, i) => ends.slice(i + 1).forEach((f) => { if (e.card === f.card) expect(Math.hypot(e.p.x - f.p.x, e.p.y - f.p.y)).toBeGreaterThan(5); }));
});
it("keeps arrows apart that want the same spot", () => { const s = spread([50, 50, 50], 0, 200, 40).sort((a, b) => a - b); expect(s[1]! - s[0]!).toBeGreaterThanOrEqual(39); expect(s[2]! - s[1]!).toBeGreaterThanOrEqual(39); });
it("has a word for every thread, and free words never cover each other", () => {
  const cards = single.map((c) => at(c.id)), words = places(threads, ways, cards, 30);
  expect(words.size).toBe(threads.length);
  const free = threads.filter((t) => words.get(t.id)!.free).map((t) => { const s = words.get(t.id)!, p = along(ways.get(t.id)!, s.t), z = plate(t, 30); return { x: p.x + s.dx - z.w / 2, y: p.y + s.dy - z.h / 2, w: z.w, h: z.h }; });
  expect(free.length).toBeGreaterThan(threads.length / 2);
  free.forEach((a, i) => { free.slice(i + 1).forEach((b) => expect(hit(a, b)).toBe(false)); cards.forEach((c) => expect(hit(a, c)).toBe(false)); });
});
it("never hides an arrow behind its own word, also between two close cards", () => {
  const line = { a: { x: 0, y: 0 }, b: { x: 160, y: 0 }, c: { x: 50, y: 0 }, d: { x: 110, y: 0 } }, one = threads.find((t) => t.kind === "cause")!;
  const s = places([one], new Map([[one.id, line]]), [{ x: -300, y: -90, w: 300, h: 180 }, { x: 160, y: -90, w: 300, h: 180 }], 34).get(one.id)!;
  expect(Math.abs(s.dy)).toBeGreaterThanOrEqual(plate(one, 34).h / 2);
});
it("a chosen card lights only its own threads", () => {
  for (const id of ["char_hero", "char_mother", "event_boat"]) {
    const lit = look(graph, { lens: "all", depth: 1, focus: id }).lit!;
    expect(lit.threads.length).toBeGreaterThan(0);
    for (const t of lit.threads) expect([t.from, t.to]).toContain(id);
    expect(lit.threads.length).toBe(graph.threads.filter((t) => t.from === id || t.to === id).length);
  }
});
