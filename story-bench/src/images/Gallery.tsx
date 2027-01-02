import { small as copy } from "../data/picture.ts";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { figureOf, lifeOf } from "../board/graph.ts";
import { chaptersWithPictures, facesOf, scenesOf, type Scene } from "../data/gallery.ts";
import { nameOf, tiesOf, type Person } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import { canOpenPapers } from "../data/visibility.ts";
import { personLink } from "../people/Around.tsx";
import { Marks, WhoLooks } from "../people/Edit.tsx";
import { Large } from "../ui/Large.tsx";
import { Print } from "../ui/Print.tsx";
import "../people/people.css";
import "../knowledge/knowledge.css";
import "./images.css";

type Shot = { src: string; alt: string };
type Open = (title: string, shots: Shot[], at: number) => void;

/** Every picture of a chapter: its people first, then its places in the order of the pages. */
export function Gallery() {
  const { seen, viewer, frame } = useSeen(true), author = canOpenPapers(viewer);
  const [params, setParams] = useSearchParams(), who = whoIn(params);
  const [large, setLarge] = useState<{ title: string; shots: Shot[]; at: number } | null>(null);
  const chapters = useMemo(() => (seen ? chaptersWithPictures(seen) : []), [seen]);
  const wanted = Number(params.get("of")), chapter = chapters.includes(wanted) ? wanted : chapters[0] ?? null;
  const scenes = useMemo(() => (seen && chapter !== null ? scenesOf(seen, chapter) : []), [seen, chapter]);
  const spare = useMemo(() => (seen && author ? scenesOf(seen, null) : []), [seen, author]);
  const faces = useMemo(() => (seen ? facesOf(seen, scenes) : []), [seen, scenes]);
  const chosen = faces.find((p) => p.id === params.get("with")) ?? null;
  const put = (key: string, value: string | null) => setParams((old) => { const next = new URLSearchParams(old); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  const open: Open = (title, shots, at) => setLarge({ title, shots, at });
  const shown = chosen ? scenes.filter((s) => s.people.some((p) => p.person.id === chosen.id)) : scenes;
  const first = chosen && nameOf(chosen).split(" ")[0]!;
  return (
    <PageFrame {...frame} title="Images">
      <WhoLooks value={viewer}>
        {seen && (
          <main className="px-4 pt-8 pb-24 lg:px-8">
            {chapter === null ? <><h2 className="sign">Images</h2><p role="status" className="mt-4 text-xl">No pictures yet. They appear when a chapter has them.</p></> : <>
              <h2 className="sign">{`Chapter ${chapter} in pictures`}</h2>
              {chapters.length > 1 && <ul className="gal-chapters">{chapters.map((n) => <li key={n}><button type="button" className="act" aria-pressed={n === chapter} onClick={() => put("of", String(n))}>{`Chapter ${n}`}</button></li>)}</ul>}
              <ul className="gal-faces" aria-label="Show one character">
                <li><button type="button" className="gal-face" aria-pressed={!chosen} onClick={() => put("with", null)}><span className="gal-all" aria-hidden="true">{faces.length}</span>Everyone</button></li>
                {faces.map((p) => <li key={p.id}><button type="button" className="gal-face" aria-pressed={p === chosen} onClick={() => put("with", p === chosen ? null : p.id)}><Face person={p} />{nameOf(p).split(" ")[0]}</button></li>)}
              </ul>
              {chosen ? <One key={chosen.id} person={chosen} codex={seen} who={who} open={open} /> : (
                <section aria-labelledby="gal-people"><h3 id="gal-people" className="gal-title">Characters</h3>
                  <ul className="gal-cast">{faces.map((p) => <Brief key={p.id} person={p} here={faces} codex={seen} who={who} open={open} choose={() => { put("with", p.id); scrollTo({ top: 0 }); }} />)}</ul></section>)}
              <section aria-labelledby="gal-places"><h3 id="gal-places" className="gal-title">{chosen ? `Places with ${first}` : "Places"}</h3>
                <Places scenes={shown} author={author} who={who} chapter={chapter} chosen={chosen?.id ?? null} open={open} /></section>
              {spare.length > 0 && !chosen && <section aria-labelledby="gal-spare"><h3 id="gal-spare" className="gal-title">No chapter yet</h3>
                <p className="gal-intro">Models for materials, and places of later chapters.</p>
                <Places scenes={spare} author={author} who={who} chapter={null} chosen={null} open={open} small /></section>}
            </>}
          </main>
        )}
        {large && <Large title={large.title} shots={large.shots} shot={large.shots[large.at]!} turn={(by) => setLarge({ ...large, at: (large.at + by + large.shots.length) % large.shots.length })} onClose={() => setLarge(null)} />}
      </WhoLooks>
    </PageFrame>
  );
}

const Face = ({ person }: { person: Person }) => <span className="gal-print" aria-hidden="true"><Print life={lifeOf(person, null)} figure={figureOf(person)} image={person.images.find((i) => i.kind === "portrait") ?? null} sign={false} /></span>;

/** One sentence for each person of this chapter. All the others are one click away. */
function firstTies(codex: Codex, person: Person, here: Person[]) {
  const ties = tiesOf(codex, person.id);
  return here.flatMap((p) => ties.find((t) => t.other.id === p.id) ?? []).slice(0, 4);
}

function Brief({ person, here, codex, who, open, choose }: { person: Person; here: Person[]; codex: Codex; who: string; open: Open; choose: () => void }) {
  const name = nameOf(person), line = person.job ?? person.background, ties = firstTies(codex, person, here), image = person.images.find((i) => i.kind === "full-body") ?? person.images[0]!;
  return (
    <li className="sheet gal-person">
      <button type="button" className="gal-figure" aria-label={`See it large: ${image.alt}`} onClick={() => open(name, person.images, person.images.indexOf(image))}><img src={copy(image.src, 300)} alt="" loading="lazy" draggable={false} /></button>
      <div className="min-w-0">
        <h4 className="name gal-name"><Link to={personLink(person.id, who)}>{name}</Link></h4>
        {line && <p>{line.text}</p>}
        {ties.length > 0 && <ul className="gal-ties">{ties.map((t) => <li key={t.relation.id}><strong>{t.other.title.split(" ")[0]}</strong><span>{t.relation.text.text}</span></li>)}</ul>}
        <button type="button" className="act gal-more" aria-label={`All pictures and relations of ${name}`} onClick={choose}>{`All ${person.images.length} pictures and relations`}</button>
      </div>
    </li>
  );
}

const KINDS = [["Whole body", "full-body"], ["Expressions", "expression"]] as const;
function One({ person, codex, who, open }: { person: Person; codex: Codex; who: string; open: Open }) {
  const name = nameOf(person), line = person.job ?? person.background, ties = tiesOf(codex, person.id), main = person.images.find((i) => i.kind === "portrait") ?? person.images[0]!;
  return (
    <section className="sheet gal-one" aria-labelledby="gal-one">
      <div className="gal-head">
        <button type="button" className="gal-figure" aria-label={`See it large: ${main.alt}`} onClick={() => open(name, person.images, person.images.indexOf(main))}><img src={copy(main.src, 600)} alt="" draggable={false} /></button>
        <div className="min-w-0">
          <h3 id="gal-one" className="gal-title"><Link to={personLink(person.id, who)}>{name}</Link></h3>
          {line && <p className="text-xl">{line.text}</p>}
          {ties.length > 0 && <><h4 className="sub">Relations</h4><ul className="gal-relations">{ties.map((t) => <li key={t.relation.id}><strong>{t.other.title}</strong><p className="gal-kind">{t.words}</p><p>{t.relation.text.text}</p><Marks status={t.relation.text.status} reveal={t.relation.text.reveal} /></li>)}</ul></>}
        </div>
      </div>
      {KINDS.map(([title, kind]) => { const list = person.images.filter((i) => i.kind === kind); return list.length > 0 && (
        <div key={kind}><h4 className="sub">{title}</h4><ul className={`gal-looks ${kind}`}>{list.map((i) => (
          <li key={i.src}><button type="button" aria-label={`See it large: ${i.alt}`} onClick={() => open(name, person.images, person.images.indexOf(i))}><img src={copy(i.src, 300)} alt="" loading="lazy" draggable={false} /></button>{i.label && <p className="name">{i.label}</p>}{i.note && <p>{i.note.text}</p>}</li>))}</ul></div>); })}
    </section>
  );
}

function Places({ scenes, author, who, chapter, chosen, open, small = false }: { scenes: Scene[]; author: boolean; who: string; chapter: number | null; chosen: string | null; open: Open; small?: boolean }) {
  const shots = scenes.map((s) => s.image);
  return (
    <ul className={small ? "gal-places small" : "gal-places"}>{scenes.map((s, at) => (
      <li key={s.image.src} className="sheet gal-scene" id={s.image.src.replace(/[/.]/g, "-")}>
        <button type="button" className="gal-photo" aria-label={`See it large: ${s.image.alt}`} onClick={() => open(nameOf(s.place), shots, at)}><img src={copy(s.image.src, 600)} alt="" loading="lazy" draggable={false} /></button>
        <div className="gal-words">
          <h4 className="name gal-name"><Link to={`/map${who}${who ? "&" : "?"}place=${s.place.id}`}>{nameOf(s.place)}</Link></h4>
          {s.image.onPages && <p className="gal-pages">{/[-,]/.test(s.image.onPages) ? `Pages ${s.image.onPages}` : `Page ${s.image.onPages}`}</p>}
          {s.image.note && <p className="gal-note">{s.image.note.text}</p>}
          {s.people.length > 0 && <ul className="gal-who">{s.people.map(({ person, how }) => <li key={person.id} data-on={person.id === chosen || undefined}><Face person={person} /><p><Link to={personLink(person.id, who)}>{nameOf(person).split(" ")[0]}</Link><span>{how.text}</span></p></li>)}</ul>}
          {author && s.image.reveal !== "public" && s.image.reveal !== chapter && <Marks status="confirmed" reveal={s.image.reveal} />}
        </div>
      </li>))}</ul>
  );
}
