// Makes the houses, the steps and the landmarks out of simple boxes. Every size comes from the GPS file or from the measured street.
import * as THREE from "three";
import { boxOf, roofOf, type Building } from "../data/atlas.ts";
import { chance } from "./land.ts";

/** The colours of the drawing. They are approved for the map only. */
export const INKS = { ochre: "#D79A3C", coral: "#D9705A", green: "#2F6B4F", amber: "#FFB347", sea: "#1F5F7A", storm: "#2B4A55", night: "#14233A", slate: "#5B6670", rust: "#9A4A2A", lift: "#E3B23C", door: "#2C5A86", pale: "#EBCB82", yellow: "#E0AE4A", brick: "#B5654C", cream: "#EFE4CC", stone: "#B9B3A4", stoneDark: "#8E8A7E", ridge: "#C9743F", brown: "#6A4630", glass: "#31464C", ink: "#1C2A2C", white: "#F4F1E8" };
const WALL: Record<string, string> = { ochre: INKS.ochre, coral: INKS.coral, "pale yellow": INKS.pale, "ochre yellow": INKS.yellow, yellow: INKS.pale, "faded brick red": INKS.brick, "pale cream": INKS.cream, "glass and grey steel": INKS.slate };
const cache = new Map<string, THREE.Color>();
const color = (hex: string, light = 1) => { const k = `${hex}${light}`; let c = cache.get(k); if (!c) { c = new THREE.Color(hex).multiplyScalar(light); cache.set(k, c); } return c; };

/** Collects flat faces with their colours, so that a whole house is one single mesh. x is east, y is up, z is south. */
export class Maker {
  private at: number[] = []; private normal: number[] = []; private paint: number[] = []; private line: number[] = [];
  face(points: [number, number, number][], hex: string, light = 1) {
    const [a, b, c] = points as unknown as [number[], number[], number[]], u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], v = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const n = new THREE.Vector3(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!).normalize(), t = color(hex, light);
    for (let i = 1; i < points.length - 1; i++) for (const p of [points[0]!, points[i]!, points[i + 1]!]) { this.at.push(...p); this.normal.push(n.x, n.y, n.z); this.paint.push(t.r, t.g, t.b); }
  }
  /** A box between two corners. `edges` draws its ink. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string, edges = false, light = 1) {
    const p = (i: number): [number, number, number] => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
    for (const f of [[4, 5, 7, 6], [1, 0, 2, 3], [0, 4, 6, 2], [5, 1, 3, 7], [6, 7, 3, 2], [0, 1, 5, 4]]) this.face(f.map(p), hex, light);
    if (edges) for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const) this.ink(p(a), p(b));
  }
  ink(...points: [number, number, number][]) { for (let i = 0; i < points.length - 1; i++) this.line.push(...points[i]!, ...points[i + 1]!); }
  /** A roof with rows of slate and a line of orange tiles along its top. */
  gable(x0: number, x1: number, z0: number, z1: number, y: number, rise: number, along: "n" | "e", wall: string, over = 0.4) {
    const turn = (a: number, h: number, b: number): [number, number, number] => (along === "n" ? [a, h, b] : [b, h, a]);
    const [a0, a1, b0, b1] = along === "n" ? [x0, x1, z0, z1] : [z0, z1, x0, x1], mid = (a0 + a1) / 2, half = (a1 - a0) / 2, low = -rise * (over / half), rows = Math.max(3, Math.round(half / 0.9));
    const put = (points: [number, number, number][], hex: string, light: number) => this.face(along === "n" ? points : [...points].reverse(), hex, light);
    for (const s of [-1, 1]) for (let i = 0; i < rows; i++) {
      const t0 = i / rows, t1 = (i + 1) / rows, at = (t: number): [number, number] => [mid + s * (half + over) * (1 - t), y + low + (rise - low) * t + 0.1], [pa, ph] = at(t0), [qa, qh] = at(t1), e = b0 - over, f = b1 + over;
      put(s > 0 ? [turn(pa, ph, f), turn(pa, ph, e), turn(qa, qh, e), turn(qa, qh, f)] : [turn(pa, ph, e), turn(pa, ph, f), turn(qa, qh, f), turn(qa, qh, e)], INKS.slate, (i % 2 ? 1.12 : 0.94) + chance(x0 + i, z0) * 0.12);
      put(s > 0 ? [turn(pa, ph - 0.16, f), turn(pa, ph - 0.16, e), turn(pa, ph, e), turn(pa, ph, f)] : [turn(pa, ph - 0.16, e), turn(pa, ph - 0.16, f), turn(pa, ph, f), turn(pa, ph, e)], INKS.slate, 0.6);
      if (i === 0) { this.ink(turn(pa, ph, e), turn(pa, ph, f)); for (const b of [e, f]) this.ink(turn(pa, ph, b), turn(mid, y + rise + 0.1, b)); }
    }
    for (const [b, flip] of [[b0, true], [b1, false]] as const) { const tri = [turn(a0, y, b), turn(a1, y, b), turn(mid, y + rise, b)]; put(flip ? tri.reverse() : tri, wall, 0.97); }
    const r = 0.16, a = turn(mid - r, y + rise, b0 - over), c = turn(mid + r, y + rise + 0.3, b1 + over);
    this.box(Math.min(a[0], c[0]), a[1], Math.min(a[2], c[2]), Math.max(a[0], c[0]), c[1], Math.max(a[2], c[2]), INKS.ridge);
  }
  /** A wall of `k` corners around a middle: towers, tanks and the lighthouse. */
  round(x: number, z: number, r0: number, r1: number, y0: number, y1: number, k: number, hex: string, edges = true) {
    const p = (i: number, r: number, y: number): [number, number, number] => { const a = (i / k) * Math.PI * 2; return [x + Math.cos(a) * r, y, z - Math.sin(a) * r]; };
    for (let i = 0; i < k; i++) { this.face([p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1)], hex); if (r1 > 0.01) this.face([[x, y1, z], p(i, r1, y1), p(i + 1, r1, y1)], hex); if (edges) this.ink(p(i, r1, y1), p(i + 1, r1, y1)); }
  }
  mesh() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.at, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.paint, 3)); return g; }
  lines() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.line, 3)); return g; }
}

type Opening = { floor: number; n: number };
/** What the files say about the named houses: doors, closed shutters, and the windows that are lit at nine in the evening. */
const KNOWN: Record<string, { door?: { n: number; hex: string }; lit?: Opening[]; shut?: Opening[]; shop?: boolean; rail?: Opening }> = {
  teo: { door: { n: 105.1, hex: INKS.green }, lit: [{ floor: 0, n: 101.75 }], shop: true },
  elvio: { door: { n: 95.5, hex: INKS.brown }, shut: [{ floor: 0, n: 98.5 }] },
  "loredana-agnese": { door: { n: 101.6, hex: INKS.brown }, lit: [{ floor: 1, n: 98 }, { floor: 2, n: 98 }] },
  "ilaria-viola": { door: { n: 78.9, hex: INKS.green }, lit: [{ floor: 2, n: 82.5 }], rail: { floor: 2, n: 82.5 } },
  "blue-door": { door: { n: 60, hex: INKS.door } },
  costa: { door: { n: 49.3, hex: INKS.brown }, lit: [{ floor: 1, n: 45.5 }] },
};
export type Made = { mesh: THREE.BufferGeometry; lines: THREE.BufferGeometry; lit: THREE.BufferGeometry | null };

/** One house. Its windows, chimneys and laundry are decoration; its walls, doors and height are measured. */
export function house(b: Building, before: boolean, all: Building[]): Made {
  const m = new Maker(), lamps = new Maker(), x = boxOf(b), z0 = -x.n1, z1 = -x.n0, r = roofOf(b.id), wall = WALL[b.wall] ?? INKS.pale; let lit = false;
  const light = (...a: Parameters<Maker["box"]>) => { lamps.box(...a); lit = true; };
  if (b.id === "lift-upper") {
    const g = 0.12, e0 = x.e0, e1 = x.e1;
    m.box(e0 - 0.9, x.h0 - 3.2, z0 - 0.3, e1 + 0.3, x.h0, z1 + 0.3, INKS.stone, true);
    for (const a of [e0, e1 - g]) for (const z of [z0, z1 - g]) m.box(a, x.h0, z, a + g, x.h1, z + g, INKS.slate);
    for (const y of [x.h0 + 2.3, x.h1 - 0.15]) m.box(e0, y, z0, e1, y + 0.15, z1, INKS.slate, true);
    m.box(e0 - 0.06, x.h0, -45.4, e0, x.h0 + 2.1, -44.5, INKS.lift, true); m.box(e0 - 0.1, x.h0 + 1.1, -45.25, e0 - 0.05, x.h0 + 1.9, -44.65, INKS.glass);
    if (!before) m.box(e0 - 0.13, x.h0 + 1.3, -45.05, e0 - 0.1, x.h0 + 1.75, -44.75, INKS.white);
    light(e0 + 0.5, x.h1 - 0.3, z0 + 0.5, e1 - 0.5, x.h1 - 0.2, z1 - 0.5, INKS.amber);
    return { mesh: m.mesh(), lines: m.lines(), lit: lamps.mesh() };
  }
  if (b.id === "church-tower") {
    const e = (x.e0 + x.e1) / 2, z = (z0 + z1) / 2, w = (x.e1 - x.e0) / 2;
    m.box(x.e0, x.h0, z0, x.e1, x.h1, z1, wall, true);
    for (const y of [x.h0 + 9.4, x.h1 - 0.35]) m.box(x.e0 - 0.16, y, z0 - 0.16, x.e1 + 0.16, y + 0.28, z1 + 0.16, INKS.cream, true, 0.9);
    for (const s of [-1, 1]) { m.box(e + s * w - 0.03, x.h1 - 3.6, z - 0.5, e + s * w + 0.03, x.h1 - 1.2, z + 0.5, INKS.glass); m.box(e - 0.5, x.h1 - 3.6, z + s * w - 0.03, e + 0.5, x.h1 - 1.2, z + s * w + 0.03, INKS.glass); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * (Math.PI / 2), c = ((i + 1) / 4) * (Math.PI / 2); m.round(e, z, Math.cos(a) * 1.3, Math.max(0.05, Math.cos(c) * 1.3), x.h1 + Math.sin(a) * 1.35, x.h1 + Math.sin(c) * 1.35, 10, INKS.slate, false); }
    m.box(e - 0.05, x.h1 + 1.3, z - 0.05, e + 0.05, x.h1 + 2.3, z + 0.05, INKS.ink); m.box(e - 0.3, x.h1 + 1.8, z - 0.05, e + 0.3, x.h1 + 1.9, z + 0.05, INKS.ink);
    return { mesh: m.mesh(), lines: m.lines(), lit: null };
  }
  // The walls go down into the slope, so that no gap shows under them.
  const deep = b.id === "workshop" || b.id === "yellow-house" ? 1.4 : ((x.n1 - x.n0) / 2) * 0.3 + 1.5;
  m.box(x.e0, x.h0 - deep, z0, x.e1, x.h1, z1, wall, true);
  m.gable(x.e0, x.e1, z0, z1, x.h1, r.rise, r.along, wall);
  const win = (side: number, e: number, y: number, n: number, open: boolean, on: boolean, railed = false) => {
    const a = (d: number) => [Math.min(e, e + side * d), Math.max(e, e + side * d)] as const, [g0, g1] = a(0.05), [s0, s1] = a(0.13);
    m.box(g0, y - 0.62, -n - 0.48, g1, y + 0.68, -n + 0.48, INKS.glass);
    m.box(s0, y - 0.74, -n - 0.62, s1, y - 0.62, -n + 0.62, INKS.cream, false, 0.86);
    if (open) for (const k of [-1, 1]) m.box(s0, y - 0.62, -n + (k < 0 ? -1 : 0.5), s1, y + 0.7, -n + (k < 0 ? -0.5 : 1), INKS.green); else m.box(s0, y - 0.62, -n - 0.5, s1, y + 0.7, -n + 0.5, INKS.green);
    if (on) { const [l0, l1] = a(0.09); light(l0, y - 0.56, -n - 0.43, l1, y + 0.62, -n + 0.43, INKS.amber); }
    if (railed) { const [q0, q1] = a(0.5); m.box(q0, y - 0.66, -n - 0.7, q1, y - 0.6, -n + 0.7, INKS.ink); for (let i = 0; i <= 6; i++) m.box(side > 0 ? q1 - 0.05 : q0, y - 0.6, -n - 0.7 + i * 0.226, side > 0 ? q1 : q0 + 0.05, y + 0.2, -n - 0.65 + i * 0.226, INKS.ink); }
  };
  if (b.id === "church") {
    const e = x.e0, z = (z0 + z1) / 2, y = x.h0;
    for (let i = 0; i < 5; i++) m.box(e - 0.35 * (5 - i), y - 0.05, z - 1.7, e, y + 0.15 * (i + 1), z + 1.7, INKS.stone, i === 0);
    m.box(e - 0.1, y + 0.75, z - 1, e, y + 4.2, z + 1, INKS.brown, true); m.box(e - 0.13, y + 0.75, z - 0.04, e - 0.1, y + 4.2, z + 0.04, INKS.ink);
    for (let i = 0; i < 8; i++) { const a0 = (i / 8) * Math.PI, a1 = ((i + 1) / 8) * Math.PI, p = (a: number, q: number): [number, number, number] => [e - 0.09, y + 4.2 + Math.sin(a) * q, z + Math.cos(a) * q]; m.face([p(a0, 1.05), p(a1, 1.05), p(a1, 0), p(a0, 0)], INKS.glass); m.face([p(a0, 1.3), p(a1, 1.3), p(a1, 1.05), p(a0, 1.05)], INKS.stoneDark); }
    for (let i = 0; i < 12; i++) { const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2, p = (a: number, q: number, o: number): [number, number, number] => [e - o, y + 7.6 + Math.sin(a) * q, z + Math.cos(a) * q]; m.face([p(a0, 0.85, 0.06), p(a1, 0.85, 0.06), [e - 0.06, y + 7.6, z]], INKS.stoneDark); m.face([p(a0, 0.7, 0.09), p(a1, 0.7, 0.09), [e - 0.09, y + 7.6, z]], INKS.white); }
    m.box(e - 0.12, y + 7.58, z - 0.04, e - 0.1, y + 8.1, z + 0.04, INKS.ink); m.box(e - 0.12, y + 7.56, z - 0.04, e - 0.1, y + 7.64, z + 0.4, INKS.ink);
    for (let i = 0; i < 9; i++) m.box(e - 0.1, x.h1 - 0.5, z0 + 0.35 + i * 0.86, e, x.h1 - 0.1, z0 + 0.72 + i * 0.86, INKS.stoneDark);
    m.box(e - 0.35, x.h1 + 2.5, z - 0.06, e - 0.23, x.h1 + 4, z + 0.06, INKS.ink); m.box(e - 0.35, x.h1 + 3.3, z - 0.45, e - 0.23, x.h1 + 3.42, z + 0.45, INKS.ink);
    for (let i = 0; i < 4; i++) for (const s of [z0, z1]) m.box(x.e0 + 3.4 + i * 2.3, y + 4, Math.min(s, s + Math.sign(s - z) * 0.07), x.e0 + 4.2 + i * 2.3, y + 6.2, Math.max(s, s + Math.sign(s - z) * 0.07), INKS.glass);
  } else if (b.id === "workshop") {
    const z = z1; m.box(5, 0, z, 7.8, 2.8, z + 0.05, INKS.ink); // the doors look at the sea, open
    for (const [a, c] of [[3.6, 5], [7.8, 9.2]] as const) m.box(a, 0.05, z + 0.03, c, 2.75, z + 0.14, INKS.green, true);
    light(5.9, 2.2, z + 0.06, 6.9, 2.5, z + 0.1, INKS.amber);
    m.box(x.e0 - 0.06, 4.05, 1.15, x.e0, 5.15, 2.05, INKS.glass); for (const q of [0.7, 2.05]) m.box(x.e0 - 0.12, 4.05, q, x.e0, 5.15, q + 0.45, INKS.green);
    m.box(8.6, 5.2, 1.4, 9.3, 7.3, 2, INKS.rust, true, 1.1);
  } else if (b.id === "yellow-house") { for (const n of [0.2, 2.9]) { win(1, x.e1, 3.9, n, true, false); win(1, x.e1, 1.4, n, true, false); } m.box(-13.4, 0, z1, -12.4, 2.1, z1 + 0.06, INKS.green, true); }
  else {
    const k = KNOWN[b.id] ?? {}, mid = (x.n0 + x.n1) / 2, w = x.n1 - x.n0, seed = Math.round(x.n0 * 7 + x.e0), street = x.e0 < 0 ? x.e1 : x.e0, back = x.e0 < 0 ? x.e0 : x.e1, out = x.e0 < 0 ? 1 : -1;
    const door = k.door ?? { n: mid - w / 4, hex: [INKS.brown, INKS.green, INKS.rust][seed % 3]! }, foot = Math.max(0, door.n) * 0.3, is = (list: Opening[] | undefined, floor: number, n: number) => Boolean(list?.some((o) => o.floor === floor && Math.abs(o.n - n) < 0.4));
    for (let f = 0; f < (b.floors ?? 1); f++) for (const n of [mid - w / 4, mid + w / 4]) {
      const y = x.h0 + f * 3.2 + (f ? 1.8 : 2.1);
      if (k.shop && f === 0 && n < mid) { m.box(street, y - 1.2, -n - 1.3, street + out * 0.12, y + 1, -n + 1.3, INKS.green); m.box(street, y - 0.7, -n - 1.1, street + out * 0.16, y + 0.8, -n + 1.1, INKS.glass); light(street, y - 0.65, -n - 1.05, street + out * 0.18, y + 0.75, -n + 1.05, INKS.amber); }
      else if (!(f === 0 && Math.abs(n - door.n) < 1.3)) win(out, street, y, n, !is(k.shut, f, n) && (Boolean(k.lit) || chance(seed + f, n) > 0.16), is(k.lit, f, n), k.rail?.floor === f && Math.abs(k.rail.n - n) < 0.4);
      win(-out, back, y, n, chance(seed + f * 3, n + 2) > 0.3, false);
    }
    // A wall with no house beside it has windows too.
    for (const south of [true, false]) {
      const edge = south ? x.n0 : x.n1; if (all.some((o) => { const q = boxOf(o); return o.id !== b.id && q.e0 < 0 === x.e0 < 0 && Math.abs((south ? q.n1 : q.n0) - edge) < 0.3; })) continue;
      const z = -edge, o = south ? 1 : -1, slab = (d0: number, d1: number, e0: number, y0: number, e1: number, y1: number, hex: string, k = 1) => m.box(e0, y0, Math.min(z + o * d0, z + o * d1), e1, y1, Math.max(z + o * d0, z + o * d1), hex, false, k);
      for (let f = 0; f < (b.floors ?? 1); f++) for (const e of [x.e0 + 2.2, x.e0 + 6.8]) { const y = x.h0 + f * 3.2 + 1.9, shut = chance(seed + f, e + edge) < 0.3; slab(0, 0.05, e - 0.48, y - 0.62, e + 0.48, y + 0.68, INKS.glass); slab(0, 0.13, e - 0.62, y - 0.74, e + 0.62, y - 0.62, INKS.cream, 0.86); if (shut) slab(0, 0.13, e - 0.5, y - 0.62, e + 0.5, y + 0.7, INKS.green); else for (const k of [-1, 0.5]) slab(0, 0.13, e + k, y - 0.62, e + k + 0.5, y + 0.7, INKS.green); }
    }
    const [d0, d1] = [Math.min(street, street + out * 0.1), Math.max(street, street + out * 0.1)];
    m.box(d0, foot - 0.5, -door.n - 0.62, d1, foot + 2.3, -door.n + 0.62, INKS.stone); m.box(d0 - 0.03, foot, -door.n - 0.46, d1 + 0.03, foot + 2.1, -door.n + 0.46, door.hex, true);
    m.box(d0, x.h1 - 0.35, z0, d1, x.h1 - 0.1, z1, INKS.cream); for (let f = 1; f < (b.floors ?? 1); f++) m.box(Math.min(street, street + out * 0.04), x.h0 + f * 3.2 + 0.1, z0, Math.max(street, street + out * 0.04), x.h0 + f * 3.2 + 0.25, z1, INKS.cream, false, 0.95);
    for (let i = 0; i <= seed % 2; i++) { const cx = x.e0 + 2 + chance(seed, i) * 5, cz = z0 + 1.2 + chance(i, seed) * (w - 2.4), cy = x.h1 + r.rise * (1 - Math.abs(cx - (x.e0 + x.e1) / 2) / 4.5); m.box(cx - 0.35, cy - 0.6, cz - 0.3, cx + 0.35, cy + 1.1, cz + 0.3, INKS.ochre, true, 0.9); m.box(cx - 0.45, cy + 1.1, cz - 0.4, cx + 0.45, cy + 1.25, cz + 0.4, INKS.rust); }
  }
  return { mesh: m.mesh(), lines: m.lines(), lit: lit ? lamps.mesh() : null };
}

/** The dock, the walls, the church square, the handrail, the lamps and the laundry. */
export function stones(before: boolean): Made {
  const m = new Maker(), lamps = new Maker();
  m.box(-1, -4, 0, 12, 0, 13, INKS.stone, true); // the dock: east -1 to 12, 13 m to the open sea
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const s = 0.9 + chance(i, j) * 0.2; m.box(-0.9 + i * 2.15, 0, 4.3 + j * 1.24, 1.15 + i * 2.15, 0.03, 5.45 + j * 1.24, INKS.stone, false, s); }
  m.box(-7.6, -4, -0.5, -6.5, 2.2, 13, INKS.stoneDark, true); m.box(-6.5, -4, -0.5, -1, 0, 3, INKS.stone, true); m.box(-6.5, 0, -0.5, -2.5, 2.2, 0.1, INKS.stoneDark, true);
  if (!before) m.box(-6.5, 1.1, 6.3, -6.44, 1.6, 6.95, INKS.white, true);
  m.box(2.5, 0, -4, 11.5, 5, -3.6, INKS.stoneDark, true); m.box(2.5, 0, -4, 2.9, 3.2, -0.9, INKS.stoneDark, true); m.box(2.42, 0.75, -2.95, 2.5, 2.65, -2.05, INKS.lift, true);
  m.box(12, -3, 1.4, 80, 0, 4.2, INKS.stone, true, 0.92); m.box(10.2, -2, -0.3, 80, 5, 1.4, INKS.stoneDark, true); for (let i = 0; i < 17; i++) m.box(10.2 + i * 4.1, 5, -0.4, 14.1 + i * 4.1, 5.2, 1.5, INKS.stone, false, 0.9 + chance(i) * 0.2); // the lane and its wall
  // The low wall where no house stands, steps 58 to 88.
  for (let s = 58; s < 88; s += 3) m.box(2.5, s * 0.15 - 1.5, -(s + 3) * 0.5, 3.5, s * 0.15 + 1.35, -s * 0.5, INKS.stoneDark, true, 0.95 + chance(s) * 0.15);
  m.box(2.5, 11.5, -54, 9.6, 15, -46, INKS.stone, true); // church square
  m.box(3.4, 10, -46.2, 9.6, 15.8, -45.9, INKS.stoneDark, true);
  const rail = (i: number): [number, number, number] => [0.55, i * 0.15 + 1, -i * 0.5];
  for (let i = 2; i < 212; i += 5) { const [x, y, z] = rail(i); m.box(x - 0.035, y - 1, z - 0.035, x + 0.035, y, z + 0.035, INKS.rust, false, 0.8); const [, y2, z2] = rail(Math.min(211, i + 5)); for (const [p, q] of [[0.05, 0], [-0.05, 0]] as const) m.face(p > 0 ? [[x + p, y - 0.05, z], [x + p, y2 - 0.05, z2], [x + p, y2 + 0.05, z2], [x + p, y + 0.05, z]] : [[x + p, y2 - 0.05, z2], [x + p, y - 0.05, z], [x + p, y + 0.05, z], [x + p, y2 + 0.05, z2]], INKS.rust, 1 + q); m.face([[x - 0.05, y + 0.05, z], [x + 0.05, y + 0.05, z], [x + 0.05, y2 + 0.05, z2], [x - 0.05, y2 + 0.05, z2]], INKS.rust, 1.15); }
  for (const [n, s] of LAMPS) { const e = s * 2.5, y = n * 0.3 + 3.7, x0 = Math.min(e, e - s * 0.75), x1 = Math.max(e, e - s * 0.75), x = e - s * 0.75; m.box(x0, y + 0.45, -n - 0.03, x1, y + 0.52, -n + 0.03, INKS.ink); m.box(x - 0.17, y, -n - 0.17, x + 0.17, y + 0.4, -n + 0.17, INKS.cream); m.box(x - 0.22, y + 0.38, -n - 0.22, x + 0.22, y + 0.5, -n + 0.22, INKS.ink); lamps.box(x - 0.19, y + 0.02, -n - 0.19, x + 0.19, y + 0.37, -n + 0.19, INKS.amber); }
  return { mesh: m.mesh(), lines: m.lines(), lit: lamps.mesh() };
}
/** Metres north, and the side. The first one stands where picture 10 shows it. */
export const LAMPS: [number, number][] = [[7.6, -1], [19, 1], [33, -1], [43, -1], [56.5, 1], [66, -1], [75, 1], [88.5, -1], [95.2, 1], [103.6, 1]];
/** Shirts and sheets between the houses. They move in the wind. */
export function laundry(): THREE.BufferGeometry {
  const m = new Maker(), colors = [INKS.white, INKS.coral, INKS.pale, INKS.white, INKS.door, INKS.cream];
  for (const [n, up] of [[9.5, 7.4], [18, 7.9], [57.6, 9], [66.5, 7.7], [73, 8.6], [80.4, 7.4], [92, 8.3]] as const) { const y = n * 0.3 + up; m.box(-2.5, y, -n - 0.015, 2.5, y + 0.03, -n + 0.015, INKS.ink); for (let i = 0; i < 6; i++) { const x = -2.1 + i * 0.72, w = 0.36 + chance(i, n) * 0.22, h = 0.55 + chance(n, i) * 0.5; m.face([[x, y - h, -n], [x + w, y - h, -n], [x + w, y, -n], [x, y, -n]], colors[(i + Math.round(n)) % 6]!); } }
  return m.mesh();
}
/** Nico's boat: white with a blue stripe, a small cabin and a high post at the front. About 7 m. */
export function boat(): Made {
  const m = new Maker(), half = (t: number) => (t < 0.62 ? 1.15 - (0.62 - t) * 0.25 : 1.15 * Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.38) ** 2))), rows = 10, y = (t: number) => 0.55 + t * t * 0.5;
  for (let i = 0; i < rows; i++) { const a = i / rows, b = (i + 1) / rows, za = 3.5 - a * 7, zb = 3.5 - b * 7; for (const s of [-1, 1]) for (const [lo, hi, k0, k1, hex] of [[-0.5, 0.12, 0.55, 0.92, INKS.white], [0.12, 0.36, 0.92, 0.97, INKS.door], [0.36, 1, 0.97, 1, INKS.white]] as const) { const p = (t: number, z: number, f: number, k: number): [number, number, number] => [s * half(t) * k, -0.4 + (y(t) + 0.4) * f, z], f0 = (lo + 0.5) / 1.5, f1 = (hi + 0.5) / 1.5, q = [p(a, za, f0, k0), p(b, zb, f0, k0), p(b, zb, f1, k1), p(a, za, f1, k1)]; m.face(s > 0 ? q : q.reverse(), hex); } m.face([[-half(a), y(a) - 0.15, za], [half(a), y(a) - 0.15, za], [half(b), y(b) - 0.15, zb], [-half(b), y(b) - 0.15, zb]], INKS.ochre, 0.8); m.ink([half(a), y(a), za], [half(b), y(b), zb]); m.ink([-half(a), y(a), za], [-half(b), y(b), zb]); }
  m.face([[-half(0) * 0.55, -0.4, 3.5], [half(0) * 0.55, -0.4, 3.5], [half(0), y(0), 3.5], [-half(0), y(0), 3.5]], INKS.white);
  m.box(-0.62, 0.4, -0.6, 0.62, 1.75, 1.1, INKS.white, true); m.box(-0.75, 1.75, -0.75, 0.75, 1.86, 1.25, INKS.door, true); for (const s of [-1, 1]) m.box(Math.min(s * 0.62, s * 0.66), 1.05, -0.3, Math.max(s * 0.62, s * 0.66), 1.5, 0.8, INKS.glass); m.box(-0.45, 1.05, -0.64, 0.45, 1.5, -0.6, INKS.glass);
  m.box(-0.07, 0.6, -3.5, 0.07, 1.9, -3.35, INKS.brown);
  return { mesh: m.mesh(), lines: m.lines(), lit: null };
}

/** The landmarks far from the street. They are drawn around their own point (0, 0). */
export const landmark: Record<string, () => Made> = {
  // The real lighthouse is 77 m tall: two square towers, one on the other.
  lanterna: () => { const m = new Maker(), l = new Maker(); m.box(-9, 0, -9, 9, 6, 9, INKS.stoneDark, true); m.box(-4.6, 6, -4.6, 4.6, 38, 4.6, INKS.cream, true); m.box(-6, 38, -6, 6, 40, 6, INKS.stone, true); m.box(-3.4, 40, -3.4, 3.4, 65, 3.4, INKS.cream, true); m.box(-4.6, 65, -4.6, 4.6, 66.6, 4.6, INKS.stone, true); m.round(0, 0, 2.3, 2.3, 66.6, 72, 10, INKS.glass); m.round(0, 0, 2.7, 0.1, 72, 77, 10, INKS.slate); m.box(-4.65, 26, -2, 4.65, 31, 2, INKS.coral); l.round(0, 0, 2.5, 2.5, 67.2, 71.4, 10, INKS.amber, false); return { mesh: m.mesh(), lines: m.lines(), lit: l.mesh() }; },
  // The hall is 40 by 25 m. The ship is 180 m long and lies north to south, because its front points right when you look from the hall.
  port: () => { const m = new Maker(); m.box(-20, 0, -12.5, 20, 7, 12.5, INKS.stone, true); m.box(-21, 7, -13.5, 21, 7.8, 13.5, INKS.slate, true); for (let i = 0; i < 9; i++) { m.box(20, 1, -11.6 + i * 2.6, 20.2, 6, -9.6 + i * 2.6, INKS.glass); m.box(-18.6 + i * 4.2, 1, 12.5, -15.6 + i * 4.2, 6, 12.7, INKS.glass); }
    for (const [x, z, h] of [[52, 105, 30], [40, -120, 30]] as const) { m.box(x, 0, z, x + 3, h, z + 3, INKS.rust, true); m.box(x + 12, 0, z, x + 15, h, z + 3, INKS.rust, true); m.box(x - 14, h, z + 0.5, x + 44, h + 2.4, z + 2.5, INKS.rust, true); }
    for (let i = 0; i < 26; i++) { const x = -60 - (i % 7) * 15, z = 40 + Math.floor(i / 7) * 9, h = 2.6 * (1 + Math.floor(chance(i) * 3)); m.box(x, 0, z, x + 12, h, z + 2.6 * 2, [INKS.coral, INKS.door, INKS.ochre, INKS.green][i % 4]!, true); } return { mesh: m.mesh(), lines: m.lines(), lit: null }; },
  ferry: () => { const m = new Maker(), hull: [number, number][] = [[-13, -90], [-14, -60], [-14, 50], [-8, 78], [0, 92], [8, 78], [14, 50], [14, -60], [13, -90]]; const band = (y0: number, y1: number, hex: string, k = 1) => { hull.forEach((a, i) => { const b = hull[(i + 1) % hull.length]!; m.face([[a[0] * k, y0, a[1]], [b[0] * k, y0, b[1]], [b[0] * k, y1, b[1]], [a[0] * k, y1, a[1]]], hex); m.ink([a[0] * k, y1, a[1]], [b[0] * k, y1, b[1]]); }); m.face(hull.map(([x, z]) => [x * k, y1, z]), hex, 0.96); };
    band(0, 6, INKS.white); band(6, 9, INKS.door, 1.005); band(9, 14, INKS.white); for (let d = 0; d < 4; d++) { const y = 14 + d * 3.4, a = -80 + d * 5, b = 56 - d * 7; m.box(-12.6, y, a, 12.6, y + 3.4, b, INKS.white, true); for (let i = 0; i < 24; i++) for (const s of [-1, 1]) m.box(Math.min(s * 12.6, s * 12.75), y + 1.1, a + 4 + i * 4.6, Math.max(s * 12.6, s * 12.75), y + 2.3, Math.min(b - 1, a + 7 + i * 4.6), INKS.glass); } m.box(-5, 27, -52, 5, 30, -36, INKS.door, true); return { mesh: m.mesh(), lines: m.lines(), lit: null }; },
  hills: () => { const m = new Maker(); m.box(-9, 0, -9, 9, 7, 9, INKS.stone, true); for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]] as const) m.box(x - 2.5, 0, z - 2.5, x + 2.5, 9, z + 2.5, INKS.stoneDark, true); m.box(-4, 7, -4, 4, 12, 4, INKS.stone, true); return { mesh: m.mesh(), lines: m.lines(), lit: null }; },
  // The colours of the car are those of its picture.
  car: () => { const m = new Maker(), l = new Maker(); m.box(-1.3, 0.4, -4.6, 1.3, 1.9, 4.6, INKS.green, true); m.box(-1.3, 1.9, -4.6, 1.3, 3.1, 4.6, INKS.cream, true); m.box(-1.45, 3.1, -4.8, 1.45, 3.35, 4.8, INKS.slate, true); for (let i = 0; i < 5; i++) { const z = -4.1 + i * 1.7; m.box(-1.34, 2, z, 1.34, 2.9, z + 1.3, INKS.glass); l.box(-1.37, 2.05, z + 0.05, 1.37, 2.85, z + 1.25, INKS.amber); } return { mesh: m.mesh(), lines: m.lines(), lit: l.mesh() }; },
  /** A station of the funicular. The track leaves towards -z. */
  station: () => { const m = new Maker(), l = new Maker(); for (const s of [-1, 1]) m.box(Math.min(s * 2, s * 4.4), -5, -11, Math.max(s * 2, s * 4.4), 0.9, 2, INKS.stone, true); m.box(-5.4, -5, 2, 5.4, 5.4, 11, INKS.cream, true); m.box(-5.5, -5, 1.9, 5.5, 1.2, 11.1, INKS.green, true); m.gable(-5.4, 5.4, 2, 11, 5.4, 2.4, "n", INKS.cream); m.box(-1.9, 0.2, 1.8, 1.9, 4, 1.95, INKS.ink);
    for (const s of [-1, 1]) for (const z of [-10, -4.5, 1]) m.box(s * 4 - 0.12, 0.9, z, s * 4 + 0.12, 4.3, z + 0.24, INKS.green); m.box(-4.9, 4.3, -11.3, 4.9, 4.6, 1.9, INKS.slate, true); for (const s of [-1, 1]) for (const z of [4, 7.5]) { m.box(Math.min(s * 5.4, s * 5.55), 1.8, z, Math.max(s * 5.4, s * 5.55), 3.9, z + 1.5, INKS.glass); l.box(Math.min(s * 5.4, s * 5.6), 1.85, z + 0.05, Math.max(s * 5.4, s * 5.6), 3.85, z + 1.45, INKS.amber); } return { mesh: m.mesh(), lines: m.lines(), lit: l.mesh() }; },
  // Small houses around a square or a narrow lane. Only decoration: which house stands where is not a fact.
  town: () => { const m = new Maker(); for (let i = 0; i < 96; i++) { const a = chance(i) * Math.PI * 2, r = 26 + Math.sqrt(chance(i, 3)) * 150, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8, w = 9 + chance(i, 1) * 8, d = 9 + chance(i, 2) * 8, h = 12 + chance(i, 4) * 14, hex = [INKS.ochre, INKS.coral, INKS.pale, INKS.yellow, INKS.brick][i % 5]!; m.box(x - w / 2, -4, z - d / 2, x + w / 2, h, z + d / 2, hex, true); m.gable(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h, 4, i % 2 ? "n" : "e", hex, 0.8); } return { mesh: m.mesh(), lines: m.lines(), lit: null }; },
  square: () => { const m = new Maker(); m.round(0, 0, 24, 24, -3, 0.6, 24, INKS.cream); m.round(0, 0, 12, 12, 0, 2, 20, INKS.stone); m.round(0, 0, 11, 11, 1.5, 2.2, 20, INKS.sea); m.round(0, 0, 2, 4, 2, 6, 12, INKS.stoneDark); for (let i = 0; i < 70; i++) { const a = (i / 70) * Math.PI * 2 * 3, r = 52 + Math.floor((i / 70) * 3) * 42 + chance(i) * 10, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 15 + chance(i, 1) * 8, h = 18 + chance(i, 4) * 16, hex = [INKS.pale, INKS.cream, INKS.ochre, INKS.coral][i % 4]!; m.box(x - w / 2, -5, z - w / 2, x + w / 2, h, z + w / 2, hex, true); m.gable(x - w / 2, x + w / 2, z - w / 2, z + w / 2, h, 4.5, i % 2 ? "n" : "e", hex, 0.8); } return { mesh: m.mesh(), lines: m.lines(), lit: null }; },
};
/** A tree: round, or an umbrella pine. */
export function tree(kind: "round" | "pine"): THREE.BufferGeometry {
  const m = new Maker(), blob = (x: number, y: number, z: number, r: number, flat: number, hex: string) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.getAttribute("position"); for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map((k): [number, number, number] => { const a = p.getX(i + k), b = p.getY(i + k), c = p.getZ(i + k), s = 1 + chance(Math.round(a * 9), Math.round(b * 9 + c * 5)) * 0.22; return [x + a * s, y + b * s * flat, z + c * s]; }); m.face(v, hex, 0.82 + (v[0]![1] + v[1]![1] + v[2]![1] - 3 * y) / (9 * r) + 0.12); } g.dispose(); };
  m.round(0, 0, 0.14, 0.09, 0, kind === "pine" ? 2.1 : 1, 5, INKS.brown, false);
  if (kind === "pine") { blob(0, 2.3, 0, 1.05, 0.38, "#ffffff"); blob(0.35, 2.55, 0.2, 0.6, 0.4, "#ffffff"); } else { blob(0, 1.5, 0, 0.85, 0.9, "#ffffff"); blob(0.5, 1.15, 0.25, 0.55, 0.85, "#ffffff"); blob(-0.45, 1.2, -0.2, 0.55, 0.85, "#ffffff"); }
  return m.mesh();
}
