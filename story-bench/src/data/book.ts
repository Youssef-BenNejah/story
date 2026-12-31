// The book version of a chapter: final/chapter-NN-book.md. The words stay exactly as they are in the file.
/** One word with the space after it. */
export type Word = { t: string; style?: "em" | "strong" };
export type Item =
  | { kind: "head"; number: number; title: string }
  | { kind: "text" | "note" | "end"; words: Word[]; /** The first lines of a part or of a scene. */ opens: "part" | "scene" | null }
  | { kind: "break" };
export type Book = { title: string; parts: { number: number; title: string }[]; items: Item[] };

export function wordsOf(text: string): Word[] {
  return text.split(/(\*\*[^*]+\*\*|\*(?=\S)[^*]+(?<=\S)\*)/).flatMap((run, i): Word[] => {
    const style = i % 2 === 0 ? undefined : run.startsWith("**") ? "strong" as const : "em" as const;
    const plain = style === "strong" ? run.slice(2, -2) : style === "em" ? run.slice(1, -1) : run;
    return (plain.match(/\S+\s*|\s+/g) ?? []).map((t) => (style ? { t, style } : { t }));
  });
}

export function bookOf(text: string): Book {
  const [first = "", ...rest] = text.replaceAll("\r\n", "\n").split(/^## +/m), book: Book = { title: "", parts: [], items: [] };
  book.title = (/^# +(.+)$/m.exec(first)?.[1] ?? "").replace(/^chapter\s+\d+\s*[:.]\s*/i, "").replace(/\s*\(book version\)\s*$/i, "").replace(/^["“](.+)["”]$/, "$1").trim();
  const add = (body: string, start: "part" | null) => {
    let opens: "part" | "scene" | null = start, rest = false;
    for (const chunk of body.split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean)) {
      if (/^(-{3,}|\*{3,})$/.test(chunk)) { rest = true; continue; }
      const end = /^\*\*(END\b.*)\*\*$/i.exec(chunk);
      // A line between two scenes. The one before the end of the chapter, or before a new part, says nothing.
      if (rest && !end && opens === null) { book.items.push({ kind: "break" }); opens = "scene"; }
      rest = false;
      if (end) { book.items.push({ kind: "end", words: wordsOf(end[1]!), opens: null }); continue; }
      if (chunk.startsWith(">")) for (const p of chunk.split("\n").map((l) => l.replace(/^>\s?/, "")).join("\n").split(/\n\s*\n/)) { if (p.trim()) book.items.push({ kind: "note", words: wordsOf(p.trim().replace(/\s*\n\s*/g, " ")), opens: null }); }
      else book.items.push({ kind: "text", words: wordsOf(chunk.replace(/\s*\n\s*/g, " ")), opens });
      opens = null;
    }
  };
  add(first.replace(/^# +.+$/m, ""), "part");
  rest.forEach((s, i) => {
    const [line = "", ...body] = s.split("\n"), named = /^(?:part\s+)?(\d+)\.\s*(.+)$/i.exec(line.trim()), part = { number: named ? Number(named[1]) : i + 1, title: named?.[2]!.trim() ?? line.trim() };
    book.parts.push(part); book.items.push({ kind: "head", ...part });
    add(body.join("\n"), "part");
  });
  return book;
}

/** A piece of an item on one page: the words from `from` up to `to`. */
export type Slice = { item: number; from: number; to: number };
export type Side = { kind: "cover" | "lining" | "title" | "contents" | "blank" | "back" } | { kind: "page"; page: number };
/** What stands on each side of each sheet. An open book needs an even number; a phone shows one side at a time and leaves out the empty ones. */
export function sidesOf(pages: number, wide: boolean): Side[] {
  const text = Array.from({ length: pages }, (_, page): Side => ({ kind: "page", page }));
  if (!wide) return [{ kind: "cover" }, { kind: "title" }, { kind: "contents" }, ...text, { kind: "back" }];
  return [{ kind: "cover" }, { kind: "lining" }, { kind: "title" }, { kind: "contents" }, ...text, ...(pages % 2 ? [{ kind: "blank" } as Side] : []), { kind: "lining" }, { kind: "back" }];
}
/** Two sides are open at a time: 0 is the closed book, and the last number is the book lying on its face. */
export const openAt = (sides: Side[], at: number, wide: boolean): [Side | undefined, Side | undefined] => wide ? [sides[2 * at - 1], sides[2 * at]] : [undefined, sides[at]];
export const lastOpen = (sides: Side[], wide: boolean) => (wide ? sides.length / 2 : sides.length - 1);
export function whereIs(sides: Side[], page: number, wide: boolean): number {
  const i = sides.findIndex((s) => s.kind === "page" && s.page === page);
  return i < 0 ? 0 : wide ? Math.ceil(i / 2) : i;
}
/** The page that holds this word. */
export function pageOf(pages: Slice[][], item: number, word: number): number {
  const i = pages.findLastIndex((p) => { const s = p[0]; return s !== undefined && (s.item < item || (s.item === item && s.from <= word)); });
  return Math.max(0, i);
}
