import { bookOf, type Book } from "./book.ts";
// The working papers of a chapter: chapters/NN-draft.md, chapters/NN-blueprint.md, tests/NN-*.md and final/chapter-NN-(manga|book).md.
// This only reads what the files say. A part that has another shape than expected is shown as plain text, never dropped.
export type Block = { kind: "table"; head: string[]; rows: string[][] } | { kind: "list"; ordered: boolean; items: string[] } | { kind: "text"; text: string } | { kind: "quote"; lines: string[] };
export type Section = { title: string; blocks: Block[] };
export type Paper = { title: string; intro: Block[]; sections: Section[] };
export type Beat = { kind: "say"; who: string; note: string | null; text: string } | { kind: "do"; text: string } | { kind: "tell"; text: string } | { kind: "mark"; text: string; /** A remark for me in brackets. Otherwise a date or a time. */ aside: boolean } | { kind: "note"; lines: string[] };
export type DraftPage = { number: number; beats: Beat[] };
export type DraftPart = { number: number; title: string; pages: DraftPage[] };
export type Draft = { title: string; status: string | null; parts: DraftPart[] };
export type Phase = "introduce" | "develop" | "turn" | "resolve";
export type PlanPart = { number: number; phase: Phase | null; /** Written in the file, not carried on from the part before. */ says: string | null; /** The name of the part, when the file gives one. */ title: string | null; from: number; to: number; where: string; wants: string; happens: string; result: string };
export type PlanClue = { id: string; sees: string; seems: string; means: string; pages: number[]; page: string; paid: string };
export type Papers = { number: number; draft: Draft | null; blueprint: Paper | null; tests: Paper[]; /** The two final versions. */ manga: Draft | null; book: Book | null; /** What part of the story each part of the script shows, in English: it finds the picture of the place. */ scenes: Map<number, string>; /** The English changed after the translation. */ old: Set<string> };

const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());

export function blocksOf(text: string): Block[] {
  const out: Block[] = [];
  let open = false; // the last block may still grow
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(), last = open ? out.at(-1) : undefined;
    if (!line || /^-{3,}$/.test(line)) { open = false; continue; }
    const item = /^(?:[-*]|(\d+)\.)\s+(.*)$/.exec(line);
    if (line.startsWith("|")) {
      if (last?.kind === "table") { if (!/^[|\s:-]+$/.test(line)) last.rows.push(cells(line)); }
      else out.push({ kind: "table", head: cells(line), rows: [] });
    } else if (line.startsWith(">")) {
      const said = line.replace(/^>\s?/, "").trim();
      if (last?.kind === "quote") { if (said) last.lines.push(said); } else out.push({ kind: "quote", lines: said ? [said] : [] });
    } else if (item) {
      const ordered = item[1] !== undefined;
      if (last?.kind === "list" && last.ordered === ordered) last.items.push(item[2]!); else out.push({ kind: "list", ordered, items: [item[2]!] });
    } else if (last?.kind === "list") last.items[last.items.length - 1] += ` ${line}`;
    else if (last?.kind === "text" && !/^\*\*[^*]+:\*\*/.test(line)) last.text += ` ${line}`;
    else out.push({ kind: "text", text: line });
    open = true;
  }
  return out;
}

export function paperOf(text: string): Paper {
  const [first = "", ...rest] = text.split(/^## +/m);
  return {
    title: /^# +(.+)$/m.exec(first)?.[1]?.trim() ?? "",
    intro: blocksOf(first.replace(/^# +.+$/m, "")),
    sections: rest.map((s) => { const [title = "", ...body] = s.split(/\r?\n/); return { title: title.trim().replace(/^\d+\.\s*/, ""), blocks: blocksOf(body.join("\n")) }; }),
  };
}

// "VIOLA (delighted): ..." and "A WOMAN, in French: ...". A sentence that only starts with a capital is not a speaker.
const SPEECH = /^([A-ZÀ-Þ][A-ZÀ-Þ'’]*(?: [A-ZÀ-Þ][A-ZÀ-Þ'’]*)*)(?:\s*\(([^)]*)\)|, ([^:.]{1,40}))?:\s+(.+)$/s;
export function beatOf(text: string): Beat {
  const mark = /^\*(?!\*)(\()?([^*]+?)\)?\*$/.exec(text);
  if (mark) return { kind: "mark", text: mark[2]!, aside: mark[1] !== undefined };
  const m = SPEECH.exec(text);
  if (m?.[1] === "NARRATOR") return { kind: "tell", text: m[4]! };
  return m && m[1]!.length > 1 ? { kind: "say", who: m[1]!, note: m[2] ?? m[3] ?? null, text: m[4]! } : { kind: "do", text };
}

export function draftOf(text: string): Draft {
  const paper = paperOf(text), about = paper.intro.find((b) => b.kind === "text");
  const parts = text.split(/^## +/m).slice(1).map((s, i): DraftPart => {
    const [title = "", ...body] = s.split(/\r?\n/), named = /^PART\s+(\d+)\.?\s*(.*)$/i.exec(title.trim());
    const chunks = body.join("\n").split(/^\*\*Page (\d+)\*\*[ \t]*$/m);
    const pages: DraftPage[] = [];
    for (let k = 1; k < chunks.length; k += 2) {
      const beats = chunks[k + 1]!.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter((p) => p && !/^-{3,}$/.test(p) && !/^\*\*END\b.*\*\*$/.test(p));
      pages.push({ number: Number(chunks[k]), beats: beats.map((p): Beat => p.startsWith(">") ? { kind: "note", lines: p.split(/\r?\n/).map((l) => l.replace(/^>\s?/, "").trim()).filter(Boolean) } : beatOf(p.replace(/\s*\r?\n\s*/g, " "))) });
    }
    return { number: named ? Number(named[1]) : i + 1, title: named ? named[2]!.trim() : title.trim(), pages };
  });
  return { title: /[“"](.+)[”"]/.exec(paper.title)?.[1] ?? paper.title, status: about?.kind === "text" ? about.text : null, parts };
}

/** "10, 38" and "19-21" become page numbers. */
export function pagesIn(text: string): number[] {
  return [...text.matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?/g)].flatMap((m) => { const a = Number(m[1]), b = Number(m[2] ?? a); return b < a || b - a > 200 ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i); });
}

const PHASES: Phase[] = ["introduce", "develop", "turn", "resolve"];
const isPlan = (b: Block) => b.kind === "table" && /^part\b/i.test(b.head[0] ?? "") && b.head.some((h) => /happens/i.test(h));
const isClues = (b: Block) => b.kind === "table" && b.head.length >= 6 && /reader sees/i.test(b.head[1] ?? "");
/** Which picture a table of the blueprint gets. Every other table stays a table. */
export const tableKind = (b: Block): "plan" | "clues" | null => isPlan(b) ? "plan" : isClues(b) ? "clues" : null;

export function planOf(paper: Paper | null): PlanPart[] {
  const table = paper?.sections.flatMap((s) => s.blocks).find(isPlan);
  if (table?.kind !== "table") return [];
  const at = (r: string[], name: RegExp) => { const i = table.head.findIndex((h) => name.test(h)); return i > 0 ? r[i] ?? "" : ""; };
  let phase: Phase | null = null;
  return table.rows.flatMap((r, i) => {
    const m = /^\*\*(\d+)\.\s*([^*]*)\*\*\s*(\d+)(?:\s*[-–]\s*(\d+))?/.exec(r[0] ?? "");
    if (!m) return [];
    // "INTRODUCE", "RESOLVE, wrong note: he's home" or only a name: "Carlo".
    const own = PHASES.find((p) => m[2]!.toLowerCase().startsWith(p)), cut = m[2]!.indexOf(":");
    phase = own ?? phase;
    const says = own ? (cut < 0 ? m[2]! : m[2]!.slice(0, cut)).trim() : null, title = (own ? (cut < 0 ? "" : m[2]!.slice(cut + 1)) : m[2]!).trim() || null;
    return [{ number: Number(m[1]) || i + 1, phase, says, title, from: Number(m[3]), to: Number(m[4] ?? m[3]), where: at(r, /^where/i), wants: at(r, /wants/i), happens: at(r, /happens/i), result: at(r, /^result/i) }];
  });
}
export function cluesOf(paper: Paper | null): PlanClue[] {
  const table = paper?.sections.flatMap((s) => s.blocks).find(isClues);
  return table?.kind === "table" ? table.rows.map((r) => ({ id: r[0] ?? "", sees: r[1] ?? "", seems: r[2] ?? "", means: r[3] ?? "", page: r[4] ?? "", pages: pagesIn(r[4] ?? ""), paid: r[5] ?? "" })) : [];
}
/** "Nico: save his boat. Dario: finish the hose": one wish for each person. Null when the text is written another way. */
export function wantsOf(text: string): { who: string; want: string }[] | null {
  const parts = text.split(/(?:^|(?<=[.!?]) )(?=(?:The \p{L}+|[\p{Lu}\p{Lo}][\p{L}'’]+): )/u).filter(Boolean).map((p) => /^([^:]+): (.+)$/s.exec(p));
  return parts.length > 0 && parts.every((p) => p) ? parts.map((p) => ({ who: p![1]!, want: p![2]!.trim() })) : null;
}

/** Animals of the blueprint: "Rex the dog". */
export const dogsIn = (paper: Paper | null): Set<string> => new Set([...JSON.stringify(paper ?? "").matchAll(/(\p{Lu}\p{L}+) the dog\b/gu)].map((m) => m[1]!));
/** When a part begins, if its first page says so, and the first thing we see there. */
export function openingOf(part: DraftPart | undefined): { when: string | null; sees: string } {
  const beats = part?.pages[0]?.beats ?? [], date = beats.find((b) => b.kind === "mark" && !b.aside), first = beats.find((b) => b.kind === "do");
  return { when: date?.kind === "mark" ? date.text.replace(/\.$/, "") : null, sees: first?.kind === "do" ? first.text : "" };
}
const version = (path: string) => Number(/-v(\d+)\.md$/i.exec(path)?.[1] ?? 1);

/** All papers, by chapter. The newest reader test comes first. A file name starts with the number of its chapter. */
export function papersOf(files: { path: string; text: string; /** The original, when `text` is a translation. */ english?: string; old?: boolean }[]): Papers[] {
  const all = new Map<number, Papers>();
  for (const f of [...files].sort((a, b) => version(b.path) - version(a.path) || a.path.localeCompare(b.path))) {
    const m = /^(chapters|tests|final)\/(?:chapter-)?(\d+)-(.+)\.md$/i.exec(f.path);
    if (!m) continue;
    const n = Number(m[2]), here: Papers = all.get(n) ?? { number: n, draft: null, blueprint: null, tests: [], manga: null, book: null, scenes: new Map(), old: new Set<string>() };
    if (m[1] === "tests") here.tests.push(paperOf(f.text));
    else if (m[1] === "final") { if (m[3]!.toLowerCase() === "book") here.book = bookOf(f.text); else here.manga = draftOf(f.text); }
    else if (m[3]!.toLowerCase() === "draft") here.draft = draftOf(f.text);
    else if (m[3]!.toLowerCase() === "blueprint") here.blueprint = paperOf(f.text);
    else continue;
    const kind = m[1] === "tests" ? "test" : m[3]!.toLowerCase();
    if (f.old) here.old.add(kind);
    if (kind === "manga" || (kind === "draft" && here.scenes.size === 0)) for (const p of draftOf(f.english ?? f.text).parts) here.scenes.set(p.number, `${openingOf(p).sees} ${p.title}`);
    if (kind === "book") here.scenes.set(0, bookOf(f.english ?? f.text).items.flatMap((i) => i.kind === "text" ? [i.words.map((w) => w.t).join("")] : []).slice(0, 2).join(" "));
    all.set(n, here);
  }
  return [...all.values()].sort((a, b) => a.number - b.number);
}

/** Lines that belong together: one thing that happens, and what is said right after it. Only a help for reading, not the layout of the manga. */
export type Frame = { action: string | null; said: Extract<Beat, { kind: "say" }>[]; note: string[] | null; /** The narrator. */ told: string[] | null; mark: { text: string; aside: boolean } | null; wide: boolean };
export function framesOf(beats: Beat[]): Frame[] {
  const out: Frame[] = [], none = { action: null, said: [], note: null, told: null, mark: null, wide: false };
  for (const b of beats) {
    const last = out.at(-1);
    if (b.kind === "note") out.push({ ...none, note: b.lines, wide: true });
    else if (b.kind === "mark") out.push({ ...none, mark: { text: b.text, aside: b.aside }, wide: true });
    else if (b.kind === "tell") { if (last?.told) last.told.push(b.text); else out.push({ ...none, told: [b.text], wide: true }); }
    else if (b.kind === "do") out.push({ ...none, action: b.text, said: [] });
    else if (last && !last.note && !last.told && !last.mark && last.said.length < 3) last.said.push(b);
    else out.push({ ...none, said: [b] });
  }
  // Two short frames share a row. A long one, or one without a neighbour, takes the whole row.
  const size = (f: Frame) => (f.action?.length ?? 0) + f.said.reduce((n, s) => n + s.text.length + 25, 0);
  let half = -1;
  out.forEach((f, i) => { f.wide ||= size(f) > 150; if (f.wide) { if (half >= 0) out[half]!.wide = true; half = -1; } else half = half >= 0 ? -1 : i; });
  if (half >= 0) out[half]!.wide = true;
  return out;
}

const PLAIN = new Set(["with", "from", "between", "above", "inside", "small", "long", "open", "tall", "late", "year", "public", "part"]);
const words = (s: string) => new Set((s.toLowerCase().match(/\p{L}{4,}/gu) ?? []).filter((w) => !PLAIN.has(w)));
/** My own picture of a place whose words stand in "where". The picture with the fewest other words wins. No match, no picture. */
export function pictureFor(where: string, places: { name: string | null; label: string; images: { src: string; alt: string }[] }[]): { src: string; alt: string } | null {
  const wanted = words(where);
  let best: { src: string; alt: string } | null = null, most = 0;
  for (const p of places) for (const i of p.images) {
    const has = words(i.alt), hits = [...has].filter((w) => wanted.has(w)).length, score = hits ? hits + 1 / (has.size + 1) : 0;
    if (score > most) { most = score; best = i; }
  }
  return best;
}
