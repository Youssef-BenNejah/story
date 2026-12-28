// The only place that decides what is visible (BUILD.md 8.2).
// Components receive a codex that was already filtered here, so they never look at `reveal`.
import type { z } from "zod";
import type { Codex, Reveal as RevealSchema } from "./schema.ts";

export type Reveal = z.infer<typeof RevealSchema>;
export type Viewer = { mode: "author"; /** The wall at this chapter. Without it, the whole story. */ chapter?: number } | { mode: "reader"; chapter: number };

export function canSee(reveal: Reveal, viewer: Viewer): boolean {
  if (viewer.mode === "author") return true;
  if (reveal === "public") return true;
  if (typeof reveal === "number") return viewer.chapter >= reveal;
  return false; // "author" and "unset"
}

/** Clues, my to-do list and the history of my decisions are working papers. A reader has no such screens. */
export const canOpenPapers = (viewer: Viewer) => viewer.mode === "author";
/** The chapter from which a reader knows this. Null when it is never shown, or nobody has decided when. */
export const knownFrom = (reveal: Reveal): number | null => reveal === "public" ? 1 : typeof reveal === "number" ? reveal : null;

/** A note for the author about a hidden item. Null when public, and always null for the reader. */
export function secrecyNote(reveal: Reveal, viewer: Viewer): string | null {
  if (viewer.mode === "reader" || reveal === "public") return null;
  if (reveal === "author") return "Author only";
  if (reveal === "unset") return "Hidden, chapter not set";
  return `Reader learns it in chapter ${reveal}`;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isFact = (v: unknown): v is { text: string; reveal: Reveal } => isObj(v) && "text" in v && "status" in v && "reveal" in v;

/** An entity has no meaning without these facts, so it goes when they go. */
const REQUIRED_FACTS: Record<string, string[]> = {
  events: ["action"], rules: ["rule"], questions: ["question"], tips: ["tip"], relations: ["text"],
  movements: ["text"], decisions: ["decision"], contradictions: ["first", "second"],
};
/** An entry has no meaning without the thing it points to. */
const REQUIRED_REFS = ["from", "to", "characterId", "creatureId", "arcId", "groupId", "placeId"];
/** Working notes for the author. Even their existence can give a twist away. */
const AUTHOR_ONLY: Obj = { source: "", clueIds: [], structure: { classic: null, tryFail: null }, tests: [], revealChapter: null, chapterTo: null, lossAndGain: null, readerBelieves: null, tension: null, pages: null, blocks: [], usedInIds: [], brokenByIds: [] };
/** The end of something, or the day someone learns it. A later chapter would tell the reader what is coming. */
const LATER = ["to", "toChapter", "learnsInChapter", "crossesInChapter"];

function isHidden(kind: string, e: Obj, viewer: Extract<Viewer, { mode: "reader" }>): boolean {
  const later = (v: unknown) => typeof v === "number" && v > viewer.chapter;
  if ("reveal" in e && !canSee(e.reveal as Reveal, viewer)) return true;
  if ((REQUIRED_FACTS[kind] ?? []).some((k) => { const f = e[k]; return isFact(f) && !canSee(f.reveal, viewer); })) return true;
  if (later(e.fromChapter) || later(e.chapterFrom)) return true;
  if (kind === "chapters" && later(e.number)) return true;
  if (kind === "events") {
    const chapters = e.chapters as number[];
    if (chapters.length > 0 && chapters.every(later)) return true;
  }
  return false;
}

/** The codex as this viewer may know it. Nothing hidden remains: no text, name, ID, count or gap. */
export function visibleCodex(codex: Codex, viewer: Viewer): Codex {
  if (viewer.mode === "author") return codex;
  const lists = Object.entries(codex).filter(([, v]) => Array.isArray(v)) as unknown as [string, Obj[]][];

  const hidden = new Set<unknown>();
  for (const [kind, list] of lists) for (const e of list) if (isHidden(kind, e, viewer)) hidden.add(e.id);
  for (const e of codex.relations) if (hidden.has(e.from) || hidden.has(e.to)) hidden.add(e.id);
  for (const e of codex.movements) if (hidden.has(e.placeId) || hidden.has(e.groupId)) hidden.add(e.id);
  for (const e of codex.loveStories) if (e.people.some((p) => hidden.has(p))) hidden.add(e.id);

  // How sure the author is, is not for readers. Only "not decided" stays, because it is not a fact of the story yet.
  const soon = (key: string, v: unknown) => key === "status" ? (v === "open" ? v : "confirmed") : (LATER.includes(key) && typeof v === "number" && v > viewer.chapter ? null : v);
  const clean = (v: unknown, key: string): unknown => {
    if (typeof v === "string") return hidden.has(v) ? null : v;
    if (isFact(v)) return canSee(v.reveal, viewer) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, soon(k, x)])) : null;
    if (Array.isArray(v)) {
      if (key === "steps") return v.map((x) => clean(x, "")); // the story circle always has 8 places
      if (key === "chapters") return v.filter((n) => n <= viewer.chapter);
      return v.filter((x) => keepEntry(key, x)).map((x) => clean(x, "")).filter((x) => x !== null);
    }
    if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k in AUTHOR_ONLY ? AUTHOR_ONLY[k] :  clean(soon(k, x), k)]));
    return v;
  };
  const keepEntry = (key: string, x: unknown): boolean => {
    if (!isObj(x) || isFact(x)) return true;
    if (typeof x.from === "number" && x.from > viewer.chapter) return false;
    if ("reveal" in x && !canSee(x.reveal as Reveal, viewer)) return false; // pictures
    // The title of a detail is a hint too, so it goes with its last fact.
    if (key === "details" && !(x.facts as Obj[]).some((f) => canSee(f.reveal as Reveal, viewer))) return false;
    // The state itself is the secret ("turned"), so it goes together with its note.
    if (key === "states" && isFact(x.note) && !canSee(x.note.reveal, viewer)) return false;
    // What a weapon does to a type is told by the reason, and a part by its story.
    if (key === "matchups" && !(isFact(x.why) && canSee(x.why.reveal, viewer))) return false;
    if (key === "parts" && ![x.from, x.otherUse].some((f) => isFact(f) && canSee(f.reveal, viewer))) return false;
    return !REQUIRED_REFS.some((k) => hidden.has(x[k]));
  };

  // What a character learns later is still unknown to them now.
  const people = codex.characters.map((c) => {
    const at = (now: boolean) => [...c.knows.map((k) => ({ k, now: k.learnsInChapter === null || k.learnsInChapter <= viewer.chapter })), ...c.doesNotKnow.map((k) => ({ k, now: k.learnsInChapter !== null && k.learnsInChapter <= viewer.chapter }))].filter((x) => x.now === now).map((x) => x.k);
    return { ...c, knows: at(true), doesNotKnow: at(false) };
  });
  // A model with a missing part would show that something is hidden, so it waits until every part is known.
  const weapons = codex.weapons.map((w) => (w.parts.every((p) => keepEntry("parts", p)) ? w : { ...w, model: null, parts: [] }));
  return Object.fromEntries(Object.entries({ ...codex, characters: people, weapons }).map(([kind, v]) => [
    kind,
    Array.isArray(v) ? (v as unknown as Obj[]).filter((e) => !hidden.has(e.id)).map((e) => clean(e, "")) : v,
  ])) as unknown as Codex;
}
