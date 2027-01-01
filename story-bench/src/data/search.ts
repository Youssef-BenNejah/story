// Search and the commands behind Ctrl K (BUILD.md 16). Give this an already filtered codex, so a reader never finds a secret.
import { say } from "../i18n/say.ts";
import MiniSearch from "minisearch";
import { LENSES } from "../board/graph.ts";
import { factsOf, KIND_WORD, linkOf } from "./facts.ts";
import type { Clue, Codex } from "./schema.ts";
import { KINDS, rowsOf } from "./selectors.ts";

export type Doc = { id: string; title: string; also: string; kind: string; text: string; facts: string[]; link: string };
export type Hit = { id: string; title: string; kind: string; line: string; link: string };
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ة", "ه").replaceAll("ى", "ي").replaceAll("ٱ", "ا");
/** In Arabic, a word is also found with "ال", "و" or "ب" before it. */
const bare = (t: string) => { const m = /^[وفبكل]?(?:ال|لل)(\p{L}{2,})$/u.exec(t); return m ? m[1]! : t; };
/** The English and, when I read in Arabic, the Arabic too. */
const both = (s: string) => { const other = say(s); return other === s ? s : `${s}\n${other}`; };

export function docsOf(codex: Codex, clues: Clue[], who: string): Doc[] {
  const docs = KINDS.flatMap(({ kind }) => {
    const byId = new Map((codex[kind] as { id: string }[]).map((e) => [e.id, e]));
    return rowsOf(codex, kind).map((r): Doc => {
      const facts = [...new Set(factsOf(byId.get(r.id)!).filter((f) => f.fact.status !== "open").map((f) => f.fact.text))], e = byId.get(r.id) as { label?: string };
      // A rule or a question is its own sentence. Its short title is only a help for me.
      const title = ["rules", "questions", "tips", "decisions"].includes(kind) && r.line ? r.line.text : r.title;
      return { id: r.id, title, also: [e.label && e.label !== title ? e.label : "", say(title) === title ? "" : say(title)].filter(Boolean).join("\n"), kind: KIND_WORD[kind], text: facts.map(both).join("\n"), facts, link: linkOf(codex, kind, r.id, who) };
    });
  });
  for (const c of clues) docs.push({ id: `clue ${c.id}`, title: c.surface ?? c.id, also: `${c.id}\n${say(c.surface ?? "")}`, kind: "Clue", text: both(c.truth ?? ""), facts: c.truth ? [c.truth] : [], link: `/clues${who}` });
  return docs;
}
export function searcher(docs: Doc[]) {
  const index = new MiniSearch<Doc>({ fields: ["title", "also", "text"], processTerm: (t) => bare(plain(t)) || null, searchOptions: { boost: { title: 5, also: 3 }, prefix: true, fuzzy: (t) => (t.length > 4 ? 0.2 : false), combineWith: "AND" } });
  index.addAll(docs);
  const byId = new Map(docs.map((d) => [d.id, d]));
  // The exact name first: "Viola" is Viola, not her mother.
  const boostDocument = (words: string) => { const q = plain(words).trim(); return (id: string) => { const d = byId.get(id)!; return [d.title, ...d.also.split("\n")].some((t) => plain(t) === q) ? 50 : 1; }; };
  return (words: string, most = 12): Hit[] => index.search(words, { boostDocument: boostDocument(words) }).slice(0, most).map((r) => {
    const d = byId.get(r.id)!;
    const line = d.facts.find((f) => r.terms.some((t) => plain(both(f)).includes(t))) ?? d.facts[0] ?? "";
    return { id: d.id, title: d.title, kind: d.kind, line: line === d.title ? "" : line, link: d.link };
  });
}

const SCREENS: [string, string, boolean?][] = [["The Desk", "/desk", true], ["Wall", "/"], ["People", "/people"], ["Time", "/time"], ["Arcs and chapters", "/arcs"], ["Images", "/images"], ["Weapons", "/weapons"], ["Creatures", "/creatures"], ["Map", "/map"], ["Groups", "/groups"], ["Rules", "/rules"], ["Clues and twists", "/clues", true], ["Reader questions", "/questions"], ["Not decided yet", "/undecided", true], ["Decisions", "/decisions", true], ["Love stories", "/love"], ["Distant stories", "/distant"], ["Survival notebook", "/notebook"], ["List", "/list"], ["My edits", "/changes", true], ["Share safely", "/share", true]];
/** `chapter` 0 means the whole story. */
export type Command = { id: string; label: string; go?: string; chapter?: number; as?: "author" | "reader" };
export function commandsFor(words: string, author: boolean, who: string): Command[] {
  const q = plain(words).trim(), n = Number(/^(?:(?:go to |show )?(?:chapter|ch\.?)|(?:ال)?فصل) ?(\d{1,4})$/.exec(q)?.[1]);
  if (n > 0) return [{ id: "chapter", label: `Go to chapter ${n}`, chapter: n }];
  const lens = (l: string) => `/${who}${l === "all" ? "" : `${who ? "&" : "?"}lens=${l}`}`;
  const list: Command[] = [
    ...SCREENS.filter(([, , mine]) => author || !mine).map(([name, to]) => ({ id: to, label: `Go to ${name}`, go: `${to}${who}` })),
    ...LENSES.filter((l) => author || l !== "secrets").map((l) => ({ id: `lens ${l}`, label: `Show the ${l} lens`, go: lens(l) })),
    author ? { id: "as", label: "Look as a reader", as: "reader" as const } : { id: "as", label: "Look as the author", as: "author" as const },
    ...(author ? [{ id: "whole", label: "Show the whole story, all chapters", chapter: 0 }] : []),
  ];
  const parts = q.split(/\s+/).filter(Boolean);
  return parts.length === 0 ? list.slice(0, 5) : list.filter((c) => { const label = plain(both(c.label)).split(/[\s,]+/).flatMap((w) => [w, bare(w)]); return parts.every((p) => label.some((w) => w.startsWith(p))); }).slice(0, 6);
}
/** "path from Teo to Viola" */
export const pathWords = (words: string): [string, string] | null => { const m = /^(?:show )?(?:the )?(?:path |way )?from (.+?) to (.+)$/i.exec(words.trim()) ?? /^(?:الطريق )?من (.+?) [إا]لى (.+)$/.exec(words.trim()); return m ? [m[1]!, m[2]!] : null; };
