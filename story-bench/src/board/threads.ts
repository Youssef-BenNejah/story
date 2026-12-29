// How a thread hangs. Each kind has a colour, a pattern and a symbol, so colour never works alone.
import type { ThreadKind } from "./graph.ts";
import type { Box, Point } from "./layout.ts";
import { along, type Route } from "./routes.ts";

type Pattern = "solid" | "double" | "zigzag" | "dashed" | "dotted";
type Look = { color: string; width: number; pattern: Pattern; symbol: string | null };
const SYMBOL = {
  cut: "M1 9h4.5M10.5 7H15M6 12.5 10 3.5", ring: "M8 3.2a4.8 4.8 0 1 0 .01 0", house: "M2 8.2 8 3l6 5.2M4.2 7v6h7.6V7",
  hand: "M4 9.5V6M6.6 8V3.2M9.2 8V3.2M11.8 9.5V5M4 9.5c0 2.8 1.6 4.2 3.9 4.2s3.9-1.4 3.9-4.2", crossed: "M3 3l10 10M13 3 3 13",
  scale: "M8 2.5v11M5 13.5h6M2.8 5h10.4M2.8 5 1 9.2h3.6zM13.2 5l-1.8 4.2H15z", eye: "M2 6.2c3 4.4 9 4.4 12 0M4.4 9l-1 2M8 9.8V12M11.6 9l1 2",
  flag: "M4.5 14V2.8h8L10 5.6l2.5 2.8h-8", question: "M5.4 5.6c0-3.6 5.2-3.6 5.2 0 0 2-2.6 2-2.6 4.2M8 12.6v.4",
};
const rust: Look = { color: "rust", width: 5, pattern: "solid", symbol: SYMBOL.cut };
const care: Look = { color: "foam", width: 3, pattern: "solid", symbol: SYMBOL.hand };
const order: Look = { color: "steel", width: 1.75, pattern: "solid", symbol: SYMBOL.flag };
const doubt: Look = { color: "steel", width: 3, pattern: "dashed", symbol: SYMBOL.scale };
export const LOOK: Record<ThreadKind, Look> = {
  kills: rust, "causes-loss": rust, betrays: rust,
  love: { color: "coral", width: 2.5, pattern: "double", symbol: SYMBOL.ring },
  family: { color: "steel", width: 3, pattern: "solid", symbol: SYMBOL.house },
  friend: care, protects: care, saves: care,
  hates: { color: "orange", width: 3, pattern: "zigzag", symbol: SYMBOL.crossed },
  distrusts: doubt, owes: doubt,
  "hides-from": { color: "violet", width: 3.5, pattern: "dotted", symbol: SYMBOL.eye },
  leads: order, belongs: order,
  unknown: { color: "sail", width: 3, pattern: "dotted", symbol: SYMBOL.question },
  part: { color: "sail", width: 1.75, pattern: "solid", symbol: null },
  cause: { color: "sail", width: 3.5, pattern: "solid", symbol: null },
};
export const DASH: Partial<Record<Pattern, string>> = { dashed: "14 9", dotted: "0.1 9" };

export type Hang = { a: Point; b: Point; /** The cards that cover the thread's ends. */ from: Box | null; to: Box | null; fan: number; loose: boolean; /** Cards that a label should not cover. */ avoid?: Box[] };
const inside = (p: Point, b: Box | null) => b !== null && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
const STEPS = 36;

/** A thread on the wall, between two places on the edges of two cards. */
export function draw(route: Route, pattern: Pattern) {
  const at = (t: number) => along(route, t);
  return { paths: lines(at, pattern, Math.hypot(route.b.x - route.a.x, route.b.y - route.a.y), 1, false), tip: { ...at(1), angle: normalOf(at)(1).angle } };
}

type At = (t: number) => Point;
const normalOf = (at: At) => (t: number) => {
  const p = at(Math.max(0, t - 0.01)), q = at(Math.min(1, t + 0.01)), l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  return { x: -(q.y - p.y) / l, y: (q.x - p.x) / l, angle: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI };
};
function lines(at: At, pattern: Pattern, length: number, last: number, loose: boolean): string[] {
  const normal = normalOf(at);
  const line = (offset: (t: number, i: number) => number, steps = STEPS) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * last, p = at(t), n = normal(t), o = offset(t, i);
    return `${i ? "L" : "M"}${(p.x + n.x * o).toFixed(1)} ${(p.y + n.y * o).toFixed(1)}`;
  }).join("");
  let paths: string[];
  if (pattern === "double") paths = [line(() => 3.5), line(() => -3.5)];
  else if (pattern === "zigzag") paths = [line((_, i) => (i % 2 ? 8 : -8), Math.max(8, Math.round(length / 11)))];
  else paths = [line(() => 0)];
  if (loose) { const p = at(last); paths = paths.map((d) => `${d}q6 26-10 40`.replace("q", `M${p.x.toFixed(1)} ${p.y.toFixed(1)}q`)); }
  return paths;
}

/** A thread that hangs from pin to pin: only for the small drawings on a person's page. */
export function hang({ a, b, from, to, fan, loose, avoid = [] }: Hang, pattern: Pattern) {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const sag = Math.min(Math.max(length * 0.1, 14), 90) + fan * 44;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + sag * 2 };
  const at = (t: number): Point => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * mid.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * mid.y + t * t * b.y });
  const normal = normalOf(at);
  // The part that no card at its ends covers. Labels and arrowheads belong there.
  let start = 0, end = STEPS;
  while (start < STEPS / 2 && inside(at(start / STEPS), from)) start++;
  while (end > STEPS / 2 && inside(at((end - 1) / STEPS), to)) end--;
  const last = loose ? Math.max(0.55, end / STEPS - 0.14) : 1;

  const paths = lines(at, pattern, length, last, loose);

  // The arrowhead touches the card's edge, or stops just before a pin.
  let tip = (end - 1) / STEPS;
  if (to && inside(b, to)) for (let step = 0.5 / STEPS; step > 0.0004; step /= 2) if (!inside(at(tip + step), to)) tip += step;
  // The label hangs as near to the middle as possible, where neither it nor the symbol covers a card.
  const centre = (start + Math.min(end, last * STEPS)) / 2;
  const free = Array.from({ length: Math.max(0, end - start - 1) }, (_, i) => start + 1 + i).filter((i) => {
    const p = at(i / STEPS);
    return i / STEPS <= last && !avoid.some((c) => p.x > c.x - 40 && p.x < c.x + c.w + 40 && p.y > c.y - 52 && p.y < c.y + c.h + 18);
  }).sort((i, j) => Math.abs(i - centre) - Math.abs(j - centre))[0];
  return { paths, middle: at((free ?? centre) / STEPS), tip: { ...at(tip), angle: normal(tip).angle } };
}
