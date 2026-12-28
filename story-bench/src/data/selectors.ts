import type { z } from "zod";
import type { Codex, Fact as FactSchema, Status as StatusSchema } from "./schema.ts";
import type { Reveal } from "./visibility.ts";

export type Fact = z.infer<typeof FactSchema>;
export type Status = z.infer<typeof StatusSchema>;
export type Kind = Exclude<keyof Codex, "version">;
export type Row = { id: string; kind: Kind; title: string; name: string | null; line: Fact | null; /** Set when the line is more secret than the entity itself. */ lineReveal: Reveal | null; status: Status; reveal: Reveal };

export const KINDS: { kind: Kind; title: string; layout: "cards" | "sheet" }[] = [
  { kind: "characters", title: "Characters", layout: "cards" },
  { kind: "groups", title: "Groups", layout: "cards" },
  { kind: "events", title: "Events", layout: "cards" },
  { kind: "places", title: "Places", layout: "cards" },
  { kind: "creatures", title: "Creatures", layout: "cards" },
  { kind: "weapons", title: "Weapons", layout: "cards" },
  { kind: "loveStories", title: "Love stories", layout: "cards" },
  { kind: "arcs", title: "Arcs", layout: "cards" },
  { kind: "chapters", title: "Chapters", layout: "cards" },
  { kind: "relations", title: "Relations", layout: "sheet" },
  { kind: "rules", title: "Rules", layout: "sheet" },
  { kind: "questions", title: "Open questions", layout: "sheet" },
  { kind: "twists", title: "Twists", layout: "cards" },
  { kind: "storyLines", title: "Distant stories", layout: "cards" },
  { kind: "tips", title: "Survival tips", layout: "sheet" },
  { kind: "movements", title: "Movements", layout: "sheet" },
  { kind: "decisions", title: "Decisions", layout: "sheet" },
  { kind: "contradictions", title: "Contradictions", layout: "sheet" },
];

/** The one line that says most about an entity. Null means nobody has decided it. */
const LINE: { [K in Kind]: (e: Codex[K][number]) => Fact | null } = {
  characters: (e) => e.job ?? e.background ?? e.age,
  groups: (e) => e.facts[0] ?? e.rule ?? e.belief ?? e.goal,
  events: (e) => e.action,
  places: (e) => e.facts[0] ?? null,
  creatures: (e) => e.how,
  weapons: (e) => e.problem ?? e.principle ?? e.usefulOutsideFights,
  loveStories: (e) => e.nature,
  arcs: (e) => e.question ?? e.centre,
  chapters: (e) => e.goal ?? e.hook,
  relations: (e) => e.text,
  rules: (e) => e.rule,
  questions: (e) => e.question,
  twists: (e) => e.readerBelieves,
  storyLines: (e) => e.truthPiece,
  tips: (e) => e.tip,
  movements: (e) => e.text,
  decisions: (e) => e.decision,
  contradictions: (e) => e.first,
};

/** Demo objects (`sample: true`) are never listed or counted. Give this an already filtered codex. */
export function rowsOf(codex: Codex, kind: Kind): Row[] {
  const names = new Map<string, string>([...codex.characters, ...codex.groups].map((e) => [e.id, e.name ?? e.label]));
  const own = (line: Fact | null, reveal: Reveal) => (line && line.reveal !== reveal && reveal === "public" ? line.reveal : null);
  return (codex[kind] as Codex[Kind][number][]).filter((e) => !e.sample).map((e) => {
    const line = (LINE[kind] as (x: typeof e) => Fact | null)(e);
    const base = { id: e.id, kind, line };
    if ("label" in e) return { ...base, title: e.name ?? e.label, name: e.name, status: e.status, reveal: e.reveal, lineReveal: own(line, e.reveal) };
    const title = "type" in e
      ? `${names.get(e.from) ?? e.from} ${e.mutual ? "and" : "to"} ${names.get(e.to) ?? e.to}: ${e.type.replace("-", " ")}`
      : e.kind === "horde" ? "A horde moves" : "A group moves";
    return { ...base, title, name: null, status: e.text.status, reveal: e.text.reveal, lineReveal: null };
  });
}
