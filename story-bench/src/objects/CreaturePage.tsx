import { Suspense, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { EFFECT, hasFigure, isColossal, weakSpot, type Creature, type Lit, type Kind3D } from "../data/objects.ts";
import { lessonStep, lessonsFor } from "../data/lessons.ts";
import { nameOf } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import { CardForm, Editable, Marks, OneFact, WhoLooks } from "../people/Edit.tsx";
import { Row } from "../time/bits.tsx";
import { AnimalTable, headline } from "./Creatures.tsx";
import { FigureDrawing } from "./Drawings.tsx";
import { load3D } from "./load3D.tsx";

const CreatureStage = load3D(() => import("../three/CreatureStage.tsx").then((m) => m.CreatureStage));
/** What the figure shows, and what in it is only mine. `start` is the left end of the slider. */
const LOOKS: Record<string, { say: string; drawing: string; start?: string }> = {
  classic: { say: "A jointed wooden figure that leans forward with its head to one side. Dark lumps show where the body was repaired badly.", drawing: "The story does not describe how it stands or where it was hurt. The posture, the walk and the places are only a drawing." },
  rock: { say: "A dark jointed wooden figure with stiff, straight legs. Pale plates of bone cover its head, shoulders, chest, arms and legs.", drawing: "The story does not say which wounds healed. The walk and the places of the bone are only a drawing." },
  chemical: { say: "A jointed wooden figure, soaked. Dark runs stain the wood, drops hang from its head, arms and hands, and there is a puddle under it.", drawing: "The story does not describe its colour, its posture or its walk. They are only a drawing." },
  fast: { say: "A thin, stretched wooden figure, bent forward in the middle of a run. Tight cords go from joint to joint.", drawing: "The story does not describe how it runs. The posture and the movement are only a drawing." },
  "colossal-crowd": { start: "A crowd", say: "Many wooden people, pressed into one heap that is several times higher than a person. Dark healed mass fills the space between them, and arms stick out.", drawing: "The story does not say how many people it is made of, how large it is, what shape it has or how it moves. All of that is only a drawing." },
  "colossal-whale": { start: "A whale", say: "A wooden whale made of jointed pieces. Its back is bent, and dark lumps cover old wounds.", drawing: "The story says a whale or another huge animal. The kind, the wounds and the movement are only a drawing. The length, about 14 m, is that of a real large whale." },
};

const WHERE: Record<Lit, string> = { head: "The head.", joints: "The joints.", soaked: "Everything that is soaked.", body: "The whole body." };

export function CreaturePage() {
  const { id = "" } = useParams();
  const { seen, viewer, frame } = useSeen(true);
  const [params] = useSearchParams();
  const creature = seen?.creatures.find((c) => c.id === id && !c.sample);
  if (seen && !creature && viewer.mode === "reader") return <Navigate to={`/creatures${whoIn(params)}`} replace />;
  return (
    <PageFrame {...frame} title={creature ? nameOf(creature) : "Creatures"}>
      <WhoLooks value={viewer}>
        {seen && creature && <Page key={creature.id} creature={creature} codex={seen} author={viewer.mode === "author"} />}
        {seen && !creature && <main className="p-8"><h2 className="font-title text-4xl font-extrabold">No creature has this address</h2><Link to="/creatures" className="mt-4 inline-block py-3 underline">See all creatures</Link></main>}
      </WhoLooks>
    </PageFrame>
  );
}

function Page({ creature: c, codex, author }: { creature: Creature; codex: Codex; author: boolean }) {
  const [params] = useSearchParams(), who = whoIn(params);
  const all = codex.creatures.filter((x) => !x.sample), at = all.findIndex((x) => x.id === c.id), others = [all[at - 1], all[at + 1]];
  const fact = (path: "how" | "strength" | "weakPoint" | "warningSign" | "changesDailyLife" | "badWeapon" | "goodWeapon", label: string) => (author || c[path]) && <Row label={label}><OneFact id={c.id} path={[path]} fact={c[path]} name={label} /></Row>;
  const arc = codex.arcs.find((a) => a.id === c.firstArcId), weapons = codex.weapons.filter((w) => !w.sample).flatMap((w) => w.matchups.filter((m) => m.creatureId === c.id && m.effect !== "unknown").map((m) => ({ w, m })));
  // These rules were written for the classic type, the only one in the first arc.
  const rules = c.model === "classic" ? codex.rules.filter((r) => !r.sample && (r.area === "zombies" || r.area === "hordes") && r.id !== headline(codex)?.id) : [];
  return (
    <main className="dossier">
      <article className="sheet weapon" data-status={c.status} aria-labelledby="type">
        <div className="weapon-view">{hasFigure(c) ? <Figure creature={c} codex={codex} author={author} /> : author && <div className="hook large"><p>{c.model === "animal" ? "Animals have a table, not a figure." : "The figure appears when the story says what happened to it."}</p></div>}</div>
        <div className="weapon-facts">
          <h2 id="type" className="who">{nameOf(c)}</h2>
          <Editable button="Edit this card" name={nameOf(c)} form={(close) => <CardForm id={c.id} name={c.name} status={c.status} reveal={c.reveal} onClose={close} />}><Marks status={c.status} reveal={c.reveal} /></Editable>
          {headline(codex) && <p className="motto">The body becomes what it goes through.</p>}
          <dl>{fact("how", "What happened to it")}{fact("changesDailyLife", "How it changes daily life")}{fact("strength", "Strength")}{fact("weakPoint", "Weak point")}{fact("warningSign", "Warning sign")}{fact("goodWeapon", "What works against it")}{fact("badWeapon", "What fails against it")}
            {arc && <Row label="First seen in"><p><Link className="tie-link" to={`/arcs${who}#${arc.id}`}>{nameOf(arc)}</Link></p></Row>}
            {weapons.length > 0 && <Row label="Weapons"><ul>{weapons.map(({ w, m }) => <li key={w.id}><Link className="tie-link" to={`/weapons/${w.id}${who}`}>{nameOf(w)}</Link>: {EFFECT[m.effect]}{m.why && `. ${m.why.text}`}</li>)}</ul></Row>}
          </dl>
        </div>
        {lessonsFor(codex).flatMap(({ lesson }) => { const step = lessonStep(lesson, c.id); return step ? [<section key={lesson.id}><h3>{lesson.title}</h3><Link className="tie-link" to={`/creatures${who ? `${who}&` : "?"}lesson=${lesson.id}.${step}`}>See it step by step</Link></section>] : []; })}
        {rules.length > 0 && <section className="against"><h3>Rules it follows</h3><ul className="rules">{rules.map((r) => <li key={r.id}><p>{r.rule.text}</p><Marks status={r.status} reveal={r.reveal} /></li>)}</ul></section>}
      </article>
      {c.model === "animal" && <AnimalTable codex={codex} />}
      <nav className="mt-6 flex flex-wrap justify-between" aria-label="Other creatures">{others.map((o, i) => o ? <Link key={o.id} className="quiet" to={`/creatures/${o.id}${who}`}>{i ? "Next: " : "Before: "}{nameOf(o)}</Link> : <span key={i} />)}</nav>
    </main>
  );
}

function Figure({ creature: c, codex, author }: { creature: Creature; codex: Codex; author: boolean }) {
  const [amount, setAmount] = useState(1), [playing, setPlaying] = useState(false), [lit, setLit] = useState(false);
  const spot = weakSpot(codex, c), look = LOOKS[c.model]!, moves = isColossal(c.model as Kind3D) ? "moves" : c.model === "fast" ? "runs" : "walks";
  return (
    <>
      <Suspense fallback={<div className="stage" role="status">Opening the 3D view…</div>}>
        <CreatureStage type={c.model as Kind3D} say={look.say} amount={amount} playing={playing} lit={lit && spot ? spot.at : null} fallback={<FigureDrawing type={c.model as Kind3D} />} />
      </Suspense>
      <div className="view-tools">
        <label className="apart"><span>{look.start ?? "Normal"}</span><input type="range" min={0} max={100} value={Math.round(amount * 100)} aria-label={`From ${look.start?.toLowerCase() ?? "a normal person"} to ${nameOf(c)}`} aria-valuetext={`${Math.round(amount * 100)} percent changed`} onChange={(e) => setAmount(e.target.valueAsNumber / 100)} /><span>{nameOf(c)}</span></label>
        <div className="flex flex-wrap"><button type="button" className="choice" aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? "Stop" : `Show how it ${moves}`}</button>
          {spot && <button type="button" className="choice" aria-pressed={lit} onClick={() => setLit(!lit)}>Light the weak point</button>}</div>
      </div>
      <p className="chosen" role="status">{lit && spot ? <><strong>{WHERE[spot.at]}</strong> {spot.fact.text}</> : <>{look.say}{author && ` ${look.drawing}`}</>}</p>
    </>
  );
}
