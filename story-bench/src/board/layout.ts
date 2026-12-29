// Where things hang. Positions are the top left corner of a card, on a wall without edges.
import type { ELK, ElkNode } from "elkjs/lib/elk-api.js";
import type { Card, Graph } from "./graph.ts";

export type Point = { x: number; y: number };
export type Box = Point & { w: number; h: number };
export type Positions = Record<string, Point>;

export const SIZE = { photo: { w: 220, h: 312 }, tag: { w: 300, h: 190 }, tarp: { w: 420, h: 220 } } as const;
const EDGE = 44, SIGN = 128; // a tarp's border, and the room for its name

export const boxOf = (card: Card, at: Point): Box => ({ ...at, ...SIZE[card.kind] });

export function around(boxes: Box[]): Box | null {
  if (boxes.length === 0) return null;
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
}

/** A tarp reaches as far as the members in this view. Without them, or folded, it has a place of its own. */
export function tarpBox(graph: Graph, group: Card, places: Positions, isFolded: boolean, inView: (id: string) => boolean): Box {
  const placed = [...graph.cards.values()].filter((c) => c.groupId === group.id && places[c.id]);
  const members = placed.filter((c) => inView(c.id));
  const fit = around((members.length > 0 ? members : placed).map((c) => boxOf(c, places[c.id]!)));
  if (!fit) return boxOf(group, places[group.id] ?? { x: 0, y: 0 });
  const corner = { x: fit.x - EDGE, y: fit.y - SIGN };
  return isFolded ? { ...corner, ...SIZE.tarp } : { ...corner, w: fit.w + EDGE * 2, h: fit.h + SIGN + EDGE };
}

/** Cards without a place wait in one row below everything else. */
export function shelve(graph: Graph, places: Positions): { all: Positions; shelf: Set<string>; sign: Point | null } {
  const hasMembers = new Set([...graph.cards.values()].map((c) => c.groupId));
  const waiting = [...graph.cards.values()].filter((c) => !places[c.id] && !(c.kind === "tarp" && hasMembers.has(c.id)));
  if (waiting.length === 0) return { all: places, shelf: new Set(), sign: null };
  const wall = around([...graph.cards.values()].filter((c) => places[c.id]).map((c) => boxOf(c, places[c.id]!))) ?? { x: 0, y: 0, w: 0, h: 0 };
  const all = { ...places };
  let x = wall.x;
  const y = wall.y + wall.h + 320;
  for (const c of waiting) { all[c.id] = { x, y }; x += SIZE[c.kind].w + 60; }
  return { all, shelf: new Set(waiting.map((c) => c.id)), sign: { x: wall.x, y: y - 110 } };
}

export const LAYOUT: Record<string, string> = {
  "elk.algorithm": "layered", "elk.direction": "RIGHT", "elk.hierarchyHandling": "INCLUDE_CHILDREN",
  "elk.spacing.nodeNode": "56", "elk.layered.spacing.nodeNodeBetweenLayers": "80", "elk.layered.spacing.edgeNodeBetweenLayers": "10",
  "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX", "elk.spacing.edgeNode": "10", "elk.spacing.edgeEdge": "6", "elk.randomSeed": "7",
};

/** For a story too large for `tidy`. Groups stay together, and causes run from left to right. */
export async function firstLayout(graph: Graph, elk: Pick<ELK, "layout">, options = LAYOUT): Promise<Positions> {
  const cards = [...graph.cards.values()];
  const tied = new Set(graph.threads.flatMap((t) => [t.from, t.to]).flatMap((id) => [id, graph.cards.get(id)!.groupId]));
  const leaf = (c: Card): ElkNode => ({ id: c.id, width: SIZE[c.kind].w, height: SIZE[c.kind].h });
  const membersOf = (c: Card) => cards.filter((m) => m.groupId === c.id);
  const isLoose = (c: Card) => !c.groupId && !tied.has(c.id) && membersOf(c).length === 0;
  const children = cards.filter((c) => !c.groupId && !isLoose(c)).map((c): ElkNode => {
    const members = membersOf(c);
    return members.length === 0 ? leaf(c) : { id: c.id, children: members.map(leaf), layoutOptions: { "elk.padding": `[top=${SIGN},left=${EDGE},bottom=${EDGE},right=${EDGE}]` } };
  });
  const wall: ElkNode = {
    id: "wall", children, layoutOptions: options,
    // For the layout only, every event points at its people. That needs fewer columns, so the wall stays compact.
    edges: graph.threads.map((t) => t.kind === "part" && graph.cards.get(t.to)!.kind === "tag" ? { ...t, from: t.to, to: t.from } : t).map((t) => ({ id: t.id, sources: [t.from], targets: [t.to], layoutOptions: { "elk.layered.priority.direction": t.kind === "cause" ? "10" : "0" } })),
  };
  const done: ElkNode = await elk.layout(wall);
  const places: Positions = {};
  const read = (nodes: ElkNode[], dx: number, dy: number): void => nodes.forEach((n) => {
    const at = { x: Math.round(dx + (n.x ?? 0)), y: Math.round(dy + (n.y ?? 0)) };
    if (n.children?.length) read(n.children, at.x, at.y); else places[n.id] = at;
  });
  read(done.children ?? [], 0, 0);

  // Nothing ties these to the others yet, so they hang in rows underneath: groups first, then events.
  const wide = Math.max(done.width ?? 0, 1600);
  let x = 0, y = (done.height ?? 0) + 140, tall = 0, kind = "";
  for (const c of cards.filter(isLoose)) {
    const { w, h } = SIZE[c.kind];
    if (x > 0 && (x + w > wide || c.kind !== kind)) { x = 0; y += tall + 70; tall = 0; }
    places[c.id] = { x, y };
    x += w + 60; tall = Math.max(tall, h); kind = c.kind;
  }
  return places;
}

/** For when the layout engine fails or takes too long: each group's people in a block, then events in rows by order. */
export function plainLayout(graph: Graph): Positions {
  const cards = [...graph.cards.values()], places: Positions = {};
  const width = Math.max(2400, Math.sqrt(cards.length) * 420);
  let x = 0, y = 0, tall = 0;
  const put = (w: number, h: number, gap: number): Point => {
    if (x > 0 && x + w > width) { x = 0; y += tall + gap; tall = 0; }
    const at = { x, y };
    x += w + gap; tall = Math.max(tall, h);
    return at;
  };
  const newRow = () => { if (tall > 0) { x = 0; y += tall + 120; tall = 0; } };
  const { w, h } = SIZE.photo;
  for (const group of cards.filter((c) => c.kind === "tarp")) {
    const members = cards.filter((c) => c.groupId === group.id);
    if (members.length === 0) { places[group.id] = put(SIZE.tarp.w, SIZE.tarp.h, 80); continue; }
    const columns = Math.ceil(Math.sqrt(members.length * 1.5)), rows = Math.ceil(members.length / columns);
    const at = put(columns * (w + 40) - 40 + EDGE * 2, rows * (h + 40) - 40 + SIGN + EDGE, 80);
    members.forEach((m, i) => { places[m.id] = { x: at.x + EDGE + (i % columns) * (w + 40), y: at.y + SIGN + Math.floor(i / columns) * (h + 40) }; });
  }
  newRow();
  for (const c of cards.filter((c) => c.kind === "photo" && !c.groupId)) places[c.id] = put(w, h, 60);
  newRow();
  for (const c of cards.filter((c) => c.kind === "tag")) places[c.id] = put(SIZE.tag.w, SIZE.tag.h, 60);
  return places;
}
