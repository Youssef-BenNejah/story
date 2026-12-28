// Rules the schema cannot check (BUILD.md 8.1).
import type { Codex } from "./schema.ts";

export type Finding = { level: "error" | "warning"; rule: number; id: string; message: string };
export type Hint = { id: string; planted?: { chapter: number | null; scene?: string | null } | null; resolved?: { chapter: number | null } | null };

const ID = /^(char|group|event|arc|place|creature|weapon|rel|rule|question|love|chapter|twist|line|tip|move|decision|contradiction)_[a-z0-9_]+$/;
const STOP = new Set("the and that this with from they them their then than into have has had been were was are for not but only when what who his her him she one all can will its about after before very more most does did own".split(" "));

export function checkCodex(codex: Codex, hints: Hint[] | null): Finding[] {
  const out: Finding[] = [];
  const add = (level: Finding["level"], rule: number, id: string, message: string) => out.push({ level, rule, id, message });
  const lists = Object.values(codex).filter(Array.isArray) as { id: string }[][];

  const ids = new Set<string>();
  for (const e of lists.flat()) {
    if (ids.has(e.id)) add("error", 1, e.id, "This ID is used twice.");
    ids.add(e.id);
  }
  const refs = (v: unknown, owner: string, path: string): void => {
    if (typeof v === "string") { if (ID.test(v) && !ids.has(v)) add("error", 1, owner, `${path} points to ${v}, which does not exist.`); }
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) refs(x, owner, path ? `${path}.${k}` : k);
  };
  for (const e of lists.flat()) refs(e, e.id, "");

  const events = new Map(codex.events.map((e) => [e.id, e]));
  for (const a of codex.events) {
    for (const id of a.resultIds) {
      const b = events.get(id);
      if (!b) continue;
      if (!b.causeIds.includes(a.id)) add("warning", 2, a.id, `Lists ${id} as a result, but ${id} does not list it as a cause.`);
      if (a.order !== null && b.order !== null && a.order > b.order) add("warning", 3, a.id, `Happens after its result ${id}.`);
    }
    for (const id of a.causeIds) {
      const b = events.get(id);
      if (!b) continue;
      if (!b.resultIds.includes(a.id)) {
        add("warning", 2, a.id, `Lists ${id} as a cause, but ${id} does not list it as a result.`);
        if (a.order !== null && b.order !== null && b.order > a.order) add("warning", 3, b.id, `Happens after its result ${a.id}.`);
      }
    }
  }

  for (const c of codex.characters) {
    const timed = c.states.filter((s) => s.from !== null).sort((x, y) => x.from! - y.from!);
    for (const e of codex.events) {
      if (!e.people.some((p) => p.characterId === c.id && p.role === "acts")) continue;
      for (const ch of e.chapters) {
        const state = timed.filter((s) => s.from! < ch).at(-1);
        if (state?.state === "dead") add("warning", 4, e.id, `${c.label} acts in chapter ${ch}, but died in chapter ${state.from}.`);
      }
    }
  }

  for (const w of codex.weapons) {
    const born = w.inventedInEventId ? events.get(w.inventedInEventId) : undefined;
    if (born?.order == null) continue;
    for (const e of codex.events) if (e.weaponIds.includes(w.id) && e.order !== null && e.order < born.order) add("warning", 5, e.id, `Uses ${w.label} before it is invented.`);
  }

  for (const h of hints ?? []) {
    const p = h.planted?.chapter, r = h.resolved?.chapter;
    if (p != null && r != null && p > r) add("warning", 6, h.id, `Paid off in chapter ${r}, but planted in chapter ${p}.`);
    if (p == null && r != null) add("warning", 6, h.id, `Paid off in chapter ${r}, but never planted.`);
  }

  for (const t of codex.tips) if (t.status === "confirmed" && t.sources.length === 0) add("warning", 10, t.id, "This survival tip is confirmed, but it has no source.");

  const hintById = new Map((hints ?? []).map((h) => [h.id, h]));
  for (const t of codex.twists) {
    const scenes = new Set(t.clueIds.flatMap((id) => { const h = hintById.get(id); return h ? [`${h.planted?.chapter ?? h.id}|${h.planted?.scene ?? ""}`] : []; }));
    if (scenes.size < 3) add("warning", 7, t.id, `Has clues in ${scenes.size} different scenes. It needs 3.`);
    if (t.redHerrings.length < 2) add("warning", 7, t.id, `Has ${t.redHerrings.length} red ${t.redHerrings.length === 1 ? "herring" : "herrings"}. It needs 2.`);
  }

  // Extra: a public fact that says almost the same as a hidden one is probably a leak.
  type F = { text: string; reveal: unknown; owner: string };
  const facts: F[] = [];
  const collect = (v: unknown, owner: string): void => {
    if (!v || typeof v !== "object") return;
    const o = v as Record<string, unknown>;
    if (typeof o.text === "string" && "reveal" in o) facts.push({ text: o.text, reveal: o.reveal, owner });
    else for (const x of Object.values(o)) collect(x, owner);
  };
  for (const e of lists.flat()) collect(e, e.id);
  const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !STOP.has(w)));
  const secret = facts.filter((f) => f.reveal === "author" || f.reveal === "unset").map((f) => ({ ...f, words: words(f.text) }));
  for (const p of facts.filter((f) => f.reveal === "public")) {
    const pw = words(p.text);
    for (const s of secret) {
      const shared = [...s.words].filter((w) => pw.has(w));
      if (shared.length >= 3 && shared.length / Math.min(s.words.size, pw.size) >= 0.6) add("warning", 9, p.owner, `Possible leak. The reader sees "${p.text}", but a hidden fact in ${s.owner} says "${s.text}".`);
    }
  }
  return out;
}
