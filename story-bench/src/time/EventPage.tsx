import { useMemo, type ReactNode } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { figureOf, lifeOf } from "../board/graph.ts";
import { nameOf } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import type { Fact } from "../data/selectors.ts";
import { arcsOf, chainOf, CLASSIC, TRY_FAIL, type StoryEvent } from "../data/time.ts";
import { eventLink, personLink, wallLink } from "../people/Around.tsx";
import { CardForm, Editable, Marks, OneFact, WhoLooks } from "../people/Edit.tsx";
import { Print } from "../ui/Print.tsx";
import { EventTag, Row, Soft } from "./bits.tsx";
import { pictureOf, ScenePicture } from "./Pictures.tsx";
import "../people/people.css";

const ROLE = { acts: "Acts", target: "Target", witness: "Sees it", affected: "Affected" } as const;

export function EventPage() {
  const { id = "" } = useParams();
  const { seen, viewer, frame } = useSeen(true);
  const [params] = useSearchParams();
  const event = seen?.events.find((e) => e.id === id && !e.sample);
  if (seen && !event && viewer.mode === "reader") return <Navigate to={`/time${whoIn(params)}`} replace />;
  return (
    <PageFrame {...frame} title={event ? nameOf(event) : "Time"}>
      <WhoLooks value={viewer}>
        {seen && event && <Page key={event.id} event={event} codex={seen} author={viewer.mode === "author"} chapter={viewer.chapter ?? null} />}
        {seen && !event && <main className="p-8"><h2 className="font-title text-4xl font-extrabold">No event has this address</h2><Link to="/time" className="mt-4 inline-block py-3 underline">See the timeline</Link></main>}
      </WhoLooks>
    </PageFrame>
  );
}

function Page({ event: e, codex, author, chapter }: { event: StoryEvent; codex: Codex; author: boolean; chapter: number | null }) {
  const [params] = useSearchParams(), who = whoIn(params);
  const { causes, results } = useMemo(() => chainOf(codex, e), [codex, e]);
  const names = useMemo(() => new Map(codex.characters.filter((c) => !c.sample).map((c) => [c.id, nameOf(c)])), [codex]);
  const line = useMemo(() => codex.events.filter((x) => !x.sample && x.order !== null).sort((a, b) => a.order! - b.order!), [codex]);
  const at = line.findIndex((x) => x.id === e.id), before = at > 0 ? line[at - 1] : undefined, after = at >= 0 ? line[at + 1] : undefined;
  const place = codex.places.find((p) => p.id === e.placeId), arcs = codex.arcs.filter((a) => arcsOf(codex, e).has(a.id));
  const people = e.people.map((p, i) => ({ ...p, i, person: codex.characters.find((c) => c.id === p.characterId) })).filter((p) => p.person);
  const twists = codex.twists.filter((t) => !t.sample && t.scenesThatChange.includes(e.id));
  const steps = [e.structure.classic && CLASSIC[e.structure.classic], e.structure.tryFail && TRY_FAIL[e.structure.tryFail]].filter(Boolean);
  const fact = (key: "dateText" | "readerLearns" | "readerBelieves" | "truth" | "peopleBelieve", label: string) => (author || e[key]) && <Row key={key} label={label}><OneFact id={e.id} path={[key]} fact={e[key] as Fact | null} name={label} /></Row>;
  const mind = [fact("peopleBelieve", "What people believe"), fact("readerLearns", author ? "What the reader learns" : "What this shows"), fact("readerBelieves", "What the reader wrongly believes"), fact("truth", "What really happened")];

  return (
    <main className="dossier">
      <article className="sheet job event-job" data-status={e.status} aria-labelledby="what">
        <header>
          <div className="min-w-0">
            <h2 id="what" className="who">{nameOf(e)}</h2>
            <Editable button="Edit this card" name={nameOf(e)} form={(close) => <CardForm ask="Another title" id={e.id} name={e.name} status={e.status} reveal={e.reveal} onClose={close} />}>
              <Marks status={e.status} reveal={e.reveal} />
            </Editable>
          </div>
          <nav className="tools" aria-label="Real order">
            {before && <Link to={eventLink(before.id, who)} className="quiet">Before: {nameOf(before)}</Link>}
            {after && <Link to={eventLink(after.id, who)} className="quiet">After: {nameOf(after)}</Link>}
            <Link to={wallLink(e.id, who)} className="quiet">Show on the wall</Link>
          </nav>
        </header>
        <div className="left">
          <dl>
            {fact("dateText", "When")}
            {(author || place) && <Row label="Where">{place ? <p><Link className="tie-link" to={`/map${who ? `${who}&` : "?"}place=${place.id}`}>{nameOf(place)}</Link></p> : <Soft>Not decided yet</Soft>}</Row>}
            {(author || e.chapters.length > 0) && <Row label="Chapter">{e.chapters.length ? <p>{e.chapters.map((n, i) => <span key={n}>{i > 0 && ", "}<Link className="tie-link" to={`/chapters${who}#chapter-${n}`}>{n}</Link></span>)}</p> : <Soft>Not in a chapter yet</Soft>}</Row>}
            {(author || arcs.length > 0) && <Row label="Arc">{arcs.length ? <p>{arcs.map(nameOf).join(", ")}</p> : <Soft>Not decided yet</Soft>}</Row>}
            {author && <Row label="Structure step">{steps.length ? <p>{steps.join(", ")}</p> : <Soft>Not decided yet</Soft>}</Row>}
          </dl>
        </div>
        <div className="right">
          <section className="happened"><h3 className="sr-only">What happened</h3><OneFact id={e.id} path={["action"]} fact={e.action} name="What happened" clear={false} /></section>
          {pictureOf(e.id, names) ? <ScenePicture id={e.id} names={names} author={author} /> : null}
          {(author || people.length > 0) && <section className="part"><h3>Who was there</h3>
            {people.length === 0 ? <Soft>Nobody is named yet.</Soft> : <ul className="present">{people.map((p) => (
              <li key={`${p.characterId}${p.role}`}>
                <Link to={personLink(p.characterId, who)} className="mini" aria-hidden="true" tabIndex={-1}><Print life={lifeOf(p.person!, chapter)} figure={figureOf(p.person!)} image={p.person!.images.find((i) => i.kind === "portrait") ?? null} sign={false} /></Link>
                <div className="min-w-0 flex-1"><Link to={personLink(p.characterId, who)} className="name">{nameOf(p.person!)}</Link><p className="text-label">{ROLE[p.role]}</p>
                  {(author || p.want) && <div className="want"><strong>Wants</strong><OneFact id={e.id} path={["people", p.i, "want"]} fact={p.want} name={`What ${nameOf(p.person!)} wants`} /></div>}</div>
              </li>
            ))}</ul>}
          </section>}
        </div>
      </article>

      {(author || causes.length + results.length > 0) && <Strip title="Cause and result">
        <div className="chain">
          <Side title="Led to this" list={causes} author={author} empty="No cause is linked yet." />
          <div className="chain-me"><span className="etag" data-status={e.status}><span className="etag-face"><strong>{nameOf(e)}</strong></span></span></div>
          <Side title="It caused" list={results} author={author} empty="No result is linked yet." />
        </div>
      </Strip>}
      {mind.some(Boolean) && <Strip title={author ? "The reader and the truth" : "What is known"}><dl className="sheet minds">{mind}</dl></Strip>}
      {(author || twists.length > 0) && <Strip title="Twists and clues">
        {twists.length > 0 && <ul className="facts">{twists.map((t) => <li key={t.id}><p>{author ? <Link className="tie-link underline" to={`/twists/${t.id}`}>{nameOf(t)}</Link> : nameOf(t)}</p><Marks status={t.status} reveal={t.reveal} /></li>)}</ul>}
        {e.clueIds.length > 0 && <p>Clues planted here: {e.clueIds.join(", ")}</p>}
        {twists.length === 0 && e.clueIds.length === 0 && <Soft>Nothing yet. Clues planted here, and twists that change this scene, will appear here.</Soft>}
      </Strip>}
    </main>
  );
}
const Strip = ({ title, children }: { title: string; children: ReactNode }) => <section className="strip-part"><h3 className="sign">{title}</h3>{children}</section>;
function Side({ title, list, author, empty }: { title: string; list: StoryEvent[]; author: boolean; empty: string }) {
  if (!author && list.length === 0) return <div />;
  return <div><h4 className="sub">{title}</h4>{list.length ? <ul>{list.map((x) => <li key={x.id}><EventTag event={x} note={x.dateText?.text} /></li>)}</ul> : <Soft>{empty}</Soft>}</div>;
}
