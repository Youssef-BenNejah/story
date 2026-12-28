// Rules for weapons and creatures. Pure functions, for an already filtered codex.
import type { Codex } from "./schema.ts";
import type { Fact } from "./selectors.ts";

export type Weapon = Codex["weapons"][number];
export type Creature = Codex["creatures"][number];
export type Part = Weapon["parts"][number];
export type Spot = [number, number, number];

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
/** How far a part has moved. Lower stages go first, and the next one starts when the last is half done. */
export function movedBy(part: Pick<Part, "stage" | "explode">, parts: Pick<Part, "stage">[], apart: number): Spot {
  const stages = [...new Set(parts.map((p) => p.stage))].sort((a, b) => a - b), n = stages.length;
  const width = n > 1 ? 2 / (n + 1) : 1, start = (stages.indexOf(part.stage) * width) / 2;
  const k = smooth(clamp((clamp(apart) - start) / width));
  return part.explode.map((v) => v * k) as Spot;
}

/** Null while the hero still has it. With no chapter chosen, nothing is lost yet: the page names the event instead. */
export function lostAt(codex: Codex, w: Weapon, chapter: number | null) {
  const event = w.lostInEventId ? codex.events.find((e) => e.id === w.lostInEventId) : undefined;
  return event && chapter !== null && event.chapters.some((n) => n <= chapter) ? event : null;
}

export type ToolFilter = { owner?: string; group?: string; use?: string; against?: string };
export function toolsOf(codex: Codex, chapter: number | null, f: ToolFilter = {}): Weapon[] {
  return codex.weapons.filter((w) => !w.sample
    && (!f.owner || w.ownerId === f.owner) && (!f.group || w.groupId === f.group)
    && (!f.use || (f.use === "lost") === (lostAt(codex, w, chapter) !== null))
    && (!f.against || w.matchups.some((m) => m.creatureId === f.against && m.effect === "strong")));
}

/** The five rules that every weapon follows. */
export const fiveRules = (w: Weapon): { label: string; path: "problem" | "principle" | "weakness" | "dayItFails" | null; fact: Fact | null; done: boolean }[] => [
  { label: "The problem it solves", path: "problem", fact: w.problem, done: w.problem !== null },
  { label: "Salvaged parts", path: null, fact: null, done: w.parts.length > 0 },
  { label: "One simple principle", path: "principle", fact: w.principle, done: w.principle !== null },
  { label: "Weakness", path: "weakness", fact: w.weakness, done: w.weakness !== null },
  { label: "The day it fails", path: "dayItFails", fact: w.dayItFails, done: w.dayItFails !== null },
];

export const EFFECT = { strong: "Strong", ok: "Works", weak: "Weak", dangerous: "Danger", unknown: "?" } as const;
/** One column for every zombie type. Turned animals are not a type of zombie, so they are left out. */
export function matchupsOf(codex: Codex, w: Weapon) {
  return codex.creatures.filter((c) => !c.sample && c.model !== "animal").map((creature) => {
    const m = w.matchups.find((x) => x.creatureId === creature.id);
    return { creature, effect: m?.effect ?? ("unknown" as const), why: m?.why ?? null };
  });
}

/** Every type has a 3D figure, except animals: they have a table. */
export const BODIES = ["classic", "rock", "chemical", "fast"] as const, COLOSSAL = ["colossal-crowd", "colossal-whale"] as const;
/** The figures that are one wooden person. */
export type Body3D = "human" | (typeof BODIES)[number];
export type Kind3D = Body3D | (typeof COLOSSAL)[number];
export const isColossal = (k: Kind3D): k is (typeof COLOSSAL)[number] => (COLOSSAL as readonly string[]).includes(k);
export const hasFigure = (c: Creature): boolean => ([...BODIES, ...COLOSSAL] as readonly string[]).includes(c.model) && c.how !== null;

export type Lit = "head" | "joints" | "soaked" | "body";
const PLACE: Partial<Record<Creature["model"], Lit>> = { rock: "joints", chemical: "soaked", fast: "body" };
/** Where the weak point is on the body, only when this viewer knows it. */
export function weakSpot(codex: Codex, c: Creature): { at: Lit; fact: Fact } | null {
  const place = PLACE[c.model];
  if (place) return c.weakPoint && { at: place, fact: c.weakPoint };
  // The weak point of a classic zombie is a rule of the world: destroy the brain.
  const brain = c.model === "classic" && codex.rules.find((r) => !r.sample && r.area === "zombies" && /\bbrain\b/i.test(r.rule.text));
  return brain ? { at: "head", fact: brain.rule } : null;
}
