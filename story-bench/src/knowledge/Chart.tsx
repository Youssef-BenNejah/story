import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { figureOf } from "../board/graph.ts";
import { aboutPlace, CHART, homesOf, own, placeLabels, staysAt, type Home, type Place } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import { eventLink, personLink } from "../people/Around.tsx";
import { ManyFacts, Marks } from "../people/Edit.tsx";
import { useChoice } from "../time/bits.tsx";
import { FIGURE } from "../ui/Print.tsx";
import { STAMP } from "../ui/Stamp.tsx";
import { PlacePictures } from "./PlacePictures.tsx";
import { Scenery } from "./Scenery.tsx";
import { Empty, Page, Shelf, type Seen } from "./Shelf.tsx";

const KIND: Record<Place["kind"], string> = { home: "Home", city: "City", nature: "Nature", road: "Road", sea: "Sea", enemy: "Enemy place", unknown: "Place" };
const SYMBOL: Record<Place["kind"], string> = {
  home: "M-11 11V-1L0-12 11-1V11ZM-3 11V4H3V11", city: "M-13 12V-3H-5V-12H4V2H13V12Z", nature: "M0-12 13 11H-13ZM0 3.5v.1", road: "M-8 12-3-12M8 12 3-12M0 9V5M0 0V-4",
  sea: "M0-6V12M-10 3C-9 10-4 12 0 12S9 10 10 3M-6-2H6M0-12a3 3 0 1 0 .1 0", enemy: "M-11-11 11 11M11-11-11 11", unknown: "M0-9A9 9 0 1 0 .1-9",
};
const STAIN = "M-52-8C-58-40-22-58 6-50S60-34 58-4 42 46 10 50-46 26-52-8Z";

export const Chart = () => <Shelf title="Map">{(seen) => own(seen.codex.places).length === 0 ? <Page title="Map"><Empty author={seen.author}>No places yet. The map is drawn when the story has its first place.</Empty></Page> : <Sea {...seen} />}</Shelf>;

const SIZES = [1, 1.5, 2.2];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Sea({ codex, author, chapter, who }: Seen) {
  const places = own(codex.places), placed = places.filter((p) => p.x !== null && p.y !== null), loose = places.filter((p) => p.x === null || p.y === null);
  const allowed = useMemo(() => ({ place: own(codex.places).map((p) => p.id) }), [codex]);
  const [{ place = "" }, choose] = useChoice(allowed), chosen = places.find((p) => p.id === place);
  const stays = useMemo(() => staysAt(codex, chapter), [codex, chapter]), homes = useMemo(() => homesOf(codex).filter((h) => author || h.lives || h.works), [codex, author]);
  const spot = (id: string) => { const p = placed.find((x) => x.id === id); return p ? { x: p.x! * 10, y: p.y! * 6.4 } : null; };
  const labels = useMemo(() => {
    const shown = own(codex.places).filter((p) => p.x !== null && p.y !== null);
    return placeLabels(shown.map((p) => ({ id: p.id, x: p.x! * 10, y: p.y! * 6.4 })), [...shown.map((p) => ({ id: p.id, at: p.id, text: nameOf(p) })), ...stays.map((s) => ({ id: s.key, at: s.placeId, text: sayStay(codex, s) }))]);
  }, [codex, stays]);
  const city = places.find((p) => p.kind === "city"), away = stays.filter((s) => !spot(s.placeId));
  const at = (l: { x: number; y: number }) => ({ transform: `translate(${l.x / 10}cqw, ${l.y / 10}cqw)` });

  // The paper can be larger than its window. `middle` is the point of the drawing that stays in the middle.
  const view = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), middle = useRef({ x: 0.5, y: 0.5 }), [size, setSize] = useState(0);
  const look = (smooth = false) => { const v = view.current; v?.scrollTo({ left: middle.current.x * v.scrollWidth - v.clientWidth / 2, top: middle.current.y * v.scrollHeight - v.clientHeight / 2, behavior: smooth && !calm() ? "smooth" : "auto" }); };
  const resize = (to: number, on?: { x: number; y: number }) => {
    const v = view.current;
    if (v) middle.current = on ?? { x: (v.scrollLeft + v.clientWidth / 2) / v.scrollWidth, y: (v.scrollTop + v.clientHeight / 2) / v.scrollHeight };
    if (to === size) look(true); else setSize(to);
  };
  useLayoutEffect(() => look(), [size]); // eslint-disable-line
  const street = placed.filter((p) => p.kind === "home");
  const toHomes = () => resize(1, { x: street.reduce((n, p) => n + p.x!, 0) / street.length / 100, y: street.reduce((n, p) => n + p.y!, 0) / street.length / 100 });

  const open = (id: string, from: "pin" | "list") => {
    choose("place", id === place && from === "pin" ? "" : id);
    const p = placed.find((x) => x.id === id);
    if (p) { middle.current = { x: p.x! / 100, y: p.y! / 100 }; look(true); }
    if (id !== place || from === "list") requestAnimationFrame(() => {
      const side = panel.current, paper = view.current; // on a narrow screen the picture is below the map
      const below = side && paper && side.getBoundingClientRect().top >= paper.getBoundingClientRect().bottom;
      if (below || from === "list") (below ? side : paper?.parentElement)?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    });
  };
  const close = () => { choose("place", ""); document.getElementById(`pin-${place}`)?.focus({ preventScroll: true }); };

  // Drag the paper with the mouse. A finger scrolls it by itself.
  const grab = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const drag = {
    onPointerDown: (e: React.PointerEvent) => { const v = view.current!; grab.current = e.pointerType === "mouse" && e.button === 0 ? { x: e.clientX, y: e.clientY, left: v.scrollLeft, top: v.scrollTop, moved: false } : null; },
    onPointerMove: (e: React.PointerEvent) => { const g = grab.current; if (!g || !e.buttons) return; if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 5) g.moved = true; if (g.moved) view.current!.scrollTo(g.left + g.x - e.clientX, g.top + g.y - e.clientY); },
    onClickCapture: (e: React.MouseEvent) => { if (grab.current?.moved) { e.preventDefault(); e.stopPropagation(); } grab.current = null; },
  };
  return (
    <main className="know know-wide">
      <h2 className="sr-only">Map</h2>
      <div className="chart-and-panel">
        <div className="map-spot">
          <div className="chart-tools" role="group" aria-label="Size of the map">
            <button type="button" className="act" aria-pressed={size === 0} onClick={() => resize(0)}>Whole map</button>
            {street.length > 0 && <button type="button" className="act" onClick={toHomes}>Go to the homes</button>}
            <button type="button" className="act" aria-label="Smaller" disabled={size === 0} onClick={() => resize(size - 1)}>−</button>
            <button type="button" className="act" aria-label="Larger" disabled={size === SIZES.length - 1} onClick={() => resize(size + 1)}>+</button>
            <p>Click a place to see its picture.{size > 0 && " Drag the map to move it."}</p>
          </div>
          <div ref={view} className="chart-scroll" tabIndex={0} role="region" aria-label="Map of the places" data-large={size > 0} {...drag}>
            <div className="chart" style={{ "--size": SIZES[size] } as React.CSSProperties}>
              <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} aria-hidden="true">
                <Scenery />
                {stays.filter((s) => s.kind === "horde").map((s) => { const p = spot(s.placeId); return p && <g key={s.key} className="stain" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}><path d={STAIN} transform="scale(1.7)" /><path d={STAIN} transform="rotate(70) scale(1.3)" /></g>; })}
                {labels.filter((l) => Math.hypot(l.x + l.w / 2 - l.from.x, l.y + 13 - l.from.y) > l.w / 2 + 50).map((l) => <path key={l.id} className="lead-line" d={`M${l.from.x} ${l.from.y}L${Math.max(l.x, Math.min(l.x + l.w, l.from.x))} ${l.y > l.from.y ? l.y : l.y + 26}`} />)}
              </svg>
              {labels.map((l) => {
                const p = placed.find((x) => x.id === l.id), stay = stays.find((s) => s.key === l.id);
                if (p) return (
                  <button key={l.id} id={`pin-${p.id}`} type="button" className="map-pin" data-status={p.status} data-kind={p.kind} style={at(l.from)} aria-pressed={p.id === place} onClick={() => open(p.id, "pin")}>
                    <Thumb place={p} />
                    {homes.some((h) => h.lives?.id === p.id || h.works?.id === p.id) && <span className="faces-here">{homes.filter((h) => h.lives?.id === p.id || h.works?.id === p.id).map((h) => <Face key={h.person.id} home={h} />)}</span>}
                    <span className="chart-name" style={{ left: `${(l.x - l.from.x) / 10 + 3.1}cqw`, top: `${(l.y - l.from.y) / 10 + 3.1}cqw`, width: `${l.w / 10}cqw` }}>{nameOf(p)}</span>
                  </button>
                );
                if (!stay) return null;
                return stay.kind === "group" ? <Link key={l.id} to={`/groups/${stay.groupId}${who}`} className="chart-name flag" style={at(l)}>{sayStay(codex, stay)}</Link> : <span key={l.id} className="chart-name horde" style={at(l)}>{sayStay(codex, stay)}</span>;
              })}
            </div>
          </div>
          <p className="mt-3 text-steel">{city?.name ? `Hills at the top, sea at the bottom, as in your story. The rest is only a drawing, not the real map of ${city.name}.` : <><span className="stamp" data-status="open">{STAMP.open}</span> The city is not chosen, so the coast is only a drawing.</>}</p>
          {author && own(codex.movements).length > 0 && <p className="mt-1 text-steel">{`${chapter ? `Groups and hordes as they stand in chapter ${chapter}.` : "Groups and hordes where they stand last."} Move the slider to follow them.`}</p>}
          {away.length > 0 && <p className="mt-1 text-steel">Not on the map: {away.map((s) => sayStay(codex, s)).join(", ")}</p>}
        </div>
        <div ref={panel} className="panel-spot">
          {chosen ? <About key={chosen.id} place={chosen} codex={codex} author={author} chapter={chapter} who={who} onClose={close} />
            : <aside className="sheet place-panel" aria-label="Places"><p>Choose a place to see its picture, who lives there, what happened there, and its dangers.</p></aside>}
        </div>
      </div>
      {homes.length > 0 && <section className="mt-10" aria-labelledby="homes"><h3 id="homes" className="sign">Who lives where</h3>
        <ul className="homes">{homes.map((h) => <li key={h.person.id} data-open={!h.lives}>
          <Face home={h} />
          <div className="min-w-0"><Link className="tie-link name" to={personLink(h.person.id, who)}>{nameOf(h.person)}</Link>
            {h.lives ? <p>Lives in <button type="button" className="to-place" onClick={() => open(h.lives!.id, "list")}>{nameOf(h.lives)}</button></p> : author && <p className="soft">House not decided yet</p>}
            {h.works && <p>Works at <button type="button" className="to-place" onClick={() => open(h.works!.id, "list")}>{nameOf(h.works)}</button></p>}</div>
        </li>)}</ul>
      </section>}
      {loose.length > 0 && <section className="mt-8" aria-labelledby="loose"><h3 id="loose" className="sign">{author ? "Position not decided yet" : "Other places"}</h3>
        <ul className="mt-4 flex flex-wrap gap-3">{loose.map((p) => <li key={p.id}><button type="button" className="unplaced" data-status={p.status} aria-pressed={p.id === place} onClick={() => open(p.id, "list")}>{nameOf(p)}</button></li>)}</ul>
      </section>}
    </main>
  );
}
/** The round picture on the map. Without a picture: a sign for the kind of place. */
function Thumb({ place: p }: { place: Place }) {
  const [gone, setGone] = useState(false), image = p.images[0];
  return <span className="thumb">{image && !gone ? <img src={`/api/images/${image.src}`} alt="" draggable={false} onError={() => setGone(true)} /> : p.residents.length > 0 ? <House tone={p.id.length % 3} /> : <svg viewBox="-24 -24 48 48" aria-hidden="true"><path d={SYMBOL[p.kind]} /></svg>}</span>;
}
/** A home without a picture yet: a tall house with one lit window. */
const House = ({ tone }: { tone: number }) => <svg viewBox="0 0 60 60" className="home-house" data-tone={tone} aria-hidden="true"><path className="wall" d="M13 60V19H47V60" /><path className="roof" d="M9 20 17 8H43L51 20Z" /><path className="shutters" d="M18 25h7v8h-7zM35 25h7v8h-7zM18 38h7v8h-7z" /><path className="lit" d="M35 38h7v8h-7z" /><path className="door" d="M25 60V50h10V60" /></svg>;
function Face({ home: { person } }: { home: Home }) {
  const [gone, setGone] = useState(false), image = person.images.find((i) => i.kind === "portrait");
  return <span className="face-here">{image && !gone ? <img src={`/api/images/${image.src}`} alt="" draggable={false} onError={() => setGone(true)} /> : <svg viewBox="20 20 160 160" aria-hidden="true"><path d={FIGURE[figureOf(person)]} /></svg>}</span>;
}
const sayStay = (codex: Seen["codex"], s: { kind: string; groupId: string | null }) => { const g = codex.groups.find((x) => x.id === s.groupId), name = g && nameOf(g); return s.kind === "group" ? name ?? "" : name ? `Horde behind ${name}` : "Horde"; };

function About({ place: p, codex, author, chapter, who, onClose }: { place: Place; codex: Seen["codex"]; author: boolean; chapter: number | null; who: string; onClose: () => void }) {
  const { events, groups, people, dangers, homes } = useMemo(() => aboutPlace(codex, p, chapter), [codex, p, chapter]);
  return (
    <aside className="sheet place-panel" aria-label={nameOf(p)}>
      <PlacePictures place={p} author={author} />
      <div className="flex items-start justify-between gap-3"><div><p className="soft">{KIND[p.kind]}{p.name && p.name !== p.label ? `, ${p.label}` : ""}</p><h3 className="place-name">{nameOf(p)}</h3></div><button type="button" className="act" onClick={onClose}>Close</button></div>
      <Marks status={p.status} reveal={p.reveal} />
      {p.kind === "home" && (p.daysLasted !== null || author) && <p className="mt-3">{p.daysLasted === null ? <span className="soft">How many days it lasts is not decided yet</span> : <>This home has lasted <strong>{p.daysLasted} {p.daysLasted === 1 ? "day" : "days"}</strong>.</>}</p>}
      <Block title={homes.some((h) => h.lives?.id === p.id) ? "Who lives here" : "Who works here"} show={homes.length > 0}><ul className="homes-here">{homes.map((h) => <li key={h.person.id}><Face home={h} /><Link className="tie-link" to={personLink(h.person.id, who)}>{nameOf(h.person)}</Link></li>)}</ul></Block>
      <Block title="About it" show={author || p.facts.length > 0}><ManyFacts id={p.id} path={["facts"]} facts={p.facts} name={`About ${nameOf(p)}`} /></Block>
      <Block title="What happens here" show={author || events.length > 0} empty={events.length === 0 && "No event is set here yet."}><ul>{events.map((e) => <li key={e.id}><Link className="tie-link" to={eventLink(e.id, who)}>{nameOf(e)}</Link></li>)}</ul></Block>
      <Block title="Who was here" show={author || groups.length + people.length > 0} empty={groups.length + people.length === 0 && "Nobody is named here yet."}><ul>{groups.map((g) => <li key={g.id}><Link className="tie-link" to={`/groups/${g.id}${who}`}>{nameOf(g)}</Link></li>)}{people.map((c) => <li key={c.id}><Link className="tie-link" to={personLink(c.id, who)}>{nameOf(c)}</Link></li>)}</ul></Block>
      <Block title="Dangers" show={author || dangers.length > 0} empty={dangers.length === 0 && "No danger is written for this place yet."}><ul>{dangers.map((d) => <li key={d}>{d}</li>)}</ul></Block>
    </aside>
  );
}
const Block = ({ title, show, empty = false, children }: { title: string; show: boolean; empty?: string | false; children: React.ReactNode }) => show ? <section className="mt-5"><h4 className="sub">{title}</h4>{empty ? <p className="soft">{empty}</p> : children}</section> : null;
