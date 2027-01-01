import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { atlasOf, atStep, besideStep, blocked, boxOf, eyeGroups, findOn, fromGps, Gps, HOUSE_CARD, measure, nextDoor, PICTURE, seenFrom, sideOf, stepOf, STEPS, toGps } from "../../src/data/atlas.ts";
import type { Codex } from "../../src/data/schema.ts";
import { visibleCodex } from "../../src/data/visibility.ts";
import { COAST, ground, inland } from "../../src/map/land.ts";
import { firstCodex } from "../helpers.ts";

const gps = Gps.parse(JSON.parse(readFileSync(new URL("../gps-sample.json", import.meta.url), "utf8")));
/** The cards of the street, with one hidden house and one hidden picture. */
function street(): Codex {
  const c = firstCodex(), model = c.places[0]!, people = [["place_bar", "char_friend"], ["place_flat", "char_girl"], ["place_neighbour_home", "char_hero"]] as const;
  for (const id of new Set([...Object.values(HOUSE_CARD), "place_steps", "place_rooftops"])) c.places.push({ ...model, id, label: id, name: null, sample: false, reveal: id === "place_bar" ? "author" : "public", residents: people.filter(([p]) => p === id).map(([, characterId]) => ({ characterId, role: "lives" as const })), images: [] });
  for (const [n, src] of Object.entries(PICTURE)) c.places.find((p) => p.id === src.split("/")[0])!.images.push({ src: `${src}.webp`, alt: src, kind: "scene", reveal: n === "24" ? "author" : "public", label: null, note: null, chapters: [], onPages: null, people: [] });
  return c;
}
const codex = street(), atlas = atlasOf(gps, codex, true), stop = (id: string) => atlas.stops.find((s) => s.id === id)!, eye = (n: number) => atlas.eyes.find((e) => e.image === n)!;

describe("the exact positions", () => {
  it("every point of the file is within 10 cm of its GPS point", () => {
    const all = [...gps.places.flatMap((p) => [p.place, p.camera]), ...gps.homes.map((h) => h.place), ...gps.city.map((c) => c.place)].filter((p) => p !== null);
    expect(all.length).toBeGreaterThan(80);
    for (const p of all) { const at = fromGps(p.lat, p.lng); expect(Math.hypot(at.e - p.east, at.n - p.north), JSON.stringify(p)).toBeLessThan(0.1); const back = toGps(at); expect(back.lat).toBeCloseTo(p.lat, 9); }
  });
  it("212 steps are 106 m long and 31.8 m high", () => { const top = atStep(STEPS); expect(top.n).toBe(106); expect(top.h).toBeCloseTo(31.8); });
  it("the right and the left side are right", () => {
    for (const id of ["place_dock", "place_lift", "place_church", "place_flat", "place_green_door"]) expect(sideOf(stop(id).at), id).toBe("right");
    for (const id of ["place_costa_home", "place_blue_door", "place_neighbour_home", "place_bar"]) expect(sideOf(stop(id).at), id).toBe("left");
    expect(stepOf(stop("place_neighbour_home").at)).toBe(191); expect(stepOf(stop("place_port").at)).toBeNull();
  });
  it("every card has a point or waits, and every picture has its camera", () => { expect(atlas.stops.length + atlas.waiting.length).toBe(codex.places.length + 1); expect(atlas.waiting.map((p) => p.id)).toEqual(["place_dry"]); expect(atlas.eyes).toHaveLength(32); });
  it("cameras on the same point share one sign", () => expect(eyeGroups(atlas.eyes).filter((g) => g.length > 1).map((g) => g.map((e) => e.image))).toEqual([[5, 6]]));
});

describe("what can be seen", () => {
  it("from Viola's window: the door of the house across the street, but not the plaque on the dock wall", () => {
    const from = eye(30).at; expect(blocked(atlas, from, { ...stop("place_neighbour_home").at, h: 29.6 })).toBeNull(); expect(blocked(atlas, from, { e: -6.4, n: -6.6, h: 1.4 })).not.toBeNull();
  });
  it("cameras outside see their own place", () => { for (const n of [2, 3, 5, 9, 10, 11, 12, 16, 18, 19, 21]) { const e = eye(n); expect(blocked(atlas, e.at, { ...e.to, h: e.to.h + 0.9 }), e.title).toBeNull(); } });
  it("a house stands in the way", () => { expect(blocked(atlas, { e: 0, n: 30, h: 10 }, { e: -20, n: 30, h: 11 })).toBe("Neighbours' house"); expect(seenFrom(atlas, eye(3).at).some((s) => s.free)).toBe(true); });
});

describe("tools", () => {
  it("measures", () => { const m = measure(stop("place_neighbour_home").at, stop("place_flat").at); expect(m.metres).toBeCloseTo(13.93, 1); expect(m.steps).toBe(26); });
  it("finds people, places, steps and GPS points", () => {
    expect(findOn(atlas, codex, "step 120")[0]!.at).toEqual(atStep(120)); expect(findOn(atlas, codex, "213")).toEqual([]);
    expect(findOn(atlas, codex, "44.40454, 8.8984686")[0]!.at!.n).toBeCloseTo(60, 1); expect(findOn(atlas, codex, "flat")[0]!.stop).toBe("place_flat"); expect(findOn(atlas, codex, "  ")).toEqual([]);
  });
  it("knows the neighbours", () => { expect(nextDoor(atlas.stops, stop("place_neighbour_home")).up!.id).toBe("place_green_door"); expect(besideStep(atlas, codex, 200).right).toEqual(["place_green_door"]); });
});

it("a reader gets no hidden place, resident, camera or search result", () => {
  const seen = visibleCodex(codex, { mode: "reader", chapter: 100 }), open = atlasOf(gps, seen, false), text = JSON.stringify([open.stops, open.eyes, open.waiting]);
  expect(text).not.toMatch(/place_bar|Lanterna|green_door\/kitchen/); expect(open.eyes).toHaveLength(29); expect(findOn(open, seen, "bar")).toEqual([]);
  expect(besideStep(open, seen, 206).left).toEqual([]);
});

describe("the drawn land", () => {
  it("lies under the street and the houses", () => { for (let n = 1; n < 106; n += 3) for (const e of [-11, -3, 0, 3, 11]) expect(ground(e, n), `${e} ${n}`).toBeLessThan(n * 0.3); for (const b of gps.buildings.filter((b) => b.named)) { const x = boxOf(b); expect(inland((x.e0 + x.e1) / 2, (x.n0 + x.n1) / 2), b.id).toBeGreaterThan(0); } });
  it("puts land places on land, and the sea and the ship in the water", () => {
    const ways = atlas.lines, road = ways.find((l) => l.id === "lane")!.points, track = ways.find((l) => l.id === "funicular")!.points, end = (id: string) => gps.city.filter((c) => c.codexId === id).map((c) => c.place!);
    expect(Math.hypot(road[0]!.e, road[0]!.n)).toBeLessThan(15); expect(Math.hypot(road.at(-1)!.e - end("place_port")[0]!.east, road.at(-1)!.n - end("place_port")[0]!.north)).toBeLessThan(30);
    expect(end("place_funicular")[0]!.north).toBeGreaterThan(106); for (const [i, p] of [[0, track[0]!], [1, track.at(-1)!]] as const) expect(Math.hypot(p.e - end("place_funicular")[i]!.east, p.n - end("place_funicular")[i]!.north)).toBeLessThan(1);
    for (const c of gps.city.filter((c) => c.place && c.codexId !== "place_sea")) expect(inland(c.place!.east, c.place!.north), c.name).toBeGreaterThan(0);
    for (const l of gps.lines.filter((l) => l.id !== "street")) for (const [lat, lng] of l.points) { const p = fromGps(lat, lng); expect(inland(p.e, p.n), l.id).toBeGreaterThan(0); }
    for (const p of [[0, -500], [0, -3000], [940.6, 723.1]] as const) expect(inland(p[0], p[1])).toBeLessThan(0); expect(COAST.length).toBeGreaterThan(20);
  });
});
