import { online } from "../online.ts";
import { Suspense, useState, type ReactNode } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { EFFECT, fiveRules, matchupsOf, type Weapon } from "../data/objects.ts";
import { nameOf } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import type { Fact } from "../data/selectors.ts";
import { deleteDemo } from "../data/useCodex.ts";
import { eventLink, personLink, wallLink } from "../people/Around.tsx";
import { CardForm, Editable, ManyFacts, Marks, OneFact, WhoLooks } from "../people/Edit.tsx";
import { Soft } from "../time/bits.tsx";
import { NotebookPage, Outline } from "./Drawings.tsx";
import { load3D } from "./load3D.tsx";
import { SKETCHES, type Sketch } from "./lamp.ts";

const WeaponStage = load3D(() => import("../three/WeaponStage.tsx").then((m) => m.default));

export function WeaponPage() {
  const { id = "" } = useParams();
  const { seen, viewer, frame } = useSeen(true);
  const [params] = useSearchParams();
  const weapon = seen?.weapons.find((w) => w.id === id);
  if (seen && !weapon && viewer.mode === "reader") return <Navigate to={`/weapons${whoIn(params)}`} replace />;
  return (
    <PageFrame {...frame} title={weapon ? nameOf(weapon) : "Weapons"}>
      <WhoLooks value={viewer}>
        {seen && weapon && <Page key={weapon.id} weapon={weapon} codex={seen} author={viewer.mode === "author"} />}
        {seen && !weapon && <main className="p-8"><h2 className="font-title text-4xl font-extrabold">No weapon has this address</h2><Link to="/weapons" className="mt-4 inline-block py-3 underline">See the tool wall</Link></main>}
      </WhoLooks>
    </PageFrame>
  );
}

function Page({ weapon: w, codex, author }: { weapon: Weapon; codex: Codex; author: boolean }) {
  const [params] = useSearchParams(), who = whoIn(params);
  const [part, setPart] = useState<string | null>(null);
  const sketch = w.model ? SKETCHES[w.model] : undefined;
  const person = (id: string | null) => { const p = codex.characters.find((c) => c.id === id); return p && <Link className="tie-link" to={personLink(p.id, who)}>{nameOf(p)}</Link>; };
  const event = (id: string | null) => { const e = codex.events.find((x) => x.id === id); return e && <Link className="tie-link" to={eventLink(e.id, who)}>{nameOf(e)}</Link>; };
  const group = codex.groups.find((g) => g.id === w.groupId), used = codex.events.filter((e) => !e.sample && e.weaponIds.includes(w.id));
  // A demo is shown, but not edited: it is no part of the story.
  const fact = (path: "problem" | "principle" | "weakness" | "dayItFails" | "usefulOutsideFights", label: string) => w.sample ? <p>{w[path]?.text}</p> : <OneFact id={w.id} path={[path]} fact={w[path]} name={label} />;
  const line = (label: string, value: ReactNode) => (author && !w.sample || value) && <div key={label}><dt>{label}</dt><dd>{value || <span className="soft">Not decided yet</span>}</dd></div>;
  const against = w.sample ? [] : matchupsOf(codex, w).filter((m) => author || m.why);
  const rules = fiveRules(w).filter((r) => author || r.fact);
  return (
    <main className="dossier">
      <article className="sheet weapon" data-status={w.status} aria-labelledby="tool">
        <div className="weapon-view">
          {sketch ? <View weapon={w} author={author} sketch={sketch} part={part} onPart={setPart} /> : author && <div className="hook large"><Outline sketch={null} /><p>{w.parts.length ? "Its parts are decided. Its 3D model is not made yet." : "This weapon has no design yet. It gets a shape when its parts are decided."}</p></div>}
        </div>
        <div className="weapon-facts">
          <h2 id="tool" className="who">{nameOf(w)}</h2>
          {w.sample && !online ? <p>Not part of the story. It only shows how a weapon page works. <button type="button" className="quiet -ms-3" onClick={() => void deleteDemo(w.id)}>Delete the demo</button></p>
            : <Editable button="Edit this card" name={nameOf(w)} form={(close) => <CardForm id={w.id} name={w.name} status={w.status} reveal={w.reveal} onClose={close} />}><Marks status={w.status} reveal={w.reveal} /></Editable>}
          <dl className="made">{line("Made by", person(w.inventorId))}{line("Used by", person(w.ownerId))}{line("Group", group && <Link className="tie-link" to={wallLink(group.id, who)}>{nameOf(group)}</Link>)}{w.inventedInEventId && line("Invented in", event(w.inventedInEventId))}{w.lostInEventId && line("Lost in", event(w.lostInEventId))}</dl>
          {rules.length > 0 && <ol className="five" aria-label={author ? "Five rules" : undefined}>
            {rules.map((r) => <li key={r.label} data-done={r.done}>
              {author && <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" />{r.done && <path d="m7 12 4 4 7-9" />}</svg>}
              <div className="min-w-0 flex-1"><h3>{r.label}</h3>{r.path ? fact(r.path, r.label) : r.done ? <p>{w.parts.map((p) => p.name).join(", ")}</p> : <Soft>Not decided yet</Soft>}</div>
            </li>)}
          </ol>}
          {(author || w.usefulOutsideFights) && <div className="outside"><h3>Useful outside fights</h3>{fact("usefulOutsideFights", "Useful outside fights")}</div>}
        </div>
        {w.parts.length > 0 && <Parts weapon={w} author={author} part={part} onPart={setPart} />}
        {against.length > 0 && <section className="against"><h3 id="against">Against</h3>
          <ul aria-labelledby="against">{against.map((m) => <li key={m.creature.id} data-effect={m.effect}><Link className="tie-link" to={`/creatures/${m.creature.id}${who}`}>{nameOf(m.creature)}</Link><strong>{EFFECT[m.effect]}{m.effect === "unknown" && <span className="sr-only"> Not decided yet</span>}</strong>{m.why && <p>{m.why.text}</p>}</li>)}</ul>
        </section>}
        {!w.sample && (author || w.history.length + used.length > 0) && <section className="story"><h3>History</h3>
          <ManyFacts id={w.id} path={["history"]} facts={w.history} name="History" />
          {used.length > 0 && <p className="mt-2">Used in: {used.map((e, i) => <span key={e.id}>{i > 0 && ", "}{event(e.id)}</span>)}</p>}
        </section>}
      </article>
    </main>
  );
}

/** The model, and the ways to look into it. */
function View({ author, weapon, sketch, part, onPart }: { author: boolean; weapon: Weapon; sketch: Sketch; part: string | null; onPart: (id: string | null) => void }) {
  const [apart, setApart] = useState(0), [on, setOn] = useState({ xray: false, section: false, drawing: false }), [beside, setBeside] = useState<"hand" | "notebook" | null>(null);
  const flip = (key: keyof typeof on, label: string, off = false) => <label className="choice" data-off={off}><input type="checkbox" className="sr-only" checked={on[key]} disabled={off} onChange={(e) => setOn({ ...on, [key]: e.target.checked })} />{label}</label>;
  const drawing = <NotebookPage weapon={weapon} sketch={sketch} apart={apart} />, chosen = weapon.parts.find((p) => p.id === part);
  return (
    <>
      {on.drawing ? (
        <div className="notebook"><NotebookPage weapon={weapon} sketch={sketch} />
          <div className="hand-notes">{([weapon.problem, weapon.principle, weapon.weakness] as (Fact | null)[]).map((f) => f && <p key={f.text}>{f.text}</p>)}</div>
          {author && <p className="text-label">Viola's comments are not written yet.</p>}</div>
      ) : (
        <Suspense fallback={<div className="stage" role="status">Opening the 3D view…</div>}>
          <WeaponStage weapon={weapon} sketch={sketch} apart={apart} xray={on.xray} section={on.section} beside={beside} chosen={part} onChoose={(id) => onPart(id === part ? null : id)} fallback={drawing} />
        </Suspense>
      )}
      <div className="view-tools">
        <label className="apart"><span>Together</span><input type="range" min={0} max={100} value={Math.round(apart * 100)} disabled={on.drawing} aria-label="Take it apart" aria-valuetext={`${Math.round(apart * 100)} percent taken apart`} onChange={(e) => setApart(e.target.valueAsNumber / 100)} /><span>Taken apart</span></label>
        <div className="flex flex-wrap">{flip("xray", "X-ray", on.drawing)}{flip("section", "Section", on.drawing)}{(["hand", "notebook"] as const).map((k) => <button key={k} type="button" className="choice" data-off={on.drawing} disabled={on.drawing} aria-pressed={beside === k} onClick={() => setBeside(beside === k ? null : k)}>Next to a {k}</button>)}{flip("drawing", "Workshop drawing")}</div>
      </div>
      <p className="chosen" role="status">{chosen ? <><strong>{chosen.name}.</strong> {chosen.from && `From: ${chosen.from.text}. `}{chosen.otherUse && `The cost: ${chosen.otherUse.text}`}</> : "Choose a part to see where it came from, and what that cost."}</p>
    </>
  );
}

function Parts({ weapon, author, part, onPart }: { weapon: Weapon; author: boolean; part: string | null; onPart: (id: string | null) => void }) {
  const cell = (i: number, key: "from" | "otherUse", label: string) => { const f = weapon.parts[i]![key]; return weapon.sample ? f?.text ?? "" : author || f ? <OneFact id={weapon.id} path={["parts", i, key]} fact={f} name={`${weapon.parts[i]!.name}, ${label}`} /> : null; };
  return (
    <section className="parts"><h3 id="parts">Parts</h3>
      <table aria-labelledby="parts"><thead><tr><th scope="col">Part</th><th scope="col">Where it came from</th><th scope="col">What it can no longer power or do</th></tr></thead>
        <tbody>{weapon.parts.map((p, i) => <tr key={p.id} data-on={part === p.id}><th scope="row"><button type="button" aria-pressed={part === p.id} onClick={() => onPart(part === p.id ? null : p.id)}>{p.name}</button></th><td data-label="From">{cell(i, "from", "where it came from")}</td><td data-label="Costs">{cell(i, "otherUse", "what it can no longer do")}</td></tr>)}</tbody></table>
    </section>
  );
}
