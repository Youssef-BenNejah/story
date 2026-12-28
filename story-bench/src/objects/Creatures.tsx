import { Suspense, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { hasFigure, isColossal, type Kind3D } from "../data/objects.ts";
import { lessonsFor } from "../data/lessons.ts";
import { nameOf } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import { Marks, WhoLooks } from "../people/Edit.tsx";
import { FigureDrawing } from "./Drawings.tsx";
import { LessonFrame } from "./LessonFrame.tsx";
import { load3D } from "./load3D.tsx";

const SizeStage = load3D(() => import("../three/CreatureStage.tsx").then((m) => m.SizeStage));
/** The rule of the world. It is the headline of every creature. */
export const headline = (codex: Codex) => codex.rules.find((r) => !r.sample && r.area === "zombies" && /becomes what it goes through/i.test(r.rule.text)) ?? null;

export function Creatures() {
  const { seen, viewer, frame } = useSeen(true);
  const author = viewer.mode === "author";
  const [params] = useSearchParams(), who = whoIn(params);
  const types = (seen?.creatures ?? []).filter((c) => !c.sample), ready = types.filter(hasFigure);
  const [far, setFar] = useState(false), colossal = ready.some((c) => isColossal(c.model as Kind3D)), zoomed = far && colossal;
  const row = [{ id: "human", type: "human" as Kind3D, text: "A normal person" }, ...ready.filter((c) => zoomed || !isColossal(c.model as Kind3D)).map((c) => ({ id: c.id, type: c.model as Kind3D, text: nameOf(c) }))];
  const rule = seen && headline(seen);
  return (
    <PageFrame {...frame} title="Creatures">
      <WhoLooks value={viewer}>
        {seen && (
          <main className="px-4 pt-8 pb-24 lg:px-8">
            <h2 className={rule ? "headline" : "sr-only"}>{rule ? "The body becomes what it goes through" : "Creatures"}</h2>
            {types.length === 0 && <p role="status" className="mt-6 text-xl">No creatures yet. They appear when the story has them.</p>}
            {ready.length > 0 && <section className="sizes mt-6" aria-label="Size next to a person">
              <Suspense fallback={<div className="stage" role="status">Opening the 3D view…</div>}>
                <SizeStage row={row} say={`Wooden figures next to each other${zoomed ? ". The last ones are many times larger than a person" : ""}: ${row.map((r) => r.text).join(", ")}.`} fallback={<div className="flex flex-wrap justify-center gap-6">{row.map((r) => <figure key={r.id} className="text-center"><FigureDrawing type={r.type} /><figcaption>{r.text}</figcaption></figure>)}</div>} />
              </Suspense>
              {colossal && <button type="button" className="choice mt-3 border border-steel" aria-pressed={zoomed} onClick={() => setFar(!far)}>{zoomed ? "Back to human size" : "Zoom out to the colossal types"}</button>}
              {author && zoomed && <p className="mt-2 text-steel">The story gives no size for them. The whale is as long as a real large whale, about 14 m. The other size is only a drawing.</p>}
            </section>}
            <ul className="types">{types.map((c) => (
              <li key={c.id} className="sheet" data-status={c.status}><h3><Link className="name" to={`/creatures/${c.id}${who}`}>{nameOf(c)}</Link></h3><Marks status={c.status} reveal={c.reveal} />{c.how && <p className="mt-1">{c.how.text}</p>}</li>
            ))}</ul>
            {lessonsFor(seen, "creatures").map((l) => <LessonFrame key={l.lesson.id} {...l} wanted={params.get("lesson")} author={author} />)}
            <AnimalTable codex={seen} />
          </main>
        )}
      </WhoLooks>
    </PageFrame>
  );
}

/** What can turn, what cannot, and what is still safe to eat, in the words of the story. */
export function AnimalTable({ codex }: { codex: Codex }) {
  const animals = codex.creatures.find((c) => !c.sample && c.model === "animal");
  const rows: [string, string | undefined][] = [["What can turn", animals?.how?.text], ["Who cannot, and the rule", codex.rules.find((r) => !r.sample && r.area === "animals")?.rule.text], ["What is safe to eat", animals?.changesDailyLife?.text]];
  const known = rows.filter((r): r is [string, string] => Boolean(r[1]));
  if (known.length === 0) return null;
  return <section className="mt-14" aria-labelledby="animals"><h3 id="animals" className="sign mb-5">Animals</h3><table className="sheet animals" aria-labelledby="animals"><tbody>{known.map(([label, text]) => <tr key={label}><th scope="row">{label}</th><td>{text}</td></tr>)}</tbody></table></section>;
}
