import { Link, useParams } from "react-router";
import { clueRows, clueWarnings, lastOf, own, readAgain, type ClueRow, type Twist } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import type { Fact } from "../data/selectors.ts";
import { useClues } from "../data/useCodex.ts";
import { eventLink } from "../people/Around.tsx";
import { CardForm, Editable, ManyFacts, Marks, OneFact } from "../people/Edit.tsx";
import { Row, Soft } from "../time/bits.tsx";
import { along, Empty, Legend, Now, Page, Ruler, Shelf, Sign, type Seen } from "./Shelf.tsx";

export const Clues = () => <Shelf title="Clues and twists" papers>{(seen) => <Lines {...seen} />}</Shelf>;

function Lines({ codex, chapter, who }: Seen) {
  const clues = useClues(true), twists = own(codex.twists);
  if (!clues) return <Page title="Clues and twists"><p role="status">Opening the clues…</p></Page>;
  const rows = clueRows(codex, clues.list), warnings = clueWarnings(codex, clues.list), last = lastOf([...rows.flatMap((r) => r.marks.map((m) => m.chapter)), ...twists.map((t) => t.revealChapter)]);
  const loose = rows.filter((r) => r.twists.length === 0), dropped = clues.list.filter((c) => c.status === "abandoned");
  return (
    <Page title="Clues and twists" lead={rows.length > 0 && <Legend />}>
      {clues.error && <p role="alert" className="note">{clues.error} Ask the writer session to repair wiki/hints.json. This page then opens it by itself.</p>}
      {clues.bad > 0 && <p role="alert" className="note">{clues.bad === 1 ? "One clue" : `${clues.bad} clues`} in wiki/hints.json cannot be read. Each clue needs an id and a status.</p>}
      {rows.length + twists.length === 0 && !clues.error && <Empty author>No clues or twists yet. When the writer session plants a clue in wiki/hints.json, or adds a twist, its line starts here.</Empty>}
      {warnings.length > 0 && <section className="sheet note" aria-labelledby="look-at"><h3 id="look-at" className="sub">Look at these</h3><ul>{warnings.map((w) => <li key={`${w.id}${w.message}`}><strong>{w.about}</strong>: {w.message}</li>)}</ul></section>}
      {twists.map((t) => <section key={t.id} className="twist-lines" aria-label={nameOf(t)}>
        <h3><Link className="name" to={`/twists/${t.id}${who}`}>{nameOf(t)}</Link></h3><Marks status={t.status} reveal={t.reveal} />
        <Tracks rows={rows.filter((r) => r.twists.includes(t))} last={last} chapter={chapter} />
        {t.redHerrings.length > 0 && <ul className="herrings">{t.redHerrings.map((h) => <li key={h.text}><strong>Red herring</strong> {h.text}</li>)}</ul>}
      </section>)}
      {loose.length > 0 && <section className="twist-lines"><h3 className="name">In no twist yet</h3><Tracks rows={loose} last={last} chapter={chapter} /></section>}
      {dropped.length > 0 && <section className="twist-lines"><h3 className="name">Dropped</h3><ul className="herrings">{dropped.map((c) => <li key={c.id}><s>{c.surface ?? c.id}</s>{(c.abandoned_reason ?? c.planted.note) && ` ${c.abandoned_reason ?? c.planted.note}`}</li>)}</ul></section>}
    </Page>
  );
}

function Tracks({ rows, last, chapter }: { rows: ClueRow[]; last: number; chapter: number | null }) {
  if (rows.length === 0) return <p className="mt-2 text-steel">No clue is tied to it yet.</p>;
  return (
    <div className="clue-tracks">
      <Ruler last={last} />
      <ul>{rows.map(({ clue, marks }) => { const from = marks[0], to = marks.at(-1); return (
        <li key={clue.id}>
          <details><summary><span className="clue-id">{clue.id}</span> {clue.surface ?? "What the reader sees is not written yet"}</summary>
            <dl className="two-sides"><div><dt>What it seems to mean</dt><dd>{clue.surface ?? "Not decided yet"}</dd></div><div><dt>What it really means</dt><dd>{clue.truth ?? "Not decided yet"}</dd></div>
              {(clue.planted.scene || clue.planted.note) && <div><dt>Where it hides</dt><dd>{[clue.planted.scene, clue.planted.note].filter(Boolean).join(". ")}</dd></div>}</dl></details>
          <div className="track">{from && to && <span className="wire-line" style={{ insetInlineStart: `${along(from.chapter, last)}%`, insetInlineEnd: `${100 - along(to.chapter, last)}%` }} />}<Now chapter={chapter} last={last} />
            {marks.map((m) => <span key={`${m.kind}${m.chapter}`} className="at" style={{ insetInlineStart: `${along(m.chapter, last)}%` }} title={`Chapter ${m.chapter}`}><Sign kind={m.kind} /><span className="sr-only">in chapter {m.chapter}</span></span>)}
            {marks.length === 0 && <span className="text-steel">In no chapter yet</span>}</div>
        </li>); })}</ul>
    </div>
  );
}

export function TwistPage() {
  const { id = "" } = useParams(), find = (codex: Seen["codex"]) => codex.twists.find((t) => t.id === id && !t.sample);
  return <Shelf papers title={(c) => { const t = find(c); return t ? nameOf(t) : "Twists"; }}>{(seen) => {
    const t = find(seen.codex);
    return t ? <Sheet key={t.id} t={t} {...seen} /> : <Page title="No twist has this address"><Link to="/clues" className="inline-block py-3 underline">See all clues and twists</Link></Page>;
  }}</Shelf>;
}

function Sheet({ t, codex, chapter, who }: { t: Twist } & Seen) {
  const clues = useClues(true), rows = clueRows(codex, clues?.list ?? []).filter((r) => t.clueIds.includes(r.clue.id)), again = readAgain(codex, t);
  const last = lastOf([...rows.flatMap((r) => r.marks.map((m) => m.chapter)), t.revealChapter]);
  const fact = (key: "type" | "readerBelieves" | "truth" | "whoHidesIt" | "cost", label: string) => <Row key={key} label={label}><OneFact id={t.id} path={[key]} fact={t[key] as Fact | null} name={label} /></Row>;
  return (
    <main className="dossier">
      <article className="sheet job event-job" data-status={t.status} aria-labelledby="twist-name">
        <header><div className="min-w-0"><h2 id="twist-name" className="who">{nameOf(t)}</h2>
          <Editable button="Edit this card" name={nameOf(t)} form={(close) => <CardForm ask="Another title" id={t.id} name={t.name} status={t.status} reveal={t.reveal} onClose={close} />}><Marks status={t.status} reveal={t.reveal} /></Editable></div></header>
        <div className="left"><dl>
          <Row label="Revealed in">{t.revealChapter ? <p>Chapter {t.revealChapter}</p> : <Soft>Not decided yet</Soft>}</Row>{fact("type", "Type")}
          <Row label="The five tests">{t.tests.length === 0 ? <Soft>Not tested yet</Soft> : <ul className="tests">{t.tests.map((x) => <li key={x.name} data-passed={String(x.passed)}><strong>{x.name}</strong>: {x.passed === null ? "not tested yet" : x.passed ? "passed" : "failed"}{x.note && <p className="text-label">{x.note}</p>}</li>)}</ul>}</Row>
        </dl></div>
        <div className="right"><dl>{fact("readerBelieves", "What the reader believes")}{fact("truth", "The truth")}{fact("whoHidesIt", "Who hides it")}{fact("cost", "What it costs")}<Row label="Red herrings"><ManyFacts id={t.id} path={["redHerrings"]} facts={t.redHerrings} name="Red herrings" /></Row></dl></div>
      </article>
      <section className="strip-part"><h3 className="sign">Clues</h3><Tracks rows={rows} last={last} chapter={chapter} /></section>
      <section className="strip-part"><h3 className="sign">Read it again</h3>
        {again.length === 0 ? <Soft>No earlier scene changes its meaning yet.</Soft> : <ol className="again">{again.map(({ event: e, first, now }) => <li key={e.id} className="sheet">
          <h4><Link className="name" to={eventLink(e.id, who)}>{nameOf(e)}</Link>{e.chapters.length > 0 && <span className="text-label"> Chapter {e.chapters.join(", ")}</span>}</h4>
          <div><h5 className="sub">The first time</h5><p>{first.text}</p></div><div className="second"><h5 className="sub">The second time</h5><OneFact id={e.id} path={["truth"]} fact={now} name={`What really happened: ${nameOf(e)}`} /></div></li>)}</ol>}
      </section>
    </main>
  );
}
