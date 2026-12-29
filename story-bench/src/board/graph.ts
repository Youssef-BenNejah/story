// What hangs on the wall, and what each view shows. Pure functions.
// Give this an already filtered codex: it never looks at who may see what.
import type { z } from "zod";
import type { Fact, Status } from "../data/selectors.ts";
import type { Codex, RelationType as RelationTypeSchema } from "../data/schema.ts";
import { lasts } from "../data/time.ts";
import type { Reveal } from "../data/visibility.ts";

export type RelationType = z.infer<typeof RelationTypeSchema>;
export type Life = Codex["characters"][number]["states"][number]["state"];
export type Figure = "adult" | "child" | "dog";
export type Card = {
  id: string; kind: "photo" | "tag" | "tarp"; title: string; line: Fact | null; status: Status; reveal: Reveal;
  /** Photos only. */
  groupId: string | null; life: Life; figure: Figure; lead: boolean; image: { src: string; alt: string } | null;
  /** Tags only. */
  date: string | null;
};
/** "part" ties a person to an event. "cause" ties an event to its result. */
export type ThreadKind = RelationType | "part" | "cause";
export type Thread = {
  id: string; from: string; to: string; kind: ThreadKind; label: string; text: string | null;
  mutual: boolean; status: Status; reveal: Reveal; eventId: string | null;
  /** A wire to an event that cost someone something. */
  blood: boolean;
};
export type Graph = { cards: Map<string, Card>; threads: Thread[]; couples: string[][] };

export const LENSES = ["all", "love", "blood", "family", "secrets", "groups", "mystery", "causes"] as const;
export type Lens = (typeof LENSES)[number];

const BLOOD: ThreadKind[] = ["kills", "causes-loss", "betrays"];
/** One moment in time. With an event, it becomes that event's tag. Everything else lasts, so it stays a direct thread. */
const MOMENTS: ThreadKind[] = [...BLOOD, "saves"];
export const RELATION_WORDS: Record<RelationType, string> = {
  family: "family", love: "loves", friend: "friend of", protects: "protects", distrusts: "distrusts", hates: "hates", betrays: "betrays",
  kills: "kills", "causes-loss": "causes the loss of", saves: "saves", "hides-from": "hides something from", owes: "owes", leads: "leads",
  belongs: "belongs to", unknown: "not known yet",
};
const MUTUAL_WORDS: Partial<Record<RelationType, string>> = { love: "love each other", friend: "friends", hates: "hate each other", distrusts: "distrust each other" };
/** Read along the arrow: "Dario takes part in The boat never comes back", "The boat never comes back happens to Ilaria". */
const ROLE_WORDS = { acts: "takes part in", target: "happens to", witness: "sees", affected: "affects" } as const;

/** "A protects B", or "A and B: family". */
export function sayTie(type: RelationType, mutual: boolean, from: string, to: string): string {
  const word = (mutual && MUTUAL_WORDS[type]) || RELATION_WORDS[type];
  return mutual || type === "family" || type === "unknown" ? `${from} and ${to}: ${word}` : `${from} ${word} ${to}`;
}

type Person = Codex["characters"][number];
/** The newest state that has begun. Without a chapter, the newest of all. */
export const lifeOf = (c: Person, chapter: number | null): Life => c.states.filter((s) => s.from === null || chapter === null || s.from <= chapter).at(-1)?.state ?? "alive";
export const groupOf = (c: Person, chapter: number | null): string | null => c.groups.filter((g) => (g.to === null || (chapter !== null && g.to >= chapter)) && (g.from === null || chapter === null || g.from <= chapter)).at(-1)?.groupId ?? null;

export function figureOf(c: Person): Figure {
  if (c.kind === "animal") return "dog";
  const age = c.age?.text ?? "";
  const n = Number(/\d+/.exec(age)?.[0] ?? NaN);
  return n < 15 || /\bchild\b/i.test(age) ? "child" : "adult";
}

export function buildGraph(codex: Codex, chapter: number | null): Graph {
  const cards = new Map<string, Card>();
  const none = { groupId: null, life: "alive" as Life, figure: "adult" as Figure, lead: false, image: null, date: null };
  for (const g of codex.groups) if (!g.sample) cards.set(g.id, { ...none, id: g.id, kind: "tarp", title: g.name ?? g.label, line: g.facts[0] ?? g.rule ?? g.belief ?? g.goal, status: g.status, reveal: g.reveal });
  for (const c of codex.characters) if (!c.sample) {
    const group = groupOf(c, chapter);
    cards.set(c.id, {
      ...none, id: c.id, kind: "photo", title: c.name ?? c.label, line: c.job ?? c.background ?? c.age, status: c.status, reveal: c.reveal,
      groupId: group && cards.has(group) ? group : null, life: lifeOf(c, chapter), figure: figureOf(c), lead: c.tier === "lead",
      image: c.images.find((i) => i.kind === "portrait") ?? null,
    });
  }
  for (const e of codex.events) if (!e.sample) cards.set(e.id, { ...none, id: e.id, kind: "tag", title: e.name ?? e.label, line: e.action, status: e.status, reveal: e.reveal, date: e.dateText?.text ?? null });

  const threads: Thread[] = [];
  const events = new Map(codex.events.map((e) => [e.id, e]));
  const bloodEvents = new Set<string>();
  for (const r of codex.relations) {
    if (r.sample || !lasts(r, chapter) || !cards.has(r.from) || !cards.has(r.to)) continue;
    const people = r.eventId ? events.get(r.eventId)?.people.map((p) => p.characterId) : undefined;
    if (MOMENTS.includes(r.type) && people?.includes(r.from) && people.includes(r.to)) {
      if (BLOOD.includes(r.type)) bloodEvents.add(r.eventId!);
      continue;
    }
    threads.push({ id: r.id, from: r.from, to: r.to, kind: r.type, label: (r.mutual && MUTUAL_WORDS[r.type]) || RELATION_WORDS[r.type], text: r.text.text, mutual: r.mutual, status: r.text.status, reveal: r.text.reveal, eventId: r.eventId, blood: false });
  }
  const causes = new Set<string>();
  for (const e of codex.events) {
    const tag = cards.get(e.id);
    if (!tag) continue;
    for (const p of e.people) if (cards.has(p.characterId)) {
      const toEvent = p.role === "acts" || p.role === "witness";
      threads.push({ id: `${e.id}~${p.characterId}~${p.role}`, from: toEvent ? p.characterId : e.id, to: toEvent ? e.id : p.characterId, kind: "part", label: ROLE_WORDS[p.role], text: p.want?.text ?? null, mutual: false, status: tag.status, reveal: tag.reveal, eventId: e.id, blood: bloodEvents.has(e.id) });
    }
    for (const id of e.causeIds) causes.add(`${id}>${e.id}`);
    for (const id of e.resultIds) causes.add(`${e.id}>${id}`);
  }
  for (const pair of causes) {
    const [from, to] = pair.split(">") as [string, string];
    const a = cards.get(from), b = cards.get(to);
    if (a && b) threads.push({ id: pair, from, to, kind: "cause", label: "leads to", text: null, mutual: false, status: b.status, reveal: b.reveal, eventId: null, blood: false });
  }
  return { cards, threads, couples: codex.loveStories.filter((l) => !l.sample).map((l) => l.people) };
}

export type View = { cards: Set<string>; threads: Thread[] };

/** One kind of truth. The cards are the ends of its threads, plus cards that belong to this truth alone. */
export function throughLens(graph: Graph, lens: Lens): View {
  const all = [...graph.cards.values()];
  if (lens === "all") return { cards: new Set(graph.cards.keys()), threads: graph.threads };
  let test: (t: Thread) => boolean;
  let extra: Card[] = [];
  if (lens === "love") {
    const lovers = new Set(graph.couples.flat());
    const sides = new Set([...lovers, ...all.filter((c) => lovers.has(c.id) && c.groupId).map((c) => c.groupId!)]);
    test = (t) => t.kind === "love" || ((t.kind === "hates" || t.kind === "distrusts") && sides.has(t.from) && sides.has(t.to));
    extra = all.filter((c) => lovers.has(c.id));
  } else if (lens === "blood") {
    test = (t) => t.blood || BLOOD.includes(t.kind);
    extra = all.filter((c) => c.life === "dead" || c.life === "turned" || c.life === "bitten");
  } else if (lens === "family") test = (t) => t.kind === "family";
  else if (lens === "secrets") test = (t) => t.kind === "hides-from";
  else if (lens === "groups") {
    test = (t) => graph.cards.get(t.from)!.kind === "tarp" || graph.cards.get(t.to)!.kind === "tarp";
    extra = all.filter((c) => c.kind === "tarp");
  } else if (lens === "mystery") {
    test = (t) => t.kind === "unknown";
    extra = all.filter((c) => c.life === "missing" || c.life === "unknown");
  } else test = (t) => t.kind === "cause";

  const first = graph.threads.filter(test);
  const moments = new Set(first.map((t) => t.eventId).filter((id) => id !== null));
  const threads = graph.threads.filter((t) => test(t) || (t.kind === "part" && moments.has(t.eventId!)));
  return { cards: new Set([...extra.map((c) => c.id), ...threads.flatMap((t) => [t.from, t.to])]), threads };
}

const isTag = (id: string) => id.startsWith("event_");

/** Steps from the starting cards. An event stands between people, so person, event, person is one step. */
function stepsFrom(start: string[], view: View): Map<string, number> {
  const steps = new Map(start.filter((id) => view.cards.has(id)).map((id) => [id, 0]));
  const ties = new Map<string, [string, number][]>();
  for (const t of view.threads) {
    const cost = t.kind === "part" ? 0.5 : 1;
    ties.set(t.from, [...(ties.get(t.from) ?? []), [t.to, cost]]);
    ties.set(t.to, [...(ties.get(t.to) ?? []), [t.from, cost]]);
  }
  const queue = [...steps.keys()];
  for (let id = queue.shift(); id !== undefined; id = queue.shift())
    for (const [next, cost] of ties.get(id) ?? []) {
      const d = steps.get(id)! + (steps.get(id) === 0 && start.length === 1 && isTag(id) ? 0.5 : cost);
      if (d < (steps.get(next) ?? Infinity)) { steps.set(next, d); queue.push(next); }
    }
  return steps;
}

export function within(start: string[], depth: number, view: View): View {
  const steps = stepsFrom(start, view);
  if (start.length === 1 && isTag(start[0]!)) depth -= 0.5; // from an event, its people and its causes are the first step
  const cards = new Set([...steps].filter(([, d]) => d <= depth).map(([id]) => id));
  return { cards, threads: view.threads.filter((t) => cards.has(t.from) && cards.has(t.to) && Math.min(steps.get(t.from)!, steps.get(t.to)!) < depth) };
}

/** One card with its own threads and nothing else. A group also keeps its members. */
function own(graph: Graph, id: string, view: View): View {
  const threads = view.threads.filter((t) => t.from === id || t.to === id);
  const members = [...graph.cards.values()].filter((c) => c.groupId === id && view.cards.has(c.id)).map((c) => c.id);
  return { cards: new Set([id, ...members, ...threads.flatMap((t) => [t.from, t.to])]), threads };
}

export type Choice = { lens: Lens; depth: number; focus: string | null };
/** `shown` hangs on the wall. `lit` is the part that does not fade, or null when nothing fades. */
export function look(graph: Graph, { lens, depth, focus }: Choice): { shown: View; lit: View | null } {
  const lensed = throughLens(graph, lens);
  const leads = [...graph.cards.values()].filter((c) => c.lead).map((c) => c.id);
  const base = lens === "all" && Number.isFinite(depth) && leads.length > 0 ? within(leads, depth, lensed) : lensed;
  const near = { cards: new Set([...lensed.cards, focus ?? ""]), threads: lensed.threads };
  const lit = focus && graph.cards.has(focus) ? (depth > 1 ? within([focus], depth, near) : own(graph, focus, near)) : null;
  const cards = new Set([...base.cards, ...(lit?.cards ?? [])]);
  // A photo always lies on its group's tarp.
  for (const id of [...cards]) { const g = graph.cards.get(id)!.groupId; if (g) cards.add(g); }
  if (lit) for (const id of [...lit.cards]) { const g = graph.cards.get(id)!.groupId; if (g) lit.cards.add(g); }
  return { shown: { cards, threads: [...new Set([...base.threads, ...(lit?.threads ?? [])])] }, lit };
}

/** Folded groups: the members leave, and their threads go to the tarp. */
export function fold(graph: Graph, view: View, folded: ReadonlySet<string>): View {
  if (folded.size === 0) return view;
  const home = (id: string) => { const g = graph.cards.get(id)?.groupId; return g && folded.has(g) ? g : id; };
  return {
    cards: new Set([...view.cards].map(home)),
    threads: view.threads.map((t) => ({ ...t, from: home(t.from), to: home(t.to) })).filter((t) => t.from !== t.to),
  };
}

/** The shortest chain of threads between two cards, in order. Null when nothing connects them. */
export function pathBetween(graph: Graph, from: string, to: string): { cards: string[]; threads: Thread[] } | null {
  if (!graph.cards.has(from) || !graph.cards.has(to)) return null;
  const ties = new Map<string, [string, Thread][]>();
  for (const t of graph.threads) for (const [a, b] of [[t.from, t.to], [t.to, t.from]] as const) { const l = ties.get(a); if (l) l.push([b, t]); else ties.set(a, [[b, t]]); }
  const far = new Map([[from, 0]]), back = new Map<string, [string, Thread]>(), queue = [from];
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) for (const [next, t] of ties.get(id) ?? []) {
    const d = far.get(id)! + (t.kind === "part" ? 0.75 : 1); // two people in one event are a little farther apart than two people with a thread
    if (d < (far.get(next) ?? Infinity)) { far.set(next, d); back.set(next, [id, t]); queue.push(next); }
  }
  if (from !== to && !back.has(to)) return null;
  const cards = [to], threads: Thread[] = [];
  while (cards[0] !== from) { const [id, t] = back.get(cards[0]!)!; cards.unshift(id); threads.unshift(t); }
  return { cards, threads };
}
