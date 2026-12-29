// Clues, twists, questions, rules, places and love stories: what stands where, and what needs attention.
// Pure functions. Give them an already filtered codex.
import { checkCodex } from "./checks.ts";
import type { Clue, Codex } from "./schema.ts";
import { nameOf, tiesOf } from "./people.ts";
import type { Status } from "./selectors.ts";
import { chainOf, type StoryEvent } from "./time.ts";
import { canSee, knownFrom } from "./visibility.ts";

export type Twist = Codex["twists"][number];
export type Question = Codex["questions"][number];
export type Place = Codex["places"][number];
export type Group = Codex["groups"][number];
export type Love = Codex["loveStories"][number];
export const own = <T extends { sample: boolean }>(list: T[]) => list.filter((e) => !e.sample);

// ---- Clues ----
export type Mark = { chapter: number; kind: "planted" | "planned" | "paid" | "pay-planned" };
export type ClueRow = { clue: Clue; marks: Mark[]; twists: Twist[]; scenes: StoryEvent[] };
export const LONG_SILENCE = 15;

export function clueRows(codex: Codex, clues: Clue[]): ClueRow[] {
  return clues.filter((c) => c.status !== "abandoned").map((clue) => {
    const twists = own(codex.twists).filter((t) => t.clueIds.includes(clue.id)), scenes = own(codex.events).filter((e) => e.clueIds.includes(clue.id));
    const kind = clue.status === "planned" ? "planned" as const : "planted" as const;
    const at = [...new Set([...(clue.planted.chapter ? [clue.planted.chapter] : []), ...scenes.flatMap((e) => e.chapters)])];
    const reveal = twists.map((t) => t.revealChapter).filter((n) => n !== null);
    const end: Mark[] = clue.resolved.chapter ? [{ chapter: clue.resolved.chapter, kind: "paid" }] : reveal.length ? [{ chapter: Math.min(...reveal), kind: "pay-planned" }] : [];
    return { clue, twists, scenes, marks: [...at.map((chapter): Mark => ({ chapter, kind })), ...end].sort((a, b) => a.chapter - b.chapter) };
  });
}
/** The last chapter that anything on these lines needs. At least 10, so that an early story does not look finished. */
export const lastOf = (numbers: (number | null)[]) => Math.max(10, ...numbers.filter((n) => n !== null));

export type Warning = { id: string; about: string; message: string };
export function clueWarnings(codex: Codex, clues: Clue[]): Warning[] {
  const out: Warning[] = [], rows = clueRows(codex, clues), known = new Set(clues.map((c) => c.id));
  const written = Math.max(0, ...own(codex.events).flatMap((e) => e.chapters), ...clues.flatMap((c) => [c.planted.chapter ?? 0, c.resolved.chapter ?? 0]));
  const say = (id: string) => { const t = codex.twists.find((x) => x.id === id); return t ? nameOf(t) : id; };
  for (const { clue, marks, twists } of rows) {
    if (clue.status === "planted" && twists.length === 0) out.push({ id: clue.id, about: clue.id, message: "Forgotten clue: it is planted, but no twist uses it." });
    else if (clue.status === "planted" && twists.every((t) => t.revealChapter !== null && t.revealChapter <= written)) out.push({ id: clue.id, about: clue.id, message: "Forgotten clue: its twist is already revealed, and it was never paid off." });
    for (let i = 1; i < marks.length; i++) {
      const gap = marks[i]!.chapter - marks[i - 1]!.chapter;
      if (gap > LONG_SILENCE) out.push({ id: clue.id, about: clue.id, message: `Long silence: nothing about it for ${gap} chapters, between chapter ${marks[i - 1]!.chapter} and chapter ${marks[i]!.chapter}.` });
    }
  }
  for (const t of own(codex.twists)) for (const id of t.clueIds) if (!known.has(id)) out.push({ id: t.id, about: nameOf(t), message: `Uses the clue ${id}, which is not in wiki/hints.json.` });
  const samples = new Set(codex.twists.filter((t) => t.sample).map((t) => t.id));
  for (const f of checkCodex(codex, clues)) if ((f.rule === 6 || f.rule === 7) && !samples.has(f.id)) out.push({ id: f.id, about: say(f.id), message: f.message });
  return out;
}

/** The earlier scenes that change their meaning, with both meanings. */
export const readAgain = (codex: Codex, t: Twist) => t.scenesThatChange.flatMap((id) => { const e = own(codex.events).find((x) => x.id === id); return e ? [{ event: e, first: e.readerBelieves ?? e.action, now: e.truth }] : []; })
  .sort((a, b) => (a.event.chapters[0] ?? Infinity) - (b.event.chapters[0] ?? Infinity) || (a.event.order ?? Infinity) - (b.event.order ?? Infinity) || 0);

// ---- Questions ----
export type Asked = { question: Question; opened: number | null; answered: number | null; state: "open" | "answered" | "later" | "unplaced" };
/** What the reader is asking at a chapter. Without a chapter, the whole story. */
export function readerQuestions(codex: Codex, chapter: number | null): Asked[] {
  return own(codex.questions).filter((q) => q.kind === "reader").map((question) => {
    const opened = knownFrom(question.question.reveal), answered = question.answer && question.answer.status !== "open" ? knownFrom(question.answer.reveal) : null;
    const viewer = { mode: "reader" as const, chapter: chapter ?? Infinity };
    const state = opened === null ? "unplaced" : !canSee(question.question.reveal, viewer) ? "later" : answered !== null && canSee(question.answer!.reveal, viewer) ? "answered" : "open";
    return { question, opened, answered, state };
  });
}
export type Doing = "open" | "for-now" | "decided";
export const doingOf = (q: Question): Doing => !q.answer || q.answer.status === "open" ? "open" : q.answer.status === "confirmed" ? "decided" : "for-now";
/** My to-do list. The question that holds up the most work comes first. */
export function todo(codex: Codex, job: string | null = null) {
  const mine = own(codex.questions).filter((q) => q.kind === "author" && (!job || q.blocks.includes(job))).sort((a, b) => b.blocks.length - a.blocks.length);
  return { open: mine.filter((q) => doingOf(q) === "open"), forNow: mine.filter((q) => doingOf(q) === "for-now"), decided: mine.filter((q) => doingOf(q) === "decided") };
}
/** Each job of the writer, with the number of open questions that hold it up. */
export function blockedJobs(codex: Codex): [string, number][] {
  const count = new Map<string, number>();
  for (const q of todo(codex).open) for (const b of q.blocks) count.set(b, (count.get(b) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
export const sayJob = (job: string) => job.charAt(0) + job.slice(1).toLowerCase();
export function promptFor(q: Question): string {
  const lines = ["I want to decide one open question of the story.", "", `Question: ${q.question.text}`];
  if (q.source) lines.push(`Where it comes from: ${q.source}`);
  if (q.blocks.length) lines.push(`It holds up these jobs: ${q.blocks.join(", ")}`);
  if (q.answer) lines.push(`My answer for now: ${q.answer.text}`);
  if (q.options.length) lines.push("Ideas so far:", ...q.options.map((o) => `- ${o.text}`));
  return [...lines, "", "First read CLAUDE.md and the wiki files that this question needs.", "Give me 3 very different answers. For each one, say what it changes in the story, what it costs and its weakest point.", "Recommend one, then wait for my choice. Save nothing before I approve it."].join("\n");
}

// ---- Rules ----
export const AREAS = { story: "Story", infection: "Infection", zombies: "Zombies", hordes: "Hordes", animals: "Animals", weapons: "Weapons", "hidden-people": "Hidden people", characters: "Characters", love: "Love", death: "Death", format: "Format", limits: "Limits", structure: "Structure" } as const;
export function rulesBy(codex: Codex, f: { words?: string; status?: string }) {
  const words = (f.words ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const fits = own(codex.rules).filter((r) => (!f.status || r.rule.status === f.status) && words.every((w) => `${r.label} ${r.rule.text}`.toLowerCase().includes(w)));
  return (Object.keys(AREAS) as (keyof typeof AREAS)[]).map((area) => ({ area, title: AREAS[area], rules: fits.filter((r) => r.area === area) })).filter((s) => s.rules.length > 0);
}
/** Newest first. A decision without a date is older than every dated one. */
export const decisionsOf = (codex: Codex) => own(codex.decisions).map((d, i) => ({ d, i })).sort((a, b) => (b.d.date ?? "").localeCompare(a.d.date ?? "") || b.i - a.i).map((x) => x.d);

// ---- The notebook ----
export const TIP_AREAS = { water: "Water", food: "Food", shelter: "Shelter", fire: "Fire", navigation: "Finding the way", hygiene: "Hygiene", "first-aid": "First aid", silence: "Silence", group: "Deciding together" } as const;
/** Without a source nothing here is certain, whatever the file says. */
export const tipStatus = (t: Codex["tips"][number]): Status => (t.sources.length === 0 && t.status === "confirmed" ? "to-check" : t.status);

// ---- Places ----
export type Stay = { key: string; kind: "group" | "horde"; groupId: string | null; placeId: string; text: string | null };
/** Where every group and every horde stands at a chapter. Without a chapter: at the end of what is decided. */
export function staysAt(codex: Codex, chapter: number | null): Stay[] {
  const now = chapter ?? Infinity, moves = own(codex.movements).sort((a, b) => (a.fromChapter ?? 0) - (b.fromChapter ?? 0));
  const last = <T extends { fromChapter: number | null }>(list: T[]) => list.filter((m) => (m.fromChapter ?? 0) <= now).at(-1);
  const groups = own(codex.groups).flatMap((g): Stay[] => {
    const m = last(moves.filter((x) => x.kind === "group" && x.groupId === g.id)), placeId = m?.placeId ?? g.placeId;
    return placeId ? [{ key: g.id, kind: "group", groupId: g.id, placeId, text: m?.text.text ?? null }] : [];
  });
  const hordes = [...new Set(moves.filter((m) => m.kind === "horde").map((m) => m.groupId))].flatMap((followed): Stay[] => {
    const m = last(moves.filter((x) => x.kind === "horde" && x.groupId === followed));
    return m && (m.toChapter === null || chapter === null || m.toChapter >= now) ? [{ key: `horde-${followed ?? "alone"}`, kind: "horde", groupId: followed, placeId: m.placeId, text: m.text.text }] : [];
  });
  return [...hordes, ...groups];
}
export function aboutPlace(codex: Codex, p: Place, chapter: number | null) {
  const events = own(codex.events).filter((e) => e.placeId === p.id).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || 0);
  const stays = staysAt(codex, chapter).filter((s) => s.placeId === p.id), here = codex.groups.filter((g) => stays.some((s) => s.kind === "group" && s.groupId === g.id));
  const seen = new Set(events.flatMap((e) => e.people.map((x) => x.characterId)));
  const dangers = [...stays.filter((s) => s.kind === "horde").map((s) => s.text ?? "A horde is here."), ...here.flatMap((g) => (g.danger ? [`${nameOf(g)}: ${g.danger.text}`] : []))];
  return { events, groups: here, people: own(codex.characters).filter((c) => seen.has(c.id)), dangers, homes: homesOf(codex).filter((h) => h.lives?.id === p.id || h.works?.id === p.id) };
}
export type Home = { person: Codex["characters"][number]; lives: Place | null; works: Place | null };
/** Who lives and who works where. The author also gets the members of a placed group whose house nobody has decided. */
export function homesOf(codex: Codex): Home[] {
  const places = own(codex.places), find = (id: string, role: "lives" | "works") => places.find((p) => p.residents.some((r) => r.characterId === id && r.role === role)) ?? null;
  const settled = new Set(codex.groups.filter((g) => g.placeId).map((g) => g.id));
  return own(codex.characters).map((person) => ({ person, lives: find(person.id, "lives"), works: find(person.id, "works") }))
    .filter((h) => h.lives || h.works || h.person.groups.some((g) => settled.has(g.groupId)));
}

type Box = { x: number; y: number; w: number; h: number };
const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const CHART = { w: 1000, h: 640, text: 21, mark: 62 };
export type Label = { id: string; x: number; y: number; w: number; from: { x: number; y: number } };
/** Finds room for every name around its own place, so that no name covers a mark or another name. */
export function placeLabels(marks: { id: string; x: number; y: number }[], names: { id: string; at: string; text: string }[]): Label[] {
  const taken: Box[] = marks.map((m) => ({ x: m.x - CHART.mark / 2, y: m.y - CHART.mark / 2, w: CHART.mark, h: CHART.mark })), out: Label[] = [];
  for (const n of names) {
    const m = marks.find((x) => x.id === n.at);
    if (!m) continue;
    const w = n.text.length * CHART.text * 0.47 + 14, h = CHART.text * 1.25;
    let best: Box | null = null;
    for (let far = 0; far < 20 && !best; far++) {
      const d = CHART.mark / 2 + 4 + far * (h * 0.7);
      const tries = [[-w / 2, d - 3], [d, -h / 2], [-d - w, -h / 2], [-w / 2, -d - h], [d, d * 0.6], [-d - w, d * 0.6], [d, -d * 0.6 - h], [-d - w, -d * 0.6 - h]];
      for (const [dx, dy] of tries) { const b = { x: m.x + dx!, y: m.y + dy!, w, h }; if (b.x >= 6 && b.y >= 6 && b.x + w <= CHART.w - 6 && b.y + h <= CHART.h - 6 && !taken.some((t) => hits(t, b))) { best = b; break; } }
    }
    best ??= { x: Math.min(Math.max(6, m.x - w / 2), CHART.w - w - 6), y: Math.min(m.y + CHART.mark, CHART.h - h - 6), w, h };
    taken.push(best);
    out.push({ id: n.id, x: best.x, y: best.y, w, from: { x: m.x, y: m.y } });
  }
  return out;
}

// ---- Groups ----
const HOSTILE = new Set(["distrusts", "hates", "betrays", "kills", "causes-loss", "hides-from"]);
export function membersOf(codex: Codex, id: string, chapter: number | null) {
  return own(codex.characters).flatMap((c) => c.groups.filter((g) => g.groupId === id).map((g) => ({ person: c, from: g.from, to: g.to, role: g.role, now: chapter === null || ((g.from ?? 0) <= chapter && (g.to ?? Infinity) >= chapter) })));
}
/** Every quarrel of the group itself, and of a member with somebody outside it or inside it. */
export function conflictsOf(codex: Codex, id: string) {
  const all = [id, ...membersOf(codex, id, null).map((m) => m.person.id)].flatMap((x) => tiesOf(codex, x)).filter((t) => HOSTILE.has(t.relation.type));
  return all.filter((t, i) => all.findIndex((x) => x.relation.id === t.relation.id) === i);
}

// ---- Love and distant stories ----
export const momentsOf = (codex: Codex, l: Love) => own(codex.events).filter((e) => l.people.length > 1 && l.people.every((p) => e.people.some((x) => x.characterId === p))).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || 0);
const wordsOf = (s: string) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) ?? []);
export function alike(a: string, b: string): boolean {
  const x = wordsOf(a), y = wordsOf(b), both = [...x].filter((w) => y.has(w)).length;
  return a.trim().toLowerCase() === b.trim().toLowerCase() || (both >= 2 && both / Math.min(x.size, y.size) >= 0.6);
}
/** Which other couples say almost the same in this column. */
export const twinsOf = (codex: Codex, l: Love, key: "nature" | "obstacle" | "consequence") => own(codex.loveStories).filter((o) => o.id !== l.id && l[key] && o[key] && alike(l[key].text, o[key].text));

export type Lane = { id: string | null; events: StoryEvent[] };
/** The hero's line, then every distant story, and the causes that tie them together before they meet. */
export function lanesOf(codex: Codex) {
  const lines = own(codex.storyLines), events = own(codex.events);
  const lanes: Lane[] = [null, ...lines.map((l) => l.id)].map((id) => ({ id, events: events.filter((e) => e.storyLineId === id && e.chapters.length > 0) }));
  const touches = events.flatMap((a) => chainOf(codex, a).results.filter((b) => b.storyLineId !== a.storyLineId).map((b) => ({ from: a, to: b })));
  return { lines, lanes, touches, last: lastOf([...lanes.flatMap((l) => l.events.flatMap((e) => e.chapters)), ...lines.map((l) => l.crossesInChapter)]) };
}
