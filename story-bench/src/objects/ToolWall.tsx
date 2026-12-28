import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { lostAt, toolsOf, type Weapon } from "../data/objects.ts";
import { lessonsFor } from "../data/lessons.ts";
import { nameOf } from "../data/people.ts";
import { deleteDemo } from "../data/useCodex.ts";
import { Marks, WhoLooks } from "../people/Edit.tsx";
import { useChoice } from "../time/bits.tsx";
import { Outline } from "./Drawings.tsx";
import { SKETCHES } from "./lamp.ts";
import { LessonFrame } from "./LessonFrame.tsx";

type Options = [string, string][];
export function ToolWall() {
  const { seen, viewer, frame } = useSeen(true);
  const author = viewer.mode === "author", chapter = viewer.chapter ?? null;
  const [params] = useSearchParams(), who = whoIn(params);
  const filters = useMemo(() => {
    if (!seen) return null;
    const all = toolsOf(seen, chapter), name = (list: { id: string; name: string | null; label: string }[], ids: (string | null)[]): Options => list.filter((e) => ids.includes(e.id)).map((e) => [e.id, nameOf(e)]);
    const lost = all.filter((w) => lostAt(seen, w, chapter)).length;
    return [
      { key: "owner", label: "Owner", options: name(seen.characters, all.map((w) => w.ownerId)) },
      { key: "group", label: "Group", options: name(seen.groups, all.map((w) => w.groupId)) },
      { key: "use", label: "Still in use", options: (lost > 0 && lost < all.length ? [["used", "In use"], ["lost", "Lost"]] : []) as Options },
      { key: "against", label: "Best against", options: name(seen.creatures, all.flatMap((w) => w.matchups.filter((m) => m.effect === "strong").map((m) => m.creatureId))) },
    ];
  }, [seen, chapter]);
  const demos = author && seen ? seen.weapons.filter((w) => w.sample) : [];
  const allowed = useMemo(() => filters && { ...Object.fromEntries(filters.map((f) => [f.key, f.options.map(([v]) => v)])), demo: demos.length ? ["on"] : [] }, [filters, demos.length]);
  const [chosen, choose] = useChoice(allowed);
  const tools = seen ? toolsOf(seen, chapter, chosen) : [];
  return (
    <PageFrame {...frame} title="Weapons">
      <WhoLooks value={viewer}>
        {seen && filters && (
          <main className="px-4 pt-6 pb-24 lg:px-8">
            <h2 className="sr-only">Weapons</h2>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
              {filters.map((f) => f.options.length > 0 && <label key={f.key} className="ask">{f.label}<select value={chosen[f.key]} onChange={(e) => choose(f.key, e.target.value)}><option value="">All</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>)}
              {demos.length > 0 && <label className="choice border border-steel"><input type="checkbox" className="sr-only" checked={chosen.demo === "on"} onChange={(e) => choose("demo", e.target.checked ? "on" : "")} />Demo</label>}
            </div>
            {tools.length === 0 && <p role="status" className="mt-10 text-xl">{seen.weapons.some((w) => !w.sample) ? "No weapon fits these filters. Choose All in one of them." : "No weapons yet. They hang here when the story has them."}</p>}
            <ul className="tool-wall">
              {tools.map((w) => { const lost = lostAt(seen, w, chapter); return <Tool key={w.id} weapon={w} who={who} author={author} lost={lost !== null}><Marks status={w.status} reveal={w.reveal} />{lost && <p className="text-label">Lost: {nameOf(lost)}</p>}</Tool>; })}
              {chosen.demo === "on" && demos.map((w) => <Tool key={w.id} weapon={w} who={who} author lost={false}><p className="text-label">Not part of the story</p><button type="button" className="quiet -ml-3" onClick={() => void deleteDemo(w.id)}>Delete the demo</button></Tool>)}
            </ul>
            {lessonsFor(seen, "weapons").map((l) => <LessonFrame key={l.lesson.id} {...l} wanted={params.get("lesson")} author={author} />)}
          </main>
        )}
      </WhoLooks>
    </PageFrame>
  );
}
function Tool({ weapon: w, who, author, lost, children }: { weapon: Weapon; who: string; author: boolean; lost: boolean; children: React.ReactNode }) {
  const sketch = w.model ? SKETCHES[w.model] ?? null : null;
  return (
    <li data-lost={lost}>
      {(sketch || author) && <div className="hook"><Outline sketch={sketch} lost={lost} /></div>}
      <h3><Link className="name" to={`/weapons/${w.id}${who}`}>{nameOf(w)}</Link></h3>
      {children}
    </li>
  );
}
