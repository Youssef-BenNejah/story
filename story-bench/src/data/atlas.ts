// The exact positions of wiki/places/gps.json, and everything that is calculated from them. Nothing here draws.
// The cards come from a codex that visibility.ts has already filtered, so a hidden card has no point, no name and no camera here.
import { z } from "zod";
import { homesOf, own, type Place } from "./knowledge.ts";
import { nameOf } from "./people.ts";
import type { Codex } from "./schema.ts";

// ---- The form of the file ----
const Num = z.number().finite();
const Spot = z.object({ lat: Num, lng: Num, heightAboveSea: Num.nullable(), east: Num, north: Num, heightAboveDock: Num.nullable() });
const Sight = Spot.extend({ bearing: Num.nullable(), pitch: Num.nullable() });
const Accuracy = z.enum(["exact", "room", "real", "choice", "undecided"]);
const Pair = z.tuple([Num, Num]);
export const Gps = z.object({
  places: z.array(z.object({ image: z.int(), title: z.string(), point: z.string(), place: Spot.nullable(), camera: Sight.nullable(), accuracy: Accuracy })),
  homes: z.array(z.object({ who: z.string(), step: z.string(), point: z.string(), place: Spot, codexIds: z.array(z.string()) })),
  city: z.array(z.object({ name: z.string(), codexId: z.string().nullable(), point: z.string(), place: Spot.nullable(), accuracy: Accuracy })),
  buildings: z.array(z.object({ id: z.string(), name: z.string(), named: z.boolean(), floors: z.int().nullable(), wall: z.string(), roof: z.string(), baseAboveDock: Num, wallHeight: Num, cornersLocal: z.array(Pair).length(4) })),
  lines: z.array(z.object({ id: z.string(), name: z.string(), accuracy: Accuracy, points: z.array(Pair).min(2), lengthMetres: Num })),
});
export type Gps = z.infer<typeof Gps>;
export type Accuracy = z.infer<typeof Accuracy>;
/** Metres east and north of the foot of the steps, and metres above the dock. */
export type Point = { e: number; n: number; h: number };
export type Building = Gps["buildings"][number];

// ---- The formula of the file ----
export const STEPS = 212, DEEP = 0.5, HIGH = 0.15, DOCK = 1.2, HALF = 2.5;
const LAT = 44.404, LNG = 8.8985, PER_LAT = 111120.1, PER_LNG = 79660;
export const toGps = (p: { e: number; n: number }) => ({ lat: LAT + p.n / PER_LAT, lng: LNG + p.e / PER_LNG });
export const fromGps = (lat: number, lng: number) => ({ e: (lng - LNG) * PER_LNG, n: (lat - LAT) * PER_LAT });
export const sayGps = (p: { e: number; n: number }) => { const g = toGps(p); return `${g.lat.toFixed(7)}, ${g.lng.toFixed(7)}`; };
const spot = (s: z.infer<typeof Spot>): Point => ({ e: s.east, n: s.north, h: s.heightAboveDock ?? 0 });
export const climb = (n: number) => Math.min(STEPS, Math.max(0, n / DEEP)) * HIGH;
export const atStep = (step: number): Point => ({ e: 0, n: step * DEEP, h: step * HIGH });
/** The step beside a point. Null when it is not on the street. */
export const stepOf = (p: Point): number | null => Math.abs(p.e) <= 22 && p.n >= -14 && p.n <= 108 ? Math.round(Math.min(STEPS, Math.max(0, p.n / DEEP))) : null;
export const sideOf = (p: Point): "left" | "right" | null => (stepOf(p) === null || Math.abs(p.e) < 1 ? null : p.e < 0 ? "left" : "right");

// ---- Which card, which house, which picture ----
/** The file names no card for these. The names are the same, so nothing is guessed. */
const EXTRA: Record<string, string> = { "The church": "place_church", "The man in the suit": "place_blue_door" };
/** The card of a house. A house without a card belongs to the neighbours: it is drawn, and says nothing. */
export const HOUSE_CARD: Record<string, string> = {
  teo: "place_bar", elvio: "place_neighbour_home", "loredana-agnese": "place_green_door", "ilaria-viola": "place_flat", "blue-door": "place_blue_door", costa: "place_costa_home",
  church: "place_church", "church-tower": "place_church", workshop: "place_dock", "lift-upper": "place_lift",
};
/** The 32 pictures of the file, and the same picture on a card. */
export const PICTURE: Record<number, string> = {
  1: "place_neighbourhood/from-the-top", 2: "place_lift/upper-door", 3: "place_neighbourhood/night", 4: "place_dock/dario-room", 5: "place_neighbour_home/day", 6: "place_neighbour_home/night", 7: "place_bar/inside", 8: "place_port/terminal",
  9: "place_bar/outside", 10: "place_steps/bottom-night", 11: "place_dock/towards-the-sea", 12: "place_dock/before-the-storm", 13: "place_dock/lane", 14: "place_sea/open-sea", 15: "place_lift/open-shaft", 16: "place_church/outside",
  17: "place_church/inside", 18: "place_blue_door/door", 19: "place_rooftops/nine-gulls", 20: "place_rooftops/opposite-elvio", 21: "place_flat/ilaria-window", 22: "place_dock/workshop-looking-in", 23: "place_green_door/landing", 24: "place_green_door/kitchen",
  25: "place_costa_home/living-room", 26: "place_costa_home/bathroom", 27: "place_costa_home/stairs", 28: "place_costa_home/bedroom", 29: "place_neighbour_home/kitchen-through-shutter", 30: "place_flat/viola-window", 31: "place_port/ferry", 32: "place_port/staff-room",
};

export type Stop = { id: string; name: string; place: Place | null; at: Point; more: { at: Point; what: string; accuracy: Accuracy }[]; what: string; accuracy: Accuracy; house: string | null; far: boolean };
export type Eye = { id: string; image: number; title: string; src: string; place: Place; picture: Place["images"][number]; at: Point; to: Point; bearing: number | null; pitch: number; accuracy: Accuracy };
export type Atlas = { stops: Stop[]; waiting: Place[]; eyes: Eye[]; buildings: Building[]; lines: { id: string; name: string; accuracy: Accuracy; points: { e: number; n: number }[] }[] };

/** `mine`: the author also gets the points that have no card, such as the real lighthouse. */
export function atlasOf(gps: Gps, codex: Codex, mine: boolean): Atlas {
  const cards = own(codex.places);
  const stops = cards.flatMap((place): Stop[] => {
    const exact = gps.homes.filter((h) => h.codexIds.includes(place.id) || EXTRA[h.who] === place.id).map((h) => ({ at: spot(h.place), what: h.point, accuracy: "exact" as Accuracy }));
    const city = gps.city.filter((c) => c.codexId === place.id && c.place).map((c) => ({ at: spot(c.place!), what: c.point, accuracy: c.accuracy }));
    // The lift is known by its upper door, on the street.
    const all = [...exact, ...city]; if (place.id === "place_lift") all.reverse();
    const first = all[0]; if (!first) return [];
    const house = Object.keys(HOUSE_CARD).find((b) => HOUSE_CARD[b] === place.id && gps.buildings.some((x) => x.id === b)) ?? null;
    return [{ id: place.id, name: nameOf(place), place, ...first, more: all.slice(1), house, far: stepOf(first.at) === null }];
  });
  if (mine) for (const c of gps.city) if (!c.codexId && c.place) stops.push({ id: "lanterna", name: c.name, place: null, at: spot(c.place), what: c.point, accuracy: c.accuracy, more: [], house: null, far: true });
  const eyes = gps.places.flatMap((p): Eye[] => {
    const src = PICTURE[p.image]; if (!src || !p.place || !p.camera) return [];
    for (const place of cards) { const picture = place.images.find((i) => i.src.replace(/\.\w+$/, "") === src); if (picture) return [{ id: `eye-${p.image}`, image: p.image, title: p.title, src: picture.src, place, picture, at: spot(p.camera), to: spot(p.place), bearing: p.camera.bearing, pitch: p.camera.pitch ?? 0, accuracy: p.accuracy }]; }
    return [];
  });
  return { stops, waiting: cards.filter((p) => !stops.some((s) => s.id === p.id)), eyes, buildings: gps.buildings, lines: gps.lines.map((l) => ({ ...l, points: l.points.map(([lat, lng]) => fromGps(lat, lng)) })) };
}

/** Cameras that stand on the same point share one sign. */
export function eyeGroups(eyes: Eye[]): Eye[][] {
  const groups: Eye[][] = [];
  for (const e of eyes) { const g = groups.find(([a]) => Math.hypot(a!.at.e - e.at.e, a!.at.n - e.at.n, a!.at.h - e.at.h) < 0.3); if (g) g.push(e); else groups.push([e]); }
  return groups;
}

// ---- Measuring ----
export function measure(a: Point, b: Point) {
  const sa = stepOf(a), sb = stepOf(b);
  return { metres: Math.hypot(a.e - b.e, a.n - b.n), steps: sa === null || sb === null ? null : Math.abs(sa - sb), up: b.h - a.h };
}
/** The nearest places below and above on the steps. */
export function nextDoor(stops: Stop[], s: Stop): { down: Stop | null; up: Stop | null } {
  const mine = stepOf(s.at); if (mine === null) return { down: null, up: null };
  const others = stops.filter((o) => o.id !== s.id && o.house && stepOf(o.at) !== null).map((o) => ({ o, d: stepOf(o.at)! - mine }));
  return { down: others.filter((x) => x.d < 0).sort((a, b) => b.d - a.d)[0]?.o ?? null, up: others.filter((x) => x.d > 0).sort((a, b) => a.d - b.d)[0]?.o ?? null };
}
/** Who lives left and right of a step. Only houses whose card this viewer may see. */
export function besideStep(atlas: Atlas, codex: Codex, step: number): { left: string[]; right: string[] } {
  const homes = homesOf(codex), n = step * DEEP, out = { left: [] as string[], right: [] as string[] };
  for (const b of atlas.buildings) {
    const box = boxOf(b), card = HOUSE_CARD[b.id], stop = atlas.stops.find((s) => s.id === card);
    if (!stop || b.id === "church-tower" || n < box.n0 || n > box.n1) continue;
    const people = homes.filter((h) => h.lives?.id === card).map((h) => nameOf(h.person));
    out[box.e0 < 0 ? "left" : "right"].push(...(people.length > 0 ? people : [stop.name]));
  }
  return out;
}

// ---- What can be seen ----
export type Box = { e0: number; e1: number; n0: number; n1: number; h0: number; h1: number };
export const boxOf = (b: Building): Box => { const e = b.cornersLocal.map((c) => c[0]), n = b.cornersLocal.map((c) => c[1]); return { e0: Math.min(...e), e1: Math.max(...e), n0: Math.min(...n), n1: Math.max(...n), h0: b.baseAboveDock, h1: b.baseAboveDock + b.wallHeight }; };
/** How high a roof rises above its walls, and the way its ridge runs. From the measured street. */
export const ROOF: Record<string, { rise: number; along: "n" | "e" }> = { church: { rise: 2.5, along: "e" }, workshop: { rise: 2.6, along: "e" }, "yellow-house": { rise: 2.6, along: "n" }, "church-tower": { rise: 1.35, along: "n" }, "lift-upper": { rise: 0, along: "n" } };
export const roofOf = (id: string) => ROOF[id] ?? { rise: 1.7, along: "n" as const };
function inside(b: Building, p: Point): boolean {
  const x = boxOf(b); if (b.id === "lift-upper") return false; // glass
  if (p.e < x.e0 || p.e > x.e1 || p.n < x.n0 || p.n > x.n1) return false;
  const r = roofOf(b.id), t = r.along === "n" ? Math.abs(p.e - (x.e0 + x.e1) / 2) / ((x.e1 - x.e0) / 2) : Math.abs(p.n - (x.n0 + x.n1) / 2) / ((x.n1 - x.n0) / 2);
  return p.h < x.h1 + r.rise * (1 - t) && p.h > x.h0 - 4;
}
/** Walks along the line in steps of 20 cm. Null: free. Otherwise what stands in the way. */
export function blocked(atlas: Pick<Atlas, "buildings">, a: Point, b: Point): string | null {
  const long = Math.hypot(a.e - b.e, a.n - b.n, a.h - b.h), steps = Math.ceil(long / 0.2), at = (i: number): Point => ({ e: a.e + ((b.e - a.e) * i) / steps, n: a.n + ((b.n - a.n) * i) / steps, h: a.h + ((b.h - a.h) * i) / steps });
  let home = atlas.buildings.find((x) => inside(x, a)) ?? null;
  for (let i = 1; i < steps; i++) {
    const p = at(i), left = long - (i * long) / steps; if (left < 0.6) break; // a door lies in its own wall
    if (Math.abs(p.e) < HALF && p.n > 0 && p.n < STEPS * DEEP && p.h < climb(p.n) - 0.1) return "The steps";
    if (p.e > -7.6 && p.e < -6.5 && p.n > -13 && p.n < 0.5 && p.h < 2.2) return "The dock wall";
    const hit = atlas.buildings.find((x) => inside(x, p)) ?? null;
    if (home && hit !== home) home = null;
    // A window looks out of its own wall: the first metre of its own house is open.
    if (hit && (hit !== home || (i * long) / steps > 1)) return hit.name;
  }
  return null;
}
/** The name of a house only when its card is known. Otherwise it is just a house. */
const sayHouse = (atlas: Atlas, name: string) => { const b = atlas.buildings.find((x) => x.name === name); return b ? atlas.stops.find((s) => s.id === HOUSE_CARD[b.id])?.name ?? "A house" : name; };
export function seenFrom(atlas: Atlas, from: Point): { stop: Stop; free: boolean; by: string | null }[] {
  return atlas.stops.filter((s) => s.house !== null).map((stop) => {
    // A door or a window in the same row of houses faces the same way, so nobody sees it from there.
    if (Math.abs(stop.at.e) > 2 && Math.abs(stop.at.e - from.e) < 0.6 && Math.abs(stop.at.n - from.n) > 1) return { stop, free: false, by: "The same row of houses" };
    const by = blocked(atlas, from, { ...stop.at, h: stop.at.h + 1 }); return { stop, free: by === null, by: by && sayHouse(atlas, by) }; });
}

// ---- Search ----
export type Found = { key: string; text: string; kind: "place" | "person" | "step" | "point"; stop?: string; at?: Point };
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
/** `say` also finds the Arabic names. */
export function findOn(atlas: Atlas, codex: Codex, words: string, say: (s: string) => string = (s) => s): Found[] {
  const q = plain(words); if (!q) return [];
  const gps = /^(-?\d{1,2}[.]\d{3,})\s*[,;،\s]\s*(-?\d{1,3}[.]\d{3,})$/.exec(q);
  if (gps) { const p = fromGps(Number(gps[1]), Number(gps[2])); return Math.hypot(p.e, p.n) < 7000 ? [{ key: "point", text: `${gps[1]}, ${gps[2]}`, kind: "point", at: { ...p, h: climb(p.n) } }] : []; }
  const step = /^(?:step|درجه|الدرجه|درجة|الدرجة)?\s*(\d{1,3})$/.exec(q);
  if (step) return Number(step[1]) <= STEPS ? [{ key: "step", text: `Step ${Number(step[1])}`, kind: "step", at: atStep(Number(step[1])) }] : [];
  const hit = (s: string) => plain(s).includes(q) || plain(say(s)).includes(q);
  const places = atlas.stops.filter((s) => hit(s.name) || (s.place && hit(s.place.label))).map((s): Found => ({ key: s.id, text: s.name, kind: "place", stop: s.id }));
  const people = homesOf(codex).flatMap((h): Found[] => { const p = h.lives ?? h.works; return p && hit(nameOf(h.person)) && atlas.stops.some((s) => s.id === p.id) ? [{ key: h.person.id, text: nameOf(h.person), kind: "person", stop: p.id }] : []; });
  return [...people, ...places].slice(0, 8);
}
