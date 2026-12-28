import { useMemo } from "react";
import { Link } from "react-router";
import { aboutPlace, CHART, own, placeLabels, staysAt, type Place } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import { eventLink, personLink } from "../people/Around.tsx";
import { ManyFacts, Marks } from "../people/Edit.tsx";
import { useChoice } from "../time/bits.tsx";
import { STAMP } from "../ui/Stamp.tsx";
import { Empty, Page, Shelf, type Seen } from "./Shelf.tsx";

const KIND: Record<Place["kind"], string> = { home: "Home", city: "City", nature: "Nature", road: "Road", sea: "Sea", enemy: "Enemy place", unknown: "Place" };
const SYMBOL: Record<Place["kind"], string> = {
  home: "M-11 11V-1L0-12 11-1V11ZM-3 11V4H3V11", city: "M-13 12V-3H-5V-12H4V2H13V12Z", nature: "M0-12 13 11H-13ZM0 3.5v.1", road: "M-8 12-3-12M8 12 3-12M0 9V5M0 0V-4",
  sea: "M0-6V12M-10 3C-9 10-4 12 0 12S9 10 10 3M-6-2H6M0-12a3 3 0 1 0 .1 0", enemy: "M-11-11 11 11M11-11-11 11", unknown: "M0-9A9 9 0 1 0 .1-9",
};
const COAST = "M850 0C790 60 735 95 715 165S700 290 640 345C600 385 612 420 575 455S520 520 500 560 470 610 455 640";
const STAIN = "M-52-8C-58-40-22-58 6-50S60-34 58-4 42 46 10 50-46 26-52-8Z";

export const Chart = () => <Shelf title="Map">{(seen) => own(seen.codex.places).length === 0 ? <Page title="Map"><Empty author={seen.author}>No places yet. The chart is drawn when the story has its first place.</Empty></Page> : <Sea {...seen} />}</Shelf>;

function Sea({ codex, author, chapter, who }: Seen) {
  const places = own(codex.places), placed = places.filter((p) => p.x !== null && p.y !== null), loose = places.filter((p) => p.x === null || p.y === null);
  const allowed = useMemo(() => ({ place: own(codex.places).map((p) => p.id) }), [codex]);
  const [{ place = "" }, choose] = useChoice(allowed), chosen = places.find((p) => p.id === place);
  const stays = useMemo(() => staysAt(codex, chapter), [codex, chapter]);
  const spot = (id: string) => { const p = placed.find((x) => x.id === id); return p ? { x: p.x! * 10, y: p.y! * 6.4 } : null; };
  const labels = useMemo(() => {
    const shown = own(codex.places).filter((p) => p.x !== null && p.y !== null);
    return placeLabels(shown.map((p) => ({ id: p.id, x: p.x! * 10, y: p.y! * 6.4 })), [...shown.map((p) => ({ id: p.id, at: p.id, text: nameOf(p) })), ...stays.map((s) => ({ id: s.key, at: s.placeId, text: sayStay(codex, s) }))]);
  }, [codex, stays]);
  const city = places.find((p) => p.kind === "city"), away = stays.filter((s) => !spot(s.placeId));
  const at = (l: { x: number; y: number }) => ({ transform: `translate(${l.x / 10}cqw, ${l.y / 10}cqw)` });
  return (
    <main className="know know-wide">
      <h2 className="sr-only">Map</h2>
      <div className="chart-and-panel">
        <div className="min-w-0">
          <div className="chart-scroll" tabIndex={0} role="region" aria-label="Chart of the places">
            <div className="chart">
              <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} aria-hidden="true">
                <rect width="1000" height="640" className="water" />
                {[150, 100, 55, 20].map((d) => <path key={d} d={COAST} className="depth" transform={`translate(${d} ${d * 0.45})`} strokeDasharray={d === 150 ? "2 9" : d === 100 ? "12 8" : undefined} />)}
                <path d={`${COAST}H0V0Z`} className="land" />
                <path d={COAST} className="coast" />
                <g className="net">{[200, 400, 600, 800].map((x) => <path key={x} d={`M${x} 0V640`} />)}{[160, 320, 480].map((y) => <path key={y} d={`M0 ${y}H1000`} />)}</g>
                <g transform="translate(905 105)" className="compass"><circle r="52" /><circle r="44" /><path d="M0-66 9-9 66 0 9 9 0 66-9 9-66 0-9-9Z" /><path className="north" d="M0-66 9-9 0 0-9-9Z" /><text y="-72" textAnchor="middle">N</text></g>
                {stays.filter((s) => s.kind === "horde").map((s) => { const p = spot(s.placeId); return p && <g key={s.key} className="stain" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}><path d={STAIN} transform="scale(1.5)" /><path d={STAIN} transform="rotate(70)" /></g>; })}
                {labels.filter((l) => Math.hypot(l.x + l.w / 2 - l.from.x, l.y + 17 - l.from.y) > l.w / 2 + 40).map((l) => <path key={l.id} className="lead-line" d={`M${l.from.x} ${l.from.y}L${Math.max(l.x, Math.min(l.x + l.w, l.from.x))} ${l.y > l.from.y ? l.y : l.y + 34}`} />)}
                {placed.map((p) => <g key={p.id} className="place-sign" data-on={p.id === place} transform={`translate(${p.x! * 10} ${p.y! * 6.4})`}><circle r="18" /><path d={SYMBOL[p.kind]} transform="scale(0.85)" /></g>)}
              </svg>
              {labels.map((l) => {
                const p = placed.find((x) => x.id === l.id), stay = stays.find((s) => s.key === l.id);
                if (p) return <button key={l.id} type="button" className="chart-name" data-status={p.status} style={at(l)} aria-pressed={p.id === place} onClick={() => choose("place", p.id === place ? "" : p.id)}>{nameOf(p)}</button>;
                if (!stay) return null;
                return stay.kind === "group" ? <Link key={l.id} to={`/groups/${stay.groupId}${who}`} className="chart-name flag" style={at(l)}>{sayStay(codex, stay)}</Link> : <span key={l.id} className="chart-name horde" style={at(l)}>{sayStay(codex, stay)}</span>;
              })}
              <p className="chart-note">{city?.name ? `The coast is only a drawing. It is not the real coast of ${city.name}.` : <><span className="stamp" data-status="open">{STAMP.open}</span> The city is not chosen, so the coast is only a drawing.</>}</p>
            </div>
          </div>
          {author && own(codex.movements).length > 0 && <p className="mt-3 text-steel">{`${chapter ? `Groups and hordes as they stand in chapter ${chapter}.` : "Groups and hordes where they stand last."} Move the slider to follow them.`}</p>}
          {away.length > 0 && <p className="mt-1 text-steel">Not on the chart: {away.map((s) => sayStay(codex, s)).join(", ")}</p>}
          {loose.length > 0 && <section className="mt-8" aria-labelledby="loose"><h3 id="loose" className="sign">{author ? "Position not decided yet" : "Other places"}</h3>
            <ul className="mt-4 flex flex-wrap gap-3">{loose.map((p) => <li key={p.id}><button type="button" className="unplaced" data-status={p.status} aria-pressed={p.id === place} onClick={() => choose("place", p.id === place ? "" : p.id)}>{nameOf(p)}</button></li>)}</ul>
          </section>}
        </div>
        {chosen ? <About key={chosen.id} place={chosen} codex={codex} author={author} chapter={chapter} who={who} onClose={() => choose("place", "")} />
          : <aside className="sheet place-panel" aria-label="Places"><p>Choose a place to see what happened there, who was there, and its dangers.</p></aside>}
      </div>
    </main>
  );
}
const sayStay = (codex: Seen["codex"], s: { kind: string; groupId: string | null }) => { const g = codex.groups.find((x) => x.id === s.groupId), name = g && nameOf(g); return s.kind === "group" ? name ?? "" : name ? `Horde behind ${name}` : "Horde"; };

function About({ place: p, codex, author, chapter, who, onClose }: { place: Place; codex: Seen["codex"]; author: boolean; chapter: number | null; who: string; onClose: () => void }) {
  const { events, groups, people, dangers } = useMemo(() => aboutPlace(codex, p, chapter), [codex, p, chapter]);
  return (
    <aside className="sheet place-panel" aria-label={nameOf(p)}>
      <div className="flex items-start justify-between gap-3"><div><p className="soft">{KIND[p.kind]}{p.name && p.name !== p.label ? `, ${p.label}` : ""}</p><h3 className="place-name">{nameOf(p)}</h3></div><button type="button" className="act" onClick={onClose}>Close</button></div>
      <Marks status={p.status} reveal={p.reveal} />
      {p.kind === "home" && (p.daysLasted !== null || author) && <p className="mt-3">{p.daysLasted === null ? <span className="soft">How many days it lasts is not decided yet</span> : <>This home has lasted <strong>{p.daysLasted} {p.daysLasted === 1 ? "day" : "days"}</strong>.</>}</p>}
      <Block title="About it" show={author || p.facts.length > 0}><ManyFacts id={p.id} path={["facts"]} facts={p.facts} name={`About ${nameOf(p)}`} /></Block>
      <Block title="What happens here" show={author || events.length > 0} empty={events.length === 0 && "No event is set here yet."}><ul>{events.map((e) => <li key={e.id}><Link className="tie-link" to={eventLink(e.id, who)}>{nameOf(e)}</Link></li>)}</ul></Block>
      <Block title="Who is here" show={author || groups.length + people.length > 0} empty={groups.length + people.length === 0 && "Nobody is named here yet."}><ul>{groups.map((g) => <li key={g.id}><Link className="tie-link" to={`/groups/${g.id}${who}`}>{nameOf(g)}</Link></li>)}{people.map((c) => <li key={c.id}><Link className="tie-link" to={personLink(c.id, who)}>{nameOf(c)}</Link></li>)}</ul></Block>
      <Block title="Dangers" show={author || dangers.length > 0} empty={dangers.length === 0 && "No danger is written for this place yet."}><ul>{dangers.map((d) => <li key={d}>{d}</li>)}</ul></Block>
    </aside>
  );
}
const Block = ({ title, show, empty = false, children }: { title: string; show: boolean; empty?: string | false; children: React.ReactNode }) => show ? <section className="mt-5"><h4 className="sub">{title}</h4>{empty ? <p className="soft">{empty}</p> : children}</section> : null;
