// The one copy of the story data in the browser, and the only way to change it.
import { arabic } from "../i18n/say.ts";
import { papersOf, type Papers } from "./drafts.ts";
import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { editsOf, type Edit, type LoggedEdit } from "./changes.ts";
import { Gps } from "./atlas.ts";
import { Clue, type Codex } from "./schema.ts";
import { firstLook, mine, newsOf, useSeenStore, type News } from "./seen.ts";

export type Problem = { message: string; issues: { path: string; message: string }[] };
export type Path = (string | number)[];
/** The value I started from is no longer there: someone else changed it. */
export const CONFLICT = Symbol("conflict");
/** Works out the new value from what is in the file now, so that nobody's work is lost. */
export type Change = { path: Path; next: (now: unknown) => unknown };
export type Result = { ok: true } | { ok: false; conflict: boolean; now: unknown; message: string };
type Undo = { id: string; steps: { path: Path; before: unknown; after: unknown }[] };
type State = {
  /** The last good story data. */
  codex: Codex | null; version: string;
  /** What is wrong with the newest file, if anything. */
  problem: Problem | null;
  /** Edits that are not in the wiki yet. */
  waiting: number;
  /** A short message after a save. */
  note: { text: string; undo: boolean } | null;
};

const useStore = create<State>(() => ({ codex: null, version: "", problem: null, waiting: 0, note: null }));
export const useStory = () => useStore((s) => s.codex);
export const useWaiting = () => useStore((s) => s.waiting);
export const useNote = () => useStore((s) => s.note);
export const closeNote = () => useStore.setState({ note: null });

type Answer = { codex: Codex; version: string; waiting: number };
/** What the writer changed and I have not opened yet. Only for the author's screens. */
export function useNews(): News {
  const codex = useStory(), seen = useSeenStore((s) => s.seen);
  return useMemo(() => (codex && seen ? newsOf(codex, seen) : { cards: new Map(), removed: 0 }), [codex, seen]);
}
export const isNews = (id: string, news: News, author: boolean) => author && news.cards.has(id);
/** My edits: those the wiki does not have yet, and those it has. */
export function useChanges(): { waiting: Edit[]; done: Edit[]; error: string | null } | null {
  const version = useStore((s) => s.version), waiting = useWaiting(), [list, setList] = useState<{ waiting: Edit[]; done: Edit[]; error: string | null } | null>(null);
  useEffect(() => {
    let on = true;
    fetch("/api/changes").then(async (r) => { const b = await r.json(); if (!r.ok) throw new Error(b.error); return b.edits as LoggedEdit[]; })
      .then((log) => { if (on) setList({ waiting: editsOf(log, false), done: editsOf(log, true), error: null }); }, (e: Error) => { if (on) setList({ waiting: [], done: [], error: `The list of my edits could not be read. ${e.message} Repair codex/changes.json, then load this page again. The story itself is safe.` }); });
    return () => { on = false; };
  }, [version, waiting]);
  return list;
}
export const say = (text: string) => useStore.setState({ note: { text, undo: false } });

const accept = ({ codex, version, waiting }: Answer) => { firstLook(codex); useStore.setState((s) => ({ codex: version === s.version ? s.codex : codex, version, waiting, problem: null })); };

let newest = 0;
export async function loadCodex(): Promise<void> {
  const mine = ++newest;
  let good: Answer | null = null, bad: Problem | null = null;
  try {
    const res = await fetch("/api/codex");
    const body = await res.json();
    if (res.ok) good = body;
    else bad = { message: body.error, issues: body.issues ?? [] };
  } catch {
    bad = { message: "The Workbench server does not answer. Start it again with npm run dev.", issues: [] };
  }
  if (mine !== newest) return;
  if (good) accept(good); else useStore.setState({ problem: bad });
}

/** The clues of wiki/hints.json. Read only. `bad` counts the entries that cannot be read. */
export type Clues = { list: Clue[]; bad: number; error: string | null };
const useClueStore = create<{ clues: Clues | null }>(() => ({ clues: null }));
async function loadClues(): Promise<void> {
  try {
    const res = await fetch("/api/hints"), body = await res.json();
    if (!res.ok || !Array.isArray(body.hints)) throw new Error(body.error ?? "wiki/hints.json has no list of clues.");
    const read = (body.hints as unknown[]).map((h) => Clue.safeParse(h));
    useClueStore.setState({ clues: { list: read.flatMap((r) => (r.success ? [r.data] : [])), bad: read.filter((r) => !r.success).length, error: null } });
  } catch (e) { useClueStore.setState((s) => ({ clues: { list: s.clues?.list ?? [], bad: 0, error: `The clues could not be read. ${e instanceof Error ? e.message : ""}` } })); }
}
/** Only for the author's papers: a reader's screen never asks for them. */
export function useClues(wanted: boolean): Clues | null {
  useEffect(() => {
    if (!wanted) return;
    void loadClues();
    const news = new EventSource("/api/events");
    news.onmessage = (e) => { if (JSON.parse(e.data).file === "hints.json") void loadClues(); };
    return () => news.close();
  }, [wanted]);
  const clues = useClueStore((s) => s.clues);
  return wanted ? clues : null;
}

/** The exact positions of wiki/places/gps.json. Read only. */
export type Positions = { gps: Gps | null; error: string | null };
const useGpsStore = create<{ positions: Positions | null }>(() => ({ positions: null }));
async function loadGps(): Promise<void> {
  try {
    const res = await fetch("/api/gps"), body = await res.json();
    if (!res.ok) throw new Error(body.error);
    if (body === null) throw new Error("The file does not exist.");
    const read = Gps.safeParse(body);
    if (!read.success) throw new Error(`Look at ${read.error.issues[0]!.path.join(", ")}.`);
    useGpsStore.setState({ positions: { gps: read.data, error: null } });
  } catch (e) { useGpsStore.setState({ positions: { gps: null, error: e instanceof Error ? e.message : "" } }); }
}
export function useGps(): Positions | null {
  useEffect(() => {
    void loadGps();
    const news = new EventSource("/api/events");
    news.onmessage = (e) => { if (JSON.parse(e.data).file === "gps.json") void loadGps(); };
    return () => news.close();
  }, []);
  return useGpsStore((s) => s.positions);
}

/** The working papers of the chapters. Read only, and only for the author: a reader's screen never asks for them. */
export type AllPapers = { list: Papers[]; error: string | null };
const usePaperStore = create<{ papers: AllPapers | null }>(() => ({ papers: null }));
async function loadPapers(): Promise<void> {
  try {
    const res = await fetch(arabic ? "/api/papers?in=ar" : "/api/papers"), body = await res.json();
    if (!res.ok) throw new Error(body.error);
    usePaperStore.setState({ papers: { list: papersOf(body.files), error: null } });
  } catch (e) { usePaperStore.setState((s) => ({ papers: { list: s.papers?.list ?? [], error: `The drafts could not be read. ${e instanceof Error ? e.message : ""}` } })); }
}
export function usePapers(wanted: boolean): AllPapers | null {
  useEffect(() => {
    if (!wanted) return;
    void loadPapers();
    const news = new EventSource("/api/events");
    news.onmessage = (e) => { if (/\.md$/i.test(JSON.parse(e.data).file)) void loadPapers(); };
    return () => news.close();
  }, [wanted]);
  const papers = usePaperStore((s) => s.papers);
  return wanted ? papers : null;
}

let users = 0, events: EventSource | null = null;
export function useCodex() {
  useEffect(() => {
    void loadCodex();
    if (users++ === 0) {
      events = new EventSource("/api/events");
      events.onmessage = (e) => { if (["codex.json", "changes.json"].includes(JSON.parse(e.data).file)) void loadCodex(); };
      // When the server stops, the page says so. When it is back, the page looks again by itself.
      events.onerror = () => void loadCodex();
      events.onopen = () => { if (useStore.getState().problem) void loadCodex(); };
    }
    return () => { if (--users === 0) { events?.close(); events = null; } };
  }, []);
  const codex = useStore((s) => s.codex), problem = useStore((s) => s.problem);
  return { codex, problem, retry: () => void loadCodex() };
}

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const find = (codex: Codex, id: string) => Object.values(codex).filter(Array.isArray).flat().find((e) => e.id === id) as unknown;
const at = (from: unknown, path: Path): unknown => path.reduce<unknown>((o, k) => (o as Record<string | number, unknown> | null | undefined)?.[k], from);

const undos: Undo[] = [];
/** Saves and undos happen one after the other, so an undo never overtakes a save that is still on its way. */
let turn: Promise<unknown> = Promise.resolve();
function inTurn<T>(job: () => Promise<T>): Promise<T> { const result = turn.then(job); turn = result.catch(() => undefined); return result; }

export function save(id: string, changes: Change[]): Promise<Result> { return inTurn(() => write(id, changes, true)); }

async function write(id: string, changes: Change[], keep: boolean): Promise<Result> {
  const fail = (message: string, conflict = false, now: unknown = null): Result => ({ ok: false, conflict, now, message });
  for (let attempt = 0; attempt < 3; attempt++) {
    const { codex, version } = useStore.getState();
    const entity = codex && find(codex, id);
    if (!entity) return fail("This card is no longer in the story data. Nothing was saved.");
    const steps: { path: Path; before: unknown; value: unknown }[] = [];
    for (const { path, next } of changes) {
      const before = at(entity, path), value = next(before);
      if (value === CONFLICT) return fail("This was changed somewhere else while you were editing. Nothing was saved yet.", true, before);
      steps.push({ path, before, value });
    }
    let res: Response, body: Answer & { error?: string; current?: Codex; issues?: Problem["issues"] };
    try {
      res = await fetch(`/api/codex/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ baseVersion: version, changes: steps.map(({ path, value }) => ({ path, value })) }) });
      body = await res.json();
    } catch { return fail("The Workbench server does not answer, so nothing was saved. Start it again with npm run dev, then save once more."); }
    newest++; // an older answer that is still on its way must not replace this one
    if (res.status === 409 && body.current) { accept({ codex: body.current, version: body.version, waiting: body.waiting ?? useStore.getState().waiting }); continue; }
    if (!res.ok) return fail([body.error, ...(body.issues ?? []).map((i) => `${i.path}: ${i.message}`)].join(" "));
    const saved = find(body.codex, id);
    if (saved) mine(id, entity, saved);
    accept(body);
    if (keep) {
      const after = find(body.codex, id);
      undos.push({ id, steps: steps.map(({ path, before }) => ({ path, before, after: at(after, path) })) });
      if (undos.length > 50) undos.shift();
    }
    useStore.setState({ note: keep ? { text: "Saved.", undo: true } : { text: "The last edit is undone.", undo: undos.length > 0 } });
    return { ok: true };
  }
  return fail("The story data keeps changing. Wait a moment, then save again.");
}

/** Takes back my last edit, unless someone changed the same thing since. */
export function undo(): Promise<void> { return inTurn(undoLast); }
async function undoLast(): Promise<void> {
  const last = undos.pop();
  if (!last) return;
  const result = await write(last.id, last.steps.map(({ path, before, after }) => ({ path, next: (now) => (same(now, after) ? before : CONFLICT) })), false);
  if (result.ok) return;
  if (!result.conflict) undos.push(last);
  useStore.setState({ note: { text: result.conflict ? "This was changed again since, so it was not undone." : result.message, undo: undos.length > 0 } });
}

/** One value. */
export const replace = (path: Path, was: unknown, value: unknown): Change => ({ path, next: (now) => (same(now, was) ? value : CONFLICT) });
export const overwrite = (path: Path, value: unknown): Change => ({ path, next: () => value });
/** One item in a list. The other items stay as they are in the file, also when they are newer than my screen. */
export const add = (path: Path, item: unknown, first = false): Change => ({ path, next: (now) => (first ? [item, ...(now as unknown[])] : [...(now as unknown[]), item]) });
export const swap = (path: Path, was: unknown, item: unknown): Change => ({
  path,
  next: (now) => {
    const list = [...(now as unknown[])], i = list.findIndex((x) => same(x, was));
    if (i < 0) return CONFLICT;
    if (item === null) list.splice(i, 1); else list[i] = item;
    return list;
  },
});
export const toFront = (path: Path, item: unknown): Change => ({ path, next: (now) => { const list = now as unknown[]; return list.some((x) => same(x, item)) ? [item, ...list.filter((x) => !same(x, item))] : CONFLICT; } });

/** Demo objects only: the server refuses to delete anything that belongs to the story. */
export async function deleteDemo(id: string): Promise<void> {
  try {
    const res = await fetch(`/api/codex/${id}`, { method: "DELETE" }), body = await res.json();
    newest++;
    if (res.ok) { accept(body); say("The demo is deleted."); } else say(body.error);
  } catch { say("The Workbench server does not answer, so nothing was deleted. Start it again with npm run dev."); }
}

export async function sendImage(id: string, file: File): Promise<{ src: string } | { error: string }> {
  if (file.size > 15 * 1024 * 1024) return { error: "This picture is larger than 15 MB. Make it smaller, then drop it again." };
  try {
    const res = await fetch(`/api/images/${id}`, { method: "POST", body: file });
    const body = await res.json();
    return res.ok ? { src: body.src } : { error: body.error };
  } catch { return { error: "The Workbench server does not answer, so the picture was not saved. Start it again with npm run dev." }; }
}
