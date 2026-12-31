import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { nameOf } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import type { Fact } from "../data/selectors.ts";
import { arcsOf, balanceOf, CLASSIC, TRY_FAIL } from "../data/time.ts";
import { usePapers } from "../data/useCodex.ts";
import { personLink } from "../people/Around.tsx";
import { STEPS } from "../people/Circle.tsx";
import { Marks, OneFact, WhoLooks } from "../people/Edit.tsx";
import { EventTag, Row, Soft } from "./bits.tsx";
import "../people/people.css";

type Arc = Codex["arcs"][number];
type Card = Codex["chapters"][number];
type Hint = { id: string; planted?: { chapter: number | null } | null; resolved?: { chapter: number | null } | null };
const LAYERS = { classic: "Shape of the arc", tryFail: "Try and fail", circle: "Story circles", rhythm: "Rhythm of a chapter" } as const;
type Layer = keyof typeof LAYERS;
const RHYTHM = [["introduce", "Introduce"], ["develop", "Develop"], ["turn", "Turn"], ["resolve", "Resolve"]] as const;
const STATE = { idea: "Idea", planned: "Planned", scripted: "Scripted", tested: "Tested", approved: "Approved" } as const;

export function Arcs() {
  const { seen, viewer, frame } = useSeen(true);
  const author = viewer.mode === "author";
  const [params, setParams] = useSearchParams(), who = whoIn(params), { hash } = useLocation();
  const layers = new Set(author ? (params.get("show") ?? "").split(",").filter((l): l is Layer => l in LAYERS) : []);
  const toggle = (l: Layer) => setParams((old) => { const next = new URLSearchParams(old), now = new Set(layers); if (!now.delete(l)) now.add(l); if (now.size) next.set("show", [...now].join()); else next.delete("show"); return next; }, { replace: true });
  useEffect(() => { if (!author && params.has("show")) setParams((old) => { const next = new URLSearchParams(old); next.delete("show"); return next; }, { replace: true }); }, [author, params, setParams]);
  const loaded = seen !== null;
  const hints = useHints(author), papers = usePapers(author);
  const arcs = useMemo(() => (seen?.arcs ?? []).filter((a) => !a.sample).sort((a, b) => a.number - b.number), [seen]);
  const cards = useMemo(() => (seen?.chapters ?? []).filter((c) => !c.sample).sort((a, b) => a.number - b.number), [seen]);
  const loose = cards.filter((c) => !arcs.some((a) => a.id === c.arcId)), cardsOf = (id: string) => cards.filter((c) => c.arcId === id);
  // The newest arc with a chapter is open, and the arc of the address. The rest waits for a click, so a long saga stays light.
  const [own, setOwn] = useState<Record<string, boolean>>({}), newest = arcs.findLast((a) => cardsOf(a.id).length > 0)?.id ?? arcs[0]?.id;
  const wanted = hash.startsWith("#chapter-") ? cards.find((c) => `#chapter-${c.number}` === hash)?.arcId ?? null : hash.slice(1) || null;
  const structure = layers.has("classic") || layers.has("tryFail") || layers.has("circle"), isOpen = (id: string) => own[id] ?? (id === newest || id === wanted || structure);
  useEffect(() => { if (loaded && wanted) setOwn((old) => (old[wanted] === false ? { ...old, [wanted]: true } : old)); }, [loaded, wanted]);
  useEffect(() => { if (loaded && hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [loaded, hash]);
  const sheets = (list: Card[]) => <ol className="chapters">{list.map((c) => <ChapterSheet key={c.id} card={c} codex={seen!} author={author} rhythm={layers.has("rhythm")} hints={hints} papers={papers?.list.some((p) => p.number === c.number) ? `/drafts/${c.number}${who}` : null} />)}</ol>;
  return (
    <PageFrame {...frame} title="Arcs">
      <WhoLooks value={viewer}>
        {seen && (
          <main className="px-4 pt-8 pb-24 lg:px-8">
            <h2 className="sr-only">Arcs and chapters</h2>
            {author && <fieldset className="layers"><legend>Show structure</legend>{(Object.keys(LAYERS) as Layer[]).map((l) => <label key={l} className="choice"><input type="checkbox" className="sr-only" checked={layers.has(l)} onChange={() => toggle(l)} />{LAYERS[l]}</label>)}</fieldset>}
            {arcs.length === 0 && cards.length === 0 && <p role="status" className="text-xl">No arcs or chapters yet. They appear when the story has them.</p>}
            <ol className="arcs">{arcs.map((a) => <ArcSection key={a.id} arc={a} codex={seen} author={author} layers={layers} open={isOpen(a.id)} onOpen={(on) => setOwn((old) => ({ ...old, [a.id]: on }))} count={cardsOf(a.id).length}>{sheets(cardsOf(a.id))}</ArcSection>)}</ol>
            {loose.length > 0 && <section className="mt-10" aria-label={author ? "In no arc yet" : "Chapters"}>{author && <h3 className="sign mb-5">In no arc yet</h3>}{sheets(loose)}</section>}
            {author && cards.some((c) => c.tension !== null) && <Tension codex={seen} cards={cards} />}
            {author && <section className="mt-14" aria-labelledby="twists"><h3 id="twists" className="sign mb-3">Twists and clues</h3>
              {seen.twists.filter((t) => !t.sample).length + hints.length === 0 ? <p className="text-steel">Nothing yet. The twists of the saga, and the chapters that plant and pay off each clue, will appear here.</p>
                : <ul className="sheet minds">{seen.twists.filter((t) => !t.sample).map((t) => <li key={t.id} className="py-2">{nameOf(t)}</li>)}{hints.map((h) => <li key={h.id} className="py-2">{h.id}: {h.planted?.chapter ? `planted in chapter ${h.planted.chapter}` : "not planted yet"}, {h.resolved?.chapter ? `paid off in chapter ${h.resolved.chapter}` : "not paid off yet"}</li>)}</ul>}
            </section>}
            {author && <Balance codex={seen} who={who} />}
          </main>
        )}
      </WhoLooks>
    </PageFrame>
  );
}

function useHints(author: boolean): Hint[] {
  const [hints, setHints] = useState<Hint[]>([]);
  useEffect(() => {
    if (!author) { setHints([]); return; }
    let on = true;
    fetch("/api/hints").then((r) => (r.ok ? r.json() : null)).then((h) => { if (on) setHints(Array.isArray(h) ? h : Array.isArray(h?.hints) ? h.hints : []); }).catch(() => undefined);
    return () => { on = false; };
  }, [author]);
  return hints;
}

/** Old addresses keep working. */
export function OldChapters() { const { search, hash } = useLocation(); return <Navigate to={`/arcs${search}${hash}`} replace />; }

/** One arc: what it asks, what stands against it, and its chapters. */
function ArcSection({ arc: a, codex, author, layers, open, onOpen, count, children }: { arc: Arc; codex: Codex; author: boolean; layers: Set<Layer>; open: boolean; onOpen: (on: boolean) => void; count: number; children: ReactNode }) {
  const name = (l: { id: string; name: string | null; label: string }[], id: string | null) => { const e = l.find((x) => x.id === id); return e ? nameOf(e) : null; };
  const events = codex.events.filter((e) => !e.sample && arcsOf(codex, e).has(a.id));
  const line = (label: string, text: string | null) => (author || text) && <Row label={label}>{text ? <p>{text}</p> : <Soft>Not decided yet</Soft>}</Row>;
  const fact = (key: "question" | "centre" | "darkness", label: string) => (author || a[key]) && <Row label={label}><OneFact id={a.id} path={[key]} fact={a[key]} name={`${nameOf(a)}, ${label.toLowerCase()}`} /></Row>;
  const steps = (names: Record<string, string>, of: (e: Codex["events"][number]) => string | null) => <ol className="steps">{Object.entries(names).map(([k, label]) => { const here = events.filter((e) => of(e) === k); return <li key={k} data-on={here.length > 0}><strong>{label}</strong>{here.map((e) => <EventTag key={e.id} event={e} />)}</li>; })}</ol>;
  const circles = codex.characters.filter((c) => !c.sample).flatMap((c) => c.storyCircle.filter((s) => s.arcId === a.id).map((s) => ({ c, s })));
  return (
    <li id={a.id} className="section" data-status={a.status} data-open={open}>
      <h3><button type="button" className="arc-top" aria-expanded={open} onClick={() => onOpen(!open)}><span className="section-name">{nameOf(a)}</span>{(author || count > 0) && <span className="arc-count">{count === 0 ? "No chapter yet" : count === 1 ? "1 chapter" : `${count} chapters`}</span>}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg></button></h3>
      {open && <div className="arc-body"><div className="sheet arc-facts">
      <Marks status={a.status} reveal={a.reveal} />
      <dl>{fact("question", "Question")}{fact("centre", "Centre")}{line("Enemy", name(codex.groups, a.enemyGroupId))}{line("Zombie type", name(codex.creatures, a.creatureId))}{fact("darkness", "Darkness")}{line("Place", name(codex.places, a.placeId))}
        {author && line("Chapters", a.chapterFrom ? (a.chapterTo ? `${a.chapterFrom} to ${a.chapterTo}` : `From ${a.chapterFrom}, end not decided`) : null)}</dl>
      {layers.has("classic") && <div className="layer"><h4>{LAYERS.classic}</h4>{steps(CLASSIC, (e) => e.structure.classic)}</div>}
      {layers.has("tryFail") && <div className="layer"><h4>{LAYERS.tryFail}</h4>{steps(TRY_FAIL, (e) => e.structure.tryFail)}</div>}
      {layers.has("circle") && <div className="layer"><h4>{LAYERS.circle}</h4>{circles.length ? <ul>{circles.map(({ c, s }) => <li key={c.id}><strong>{nameOf(c)}</strong>: {s.steps.flatMap((f, i) => (f && f.status !== "open" ? [STEPS[i]] : [])).join(", ") || "no step decided"}</li>)}</ul> : <Soft>Nobody has a circle in this arc yet. You can start one on a person's page.</Soft>}</div>}
      </div>
      {(author || count > 0) && <section className="arc-chapters" aria-label={`Chapters of ${nameOf(a)}`}><h4 className="sub mb-3">Chapters</h4>{count > 0 ? children : <p className="text-steel">No chapter is planned yet.</p>}</section>}
      </div>}
    </li>
  );
}

function ChapterSheet({ card: c, codex, author, rhythm, hints, papers }: { card: Card; codex: Codex; author: boolean; rhythm: boolean; hints: Hint[]; papers: string | null }) {
  const events = codex.events.filter((e) => !e.sample && e.chapters.includes(c.number)).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || 0);
  const row = (path: string[], label: string, value: Fact | null) => (author || value) && <Row key={label} label={label}><OneFact id={c.id} path={path} fact={value} name={`${nameOf(c)}, ${label.toLowerCase()}`} /></Row>;
  const planted = hints.filter((h) => h.planted?.chapter === c.number).map((h) => h.id), paid = hints.filter((h) => h.resolved?.chapter === c.number).map((h) => h.id);
  return (
    <li id={`chapter-${c.number}`} className="sheet chapter" data-status={c.status}>
      <header><span className="number" aria-hidden="true">{c.number}</span><div><h5 className="name">{nameOf(c)}</h5>{author && <p className="soft">{STATE[c.state]}{c.pages ? `, ${c.pages} pages` : ", pages not decided"}</p>}<Marks status={c.status} reveal={c.reveal} />{papers && <p><Link className="tie-link" to={papers}>Draft and blueprint</Link></p>}</div></header>
      <dl>{row(["goal"], "Goal", c.goal)}{row(["obstacle"], "Obstacle", c.obstacle)}{row(["change"], "Change", c.change)}{author && row(["readerFeels"], "Reader feels", c.readerFeels)}{row(["hook"], "Hook", c.hook)}
        {author && <><Row label="Clues planted">{planted.length ? <p>{planted.join(", ")}</p> : <Soft>None yet</Soft>}</Row><Row label="Clues paid off">{paid.length ? <p>{paid.join(", ")}</p> : <Soft>None yet</Soft>}</Row></>}</dl>
      {rhythm && <div className="layer"><h6>{LAYERS.rhythm}</h6><dl>{RHYTHM.map(([k, label]) => row(["rhythm", k], label, c.rhythm[k]))}</dl></div>}
      {events.length > 0 && <ul className="shelf-row mt-4">{events.map((e) => <li key={e.id}><EventTag event={e} /></li>)}</ul>}
    </li>
  );
}

/** One curve for the whole saga. Chapters without a value are left out, never guessed. */
function Tension({ codex, cards }: { codex: Codex; cards: Card[] }) {
  const known = cards.filter((c) => c.tension !== null), last = Math.max(2, ...cards.map((c) => c.number));
  const x = (n: number) => 40 + ((n - 1) / (last - 1)) * 1120, y = (t: number) => 190 - t * 17;
  const climax = new Set(codex.events.filter((e) => !e.sample && e.structure.classic === "climax").flatMap((e) => e.chapters));
  return (
    <section className="mt-14" aria-labelledby="tension"><h3 id="tension" className="sign mb-3">Tension</h3>
      <svg viewBox="0 0 1200 230" className="tension" role="img" aria-label={`Tension by chapter: ${known.map((c) => `chapter ${c.number}, ${c.tension} of 10`).join("; ")}`}>
          <path className="base" d="M40 190H1160" /><path className="curve" d={`M${known.map((c) => `${x(c.number)} ${y(c.tension!)}`).join("L")}`} />
          {known.map((c, i) => <g key={c.id}><circle cx={x(c.number)} cy={y(c.tension!)} r={climax.has(c.number) ? 11 : 5} />{(climax.has(c.number) || i === 0 || i === known.length - 1) && <text x={x(c.number)} y={y(c.tension!) - 18} textAnchor="middle">{c.number}{climax.has(c.number) ? " climax" : ""}</text>}</g>)}
      </svg>
    </section>
  );
}

function Balance({ codex, who }: { codex: Codex; who: string }) {
  const b = useMemo(() => balanceOf(codex), [codex]);
  const share = b.chapters ? Math.round((100 * b.withHome) / b.chapters) : 0;
  const people = (list: Codex["characters"]) => list.map((p, i) => <span key={p.id}>{i > 0 && ", "}<Link className="tie-link" to={personLink(p.id, who)}>{nameOf(p)}</Link></span>);
  return (
    <section className="mt-14" aria-labelledby="balance"><h3 id="balance" className="sign mb-5">Balance</h3>
      <dl className="sheet balance">
        <Row label="Chapters with Dario's group">{b.chapters ? <p>{b.withHome} of {b.chapters} that have events ({share}%). The target is about two thirds.</p> : <Soft>No event is in a chapter yet.</Soft>}</Row>
        <Row label="Distant stories open together"><p>{b.mostStories} at most. The limit is 2.{b.mostStories > 2 && <strong> Too many.</strong>}</p></Row>
        <Row label="Away the longest">{b.away.some((a) => a.ago > 0) ? <p>{b.away.filter((a) => a.ago > 0).slice(0, 6).map((a, i) => <span key={a.person.id}>{i > 0 && ", "}<Link className="tie-link" to={personLink(a.person.id, who)}>{nameOf(a.person)}</Link> ({a.ago === 1 ? "1 chapter" : `${a.ago} chapters`})</span>)}</p> : <Soft>Nobody has been away yet.</Soft>}</Row>
        <Row label="In no chapter yet">{b.never.length ? <p>{people(b.never)}</p> : <p>Everybody has appeared.</p>}</Row>
      </dl>
    </section>
  );
}
