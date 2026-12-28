// The "safe to share" file (BUILD.md 16): one page that holds only what a reader knows at one chapter.
import { sayTie } from "../board/graph.ts";
import { checkCodex } from "./checks.ts";
import { factsOf, type Said } from "./facts.ts";
import { nameOf } from "./people.ts";
import type { Codex } from "./schema.ts";
import { KINDS, type Kind } from "./selectors.ts";
import { storyFor } from "./time.ts";

export type Item = { id: string; title: string; lines: { label: string; text: string }[]; pictures: { src: string; alt: string }[]; /** Why I should look twice. */ warning: string | null; /** My planning, not something a reader reads in the manga. */ planning: boolean };
export type Part = { kind: Kind; title: string; items: Item[] };
/** My own papers. A reader has no such screens, so they are in no file either. */
const PAPERS: Kind[] = ["twists", "decisions", "contradictions"];
const PLANNING: Kind[] = ["rules", "arcs", "chapters"];

export function sharedAt(codex: Codex, chapter: number): Part[] {
  const seen = storyFor(codex, { mode: "reader", chapter });
  const names = new Map([...seen.characters, ...seen.groups, ...seen.places].map((e) => [e.id, nameOf(e)]));
  const leaks = new Map(checkCodex(codex, null).filter((f) => f.rule === 9).map((f) => [f.id, f.message]));
  return KINDS.filter((k) => !PAPERS.includes(k.kind)).map(({ kind, title }) => ({
    kind, title: kind === "questions" ? "Questions of the reader" : title,
    items: (seen[kind] as Codex[Kind][number][]).filter((e) => !e.sample && !("kind" in e && kind === "questions" && e.kind === "author") && !("status" in e && e.status === "open")).map((e): Item => {
      const tie = kind === "relations" ? e as Codex["relations"][number] : null, move = kind === "movements" ? e as Codex["movements"][number] : null;
      const all: Said[] = factsOf(e).filter((f) => f.fact.status !== "open"), ofPictures = (f: Said) => f.label.startsWith("Pictures");
      const said = [...all.filter((f) => !ofPictures(f)), ...all.filter(ofPictures).map((f) => ({ ...f, label: "In the pictures" }))];
      const pictures = "images" in e ? e.images.map((i) => ({ src: i.src, alt: i.alt })) : [];
      return {
        id: e.id, pictures, warning: leaks.get(e.id) ?? null, planning: PLANNING.includes(kind),
        title: tie ? sayTie(tie.type, tie.mutual, names.get(tie.from) ?? "Somebody", names.get(tie.to) ?? "somebody") : move ? `${names.get(move.groupId ?? "") ?? "A horde"}, ${names.get(move.placeId) ?? "somewhere"}` : ["rules", "questions"].includes(kind) ? said[0]?.fact.text ?? "" : nameOf(e as { name: string | null; label: string }),
        lines: said.slice(["rules", "questions"].includes(kind) ? 1 : 0).map((s) => ({ label: tie ? "" : s.label, text: s.fact.text })),
      };
    }).filter((i) => i.title !== ""),
  })).filter((p) => p.items.length > 0);
}

const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** One file without scripts and without a single address on the internet. `pictures` holds the picture data that may go in. */
export function sharePage(parts: Part[], chapter: number, pictures: Map<string, string>): string {
  const item = (i: Item) => {
    const shown = i.pictures.flatMap((p) => { const data = pictures.get(p.src); return data ? [`<img src="${safe(data)}" alt="${safe(p.alt)}">`] : []; });
    const lines = i.lines.map((l, n) => `${l.label && l.label !== i.lines[n - 1]?.label ? `<dt>${safe(l.label)}</dt>` : ""}<dd>${safe(l.text)}</dd>`).join("");
    return `<li${shown.length > 1 ? ' class="wide"' : ""}><h3>${safe(i.title)}</h3>${shown.length ? `<p class="pictures">${shown.join("")}</p>` : ""}${lines ? `<dl>${lines}</dl>` : ""}</li>`;
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src data:;style-src 'unsafe-inline'"><title>The story up to chapter ${chapter}</title><style>
*{box-sizing:border-box}body{margin:0;background:#17363c;color:#e4e9e3;font:1.0625rem/1.55 Verdana,sans-serif}main{max-width:72rem;margin:auto;padding:2.5rem 1.25rem 5rem}h1,h2,h3{font-family:"Arial Narrow",Arial,sans-serif;line-height:1.1;margin:0}h1{font-size:2.8rem}h2{font-size:2rem;margin:3rem 0 1rem}h3{font-size:1.4rem}
ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr));gap:1rem;align-items:start}li{background:#e4e9e3;color:#12201f;padding:1.1rem 1.25rem;overflow-wrap:anywhere}dl{margin:.6rem 0 0}dt{font-weight:700;margin-top:.5rem}dd{margin:0}.pictures{display:flex;flex-wrap:wrap;gap:.5rem;margin:.75rem 0 0}img{max-width:100%;max-height:9rem;background:#93a9ad}img:first-child{max-height:18rem}.wide{grid-column:1/-1}@media print{body{background:#fff;color:#12201f}li{break-inside:avoid;border:1px solid #93a9ad}}
</style></head><body><main><h1>The story up to chapter ${chapter}</h1>${parts.filter((p) => p.items.length).map((p) => `<section><h2>${safe(p.title)}</h2><ul>${p.items.map(item).join("")}</ul></section>`).join("")}</main></body></html>`;
}
