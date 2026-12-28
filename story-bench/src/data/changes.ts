// My own edits on their way to the wiki, and words for any field. Pure functions, used by the server, the screens and the sync job.
import type { Codex } from "./schema.ts";

export type LoggedEdit = { id: string; date: string; entityId: string; path: (string | number)[]; oldValue: unknown; newValue: unknown; applied: boolean };
/** Several edits of one field are one change: from the first old value to the last new one. */
export type Edit = { key: string; ids: string[]; entityId: string; path: (string | number)[]; from: unknown; to: unknown; date: string };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export function editsOf(log: LoggedEdit[], applied: boolean): Edit[] {
  const spans = new Map<string, Edit>();
  for (const e of log) if (e.applied === applied) {
    const key = JSON.stringify([e.entityId, e.path]), old = spans.get(key);
    spans.set(key, { key, ids: [...(old?.ids ?? []), e.id], entityId: e.entityId, path: e.path, from: old ? old.from : e.oldValue, to: e.newValue, date: e.date });
  }
  // An edit that I took back is no change.
  return [...spans.values()].filter((e) => !same(e.from, e.to)).sort((a, b) => b.date.localeCompare(a.date));
}

const WORDS: Record<string, string> = {
  images: "Pictures", name: "Name", label: "Title", reveal: "Who may know it", status: "How sure", storyCircle: "Story circle", people: "People", steps: "Step", states: "State", voice: "Voice", lossAndGain: "What the infection did", style: "Way of speaking", sampleLines: "Sample lines",
  action: "What happened", text: "Text", dateText: "Date", truth: "The truth", how: "How it is made", favouriteFood: "Favourite food", falseBelief: "False belief", usedInIds: "Used in", brokenByIds: "May be broken by", causeIds: "Causes", resultIds: "Results", details: "More about this person", doesNotKnow: "Does not know",
};
export const sayKey = (key: string) => WORDS[key] ?? (key.charAt(0).toUpperCase() + key.slice(1).replace(/Ids?$/, "").replace(/([A-Z])/g, " $1").toLowerCase());
/** ["storyCircle", 0, "steps", 2] becomes "Story circle, step 3". */
export function sayPath(path: (string | number)[]): string {
  const parts: string[] = [];
  path.forEach((k, i) => {
    if (typeof k === "string") parts.push(parts.length ? sayKey(k).toLowerCase() : sayKey(k));
    else if (i === path.length - 1 || path[i - 1] === "steps") parts.push(`${parts.pop()} ${k + 1}`);
  });
  return parts.join(", ");
}
const REVEAL: Record<string, string> = { public: "every reader may know it", author: "only for me", unset: "hidden, chapter not set" };
const sayReveal = (r: unknown) => (typeof r === "number" ? `readers know it from chapter ${r}` : REVEAL[String(r)] ?? "");
/** Any value in words. For a fact: its text, and how sure and how secret it is. */
export function sayValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "Not decided yet";
  if (Array.isArray(v)) return v.length ? v.map(sayValue).join(" / ") : "Nothing";
  if (typeof v !== "object") return typeof v === "string" && v in REVEAL ? sayReveal(v) : String(v);
  const o = v as Record<string, unknown>;
  if (typeof o.text === "string") return `${o.text} (${[o.status === "confirmed" ? "" : String(o.status).replace("-", " "), sayReveal(o.reveal)].filter(Boolean).join(", ")})`;
  if (typeof o.src === "string") return `Picture: ${o.label ?? o.alt ?? o.src} (${sayReveal(o.reveal)})`;
  return Object.entries(o).filter(([, x]) => x !== null && !(Array.isArray(x) && x.length === 0)).map(([k, x]) => `${sayKey(k)}: ${sayValue(x)}`).join("; ") || "Not decided yet";
}
/** Of two lists, only the items that differ. Everything else stays as it is. */
export function difference(from: unknown, to: unknown): [unknown, unknown] {
  if (!Array.isArray(from) || !Array.isArray(to)) return [from, to];
  const without = (a: unknown[], b: unknown[]) => a.filter((x) => !b.some((y) => same(x, y)));
  const gone = without(from, to), come = without(to, from);
  return gone.length + come.length === 0 ? [from, to] : [gone, come];
}

type Thing = { id: string } & Record<string, unknown>;
export const thingsOf = (codex: Codex): Map<string, Thing> => new Map((Object.values(codex).filter(Array.isArray).flat() as Thing[]).map((e) => [e.id, e]));
export const at = (from: unknown, path: (string | number)[]): unknown => path.reduce<unknown>((o, k) => (o as Record<string | number, unknown> | null | undefined)?.[k], from);
export type Difference = { id: string; title: string; what: "added" | "changed" | "removed"; fields: { field: string; from: unknown; to: unknown }[] };
export const titleOf = (e: Thing | undefined): string => !e ? "A removed card" : String(e.name ?? e.label ?? (e.text as { text?: string } | undefined)?.text ?? e.id);
/** What a new version of the codex would change. */
export function compareCodex(now: Codex, next: Codex): Difference[] {
  const a = thingsOf(now), b = thingsOf(next), out: Difference[] = [];
  for (const [id, e] of b) {
    const old = a.get(id);
    if (!old) { out.push({ id, title: titleOf(e), what: "added", fields: [] }); continue; }
    const fields = [...new Set([...Object.keys(old), ...Object.keys(e)])].filter((k) => !same(old[k], e[k])).map((field) => ({ field, from: old[field], to: e[field] }));
    if (fields.length) out.push({ id, title: titleOf(e), what: "changed", fields });
  }
  for (const [id, e] of a) if (!b.has(id)) out.push({ id, title: titleOf(e), what: "removed", fields: [] });
  return out;
}
/** My waiting edits that a new version would undo. */
export const lostEdits = (log: LoggedEdit[], now: Codex, next: Codex) => {
  const a = thingsOf(now), b = thingsOf(next);
  return editsOf(log, false).filter((e) => !same(at(a.get(e.entityId), e.path), at(b.get(e.entityId), e.path)));
};
