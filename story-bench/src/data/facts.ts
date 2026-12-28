// Every fact of a card in one flat list, and the address of every card. Give this an already filtered codex.
import { sayKey, sayPath } from "./changes.ts";
import { nameOf, FIELDS } from "./people.ts";
import type { Codex } from "./schema.ts";
import type { Fact, Kind } from "./selectors.ts";

export type Said = { label: string; fact: Fact };
export function factsOf(entity: object): Said[] {
  const out: Said[] = [];
  const walk = (v: unknown, path: (string | number)[]): void => {
    if (!v || typeof v !== "object") return;
    const o = v as Record<string, unknown>;
    if (typeof o.text === "string" && "status" in o) {
      const words = path.filter((k) => typeof k === "string");
      out.push({ label: FIELDS.find((f) => f.path.join() === words.join())?.label ?? (words.at(-1) === "facts" && words.length === 1 ? "About" : sayPath(path.at(-1) === undefined || typeof path.at(-1) === "string" ? path : path.slice(0, -1))), fact: o as unknown as Fact });
      return;
    }
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...path, i]));
    else if (typeof o.title === "string" && Array.isArray(o.facts)) for (const f of o.facts as Fact[]) out.push({ label: o.title, fact: f });
    else for (const [k, x] of Object.entries(o)) walk(x, [...path, k]);
  };
  walk(entity, []);
  return out;
}

const PAGE: Partial<Record<Kind, string>> = { characters: "people", events: "events", groups: "groups", weapons: "weapons", creatures: "creatures", twists: "twists", loveStories: "love" };
const LIST: Partial<Record<Kind, string>> = { arcs: "chapters", rules: "rules", tips: "notebook", decisions: "decisions", contradictions: "decisions", storyLines: "distant" };
/** `who` keeps the reader or the chapter in the address. */
export function linkOf(codex: Codex, kind: Kind, id: string, who: string): string {
  const e = (codex[kind] as { id: string }[]).find((x) => x.id === id) as Record<string, unknown> | undefined;
  const more = (k: string, v: string) => `${who ? `${who}&` : "?"}${k}=${v}`;
  if (PAGE[kind]) return `/${PAGE[kind]}/${id}${who}`;
  if (kind === "chapters") return `/chapters${who}#chapter-${e?.number}`;
  if (kind === "places") return `/map${more("place", id)}`;
  if (kind === "movements") return `/map${more("place", String(e?.placeId))}`;
  if (kind === "questions") return `/${e?.kind === "author" ? "undecided" : "questions"}${who}#${id}`;
  if (kind === "relations") return `/${String(e?.from).startsWith("char_") ? "people" : "groups"}/${e?.from}${who}`;
  return `/${LIST[kind]}${who}#${id}`;
}
export const KIND_WORD: Record<Kind, string> = { characters: "Person", groups: "Group", events: "Event", places: "Place", creatures: "Creature", weapons: "Weapon", loveStories: "Love story", arcs: "Arc", chapters: "Chapter", relations: "Relation", rules: "Rule", questions: "Question", twists: "Twist", storyLines: "Distant story", tips: "Survival tip", movements: "Movement", decisions: "Decision", contradictions: "Contradiction" };
export const kindOf = (codex: Codex, id: string): Kind | null => (Object.entries(codex).find(([, v]) => Array.isArray(v) && (v as { id: string }[]).some((e) => e.id === id))?.[0] as Kind | undefined) ?? null;
export { nameOf, sayKey };
