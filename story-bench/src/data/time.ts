// Time in the story: what is true at a chapter, where events stand on the timeline, how chapters are balanced.
// Pure functions. Give them an already filtered codex.
import type { Codex } from "./schema.ts";
import { visibleCodex, type Viewer } from "./visibility.ts";

export type StoryEvent = Codex["events"][number];
/** About 100 chapters are planned, for now. A fixed end of the slider, so that it says nothing about how far the story is written. */
export const PLANNED = 100;

/** Has this begun by that chapter, and not ended yet? Null means nobody has decided when. */
export const lasts = (r: { fromChapter: number | null; toChapter: number | null }, chapter: number | null) =>
  chapter === null || ((r.fromChapter === null || r.fromChapter <= chapter) && (r.toChapter === null || r.toChapter >= chapter));
export const isLater = (e: { chapters: number[] }, chapter: number) => e.chapters.length > 0 && e.chapters.every((n) => n > chapter);

/** The real story at a chapter, secrets included. Things without a chapter stay: nobody has said that they come later. */
export function worldAt(codex: Codex, chapter: number): Codex {
  return { ...codex, events: codex.events.filter((e) => !isLater(e, chapter)), relations: codex.relations.filter((r) => lasts(r, chapter)), movements: codex.movements.filter((m) => lasts(m, chapter)) };
}
/** What this viewer sees, at the chapter that they chose. */
export function storyFor(codex: Codex, viewer: Viewer): Codex {
  if (viewer.mode === "reader") return visibleCodex(codex, viewer);
  return viewer.chapter ? worldAt(codex, viewer.chapter) : codex;
}

type Knowledge = Codex["characters"][number]["knows"][number];
/** What somebody knows changes when they learn it. `home` says in which list the fact is saved. */
export function knowledgeAt(p: Codex["characters"][number], chapter: number | null) {
  const knows: Knowledge[] = [], later: Knowledge[] = [], learned: Knowledge[] = [], not: Knowledge[] = [];
  for (const k of p.knows) (chapter === null || k.learnsInChapter === null || k.learnsInChapter <= chapter ? knows : later).push(k);
  for (const k of p.doesNotKnow) (chapter !== null && k.learnsInChapter !== null && k.learnsInChapter <= chapter ? learned : not).push(k);
  return { knows, learned, not, later };
}

/** "Day 12" is 12, "3 weeks before" is -21. Null when the words are not a date like that. */
export function dayOf(text: string | null | undefined): number | null {
  if (!text) return null;
  const day = /^\s*day\s+(-?\d+)(?:\D+(\d{1,2}):(\d{2}))?/i.exec(text);
  if (day) return Number(day[1]) + (day[2] ? (Number(day[2]) + Number(day[3]) / 60) / 24 : 0);
  const span = /^\s*(\d+|a|an|one|two|three|four|five|six)\s+(hour|day|week|month|year)s?\s+(before|after|later)\b/i.exec(text);
  if (!span) return null;
  const words = ["a", "one", "two", "three", "four", "five", "six"], n = Number(span[1]) || Math.max(1, words.indexOf(span[1]!.toLowerCase()));
  return n * { hour: 1 / 24, day: 1, week: 7, month: 30, year: 365 }[span[2]!.toLowerCase() as "day"]! * (span[3]!.toLowerCase() === "before" ? -1 : 1);
}
export function saySpan(days: number): string {
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (days < 1) return say(Math.round(days * 24), "hour");
  if (days >= 365) return say(Math.round(days / 365), "year");
  if (days >= 60) return say(Math.round(days / 30), "month");
  return days >= 7 && days % 7 === 0 ? say(days / 7, "week") : say(Math.round(days), "day");
}

export const ZOOMS = { years: 0.5, months: 5, weeks: 24, days: 260, hours: 1500 } as const; // pixels for one day
export type Zoom = keyof typeof ZOOMS;
export const TAG = { w: 216, h: 104, gap: 40, stack: 12 };
export type Spot = { event: StoryEvent; x: number; lane: number; row: number };
export type Line = {
  spots: Spot[]; lanes: { id: string | null; rows: number }[]; width: number;
  /** The way between two moments. `days` is null when nobody has decided how long it takes. */
  gaps: { from: number; to: number; days: number | null }[];
  chapters: { number: number; x: number; events: string[] }[];
  /** Told after something that happens later in the world. */
  flashbacks: Set<string>;
  waiting: StoryEvent[];
};
/** Two tracks: the real order of the world, and the order in which the reader learns it. */
export function lineUp(events: StoryEvent[], zoom: Zoom, known: number[] = []): Line {
  const placed = events.filter((e) => e.order !== null).sort((a, b) => a.order! - b.order!);
  const ids = [...new Set(placed.map((e) => e.storyLineId))].sort((a, b) => (a === null ? -1 : b === null ? 1 : a.localeCompare(b)));
  const lanes = (ids.length ? ids : [null]).map((id) => ({ id, rows: 1 }));
  const spots: Spot[] = [], gaps: Line["gaps"] = [];
  let x = 0, before: { order: number; day: number | null } | null = null, rows = new Map<number, number>();
  for (const event of placed) {
    const day = dayOf(event.dateText?.text);
    if (before === null || before.order !== event.order) {
      if (before) {
        const days = day !== null && before.day !== null && day > before.day ? day - before.day : null;
        const to = x + Math.max(TAG.w + TAG.gap, (days ?? 0) * ZOOMS[zoom]);
        gaps.push({ from: x, to, days });
        x = to;
      }
      rows = new Map();
      before = { order: event.order!, day };
    } else before.day ??= day;
    const lane = lanes.findIndex((l) => l.id === event.storyLineId), row = rows.get(lane) ?? 0;
    rows.set(lane, row + 1);
    lanes[lane]!.rows = Math.max(lanes[lane]!.rows, row + 1);
    spots.push({ event, x, lane, row });
  }
  const numbers = [...new Set([...known, ...events.flatMap((e) => e.chapters)])].sort((a, b) => a - b);
  let last = -Infinity;
  const chapters = numbers.map((number) => {
    const here = spots.filter((s) => s.event.chapters.includes(number));
    const wish = here.length ? here.reduce((n, s) => n + s.x, 0) / here.length + TAG.w / 2 : 0;
    last = Math.max(last + 150, wish, 60);
    return { number, x: last, events: here.map((s) => s.event.id) };
  });
  const flashbacks = new Set<string>();
  for (const a of placed) for (const b of placed) if (a.order! < b.order! && a.chapters.length && b.chapters.length && Math.min(...a.chapters) > Math.min(...b.chapters)) flashbacks.add(a.id);
  return { spots, lanes, gaps, chapters, flashbacks, width: Math.max(x + TAG.w, last + 60), waiting: events.filter((e) => e.order === null) };
}

export const CLASSIC = { exposition: "Exposition", rising: "Rising action", climax: "Climax", falling: "Falling action", resolution: "Resolution" } as const;
export const TRY_FAIL = { act: "Acts", unexpected: "Unexpected result", plan: "New plan", failure: "Failure", betrayal: "Betrayal", worst: "Worst moment", desperate: "Desperate act", cost: "Painful cost", recognition: "Understands", final: "Final struggle" } as const;
export type Filter = { person?: string | null; group?: string | null; place?: string | null; arc?: string | null; step?: string | null };
/** An event belongs to its own arc, or else to the arc of one of its chapters. */
export const arcsOf = (codex: Codex, e: StoryEvent) => new Set([e.arcId, ...codex.chapters.filter((c) => e.chapters.includes(c.number)).map((c) => c.arcId)].filter((a) => a !== null));
export function filterEvents(codex: Codex, f: Filter): StoryEvent[] {
  const members = new Set(codex.characters.filter((c) => c.groups.some((g) => g.groupId === f.group)).map((c) => c.id));
  return codex.events.filter((e) => !e.sample
    && (!f.person || e.people.some((p) => p.characterId === f.person)) && (!f.group || e.people.some((p) => members.has(p.characterId)))
    && (!f.place || e.placeId === f.place) && (!f.arc || arcsOf(codex, e).has(f.arc)) && (!f.step || e.structure.classic === f.step || e.structure.tryFail === f.step));
}

/** The events that led here, and those that followed. A link written on one side only still counts. */
export function chainOf(codex: Codex, e: StoryEvent) {
  const events = codex.events.filter((x) => !x.sample);
  return {
    causes: events.filter((x) => x.id !== e.id && (e.causeIds.includes(x.id) || x.resultIds.includes(e.id))),
    results: events.filter((x) => x.id !== e.id && (e.resultIds.includes(x.id) || x.causeIds.includes(e.id))),
  };
}

/** Is the saga in balance? Only chapters with an event can be measured. */
export function balanceOf(codex: Codex) {
  const events = codex.events.filter((e) => !e.sample && e.chapters.length > 0);
  const chapters = [...new Set(events.flatMap((e) => e.chapters))].sort((a, b) => a - b), last = chapters.at(-1) ?? 0;
  const own = new Set(codex.characters.find((c) => c.tier === "lead")?.groups.map((g) => g.groupId));
  const home = new Set(codex.characters.filter((c) => c.tier === "lead" || c.groups.some((g) => own.has(g.groupId))).map((c) => c.id));
  const withHome = chapters.filter((n) => events.some((e) => e.chapters.includes(n) && e.people.some((p) => home.has(p.characterId))));
  const spans = codex.storyLines.filter((l) => !l.sample).flatMap((l) => { const at = events.filter((e) => e.storyLineId === l.id).flatMap((e) => e.chapters); return at.length ? [{ from: Math.min(...at), to: Math.max(...at) }] : []; });
  const seen = codex.characters.filter((c) => !c.sample).map((c) => ({ person: c, last: Math.max(0, ...events.filter((e) => e.people.some((p) => p.characterId === c.id)).flatMap((e) => e.chapters)) }));
  return {
    chapters: chapters.length, withHome: withHome.length, mostStories: Math.max(0, ...chapters.map((n) => spans.filter((s) => s.from <= n && s.to >= n).length)),
    away: seen.filter((s) => s.last > 0).map((s) => ({ person: s.person, ago: last - s.last })).sort((a, b) => b.ago - a.ago), never: seen.filter((s) => s.last === 0).map((s) => s.person),
  };
}

/** What the reader misses or believes wrongly at a chapter. For the author's eyes only. */
export function differences(codex: Codex, chapter: number) {
  const truth = worldAt(codex, chapter), seen = visibleCodex(codex, { mode: "reader", chapter });
  const missing = <T extends { id: string; sample: boolean }>(a: T[], b: { id: string }[]) => { const has = new Set(b.map((x) => x.id)); return a.filter((x) => !x.sample && !has.has(x.id)); };
  const known = new Set(seen.events.map((e) => e.id));
  return {
    people: missing(truth.characters, seen.characters), groups: missing(truth.groups, seen.groups), events: missing(truth.events, seen.events),
    wrong: truth.events.filter((e) => !e.sample && known.has(e.id) && (e.readerBelieves || (e.truth && !seen.events.find((x) => x.id === e.id)!.truth))),
  };
}
/** The reader's wall: where the reader believes something wrong, the event says that instead. */
export function believedBy(codex: Codex, chapter: number): Codex {
  const belief = new Map(codex.events.filter((e) => e.readerBelieves && e.readerBelieves.status !== "open").map((e) => [e.id, e.readerBelieves!]));
  const seen = visibleCodex(codex, { mode: "reader", chapter });
  return { ...seen, events: seen.events.map((e) => ({ ...e, action: belief.get(e.id) ?? e.action })) };
}
