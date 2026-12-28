// Decisions, love stories, distant stories and the notebook.
import { Link, Navigate, useParams } from "react-router";
import { decisionsOf, lanesOf, momentsOf, own, TIP_AREAS, tipStatus, twinsOf, type Love } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import { eventLink, personLink } from "../people/Around.tsx";
import { CardForm, Editable, FactView, Marks, OneFact } from "../people/Edit.tsx";
import { EventTag, Row, Soft } from "../time/bits.tsx";
import { along, Empty, Now, Page, Ruler, Shelf, type Seen } from "./Shelf.tsx";

export const Decisions = () => <Shelf title="Decisions" papers>{({ codex }) => {
  const decisions = decisionsOf(codex), clashes = own(codex.contradictions);
  return (
    <Page title="Decisions">
      {decisions.length === 0 ? <Empty author>No decisions here yet. They come from the wiki when it is brought into the app. A new decision then crosses out the older idea.</Empty> : <ol className="log">{decisions.map((d) => <li key={d.id} id={d.id} className="sheet">
        <p className="log-date">{d.date ?? "No date"}</p>
        <div className="min-w-0"><OneFact id={d.id} path={["decision"]} fact={d.decision} name={nameOf(d)} clear={false} />{d.replaces.map((r) => <p key={r.text} className="soft mt-1"><span className="sr-only">Replaces: </span><s>{r.text}</s></p>)}{d.source && <p className="soft mt-1 text-label">From {d.source}</p>}</div></li>)}</ol>}
      {clashes.length > 0 && <section className="mt-14"><h3 className="sign mb-4">Contradictions</h3>
        <ul className="papers">{clashes.map((c) => <li key={c.id} id={c.id} className="sheet paper"><h4 className="name">{nameOf(c)}</h4>
          <div className="clash"><FactView fact={c.first} /><FactView fact={c.second} /></div><p className="soft text-label">From {c.source}</p>
          <p className="sub mt-3">What counts now</p><OneFact id={c.id} path={["resolution"]} fact={c.resolution} name={`What counts now: ${nameOf(c)}`} /></li>)}</ul>
      </section>}
    </Page>
  );
}}</Shelf>;

const TRAITS = [["nature", "Its nature"], ["obstacle", "What stands in the way"], ["consequence", "What it changes in the story"]] as const;
const Couple = ({ love, codex, who }: { love: Love; codex: Codex; who: string }) => <>{codex.characters.filter((c) => love.people.includes(c.id)).map((c, i) => <span key={c.id}>{i > 0 && " and "}<Link className="tie-link" to={personLink(c.id, who)}>{nameOf(c)}</Link></span>)}</>;

export const LoveStories = () => <Shelf title="Love stories">{({ codex, author, who }) => {
  const loves = own(codex.loveStories);
  return (
    <Page title="Love stories">
      {loves.length === 0 ? <Empty author={author}>No love stories yet. They appear when the story has them.</Empty> : <table className="sheet side-by-side"><thead><tr><th scope="col">Couple</th>{TRAITS.map(([k, t]) => <th key={k} scope="col">{t}</th>)}</tr></thead>
        <tbody>{loves.map((l) => <tr key={l.id}><th scope="row"><Link className="name" to={`/love/${l.id}${who}`}>{nameOf(l)}</Link><Marks status={l.status} reveal={l.reveal} /></th>
          {TRAITS.map(([k, t]) => { const twins = author ? twinsOf(codex, l, k) : []; return <td key={k} data-label={t}>{l[k] ? <FactView fact={l[k]} /> : author && <Soft>Not decided yet</Soft>}{twins.length > 0 && <p className="twin">Almost the same as {twins.map(nameOf).join(", ")}</p>}</td>; })}</tr>)}</tbody></table>}
    </Page>
  );
}}</Shelf>;

export function LovePage() {
  const { id = "" } = useParams(), find = (codex: Codex) => codex.loveStories.find((l) => l.id === id && !l.sample);
  return <Shelf title={(c) => { const l = find(c); return l ? nameOf(l) : "Love stories"; }}>{({ codex, author, who }) => {
    const l = find(codex);
    if (!l) return author ? <Page title="No love story has this address"><Link to="/love" className="inline-block py-3 underline">See all love stories</Link></Page> : <Navigate to={`/love${who}`} replace />;
    const moments = momentsOf(codex, l);
    return (
      <main className="dossier">
        <article className="sheet job event-job" data-status={l.status} aria-labelledby="love-name">
          <header><div className="min-w-0"><h2 id="love-name" className="who">{nameOf(l)}</h2><p className="text-xl"><Couple love={l} codex={codex} who={who} /></p>
            <Editable button="Edit this card" name={nameOf(l)} form={(close) => <CardForm ask="Another title" id={l.id} name={l.name} status={l.status} reveal={l.reveal} onClose={close} />}><Marks status={l.status} reveal={l.reveal} /></Editable></div></header>
          <div className="right wide"><dl>{TRAITS.map(([k, t]) => (author || l[k]) && <Row key={k} label={t}><OneFact id={l.id} path={[k]} fact={l[k]} name={t} /></Row>)}</dl></div>
        </article>
        {moments.length > 0 && <section className="strip-part"><h3 className="sign">Their moments</h3>
          <ol className="course">{moments.map((e) => <li key={e.id}><Link className="name" to={eventLink(e.id, who)}>{nameOf(e)}</Link>{e.chapters.length > 0 && <span className="text-label"> Chapter {e.chapters.join(", ")}</span>}<p>{e.action.text}</p></li>)}</ol></section>}
      </main>
    );
  }}</Shelf>;
}

export const Distant = () => <Shelf title="Distant stories">{(seen) => <Lanes {...seen} />}</Shelf>;
function Lanes({ codex, author, chapter, who }: Seen) {
  const { lines, lanes, touches, last } = lanesOf(codex), row = 92, top = 46;
  const y = (id: string | null) => top + lanes.findIndex((l) => l.id === id) * row, name = (id: string | null) => { const l = lines.find((x) => x.id === id); return l ? nameOf(l) : "The hero's story"; };
  const placed = touches.filter((t) => t.from.chapters.length && t.to.chapters.length);
  return (
    <Page title="Distant stories">
      {lines.length === 0 ? <Empty author={author}>No distant stories yet. Each one will get its own lane beside the hero's story, with the piece of the truth that it holds.</Empty> : <>
        <div className="chart-scroll" tabIndex={0} role="region" aria-label="All stories side by side"><div className="lanes" style={{ height: top + lanes.length * row }}>
          <Ruler last={last} />
          <svg aria-hidden="true" width="100%" height="100%">
            {lanes.map((l) => <line key={l.id ?? "hero"} className="lane-rope" data-main={l.id === null} x1="2%" x2="98%" y1={y(l.id) + 34} y2={y(l.id) + 34} />)}
            {placed.map((t) => <line key={`${t.from.id}${t.to.id}`} className="touch" x1={`${along(t.from.chapters[0]!, last)}%`} y1={y(t.from.storyLineId) + 34} x2={`${along(t.to.chapters[0]!, last)}%`} y2={y(t.to.storyLineId) + 34} />)}
            {lines.map((l) => l.crossesInChapter && <line key={l.id} className="meet" x1={`${along(l.crossesInChapter, last)}%`} x2={`${along(l.crossesInChapter, last)}%`} y1={y(null) + 34} y2={y(l.id) + 34} />)}
            {lanes.flatMap((l) => l.events.flatMap((e) => e.chapters.map((n) => <circle key={`${e.id}${n}`} className="knot" r="8" cx={`${along(n, last)}%`} cy={y(l.id) + 34} />)))}
          </svg>
          {lanes.map((l) => <p key={l.id ?? "hero"} className="lane-name" style={{ top: y(l.id) }}>{name(l.id)}</p>)}<Now chapter={chapter} last={last} />
        </div></div>
        <ul className="papers mt-8">{lines.map((l) => { const mine = touches.filter((t) => [t.from.storyLineId, t.to.storyLineId].includes(l.id)); return <li key={l.id} id={l.id} className="sheet paper" data-status={l.status}><h3 className="name">{nameOf(l)}</h3><Marks status={l.status} reveal={l.reveal} />
          <dl>{(author || l.people.length > 0) && <Row label="Who">{l.people.length ? codex.characters.filter((c) => l.people.includes(c.id)).map((c) => <p key={c.id}><Link className="tie-link" to={personLink(c.id, who)}>{nameOf(c)}</Link></p>) : <Soft>Not decided yet</Soft>}</Row>}
            {(author || l.truthPiece) && <Row label="Its piece of the truth"><OneFact id={l.id} path={["truthPiece"]} fact={l.truthPiece} name="Its piece of the truth" /></Row>}
            {(author || l.connectsBy) && <Row label="How it is connected"><OneFact id={l.id} path={["connectsBy"]} fact={l.connectsBy} name="How it is connected" /></Row>}
            {(author || l.crossesInChapter) && <Row label="They meet">{l.crossesInChapter ? <p>In chapter {l.crossesInChapter}</p> : <Soft>Not decided yet</Soft>}</Row>}
            {(author || mine.length > 0) && <Row label="Touches another story">{mine.length ? <ul>{mine.map((t) => <li key={`${t.from.id}${t.to.id}`}><Link className="tie-link" to={eventLink(t.from.id, who)}>{nameOf(t.from)}</Link> causes <Link className="tie-link" to={eventLink(t.to.id, who)}>{nameOf(t.to)}</Link></li>)}</ul> : <Soft>No event ties them together yet</Soft>}</Row>}</dl></li>; })}</ul></>}
    </Page>
  );
}

export const Notebook = () => <Shelf title="Survival notebook">{({ codex, author }) => {
  const tips = own(codex.tips), areas = (Object.keys(TIP_AREAS) as (keyof typeof TIP_AREAS)[]).filter((a) => tips.some((t) => t.area === a));
  return (
    <Page title="Survival notebook" lead={tips.length > 0 && <p>Real advice only. Rules that the story invents are never on these pages.</p>}>
      {tips.length === 0 && <Empty author={author}>The notebook is empty. A tip comes in when the story uses it and a reliable source confirms it.</Empty>}
      <div className="leaves">{areas.map((a) => <section key={a} className="leaf" aria-labelledby={`tip-${a}`}><h3 id={`tip-${a}`}>{TIP_AREAS[a]}</h3>
        <ul>{tips.filter((t) => t.area === a).map((t) => { const e = codex.events.find((x) => x.id === t.shownInEventId); return <li key={t.id} id={t.id}>
          <h4 className="name">{nameOf(t)}</h4>
          <Editable button="Edit" name={nameOf(t)} form={(close) => <CardForm ask="Title" id={t.id} name={t.name} status={t.status} reveal={t.reveal} onClose={close} />}><Marks status={tipStatus(t)} reveal={t.reveal} /></Editable>
          <OneFact id={t.id} path={["tip"]} fact={{ ...t.tip, status: "confirmed" }} name={nameOf(t)} clear={false} />
          <p className="mt-2 text-label">{t.sources.length ? <>Source: {t.sources.map((s, i) => <span key={s.url}>{i > 0 && ", "}<a className="tie-link underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a></span>)}</> : "No source yet. Check this before you trust it."}</p>
          {e ? <div className="mt-3"><EventTag event={e} note="Used in this event" /></div> : null}</li>; })}</ul></section>)}</div>
    </Page>
  );
}}</Shelf>;
