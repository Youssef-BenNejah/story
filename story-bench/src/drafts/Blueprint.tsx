import { small } from "../data/picture.ts";
import { Link } from "react-router";
import { cluesOf, dogsIn, openingOf, pictureFor, planOf, tableKind, wantsOf, type Block, type Papers, type PlanClue, type PlanPart, type Section } from "../data/drafts.ts";
import type { Codex } from "../data/schema.ts";
import { Face, PHASE, Plain, Strip, Words } from "./bits.tsx";

type Props = { papers: Papers; codex: Codex; page: (n: number) => string };
export function Blueprint({ papers, codex, page }: Props) {
  const paper = papers.blueprint!, plan = planOf(paper), clues = cluesOf(paper), marks = new Map<number, string[]>();
  for (const c of clues) for (const n of c.pages) marks.set(n, [...(marks.get(n) ?? []), c.id]);
  return (
    <>
      {paper.intro.map((b, i) => <Plain key={i} block={b} />)}
      {plan.length > 0 && <><Strip papers={papers} plan={plan} marks={marks} to={page} label="Pages and their clues" /><p className="dr-help">Each square is a page. A violet number is the clue on that page. Click a page to read it.</p></>}
      {paper.sections.map((s, i) => <Part key={i} section={s} plan={plan} clues={clues} papers={papers} codex={codex} page={page} />)}
    </>
  );
}

function Part({ section: s, plan, clues, papers, codex, page }: Props & { section: Section; plan: PlanPart[]; clues: PlanClue[] }) {
  const proposed = /proposed/i.test(s.title) && !/approved/i.test(s.title);
  return (
    <section className="dr-section" data-proposed={proposed || undefined}>
      <h3 className="sign">{s.title}</h3>
      {s.blocks.map((b, i) => tableKind(b) === "plan" && plan.length > 0 ? <Scenes key={i} plan={plan} papers={papers} codex={codex} page={page} /> : tableKind(b) === "clues" ? <Clues key={i} clues={clues} last={plan.at(-1)?.to ?? 1} page={page} /> : <Any key={i} block={b} />)}
    </section>
  );
}

/** A chain "a > b > c" becomes linked tags, and a table of people gets faces. */
function Any({ block: b }: { block: Block }) {
  const chain = b.kind === "text" ? /^\*\*([^*]*chain[^*]*)\*\*\s*(.+)$/i.exec(b.text) : null, links = chain?.[2]!.split(/\s>\s/) ?? [];
  if (chain && links.length > 2) return <><h4 className="sub dr-chain-name">{chain[1]!.replace(/:$/, "")}</h4><ol className="dr-chain">{links.map((l, i) => <li key={i}>{l.replace(/\.$/, "")}</li>)}</ol></>;
  if (b.kind === "table" && /^person/i.test(b.head[0] ?? "")) return (
    <ul className="dr-people">{b.rows.map((r, i) => <li key={i} className="sheet"><Face who={r[0] ?? ""} dog={/\bdog$/i.test(r[1] ?? "")} /><div><strong>{r[0]!.replaceAll("*", "")}</strong>{r[0]!.includes("*") && <span className="stamp" data-status="proposed">Suggested name</span>}<p><Words text={r.slice(1).join(". ")} /></p></div></li>)}</ul>
  );
  return <Plain block={b} />;
}

function Scenes({ plan, papers, codex, page }: { plan: PlanPart[] } & Props) {
  const dogs = dogsIn(papers.blueprint);
  return (
    <ol className="dr-scenes">{plan.map((p) => {
      const part = papers.draft?.parts.find((x) => x.number === p.number), title = part?.title || p.title, opening = openingOf(part), where = p.where || opening.when, picture = pictureFor(p.where ? `${p.where} ${title ?? ""}` : papers.scenes.get(p.number) ?? title ?? "", codex.places.filter((x) => !x.sample)), wants = wantsOf(p.wants);
      return (
        <li key={p.number} className="sheet dr-scene" data-phase={p.phase ?? undefined}>
          <header>
            {picture && <img src={small(picture.src, 600)} alt={picture.alt} loading="lazy" />}
            <span className="dr-number" aria-hidden="true">{p.number}</span>
            <div><h4>{title || `Part ${p.number}`}</h4><p>{p.phase && <b>{PHASE[p.phase]}{p.says?.includes(",") ? `,${p.says.split(",").slice(1).join(",")}` : ""}. </b>}<Link to={page(p.from)}>Pages {p.from} to {p.to}</Link></p>{where && <p>{where}</p>}</div>
          </header>
          <div className="dr-scene-body">
            <div><h5>What they want</h5>{wants ? <ul className="dr-wants">{wants.map((w) => <li key={w.who}><Face who={w.who} dog={dogs.has(w.who) || undefined} /><p><strong>{w.who}</strong> {w.want}</p></li>)}</ul> : <p><Words text={p.wants} /></p>}</div>
            <div><h5>What happens</h5><p><Words text={p.happens} /></p></div>
            <div className="dr-result"><h5>Result</h5><p><Words text={p.result} /></p></div>
          </div>
        </li>
      );
    })}</ol>
  );
}

function Clues({ clues, last, page }: { clues: PlanClue[]; last: number; page: (n: number) => string }) {
  return (
    <ol className="dr-clues">{clues.map((c) => (
      <li key={c.id} className="sheet">
        <span className="dr-number" aria-hidden="true">{c.id}</span>
        <div className="dr-masks"><div><h5>The reader sees</h5><p><Words text={c.sees} /></p></div><div><h5>It seems to mean</h5><p><Words text={c.seems} /></p></div><div className="dr-truth"><h5>It really means</h5><p><Words text={c.means} /></p></div></div>
        <div className="dr-track"><span className="dr-line">{c.pages.map((n) => <Link key={n} to={page(n)} aria-label={`Clue ${c.id}, page ${n}`} style={{ insetInlineStart: `${(100 * (n - 0.5)) / last}%` }} />)}</span><p>{c.pages.length > 1 ? "Pages" : "Page"} {c.page}. Paid off: <b>{c.paid}</b></p></div>
      </li>
    ))}</ol>
  );
}
