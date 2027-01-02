// The draft, page by page. The frames only keep lines together that belong together.
import { small } from "../data/picture.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import { cluesOf, framesOf, openingOf, pictureFor, planOf, type DraftPage, type Frame, type Papers, type PlanClue } from "../data/drafts.ts";
import type { Codex } from "../data/schema.ts";
import { Face, PHASE, Strip, Words } from "./bits.tsx";

const MACHINE = /^(RADIO|SPEAKERS?|PHONE|TV|TELEVISION|RECORDING|VOICE|(?:A )?MACHINE)$/;
export function Script({ papers, codex, clues: showClues }: { papers: Papers; codex: Codex; clues: boolean }) {
  const plan = useMemo(() => planOf(papers.blueprint), [papers]), clues = useMemo(() => showClues ? cluesOf(papers.blueprint) : [], [papers, showClues]);
  const { hash, key } = useLocation(), [here, setHere] = useState(1), chosen = useRef(0);
  const marks = useMemo(() => { const m = new Map<number, string[]>(); for (const c of clues) for (const n of c.pages) m.set(n, [...(m.get(n) ?? []), c.id]); return m; }, [clues]);
  // "#p-19" is not the id of the sheet itself: this page puts the top of a sheet under the strip.
  useEffect(() => {
    const n = /^#p-(\d+)$/.exec(hash)?.[1], sheet = n ? document.getElementById(`page-${n}`) : null;
    if (sheet) { sheet.scrollIntoView({ block: "start" }); sheet.focus({ preventScroll: true }); chosen.current = Number(n); setHere(chosen.current); }
  }, [hash, key]);
  // The strip shows which page I am reading.
  useEffect(() => {
    const seen = new Set<number>();
    const eye = new IntersectionObserver((list) => {
      for (const e of list) { const n = Number(e.target.id.slice(5)); if (e.isIntersecting) seen.add(n); else seen.delete(n); }
      // Two pages stand side by side: the one I chose wins while it is in view.
      if (seen.size) setHere(seen.has(chosen.current) ? chosen.current : Math.min(...seen));
    }, { rootMargin: "-30% 0px -55% 0px" });
    document.querySelectorAll(".dr-page").forEach((p) => eye.observe(p));
    return () => eye.disconnect();
  }, [papers]);
  const draft = papers.draft!;
  return (
    <>
      <Strip papers={papers} plan={plan} to={(n) => `${location.search}#p-${n}`} marks={marks} here={here} label="Pages of the draft" />
      {draft.parts.map((part) => {
        const scene = plan.find((p) => p.number === part.number), opening = openingOf(part), when = scene?.where || opening.when, picture = pictureFor(scene?.where ? `${scene.where} ${part.title}` : papers.scenes.get(part.number) ?? "", codex.places.filter((p) => !p.sample));
        return (
          <section key={part.number} aria-labelledby={`part-${part.number}`} className="dr-part" data-phase={scene?.phase ?? undefined}>
            <header className="dr-part-head" data-picture={picture !== null}>
              {picture && <img src={small(picture.src, 600)} alt={picture.alt} loading="lazy" />}
              <div><p>Part {part.number}{scene?.phase && `, ${PHASE[scene.phase].toLowerCase()}`}</p><h3 id={`part-${part.number}`} className="sign">{part.title}</h3>{when && <p>{when}</p>}</div>
            </header>
            <div className="dr-pages">{part.pages.map((p) => <Page key={p.number} page={p} clues={clues.filter((c) => c.pages.includes(p.number))} />)}</div>
          </section>
        );
      })}
    </>
  );
}

function Page({ page, clues }: { page: DraftPage; clues: PlanClue[] }) {
  const frames = useMemo(() => framesOf(page.beats), [page]);
  return (
    <article id={`page-${page.number}`} tabIndex={-1} aria-label={`Page ${page.number}`} className="dr-page sheet">
      <div className="dr-frames">{frames.map((f, i) => <FrameBox key={i} frame={f} />)}</div>
      {clues.length > 0 && <ul className="dr-page-clues">{clues.map((c) => <li key={c.id}><b>Clue {c.id}</b> {c.sees}. <span className="secret">Really: {c.means}</span></li>)}</ul>}
      <p className="dr-folio" aria-hidden="true">{page.number}</p>
    </article>
  );
}

function FrameBox({ frame: f }: { frame: Frame }) {
  if (f.note) return <div className="dr-notebook">{f.note.map((l, i) => <p key={i}><Words text={l.replace(/^\*(.*)\*$/, "$1")} /></p>)}</div>;
  if (f.told) return <div className="dr-told" role="group" aria-label="Narrator">{f.told.map((t, i) => <p key={i}><Words text={t} /></p>)}</div>;
  if (f.mark) return <p className={f.mark.aside ? "dr-aside" : "dr-date"}>{f.mark.text}</p>;
  const first = f.said[0]?.who;
  return (
    <div className="dr-frame" data-wide={f.wide} data-black={f.action === "Black." || undefined}>
      {f.action && <p className="dr-action"><Words text={f.action} /></p>}
      {f.said.map((s, i) => (
        <div key={i} className="dr-say" data-side={s.who === first ? "left" : "right"} data-voice={MACHINE.test(s.who) ? "machine" : /\p{Lu}{2}/u.test(s.text) && !/\p{Ll}{2}/u.test(s.text) ? "shout" : undefined}>
          {!MACHINE.test(s.who) && <Face who={s.who} />}
          <p className="dr-bubble"><b>{s.who.charAt(0) + s.who.slice(1).toLowerCase()}{s.note && <small> {s.note}</small>}</b><span><Words text={s.text} /></span></p>
        </div>
      ))}
    </div>
  );
}
