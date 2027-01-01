import { online } from "../online.ts";
import { useState } from "react";
import type { Codex } from "../data/schema.ts";
import { nameOf, type Person } from "../data/people.ts";
import { add, save } from "../data/useCodex.ts";
import { FactView, OneFact, useWhoLooks } from "./Edit.tsx";

export const STEPS = ["Comfort", "Desire", "Enters the unknown", "Adapts", "Finds it", "Pays a price", "Returns", "Is changed"];

/** Eight parts of a ring. A part is solid when the step is decided, and only an outline when it is not. */
function Ring({ filled }: { filled: boolean[] }) {
  const point = (r: number, turn: number) => `${(120 + r * Math.sin(turn * 2 * Math.PI)).toFixed(1)} ${(120 - r * Math.cos(turn * 2 * Math.PI)).toFixed(1)}`;
  return (
    <svg viewBox="0 0 240 240" className="steps-ring" aria-hidden="true">
      {filled.map((on, i) => {
        const a = i / 8 + 0.006, b = (i + 1) / 8 - 0.006;
        return (
          <g key={i} data-on={on}>
            <path d={`M${point(112, a)}A112 112 0 0 1 ${point(112, b)}L${point(68, b)}A68 68 0 0 0 ${point(68, a)}Z`} />
            <text x={point(90, (a + b) / 2).split(" ")[0]} y={point(90, (a + b) / 2).split(" ")[1]} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Circles({ person, codex }: { person: Person; codex: Codex }) {
  const author = useWhoLooks().mode === "author";
  const arcs = codex.arcs.filter((a) => !a.sample), arcName = (id: string) => { const a = arcs.find((x) => x.id === id); return a ? nameOf(a) : ""; };
  const free = arcs.filter((a) => !person.storyCircle.some((c) => c.arcId === a.id));
  const [arc, setArc] = useState("");
  const [trouble, setTrouble] = useState<string | null>(null);
  const chosen = free.find((a) => a.id === arc)?.id ?? free[0]?.id;
  if (!author) {
    // The reader sees the steps that are known, never how many are missing.
    return person.storyCircle.map((c) => c.steps.some(Boolean) && (
      <div key={c.arcId} className="mt-3"><h4 className="sub">{arcName(c.arcId)}</h4><ul className="facts">{c.steps.map((s, i) => s && <li key={i}><strong>{STEPS[i]}</strong><FactView fact={s} /></li>)}</ul></div>
    ));
  }
  const rings = person.storyCircle.length ? person.storyCircle : null;
  return (
    <>
      {rings ? rings.map((c, n) => (
        <div key={c.arcId} className="circle">
          <div><h4 className="sub">{arcName(c.arcId)}</h4><Ring filled={c.steps.map((s) => s !== null && s.status !== "open")} /></div>
          <ol>{c.steps.map((s, i) => <li key={i}><strong className="sub">{i + 1}. {STEPS[i]}</strong><OneFact id={person.id} path={["storyCircle", n, "steps", i]} fact={s} name={`${arcName(c.arcId)}, ${STEPS[i]}`} /></li>)}</ol>
        </div>
      )) : (
        <div className="circle">
          <Ring filled={STEPS.map(() => false)} />
          <div><p className="soft">No arc is planned for this person yet. A circle has 8 steps:</p><ol className="names">{STEPS.map((s) => <li key={s}>{s}</li>)}</ol></div>
        </div>
      )}
      {chosen && !online && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="ask">Arc<select value={chosen} onChange={(e) => setArc(e.target.value)}>{free.map((a) => <option key={a.id} value={a.id}>{nameOf(a)}</option>)}</select></label>
          <button type="button" className="quiet" onClick={() => void save(person.id, [add(["storyCircle"], { arcId: chosen, steps: STEPS.map(() => null) })]).then((r) => setTrouble(r.ok ? null : r.message))}>Start a circle</button>
        </div>
      )}
      {trouble && <p role="alert" className="trouble mt-2">{trouble}</p>}
    </>
  );
}
