// Arranges the wall so that threads are easy to follow. Pure, and always the same answer for the same story.
// Cards stand in a grid. The search moves them until few threads cross and few pass behind a card.
import type { Card, Graph } from "./graph.ts";
import { SIZE, type Point, type Positions } from "./layout.ts";

const CELL = { w: 470, h: 430 }, SIGN_ROOM = 120;
/** Above this, the search would take too long, and the layout engine does the work. */
export const TIDY_MOST = 70;

type Block = { id: string; w: number; h: number; x: number; y: number; slots: (string | null)[] };

/** The same "random" numbers every time. */
function dice(seed: number) {
  let s = seed;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export async function tidy(graph: Graph, pause: () => Promise<void> = async () => {}): Promise<Positions> {
  const cards = [...graph.cards.values()], membersOf = (id: string) => cards.filter((c) => c.groupId === id);
  const tied = new Set(graph.threads.flatMap((t) => [t.from, t.to]).flatMap((id) => [id, graph.cards.get(id)!.groupId]));
  const loose = cards.filter((c) => !c.groupId && !tied.has(c.id) && membersOf(c.id).length === 0);
  const groups = cards.filter((c) => c.kind === "tarp" && membersOf(c.id).length > 0);
  const singles = cards.filter((c) => !c.groupId && !loose.includes(c) && !groups.includes(c)).map((c) => c.id);

  const blocks: Block[] = groups.map((g) => {
    const m = membersOf(g.id).map((c) => c.id), h = m.length > 3 ? Math.max(2, Math.round(Math.sqrt(m.length / 1.8))) : 1, w = Math.ceil(m.length / h);
    return { id: g.id, w, h, x: 0, y: 0, slots: Array.from({ length: w * h }, (_, i) => m[i] ?? null) };
  });
  const need = singles.length + blocks.reduce((n, b) => n + b.w * b.h, 0);
  const rows = Math.max(2, ...blocks.map((b) => b.h), Math.round(Math.sqrt((need * 1.15) / 2))), cols = Math.max(2, ...blocks.map((b) => b.w), Math.ceil((need * 1.15) / rows));

  // Which card is where. A block owns its cells, also the empty ones.
  const ids = [...singles, ...blocks.flatMap((b) => [b.id, ...b.slots.filter((s) => s !== null)])], number = new Map(ids.map((id, i) => [id, i]));
  const X = new Float64Array(ids.length), Y = new Float64Array(ids.length), cell: (string | Block | null)[] = Array.from({ length: rows * cols }, () => null);
  const seat = (b: Block) => {
    b.slots.forEach((id, i) => { const x = b.x + (i % b.w), y = b.y + Math.floor(i / b.w); cell[y * cols + x] = b; if (id) { X[number.get(id)!] = x; Y[number.get(id)!] = y; } });
    X[number.get(b.id)!] = b.x + (b.w - 1) / 2; Y[number.get(b.id)!] = b.y + (b.h - 1) / 2;
  };
  const sit = (id: string, at: number) => { cell[at] = id; X[number.get(id)!] = at % cols; Y[number.get(id)!] = Math.floor(at / cols); };
  const fits = (b: Block, x: number, y: number) => x >= 0 && y >= 0 && x + b.w <= cols && y + b.h <= rows;
  const cellsOf = (b: Block, x = b.x, y = b.y) => b.slots.map((_, i) => (y + Math.floor(i / b.w)) * cols + x + (i % b.w));
  for (const b of [...blocks].sort((p, q) => q.slots.length - p.slots.length)) {
    const spots = Array.from({ length: rows * cols }, (_, i) => [i % cols, Math.floor(i / cols)] as const).filter(([x, y]) => fits(b, x, y) && cellsOf(b, x, y).every((c) => cell[c] === null))
      .sort((p, q) => Math.abs(p[0] + b.w / 2 - cols / 2) + Math.abs(p[1] + b.h / 2 - rows / 2) - Math.abs(q[0] + b.w / 2 - cols / 2) - Math.abs(q[1] + b.h / 2 - rows / 2));
    if (!spots[0]) throw new Error("The groups do not fit.");
    [b.x, b.y] = spots[0]; seat(b);
  }
  let next = 0;
  for (const id of singles) { while (cell[next] !== null) next++; sit(id, next); }

  // Several threads between the same two cards count as one thick one, which needs more room for its words.
  const pairs = new Map<string, { a: number; b: number; n: number; cause: boolean; far: number }>();
  for (const t of graph.threads) {
    if (graph.cards.get(t.from)!.groupId === t.to || graph.cards.get(t.to)!.groupId === t.from) continue;
    const a = number.get(t.from)!, b = number.get(t.to)!, key = a < b ? `${a} ${b}` : `${b} ${a}`, old = pairs.get(key);
    // Long words, or many, do not fit between two cards that hang side by side.
    const far = t.label.length > 14 ? 2 : 1;
    if (old) { old.n++; old.cause ||= t.kind === "cause"; old.far = old.n > 2 ? 2 : Math.max(old.far, far); } else pairs.set(key, { a, b, n: 1, cause: t.kind === "cause", far });
  }
  const ties = [...pairs.values()], photos = ids.map((id, i) => ({ i, tarp: graph.cards.get(id)!.kind === "tarp" })).filter((c) => !c.tarp).map((c) => c.i);
  const shape = CELL.h / CELL.w;
  const cost = () => {
    let sum = 0;
    for (let i = 0; i < ties.length; i++) {
      const t = ties[i]!, ax = X[t.a]!, ay = Y[t.a]!, bx = X[t.b]!, by = Y[t.b]!, dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy * shape);
      sum += Math.abs(long - t.far) * (0.55 + t.n * 0.15) * (long < t.far ? 2.2 : 1);
      if (t.n > 1 && dx === 0 && Math.abs(dy) === 1) sum += 1; // above each other there is room for one word only
      if (t.cause && dx <= 0) sum += 1.2;
      const square = dx * dx + dy * dy || 1;
      for (const c of photos) {
        if (c === t.a || c === t.b) continue;
        const along = ((X[c]! - ax) * dx + (Y[c]! - ay) * dy) / square;
        if (along <= 0.02 || along >= 0.98) continue;
        const off = Math.abs((X[c]! - ax) * dy - (Y[c]! - ay) * dx) / Math.sqrt(square);
        if (off < 0.4) sum += 3.2 * (1 - off);
      }
      for (let j = i + 1; j < ties.length; j++) {
        const u = ties[j]!;
        if (u.a === t.a || u.a === t.b || u.b === t.a || u.b === t.b) continue;
        const cx = X[u.a]!, cy = Y[u.a]!, ex = X[u.b]!, ey = Y[u.b]!;
        const p = dx * (cy - ay) - dy * (cx - ax), q = dx * (ey - ay) - dy * (ex - ax), r = (ex - cx) * (ay - cy) - (ey - cy) * (ax - cx), s = (ex - cx) * (by - cy) - (ey - cy) * (bx - cx);
        if (p * q < 0 && r * s < 0) sum += 0.9 * Math.min(2, Math.sqrt(t.n * u.n));
      }
    }
    return sum;
  };

  const roll = dice(11), pick = (n: number) => Math.floor(roll() * n);
  /** One change. Gives back how to undo it, or null when it is not possible. */
  const step = (): (() => void) | null => {
    if (blocks.length > 0 && roll() < 0.25) {
      const b = blocks[pick(blocks.length)]!;
      if (b.slots.length > 1 && roll() < 0.7) {
        const i = pick(b.slots.length), j = pick(b.slots.length);
        if (i === j) return null;
        const swap = () => { [b.slots[i], b.slots[j]] = [b.slots[j]!, b.slots[i]!]; seat(b); };
        swap();
        return swap;
      }
      const x = pick(cols), y = pick(rows), from = { x: b.x, y: b.y };
      if (!fits(b, x, y) || (x === b.x && y === b.y)) return null;
      const old = cellsOf(b), wanted = cellsOf(b, x, y), entered = wanted.filter((c) => !old.includes(c)), left = old.filter((c) => !wanted.includes(c));
      const out = entered.map((c) => cell[c]!);
      if (out.some((c) => c !== null && typeof c === "object")) return null;
      const people = out as (string | null)[];
      b.x = x; b.y = y; seat(b);
      left.forEach((c, i) => { const id = people[i]; if (id) sit(id, c); else cell[c] = null; });
      return () => { b.x = from.x; b.y = from.y; seat(b); entered.forEach((c, i) => { const id = people[i]; if (id) sit(id, c); else cell[c] = null; }); };
    }
    if (singles.length === 0) return null;
    const id = singles[pick(singles.length)]!, from = Y[number.get(id)!]! * cols + X[number.get(id)!]!, to = pick(rows * cols), there = cell[to]!;
    if (to === from || (there !== null && typeof there === "object")) return null;
    const put = (a: string | null, at: number) => { if (a) sit(a, at); else cell[at] = null; };
    put(id, to); put(there, from);
    return () => { put(id, from); put(there, to); };
  };

  const work = (ties.length * ties.length) / 2 + ties.length * photos.length + 1, turns = Math.round(Math.min(60_000, 1.1e8 / work));
  let now = cost(), best = now, kept = { X: X.slice(), Y: Y.slice() };
  // Three searches, each from where the one before ended. The best wall of all is kept.
  for (let round = 0; round < 3; round++) for (let i = 0; i < turns; i++) {
    if (i % 2500 === 2499) await pause();
    const undo = step();
    if (!undo) continue;
    const then = cost(), heat = 2.6 * (1 - i / turns) ** 2 + 0.01;
    if (then <= now || roll() < Math.exp((now - then) / heat)) { now = then; if (now < best) { best = now; kept = { X: X.slice(), Y: Y.slice() }; } } else undo();
  }

  // From cells to places. A row in which a group begins gets room above it for the group's name.
  const top = new Map<string, number>();
  for (const b of blocks) top.set(b.id, Math.min(...b.slots.filter((s) => s !== null).map((s) => kept.Y[number.get(s)!]!)));
  const begins = new Set(top.values()), usedRows = [...new Set([...kept.Y].filter(Number.isInteger))].sort((a, b) => a - b), usedCols = [...new Set([...kept.X].filter(Number.isInteger))].sort((a, b) => a - b);
  const places: Positions = {}, line = new Map<number, number>();
  let y = 0;
  for (const r of usedRows) { if (begins.has(r)) y += SIGN_ROOM; line.set(r, y); y += CELL.h; }
  for (const id of ids) {
    const c = graph.cards.get(id)!;
    if (groups.includes(c)) continue;
    const i = number.get(id)!, size = SIZE[c.kind];
    places[id] = { x: Math.round(usedCols.indexOf(kept.X[i]!) * CELL.w + (CELL.w - size.w) / 2), y: Math.round(line.get(kept.Y[i]!)! + (SIZE.photo.h - size.h) / 2) };
  }
  return { ...places, ...inRows(loose, y + 60, Math.max(usedCols.length * CELL.w, 1600)) };
}

/** Nothing ties these to the others yet, so they hang in rows underneath: groups first, then events. */
export function inRows(cards: Card[], y: number, wide: number): Record<string, Point> {
  const places: Record<string, Point> = {};
  let x = 0, tall = 0, kind = "";
  for (const c of [...cards].sort((a, b) => Number(b.kind === "tarp") - Number(a.kind === "tarp"))) {
    const { w, h } = SIZE[c.kind];
    if (x > 0 && (x + w > wide || c.kind !== kind)) { x = 0; y += tall + 70; tall = 0; }
    places[c.id] = { x, y };
    x += w + 60; tall = Math.max(tall, h); kind = c.kind;
  }
  return places;
}
