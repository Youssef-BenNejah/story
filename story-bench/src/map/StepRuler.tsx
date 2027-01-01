import { useMemo } from "react";
import { create } from "zustand";
import { atStep, besideStep, boxOf, DOCK, HOUSE_CARD, sayGps, STEPS, type Atlas } from "../data/atlas.ts";
import type { Codex } from "../data/schema.ts";

/** The step in the middle of the map. It lives apart, so that a moving map does not draw the whole page again. */
export const useStep = create<{ step: number }>(() => ({ step: 106 }));

/** The climb from the side: 212 steps, 106 m long and 31.8 m high. Dragging it moves the map. */
export function StepRuler({ atlas, codex, onStep }: { atlas: Atlas; codex: Codex; onStep: (step: number) => void }) {
  const step = useStep((s) => s.step), at = atStep(step), beside = useMemo(() => besideStep(atlas, codex, step), [atlas, codex, step]);
  // A house is drawn in colour only when its card is known. The others are all the same.
  const houses = useMemo(() => atlas.buildings.filter((b) => b.floors).map((b) => ({ ...boxOf(b), id: b.id, known: atlas.stops.some((s) => s.id === HOUSE_CARD[b.id]) })).sort((a, b) => b.e0 - a.e0), [atlas]);
  return (
    <div className="step-ruler">
      <div className="step-says">
        <p className="step-number">{`Step ${step}`}</p>
        <p>{`${(at.h + DOCK).toFixed(1)} m above the sea`}</p>
        <p className="step-gps"><bdi>{sayGps(at)}</bdi></p>
        <p data-side="left">{beside.left.length > 0 ? `Left: ${beside.left.join(", ")}` : "Left: no home of the story"}</p>
        <p data-side="right">{beside.right.length > 0 ? `Right: ${beside.right.join(", ")}` : "Right: no home of the story"}</p>
      </div>
      <div className="step-side" style={{ "--at": step / STEPS } as React.CSSProperties}>
        <svg viewBox="0 0 106 58" preserveAspectRatio="none" aria-hidden="true">
          {houses.filter((h) => h.e0 < 0).map((h) => <path key={h.id} data-side="left" data-known={h.known} d={`M${h.n0} ${52 - h.h0}V${50 - h.h1}L${(h.n0 + h.n1) / 2} ${48.5 - h.h1}L${h.n1} ${50 - h.h1}V${52 - h.h0}Z`} />)}
          <path className="step-hill" d="M0 58V50L106 18.2V58Z" />
          {houses.filter((h) => h.e0 > 0).map((h) => <path key={h.id} data-side="right" data-known={h.known} d={`M${h.n0} ${51.2 - h.n0 * 0.3}L${h.n1} ${51.2 - h.n1 * 0.3}V${56 - h.n1 * 0.3}L${h.n0} ${56 - h.n0 * 0.3}Z`} />)}
        </svg>
        <input type="range" min={0} max={STEPS} step={1} value={step} aria-label="Move along the steps" aria-valuetext={`Step ${step}`} onChange={(e) => { const s = Number(e.target.value); useStep.setState({ step: s }); onStep(s); }} />
      </div>
    </div>
  );
}
