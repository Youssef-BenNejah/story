// Which way every thread goes. Pure. Each thread has its own place on the edge of a card, so threads never pile up on one pin.
import type { Graph, Thread } from "./graph.ts";
import type { Box, Point } from "./layout.ts";
import { LOOK } from "./threads.ts";

export type Route = { a: Point; b: Point; c: Point; d: Point }; // from a to b, bent by c and d
export const along = ({ a, b, c, d }: Route, t: number): Point => {
  const u = 1 - t, p = u * u * u, q = 3 * u * u * t, r = 3 * u * t * t, s = t * t * t;
  return { x: p * a.x + q * c.x + r * d.x + s * b.x, y: p * a.y + q * c.y + r * d.y + s * b.y };
};

type Side = "top" | "right" | "bottom" | "left";
const OUT: Record<Side, Point> = { top: { x: 0, y: -1 }, right: { x: 1, y: 0 }, bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 } };
const GAP = 48, CORNER = 22;
const middle = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const holds = (o: Box, i: Box) => o.x <= i.x && o.y <= i.y && o.x + o.w >= i.x + i.w && o.y + o.h >= i.y + i.h;
const inBox = (p: Point, b: Box, room: number) => p.x > b.x - room && p.x < b.x + b.w + room && p.y > b.y - room && p.y < b.y + b.h + room;

/** Where the line to `goal` leaves the box. */
function leave(box: Box, goal: Point): { side: Side; at: number } {
  const m = middle(box), dx = goal.x - m.x, dy = goal.y - m.y;
  if (Math.abs(dx) * box.h >= Math.abs(dy) * box.w) return { side: dx >= 0 ? "right" : "left", at: m.y + (dx === 0 ? 0 : (dy / Math.abs(dx)) * (box.w / 2)) };
  return { side: dy >= 0 ? "bottom" : "top", at: m.x + (dx / Math.abs(dy)) * (box.h / 2) };
}

/** Places on one edge: in order, as near as possible to where they want to be, and never too close. */
export function spread(wanted: number[], low: number, high: number, gap = GAP): number[] {
  const n = wanted.length, g = n > 1 ? Math.min(gap, (high - low) / (n - 1)) : 0, room = (v: number) => Math.min(high, Math.max(low, v));
  const down = wanted.map(room), up = wanted.map(room);
  for (let i = 1; i < n; i++) down[i] = Math.max(down[i]!, down[i - 1]! + g);
  if (n) down[n - 1] = Math.min(down[n - 1]!, high);
  for (let i = n - 2; i >= 0; i--) down[i] = Math.min(down[i]!, down[i + 1]! - g);
  for (let i = n - 2; i >= 0; i--) up[i] = Math.min(up[i]!, up[i + 1]! - g);
  if (n) up[0] = Math.max(up[0]!, low);
  for (let i = 1; i < n; i++) up[i] = Math.max(up[i]!, up[i - 1]! + g);
  return down.map((v, i) => (v + up[i]!) / 2);
}

/** `blocks` are the photos and tags: a thread bends a little when that keeps it from passing behind one. */
export function routes(graph: Graph, threads: Thread[], boxOf: (id: string) => Box, blocks: { id: string; box: Box }[], careful = true): Map<string, Route> {
  type End = { id: string; card: string; side: Side; at: number; key: number; end: "a" | "b" };
  const edges = new Map<string, End[]>(), ends = new Map<string, { a?: End; b?: End }>();
  const pairs = new Map<string, Thread[]>();
  for (const t of threads) { const key = [t.from, t.to].sort().join("|"), l = pairs.get(key); if (l) l.push(t); else pairs.set(key, [t]); }
  // A tag's face begins under its wire.
  const face = (id: string): Box => { const b = boxOf(id); return graph.cards.get(id)!.kind === "tag" ? { x: b.x, y: b.y + 26, w: b.w, h: b.h - 26 } : b; };

  for (const [key, list] of pairs) {
    const [first, second] = key.split("|") as [string, string], p = face(first), q = face(second);
    const inside = holds(p, q) ? "second" : holds(q, p) ? "first" : null; // a card and the group it lies on
    const outer = inside === "second" ? p : q, inner = inside === "second" ? q : p;
    let sideOf: (card: string) => { side: Side; at: number };
    if (inside) {
      const m = middle(inner), gaps: [Side, number][] = [["left", m.x - outer.x], ["right", outer.x + outer.w - m.x], ["bottom", outer.y + outer.h - m.y]], side = gaps.sort((x, y) => x[1] - y[1])[0]![0];
      sideOf = () => ({ side, at: side === "bottom" ? m.x : m.y });
    } else {
      const a = leave(p, middle(q)), b = leave(q, middle(p));
      sideOf = (card) => (card === first ? a : b);
    }
    const m = middle(p), n = middle(q), long = Math.hypot(n.x - m.x, n.y - m.y) || 1, across = { x: -(n.y - m.y) / long, y: (n.x - m.x) / long };
    list.forEach((t, i) => {
      for (const end of ["a", "b"] as const) {
        const card = end === "a" ? t.from : t.to, { side, at } = sideOf(card), away = (i - (list.length - 1) / 2) * GAP;
        const key = at + away * (OUT[side].x === 0 ? across.x : across.y), e: End = { id: t.id, card, side, at: key, key, end };
        const edge = `${card}|${side}`, l = edges.get(edge);
        if (l) l.push(e); else edges.set(edge, [e]);
        ends.set(t.id, { ...ends.get(t.id), [end]: e });
      }
    });
  }
  for (const list of edges.values()) {
    const { card, side } = list[0]!, b = face(card), flat = OUT[side].x === 0;
    list.sort((x, y) => x.key - y.key || (x.id < y.id ? -1 : 1));
    const low = (flat ? b.x : b.y) + CORNER, high = (flat ? b.x + b.w : b.y + b.h) - CORNER;
    spread(list.map((e) => e.key), low, high).forEach((v, i) => { list[i]!.at = v; });
  }
  const point = (e: End): Point => { const b = face(e.card); return e.side === "top" ? { x: e.at, y: b.y } : e.side === "bottom" ? { x: e.at, y: b.y + b.h } : e.side === "left" ? { x: b.x, y: e.at } : { x: b.x + b.w, y: e.at }; };

  const result = new Map<string, Route>();
  for (const t of threads) {
    const { a: ea, b: eb } = ends.get(t.id)! as { a: End; b: End }, a = point(ea), b = point(eb), long = Math.hypot(b.x - a.x, b.y - a.y), pull = Math.min(long * 0.36, 170);
    const oa = OUT[ea.side], ob = OUT[eb.side], flipA = holds(boxOf(t.from), boxOf(t.to)) ? -1 : 1, flipB = holds(boxOf(t.to), boxOf(t.from)) ? -1 : 1; // a group is reached from inside
    const bent = (off: number): Route => {
      const n = { x: (-(b.y - a.y) / (long || 1)) * off, y: ((b.x - a.x) / (long || 1)) * off };
      return { a, b, c: { x: a.x + oa.x * pull * flipA + n.x, y: a.y + oa.y * pull * flipA + n.y }, d: { x: b.x + ob.x * pull * flipB + n.x, y: b.y + ob.y * pull * flipB + n.y } };
    };
    let best = bent(0);
    if (careful) {
      const others = blocks.filter((k) => k.id !== t.from && k.id !== t.to);
      const hits = (r: Route) => { let n = 0; for (let i = 1; i < 24; i++) { const p = along(r, i / 24); if (others.some((k) => inBox(p, k.box, 12))) n++; } return n; };
      let least = hits(best);
      for (const off of [70, -70, 140, -140, 220, -220, 320, -320, 440, -440]) { if (least === 0) break; const r = bent(off), h = hits(r); if (h < least) { least = h; best = r; } }
    }
    result.set(t.id, best);
  }
  return result;
}

export type Spot = { t: number; /** How far the word stands beside its thread. It always touches it. */ dx: number; dy: number; /** It covers no card and no other word. */ free: boolean };
/** Room a word needs on the wall, with its symbol. */
export const plate = (t: Thread, size: number) => ({ w: t.label.length * size * 0.52 + size * (LOOK[t.kind].symbol ? 2.3 : 1.1), h: size * 1.6 });
const BESIDE = [[0, 0], [0.96, 0], [-0.96, 0], [0, 0.96], [0, -0.96], [0, 1.6], [0, -1.6]] as const;
const TRY = [0.5, 0.44, 0.56, 0.38, 0.62, 0.32, 0.68, 0.26, 0.74, 0.2, 0.8, 0.15, 0.85];

/** Every word gets a place on its own thread where it covers nothing. The shortest threads choose first, because they have the least room. */
export function places(threads: Thread[], ways: Map<string, Route>, blocks: Box[], size: number): Map<string, Spot> {
  const taken: Box[] = [], result = new Map<string, Spot>();
  const order = threads.map((t) => { const r = ways.get(t.id)!; return { t, r, long: Math.hypot(r.b.x - r.a.x, r.b.y - r.a.y) }; }).sort((p, q) => p.long - q.long || (p.t.id < q.t.id ? -1 : 1));
  const lines = order.map(({ t, r }) => ({ id: t.id, points: Array.from({ length: 19 }, (_, i) => along(r, (i + 0.5) / 19)) }));
  const over = (p: Box, q: Box) => Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y));
  for (const { t, r } of order) {
    const { w, h } = plate(t, size), own = lines.find((l) => l.id === t.id)!.points;
    let best: { cost: number; t: number; dx: number; dy: number; box: Box; covers: number } | null = null;
    search: for (const [sx, sy] of BESIDE) for (const at of TRY) {
      const p = along(r, at), dx = sx * w * 0.5, dy = sy * h * 0.5, box = { x: p.x + dx - w / 2 - 5, y: p.y + dy - h / 2 - 5, w: w + 10, h: h + 10 };
      const covers = taken.reduce((n, k) => n + over(box, k), 0) * 2 + blocks.reduce((n, k) => n + over(box, k), 0);
      const crossed = lines.reduce((n, l) => n + (l.id === t.id ? 0 : l.points.filter((q) => inBox(q, box, 0)).length), 0);
      // A word that hides most of its own arrow, or the arrowhead, hides the direction too. Then it stands beside the arrow.
      const plain = { x: box.x + 5, y: box.y + 5, w, h }, hides = own.filter((q) => inBox(q, plain, 0)).length > 9 || inBox(r.b, plain, sy === 0 ? size * 0.5 : 0);
      const heads = order.filter((o) => o.t !== t && inBox(o.r.b, plain, size * 0.3)).length;
      const cost = (hides ? 60 : 0) + heads * 15 + (covers / (w * h)) * 100 + crossed * 1.5 + Math.abs(at - 0.5) * 6 + (sx || sy ? 4 : 0);
      if (!best || cost < best.cost) best = { cost, t: at, dx, dy, box, covers };
      if (cost < 0.5) break search;
    }
    taken.push(best!.box);
    result.set(t.id, { t: best!.t, dx: best!.dx, dy: best!.dy, free: best!.covers < w * h * 0.03 });
  }
  return result;
}
