import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { nameOf } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import { CLASSIC, filterEvents, isLater, lineUp, saySpan, TAG, TRY_FAIL, ZOOMS, type Zoom } from "../data/time.ts";
import { EventTag, useChoice } from "./bits.tsx";
import "../people/people.css";

const PAD = 32, HEAD = 40; // room at the sides, and for the date above a tag
type Options = [string, string][];

export function Timeline() {
  const { seen, viewer, frame } = useSeen(true);
  const author = viewer.mode === "author";
  const filters = useMemo(() => {
    if (!seen) return null;
    const list = (l: { id: string; name: string | null; label: string; sample: boolean }[], used: (id: string) => boolean): Options => l.filter((e) => !e.sample && used(e.id)).map((e) => [e.id, nameOf(e)]);
    const events = filterEvents(seen, {});
    const steps = new Set(events.flatMap((e) => [e.structure.classic, e.structure.tryFail]));
    return [
      { key: "person", label: "Person", options: list(seen.characters, (id) => filterEvents(seen, { person: id }).length > 0) },
      { key: "group", label: "Group", options: list(seen.groups, (id) => filterEvents(seen, { group: id }).length > 0) },
      { key: "place", label: "Place", options: list(seen.places, (id) => events.some((e) => e.placeId === id)) },
      { key: "arc", label: "Arc", options: list(seen.arcs, (id) => filterEvents(seen, { arc: id }).length > 0) },
      { key: "step", label: "Structure step", options: Object.entries({ ...CLASSIC, ...TRY_FAIL }).filter(([k]) => steps.has(k as never)) as Options },
    ];
  }, [seen]);
  const allowed = useMemo(() => filters && { ...Object.fromEntries(filters.map((f) => [f.key, f.options.map(([v]) => v)])), zoom: Object.keys(ZOOMS) }, [filters]);
  const [chosen, choose] = useChoice(allowed);
  const zoom = (chosen.zoom || "weeks") as Zoom;
  const { person, group, place, arc, step } = chosen;
  const events = useMemo(() => (seen ? filterEvents(seen, { person, group, place, arc, step }) : []), [seen, person, group, place, arc, step]);
  const filtered = Boolean(person || group || place || arc || step);
  return (
    <PageFrame {...frame} title="Time">
      {seen && filters && (
        <main className="px-4 pt-6 pb-24 lg:px-8">
          <h2 className="sr-only">Time</h2>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            {filters.map((f) => f.options.length > 0 && <label key={f.key} className="ask">{f.label}<select value={chosen[f.key]} onChange={(e) => choose(f.key, e.target.value)}><option value="">All</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>)}
            <fieldset className="zooms"><legend>Distance shows</legend>{(Object.keys(ZOOMS) as Zoom[]).map((z) => <label key={z} className="choice"><input type="radio" name="zoom" className="sr-only" checked={zoom === z} onChange={() => choose("zoom", z === "weeks" ? "" : z)} />{z[0]!.toUpperCase() + z.slice(1)}</label>)}</fieldset>
          </div>
          {events.length === 0 ? <p role="status" className="mt-10 text-xl">{filtered ? "No event fits these filters. Choose All in one of them." : "No events yet. They appear when the story has them."}</p>
            : <Tracks codex={seen} events={events} zoom={zoom} author={author} chapter={viewer.chapter ?? null} filtered={filtered} />}
        </main>
      )}
    </PageFrame>
  );
}

function Tracks({ codex, events, zoom, author, chapter, filtered }: { codex: Codex; events: Codex["events"]; zoom: Zoom; author: boolean; chapter: number | null; filtered: boolean }) {
  const [params] = useSearchParams(), who = whoIn(params);
  const line = useMemo(() => lineUp(events, zoom, filtered ? [] : codex.chapters.filter((c) => !c.sample).map((c) => c.number)), [events, zoom, filtered, codex]);
  const tops: number[] = [];
  let y = HEAD;
  for (const l of line.lanes) { tops.push(y); y += l.rows * (TAG.h + TAG.stack + 28) - 28 + (line.lanes.length > 1 ? 64 : 24); }
  const real = y, reading = real + 150, height = reading + 64, width = line.width + PAD * 2;
  const top = (s: { lane: number; row: number }) => tops[s.lane]! + (line.lanes[s.lane]!.rows - 1 - s.row) * (TAG.h + TAG.stack + 28); // the first one hangs nearest to the line
  const lineName = (id: string | null) => (id === null ? "The hero" : nameOf(codex.storyLines.find((l) => l.id === id) ?? { name: null, label: "A distant story" }));
  const untold = line.spots.filter((s) => s.event.chapters.length === 0).length;
  const title = (id: string) => nameOf(events.find((e) => e.id === id)!);
  return (
    <>
      {line.spots.length > 0 && (
        <>
          <h3 className="sign mt-8">Real order</h3>
          <div className="tracks" role="region" aria-label="Timeline. Scroll sideways to see more." tabIndex={0}>
            <div className="tracks-in" style={{ width, height }}>
              <svg width={width} height={height} aria-hidden="true" fill="none" strokeLinecap="round">
                {line.gaps.map((g) => <path key={g.from} className="rope" d={`M${PAD + g.from + TAG.w / 2} ${real}H${PAD + g.to + TAG.w / 2}`} strokeDasharray={g.days === null ? "2 12" : undefined} />)}
                {line.spots.map((s) => <path key={`w${s.event.id}`} className="wire" d={`M${PAD + s.x + TAG.w / 2} ${top(s) + TAG.h}V${real}`} />)}
                {line.spots.map((s) => <circle key={s.event.id} className="knot" cx={PAD + s.x + TAG.w / 2} cy={real} r="7" />)}
                {line.chapters.length > 0 && <path className="rope" d={`M${PAD + line.chapters[0]!.x} ${reading}H${PAD + line.chapters.at(-1)!.x}`} />}
                {line.chapters.flatMap((c) => c.events.map((id) => {
                  const s = line.spots.find((x) => x.event.id === id)!, x1 = PAD + s.x + TAG.w / 2, x2 = PAD + c.x;
                  return <path key={`${c.number}${id}`} className="told" d={`M${x1} ${real}C${x1} ${real + 70} ${x2} ${reading - 80} ${x2} ${reading}`} />;
                }))}
              </svg>
              {line.lanes.length > 1 && line.lanes.map((l, i) => <h4 key={l.id ?? "hero"} className="lane sub" style={{ top: tops[i]! - HEAD - 22 }}>{lineName(l.id)}</h4>)}
              {line.gaps.map((g) => g.days !== null && <span key={g.from} className="span" style={{ left: PAD + (g.from + g.to + TAG.w) / 2, top: real + 10 }}>{saySpan(g.days)}</span>)}
              <ol>{line.spots.map((s) => (
                <li key={s.event.id} style={{ left: PAD + s.x, top: top(s) - HEAD + 8, width: TAG.w, height: TAG.h + HEAD - 8 }} data-later={author && chapter !== null && isLater(s.event, chapter)}>
                  <span className="when">{s.event.dateText?.text}</span>
                  <EventTag event={s.event} note={line.flashbacks.has(s.event.id) ? "Told later" : null} />
                </li>
              ))}</ol>
              <ol aria-label="Reading order">{line.chapters.map((c) => <li key={c.number} className="stop" style={{ left: PAD + c.x, top: reading - 22 }}><Link to={`/chapters${who}#chapter-${c.number}`} aria-label={`Chapter ${c.number}${c.events.length ? `: ${c.events.map(title).join(", ")}` : ""}`}>{c.number}</Link></li>)}</ol>
            </div>
          </div>
          <h3 className="sign">Reading order</h3>
          <p className="mt-2 max-w-prose text-steel">Each number is a chapter. A thread goes from an event to the chapter that tells it.{line.gaps.some((g) => g.days === null) ? " On the dotted line, the time between two events is not known." : ""}{author && untold > 0 ? ` ${untold === 1 ? "1 event has" : `${untold} events have`} no thread, because no chapter tells ${untold === 1 ? "it" : "them"} yet.` : ""}</p>
        </>
      )}
      {author && line.waiting.length > 0 && (
        <section className="mt-12" aria-labelledby="waiting"><h3 id="waiting" className="sign mb-5">Not placed yet</h3>
          <ul className="shelf-row">{line.waiting.map((e) => <li key={e.id}><EventTag event={e} note={e.dateText?.text} /></li>)}</ul></section>
      )}
      {!author && line.waiting.length > 0 && <ul className="shelf-row mt-10">{line.waiting.map((e) => <li key={e.id}><EventTag event={e} /></li>)}</ul>}
    </>
  );
}
