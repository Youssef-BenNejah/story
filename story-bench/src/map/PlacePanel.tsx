// What the map says about one place: its picture, its people, and how exact its point is.
import { small } from "../data/picture.ts";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { figureOf } from "../board/graph.ts";
import { DOCK, measure, nextDoor, sayGps, sideOf, stepOf, type Accuracy, type Atlas, type Eye, type Point, type Stop } from "../data/atlas.ts";
import { aboutPlace, type Home, type Place } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import { PlacePictures } from "../knowledge/PlacePictures.tsx";
import type { Seen } from "../knowledge/Shelf.tsx";
import { eventLink, personLink } from "../people/Around.tsx";
import { ManyFacts, Marks } from "../people/Edit.tsx";
import { FIGURE } from "../ui/Print.tsx";

const KIND: Record<Place["kind"], string> = { home: "Home", city: "City", nature: "Nature", road: "Road", sea: "Sea", enemy: "Enemy place", unknown: "Place" };
const EXACT: Record<Accuracy, string> = { exact: "Exact: measured on the street.", room: "The right house. Where the room is inside it was chosen for the drawing.", real: "A real place in Genoa.", choice: "Chosen for the drawing: no file gives this position.", undecided: "Not decided yet" };
export function Face({ home: { person } }: { home: Home }) {
  const [gone, setGone] = useState(false), image = person.images.find((i) => i.kind === "portrait");
  return <span className="face-here">{image && !gone ? <img src={small(image.src, 120)} alt="" draggable={false} decoding="async" onError={() => setGone(true)} /> : <svg viewBox="20 20 160 160" aria-hidden="true"><path d={FIGURE[figureOf(person)]} /></svg>}</span>;
}
const Block = ({ title, show, empty = false, children }: { title: string; show: boolean; empty?: string | false; children: ReactNode }) => show ? <section className="mt-5"><h4 className="sub">{title}</h4>{empty ? <p className="soft">{empty}</p> : children}</section> : null;

/** The numbers of a point, with a button that copies the GPS. */
export function Exact({ at, what, accuracy }: { at: Point; what: string; accuracy: Accuracy }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null), step = stepOf(at), side = sideOf(at), gps = sayGps(at);
  return <div className="exact" data-sure={accuracy === "exact" || accuracy === "real"}>
    <p><strong>{what}</strong></p>
    <p><bdi>{gps}</bdi> <button type="button" className="exact-copy" onClick={() => navigator.clipboard.writeText(gps).then(() => setCopied("yes"), () => setCopied("no"))}>Copy</button> <span role="status">{copied === "yes" ? "Copied" : copied === "no" ? "The browser did not allow it" : ""}</span></p>
    {step !== null && <p>{side === "left" ? `Step ${step}, on the left` : side === "right" ? `Step ${step}, on the right` : `Step ${step}`}</p>}
    {step !== null && <p>{`${(at.h + DOCK).toFixed(1)} m above the sea`}</p>}
    <p className="soft">{EXACT[accuracy]}</p>
  </div>;
}

type Props = { stop: Stop | null; place: Place | null; atlas: Atlas; eyes: Eye[]; open: boolean; sight: { stop: Stop; free: boolean; by: string | null }[] | null; onSight: () => void; onOpen: () => void; onGo: (id: string) => void; onEye: (eye: Eye) => void; onClose: () => void } & Pick<Seen, "codex" | "author" | "chapter" | "who">;
export function PlacePanel({ stop, place: p, atlas, eyes, open, sight, onSight, onOpen, onGo, onEye, onClose, codex, author, chapter, who }: Props) {
  const about = useMemo(() => p && aboutPlace(codex, p, chapter), [codex, p, chapter]), name = p ? nameOf(p) : stop!.name, next = stop && nextDoor(atlas.stops, stop);
  const pages = p ? [...new Set(p.images.flatMap((i) => i.chapters))].sort((a, b) => a - b).map((c) => ({ c, pages: [...new Set(p.images.filter((i) => i.chapters.includes(c) && i.onPages).flatMap((i) => i.onPages!.split(", ")))].sort((a, b) => parseInt(a) - parseInt(b)).join(", ") })).filter((x) => x.pages) : [];
  return (
    <aside className="sheet place-panel" aria-label={name}>
      {p && <PlacePictures place={p} author={author} />}
      <div className="place-head flex items-start justify-between gap-3"><div><p className="soft">{p ? `${KIND[p.kind]}${p.name && p.name !== p.label ? `, ${p.label}` : ""}` : "Real landmark"}</p><h3 className="place-name">{name}</h3></div><button type="button" className="act" onClick={onClose}>Close</button></div>
      {p && <Marks status={p.status} reveal={p.reveal} />}
      {stop ? <section className="mt-3" aria-label="Position"><Exact at={stop.at} what={stop.what} accuracy={stop.accuracy} />{stop.more.map((m) => <Exact key={m.what} {...m} />)}</section> : <p className="mt-3 soft">Position not decided yet</p>}
      {stop && <div className="panel-acts">
        {stop.house && stop.house !== "lift-upper" && stop.house !== "church" && <button type="button" className="act" aria-pressed={open} onClick={onOpen}>{open ? "Close the walls" : "Look inside"}</button>}
        {stepOf(stop.at) !== null && <button type="button" className="act" aria-pressed={sight !== null} onClick={onSight}>What can be seen from here?</button>}
      </div>}
      {sight && <section className="mt-3" aria-label="What can be seen from here"><ul className="sights">{sight.filter((s) => s.stop.id !== stop?.id).sort((a, b) => Number(b.free) - Number(a.free)).map((s) => <li key={s.stop.id} data-free={s.free}><button type="button" className="to-place" onClick={() => onGo(s.stop.id)}>{s.stop.name}</button> <span>{s.free ? "can be seen" : `is behind: ${s.by}`}</span></li>)}</ul></section>}
      {p?.kind === "home" && (p.daysLasted !== null || author) && <p className="mt-3">{p.daysLasted === null ? <span className="soft">How many days it lasts is not decided yet</span> : <>This home has lasted <strong>{p.daysLasted} {p.daysLasted === 1 ? "day" : "days"}</strong>.</>}</p>}
      {p && about && <>
        <Block title={about.homes.some((h) => h.lives?.id === p.id) ? "Who lives here" : "Who works here"} show={about.homes.length > 0}><ul className="homes-here">{about.homes.map((h) => <li key={h.person.id}><Face home={h} /><Link className="tie-link" to={personLink(h.person.id, who)}>{nameOf(h.person)}</Link></li>)}</ul></Block>
        <Block title="Pictures from here" show={eyes.length > 0}><ul className="eyes-here">{eyes.map((e) => <li key={e.id}><button type="button" onClick={() => onEye(e)}><img src={small(e.src, 300)} alt="" loading="lazy" decoding="async" /><span>{e.picture.alt}</span></button></li>)}</ul></Block>
        <Block title="In the chapters" show={pages.length > 0}><ul>{pages.map((x) => <li key={x.c}><Link className="tie-link" to={`/drafts/${x.c}${who}`}>{`Chapter ${x.c}`}</Link> <span>{/^\d+$/.test(x.pages) ? `Page ${x.pages}` : `Pages ${x.pages}`}</span></li>)}</ul></Block>
        <Block title="About it" show={author || p.facts.length > 0}><ManyFacts id={p.id} path={["facts"]} facts={p.facts} name={`About ${nameOf(p)}`} /></Block>
        <Block title="What happens here" show={author || about.events.length > 0} empty={about.events.length === 0 && "No event is set here yet."}><ul>{about.events.map((e) => <li key={e.id}><Link className="tie-link" to={eventLink(e.id, who)}>{nameOf(e)}</Link></li>)}</ul></Block>
        <Block title="Who was here" show={author || about.groups.length + about.people.length > 0} empty={about.groups.length + about.people.length === 0 && "Nobody is named here yet."}><ul>{about.groups.map((g) => <li key={g.id}><Link className="tie-link" to={`/groups/${g.id}${who}`}>{nameOf(g)}</Link></li>)}{about.people.map((c) => <li key={c.id}><Link className="tie-link" to={personLink(c.id, who)}>{nameOf(c)}</Link></li>)}</ul></Block>
        <Block title="Dangers" show={author || about.dangers.length > 0} empty={about.dangers.length === 0 && "No danger is written for this place yet."}><ul>{about.dangers.map((d) => <li key={d}>{d}</li>)}</ul></Block>
      </>}
      {stop && next && (next.down || next.up) && <Block title="Next on the steps" show><ul>{([["up", next.up], ["down", next.down]] as const).map(([way, s]) => s && <li key={way}><button type="button" className="to-place" onClick={() => onGo(s.id)}>{s.name}</button> <span>{measure(stop.at, s.at).steps === 1 ? `1 step ${way}` : `${measure(stop.at, s.at).steps} steps ${way}`}</span></li>)}</ul></Block>}
    </aside>
  );
}
