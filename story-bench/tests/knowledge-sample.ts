import type { Clue, Codex } from "../src/data/schema.ts";
import { firstCodex } from "./helpers.ts";

type R = "public" | "author" | "unset" | number;
const f = (text: string, reveal: R = "public") => ({ text, status: "confirmed" as const, reveal });
const base = (id: string, label: string, reveal: R = "public") => ({ id, label, name: null, status: "confirmed" as const, reveal, source: "Test", images: [], sample: false });

/** The story does not have these things yet, so the tests bring their own. */
export function fullCodex(): Codex {
  const c = firstCodex(), placed = c.places.filter((p) => p.x !== null), dog = c.events.find((e) => e.id === "event_dog")!;
  dog.clueIds = ["H001", "H002"];
  c.twists.push({ ...base("twist_test", "Zugzwang twist", "author"), type: f("Hidden cause", "author"), readerBelieves: f("The dog is happy", "author"), truth: f("The dog smells quicksilver", "author"), whoHidesIt: null, clueIds: ["H001", "H002", "H009"], redHerrings: [f("Afraid of thunder", "author")], revealChapter: 4, scenesThatChange: ["event_dog"], cost: null, tests: [{ name: "Fair", passed: true, note: null }] });
  c.movements.push(
    { id: "move_a", kind: "horde", groupId: null, placeId: placed[0]!.id, fromChapter: 3, toChapter: 5, text: f("Xylophone horde"), source: "Test", sample: false },
    { id: "move_b", kind: "group", groupId: "group_neighbours", placeId: placed[1]!.id, fromChapter: 6, toChapter: null, text: f("They run away"), source: "Test", sample: false });
  c.decisions.push({ ...base("decision_a", "Old decision", "author"), decision: f("Quokka city", "author"), date: "2026-12-01", replaces: [f("Narwhal city", "author")] }, { ...base("decision_b", "New decision", "author"), decision: f("Second thought", "author"), date: "2026-12-05", replaces: [] });
  c.contradictions.push({ ...base("contradiction_a", "Two ages", "author"), first: f("He is thirty", "author"), second: f("He is forty", "author"), resolution: null });
  c.storyLines.push({ ...base("line_a", "The lighthouse"), people: ["char_sibling"], truthPiece: f("Vermilion letter", "author"), connectsBy: null, crossesInChapter: 8 });
  c.events.push({ ...structuredClone(dog), id: "event_far", label: "Waiting for a train", storyLineId: "line_a", chapters: [2], clueIds: [], people: [], causeIds: ["event_dog"], resultIds: [], truth: null, action: f("Somebody waits for a train") });
  c.questions.push({ ...base("question_reader_a", "Why does the bell ring?"), kind: "reader", question: f("Why does the bell ring?", 2), options: [], blocks: [], answer: f("Because of the wombat", 5) });
  return c;
}
const at = (chapter: number | null) => ({ chapter, scene: "The door", note: null });
export const clues: Clue[] = [
  { id: "H001", surface: "The dog growls at the leg", truth: "The leg is ill", type: "behaviour", importance: "high", status: "planted", planted: at(1), resolved: at(null), abandoned_reason: null },
  { id: "H002", surface: "He limps", truth: "A bite", type: "body", importance: "low", status: "resolved", planted: at(1), resolved: at(20), abandoned_reason: null },
  { id: "H003", surface: "A smell", truth: "Meat", type: "smell", importance: "low", status: "planted", planted: at(2), resolved: at(null), abandoned_reason: null },
  { id: "H004", surface: "A red hat", truth: "Nothing", type: "object", importance: "low", status: "abandoned", planted: at(null), resolved: at(null), abandoned_reason: "Too clear" },
];
