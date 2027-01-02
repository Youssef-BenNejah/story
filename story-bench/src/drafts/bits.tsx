import { small } from "../data/picture.ts";
import { createContext, Fragment, use, type ReactNode } from "react";
import { Link } from "react-router";
import type { Block, Papers, Phase, PlanPart } from "../data/drafts.ts";
import type { Codex } from "../data/schema.ts";
import { FIGURE } from "../ui/Print.tsx";

export const PHASE: Record<Phase, string> = { introduce: "Introduce", develop: "Develop", turn: "Turn", resolve: "Resolve" };

/** **bold**, *italic* and `code` of the story files. A star after a name marks a name that is only suggested. */
export function Words({ text }: { text: string }): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\*(?=\S)[^*]+(?<=\S)\*|`[^`]+`)/).map((s, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{s}</Fragment>;
    if (s.startsWith("**")) return <strong key={i}><Words text={s.slice(2, -2)} /></strong>;
    if (s === "`[CHECK]`") return <span key={i} className="stamp" data-status="to-check">To check</span>;
    return s.startsWith("`") ? <code key={i}>{s.slice(1, -1)}</code> : <em key={i}>{s.slice(1, -1)}</em>;
  });
}

type Person = Codex["characters"][number];
export const People = createContext<Person[]>([]);
/** Faces come only from my own pictures. Everybody else is a paper figure. */
export function Face({ who, dog = /^(?:the )?dog$/i.test(who.trim()) }: { who: string; dog?: boolean }) {
  const people = use(People), first = who.replace(/[*,]/g, "").trim().split(/\s+/)[0]!.toLowerCase();
  const image = people.find((p) => !p.sample && p.name?.split(/\s+/)[0]?.toLowerCase() === first)?.images.find((i) => i.kind === "portrait");
  return <span className="dr-face" aria-hidden="true">{image ? <img src={small(image.src, 120)} alt="" loading="lazy" /> : <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMax slice"><path d={FIGURE[dog ? "dog" : "adult"]} /></svg>}</span>;
}

/** Any part of a paper that has no picture of its own. */
export function Plain({ block: b }: { block: Block }) {
  if (b.kind === "text") return <p className="dr-text"><Words text={b.text} /></p>;
  if (b.kind === "quote") return <blockquote className="dr-notebook">{b.lines.map((l, i) => <p key={i}><Words text={l} /></p>)}</blockquote>;
  if (b.kind === "list") { const List = b.ordered ? "ol" : "ul"; return <List className="dr-list sheet" data-ordered={b.ordered}>{b.items.map((t, i) => <li key={i}><Words text={t} /></li>)}</List>; }
  return (
    <div className="dr-table sheet" tabIndex={0} role="region" aria-label={b.head.join(", ")}><table>
      <thead><tr>{b.head.map((h, i) => <th key={i} scope="col"><Words text={h} /></th>)}</tr></thead>
      <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, k) => k === 0 ? <th key={k} scope="row"><Words text={c} /></th> : <td key={k}><Words text={c} /></td>)}</tr>)}</tbody>
    </table></div>
  );
}

/** Every page of the chapter in one line, coloured by the step of its rhythm. */
export function Strip({ papers, plan, to, marks, here, label }: { papers: Papers; plan: PlanPart[]; to: (page: number) => string; marks?: Map<number, string[]>; here?: number; label: string }) {
  const parts = papers.draft?.parts.length ? papers.draft.parts.map((p) => ({ number: p.number, title: p.title, pages: p.pages.map((x) => x.number) })) : plan.map((p) => ({ number: p.number, title: "", pages: Array.from({ length: p.to - p.from + 1 }, (_, i) => p.from + i) }));
  return (
    <nav aria-label={label} className="dr-strip"><ol>
      {parts.map((p) => {
        const phase = plan.find((x) => x.number === p.number)?.phase ?? undefined;
        return (
          <li key={p.number} data-phase={phase} style={{ flexGrow: p.pages.length }}>
            <span className="dr-strip-name">{p.number}{phase && <small> {PHASE[phase]}</small>}</span>
            <span className="dr-cells">{p.pages.map((n) => { const m = marks?.get(n); return <Link key={n} to={to(n)} replace aria-current={here === n ? "true" : undefined} aria-label={`Page ${n}${m?.length ? `, clue ${m.join(" and ")}` : ""}`}><span>{n}</span>{m?.length ? <i>{m.join(" ")}</i> : null}</Link>; })}</span>
          </li>
        );
      })}
    </ol></nav>
  );
}
