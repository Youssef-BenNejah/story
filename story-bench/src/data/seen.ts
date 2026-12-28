// What I have already looked at, so that new things get a yellow pin (BUILD.md 7.4). This browser keeps only short
// fingerprints and IDs, never story text.
import { create } from "zustand";
import type { Codex } from "./schema.ts";

type Prints = Record<string, Record<string, string>>;
const SEEN = "workbench-seen", OPENED = "workbench-opened";
const read = <T,>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* without storage, pins only last until I close the page */ } };

export const useSeenStore = create<{ seen: Prints | null; opened: string[] }>(() => typeof localStorage === "undefined" ? { seen: null, opened: [] } : { seen: read(SEEN), opened: read(OPENED) ?? [] });
if (typeof window !== "undefined") addEventListener("storage", (e) => { if (e.key === SEEN) useSeenStore.setState({ seen: read(SEEN) }); }); // another tab
const keep = (seen: Prints) => { useSeenStore.setState({ seen }); write(SEEN, seen); };

const known = new WeakMap<object, Record<string, string>>();
/** One short number for each field. */
export function printOf(entity: object): Record<string, string> {
  let p = known.get(entity);
  if (!p) {
    p = Object.fromEntries(Object.entries(entity).filter(([k]) => k !== "id").map(([k, v]) => {
      let h = 2166136261;
      for (const c of JSON.stringify(v)) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
      return [k, (h >>> 0).toString(36)];
    }));
    known.set(entity, p);
  }
  return p;
}
const all = (codex: Codex) => (Object.values(codex).filter(Array.isArray).flat() as { id: string; sample?: boolean }[]).filter((e) => !e.sample);
export const printsOf = (codex: Codex): Prints => Object.fromEntries(all(codex).map((e) => [e.id, printOf(e)]));

/** `fields` is null for a card that is completely new. */
export type News = { cards: Map<string, string[] | null>; removed: number };
export function newsOf(codex: Codex, seen: Prints): News {
  const cards: News["cards"] = new Map(), here = new Set<string>();
  for (const e of all(codex)) {
    here.add(e.id);
    const old = seen[e.id], now = printOf(e);
    if (!old) cards.set(e.id, null);
    else { const fields = Object.keys(now).filter((k) => k in old && old[k] !== now[k]); if (fields.length) cards.set(e.id, fields); }
  }
  return { cards, removed: Object.keys(seen).filter((id) => !here.has(id)).length };
}

/** The first time, everything counts as seen. Otherwise every card would shout. */
export function firstLook(codex: Codex): void { if (!useSeenStore.getState().seen) keep(printsOf(codex)); }
export function lookedAt(codex: Codex, id: string): void {
  const { seen } = useSeenStore.getState(), e = all(codex).find((x) => x.id === id);
  if (seen && e && Object.entries(printOf(e)).some(([k, v]) => seen[id]?.[k] !== v)) keep({ ...seen, [id]: printOf(e) });
}
export const lookedAtAll = (codex: Codex) => keep(printsOf(codex));
/** My own edit is not news to me, but a change by the writer in the same card stays news. */
export function mine(id: string, before: object, after: object): void {
  const { seen } = useSeenStore.getState(), old = seen?.[id];
  if (!seen || !old) return;
  const was = printOf(before), now = printOf(after);
  keep({ ...seen, [id]: Object.fromEntries(Object.entries(now).map(([k, v]) => [k, old[k] === was[k] || !(k in old) ? v : old[k]!])) });
}
export function opened(id: string): void {
  const list = [id, ...useSeenStore.getState().opened.filter((x) => x !== id)].slice(0, 12);
  useSeenStore.setState({ opened: list }); write(OPENED, list);
}
