// Everything a person's page needs. Pure functions.
// Give these an already filtered codex: they never look at who may see what.
import { sayTie, type Life, lifeOf, groupOf } from "../board/graph.ts";
import type { Codex } from "./schema.ts";
import type { Fact, Status } from "./selectors.ts";
import type { Path } from "./useCodex.ts";
import type { Reveal } from "./visibility.ts";

export type Person = Codex["characters"][number];
export type Relation = Codex["relations"][number];
export type FieldArea = "facts" | "inside" | "abilities" | "voice" | "tastes" | "change" | "place";
export type Field = { label: string; path: Path; area: FieldArea; list: boolean };

const one = (area: FieldArea, label: string, ...path: Path): Field => ({ area, label, path, list: false });
const many = (area: FieldArea, label: string, ...path: Path): Field => ({ area, label, path, list: true });
export const FIELDS: Field[] = [
  one("facts", "Age", "age"), one("facts", "Job", "job"), one("facts", "Look", "look"), one("facts", "Background", "background"),
  one("inside", "Want", "want"), one("inside", "Fear", "fear"), one("inside", "Secret", "secret"), one("inside", "False belief", "falseBelief"), one("inside", "Contradiction", "contradiction"), one("inside", "Wound", "wound"),
  many("abilities", "Skills", "skills"), many("abilities", "Weaknesses", "weaknesses"), many("abilities", "Never does", "neverDoes"),
  one("voice", "Way of speaking", "voice", "style"), many("voice", "Sample lines", "voice", "sampleLines"),
  many("tastes", "Likes", "likes"), many("tastes", "Dislikes", "dislikes"), one("tastes", "Favourite food", "favouriteFood"), many("tastes", "Habits", "habits"),
  one("change", "At the start", "change", "start"), one("change", "Turning point", "change", "turningPoint"), one("change", "At the end", "change", "end"), one("change", "The choice that proves it", "change", "proofChoice"),
  one("place", "Group", "answers", "group"), one("place", "Love", "answers", "love"), one("place", "Family", "answers", "family"), one("place", "Weapon", "answers", "weapon"), one("place", "State now", "answers", "state"),
];
export const fieldsOf = (area: FieldArea) => FIELDS.filter((f) => f.area === area);
export const valueOf = (p: Person, f: Field) => f.path.reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], p) as Fact | null | Fact[];
export const isEmpty = (v: Fact | null | Fact[]) => v === null || (Array.isArray(v) && v.length === 0);

export const nameOf = (e: { name: string | null; label: string }) => e.name ?? e.label;

export type Tie = { relation: Relation; other: { id: string; title: string; person: Person | null }; words: string };
/** Every lasting or single tie of this person, with the sentence that says it. */
export function tiesOf(codex: Codex, id: string): Tie[] {
  const people = new Map(codex.characters.filter((c) => !c.sample).map((c) => [c.id, c])), groups = new Map(codex.groups.filter((g) => !g.sample).map((g) => [g.id, g]));
  const title = (x: string) => { const e = people.get(x) ?? groups.get(x); return e ? nameOf(e) : null; };
  return codex.relations.filter((r) => !r.sample && (r.from === id || r.to === id)).flatMap((relation) => {
    const otherId = relation.from === id ? relation.to : relation.from, other = title(otherId), from = title(relation.from), to = title(relation.to);
    if (!other || !from || !to) return [];
    return [{ relation, other: { id: otherId, title: other, person: people.get(otherId) ?? null }, words: sayTie(relation.type, relation.mutual, from, to) }];
  });
}

const settled = (f: Fact) => f.status !== "open";
/** How many of the 22 points of `wiki/character-rules.md` are decided. "None", with its reason, is an answer. */
export function decidedOf(codex: Codex, p: Person): { done: number; all: number } {
  const ties = tiesOf(codex, p.id), life = lifeOf(p, null), said = (k: keyof Person["answers"]) => { const f = p.answers[k]; return f !== null && settled(f); };
  const marks = [
    ...FIELDS.filter((f) => f.area !== "change" && f.area !== "place" && f.label !== "Background" && f.label !== "Sample lines").map((f) => { const v = valueOf(p, f); return Array.isArray(v) ? v.some(settled) : v !== null && settled(v); }),
    p.groups.length > 0 || said("group"), ties.some((t) => t.relation.type === "love") || said("love"), ties.some((t) => t.relation.type === "family") || said("family"), p.weaponIds.length > 0 || said("weapon"), (p.states.length > 0 && life !== "unknown") || said("state"),
  ];
  return { done: marks.filter(Boolean).length, all: marks.length };
}

export type Scene = { id: string; title: string; roles: string[]; action: Fact; order: number | null; chapters: number[]; date: string | null; status: Status; reveal: Reveal };
const ROLE = { acts: "Acts", target: "Target", witness: "Sees it", affected: "Affected" } as const;
/** In the real order of the world. Events without a place in time come last. */
export function lifeEvents(codex: Codex, id: string): Scene[] {
  return codex.events.filter((e) => !e.sample).flatMap((e) => {
    const roles = e.people.filter((p) => p.characterId === id).map((p) => ROLE[p.role]);
    return roles.length ? [{ id: e.id, title: nameOf(e), roles, action: e.action, order: e.order, chapters: e.chapters, date: e.dateText?.text ?? null, status: e.status, reveal: e.reveal }] : [];
  }).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || 0);
}

/** Twists that change the meaning of a scene this person is in, and the clue numbers in those scenes. */
export function twistsOf(codex: Codex, id: string) {
  const scenes = new Set(codex.events.filter((e) => !e.sample && e.people.some((p) => p.characterId === id)).map((e) => e.id));
  return {
    twists: codex.twists.filter((t) => !t.sample && t.scenesThatChange.some((s) => scenes.has(s))),
    clueIds: [...new Set(codex.events.filter((e) => scenes.has(e.id)).flatMap((e) => e.clueIds))],
  };
}

export const SORTS = ["group", "importance", "chapter", "decided"] as const;
export type Sort = (typeof SORTS)[number];
export type CastRow = { person: Person; title: string; groupId: string | null; life: Life; line: Fact | null; first: number | null; done: number; all: number };
const TIERS = [["lead", "Leads"], ["main", "Main"], ["secondary", "Secondary"], ["minor", "Minor"]] as const;

export function castOf(codex: Codex, chapter: number | null): CastRow[] {
  return codex.characters.filter((p) => !p.sample).map((person) => {
    const chapters = lifeEvents(codex, person.id).flatMap((e) => e.chapters);
    const group = groupOf(person, chapter);
    return { person, title: nameOf(person), groupId: codex.groups.some((g) => g.id === group) ? group : null, life: lifeOf(person, chapter), line: person.job ?? person.background ?? person.age, first: chapters.length ? Math.min(...chapters) : null, ...decidedOf(codex, person) };
  });
}
/** The cast in sections, in the order I asked for. Empty sections are left out. */
export function sectionsOf(codex: Codex, rows: CastRow[], sort: Sort): { title: string | null; rows: CastRow[] }[] {
  const rank = (r: CastRow) => TIERS.findIndex(([t]) => t === r.person.tier);
  const list = [...rows].sort((a, b) => rank(a) - rank(b));
  const pack = (parts: [string, (r: CastRow) => boolean][]) => parts.map(([title, test]) => ({ title, rows: list.filter(test) })).filter((s) => s.rows.length > 0);
  if (sort === "group") return pack([...codex.groups.map((g): [string, (r: CastRow) => boolean] => [nameOf(g), (r) => r.groupId === g.id]), ["In no group", (r) => r.groupId === null]]);
  if (sort === "importance") return pack(TIERS.map(([t, title]) => [title, (r) => r.person.tier === t]));
  if (sort === "chapter") return pack([...[...new Set(list.map((r) => r.first).filter((n) => n !== null))].sort((a, b) => a - b).map((n): [string, (r: CastRow) => boolean] => [`Chapter ${n}`, (r) => r.first === n]), ["In no chapter yet", (r) => r.first === null]]);
  return rows.length ? [{ title: null, rows: list.sort((a, b) => a.done - b.done) }] : [];
}
