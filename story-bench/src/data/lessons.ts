// The animated lessons in public/iso, and the facts they are built from. For an already filtered codex.
import type { Codex } from "./schema.ts";
import type { Fact } from "./selectors.ts";

export type Lesson = { id: string; title: string; question: string; /** The screen it hangs on. */ page: "creatures" | "weapons"; /** What the drawing adds, for the author. */ drawing: string; steps: Record<string, number>; facts: [id: string, field: string, text: string][] };
export const LESSONS: Lesson[] = [{
  id: "body-becomes-type", title: "How a body becomes a type", question: "Why does a bad fighter create a worse enemy?", page: "creatures",
  drawing: "The places of the wounds and the way they move are only a drawing. Rock shows hard places, not bone, because your file still marks that fact to check.",
  steps: { creature_rock: 4, creature_chemical: 5, creature_fast: 6 },
  facts: [
    ["rule_013", "rule", "The body becomes what it goes through. The infection keeps repairing the body, but badly. No supernatural powers."],
    ["rule_014", "rule", "A wound that does not kill makes a zombie harder in that place. A bad fighter creates a worse enemy."],
    ["creature_rock", "strength", "Breaks a machete"], ["creature_rock", "weakPoint", "Stiff joints, falls easily"],
    ["creature_chemical", "how", "Soaked in fuel or toxic products from the port"], ["creature_chemical", "weakPoint", "Its smell gives it away"], ["creature_chemical", "badWeapon", "An electric weapon can set everything on fire"],
    ["creature_fast", "how", "Ran after prey for weeks, for example along a highway, until only tendon and lean muscle were left"], ["creature_fast", "strength", "Very fast"], ["creature_fast", "weakPoint", "Light and fragile"],
  ],
}, {
  id: "horde-finds-home", title: "How a horde finds a home", question: "Why can no home last forever?", page: "creatures",
  drawing: "The house, the distances and the cause of the sound are only a drawing. The story does not say what makes the sound.",
  steps: { creature_classic: 1 },
  facts: [
    ["rule_018", "rule", "Hordes always follow, but they are slow. A home can last weeks or months, never forever."],
    ["rule_040", "rule", "Senses: hearing first, then smell. Poor sight."], ["rule_041", "rule", "Hordes: one follows a sound, the closest follow it, then all the others."],
    ["rule_017", "rule", "Speed: a steady walk, with a short lunge when close. They never rest."], ["rule_042", "rule", "Weakness: stairs, ladders, slippery ground."],
  ],
}, {
  id: "missing-part", title: "The part that is missing", question: "What does the group lose when it builds a weapon?", page: "weapons",
  drawing: "The weapon is a closed box, because your story has no finished design yet. The table, the path and the people are only a drawing.",
  steps: {},
  facts: [
    ["rule_021", "rule", "Five rules: a problem, salvaged parts, one simple principle, a weakness, a day it fails."],
    ["rule_022", "rule", "Every part has another use. Each invention is a group decision."], ["rule_023", "rule", "Weapons buy time. They open a path or save one person, but never solve everything."],
  ],
}];

/** The lessons whose every fact is known here, with the facts that changed after the lesson was made. */
export function lessonsFor(seen: Codex, page?: Lesson["page"]): { lesson: Lesson; changed: string[] }[] {
  const all = new Map<string, Record<string, unknown>>([...seen.rules, ...seen.creatures].map((e) => [e.id, e]));
  return LESSONS.filter((l) => !page || l.page === page).flatMap((lesson) => {
    const now = lesson.facts.map(([id, field, then]) => ({ then, text: (all.get(id)?.[field] as Fact | null | undefined)?.text }));
    return now.some((f) => f.text === undefined) ? [] : [{ lesson, changed: now.filter((f) => f.text !== f.then).map((f) => f.text!) }];
  });
}
/** The step that shows this creature, or null. */
export const lessonStep = (lesson: Lesson, id: string): number | null => lesson.steps[id] ?? null;
