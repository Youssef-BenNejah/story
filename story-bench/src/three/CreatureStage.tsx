import type { ReactNode } from "react";
import { isColossal, type Kind3D, type Lit } from "../data/objects.ts";
import { Crowd } from "./creatures/Crowd.tsx";
import { Whale } from "./creatures/Whale.tsx";
import { Mannequin, StillFigure } from "./Mannequin.tsx";
import Stage, { type Frame, type Pin } from "./Stage.tsx";

type View = { frame: Frame; plate: [number, number]; from: [number, number, number] };
const PERSON: View = { frame: { middle: [0, 0.93, 0], half: [0.62, 1.02] }, plate: [0.62, 0.62], from: [0.55, 0.12, 1] };
const VIEW: Partial<Record<Kind3D, View>> = {
  fast: { frame: { middle: [0, 0.9, 0.05], half: [0.85, 1.02] }, plate: [0.75, 0.75], from: [1, 0.1, 0.75] },
  "colossal-crowd": { frame: { middle: [0, 2.3, 0], half: [4.3, 3] }, plate: [4.4, 3.4], from: [0.4, 0.16, 1] },
  "colossal-whale": { frame: { middle: [0, 1.5, 0], half: [7.4, 2.4] }, plate: [7.6, 3.4], from: [0.45, 0.28, 1] },
};
const Colossal = ({ type, amount, playing }: { type: Kind3D; amount: number; playing?: boolean }) => type === "colossal-crowd" ? <Crowd amount={amount} playing={playing} /> : <Whale amount={amount} playing={playing} />;

/** One figure, from normal (0) to this type (1). */
export function CreatureStage({ type, say, amount, playing, lit, fallback }: { type: Kind3D; say: string; amount: number; playing: boolean; lit: Lit | null; fallback: ReactNode }) {
  const v = VIEW[type] ?? PERSON;
  return <Stage say={say} floor={0} plate={v.plate} fallback={fallback} frame={v.frame} from={v.from}>{isColossal(type) ? <Colossal type={type} amount={amount} playing={playing} /> : <Mannequin type={type} amount={amount} playing={playing} lit={lit} />}</Stage>;
}
/** A normal person and the types on one line. With a colossal type, the view zooms out and the small ones share one name. Without the soft shadow, so that it draws fast. */
export function SizeStage({ row, say, fallback }: { row: { id: string; type: Kind3D; text: string }[]; say: string; fallback: ReactNode }) {
  const wide = (t: Kind3D) => t === "colossal-crowd" ? 8 : t === "colossal-whale" ? 15.4 : t === "fast" ? 1.7 : 1.15, total = row.reduce((n, r) => n + wide(r.type), 0);
  let edge = -total / 2;
  const places = row.map((r) => { const x = edge + wide(r.type) / 2; edge += wide(r.type); return { ...r, x }; });
  const small = places.filter((r) => !isColossal(r.type)), huge = small.length < places.length;
  const low: [number, number, number] = huge ? [0, -0.35, 2.8] : [0, -0.05, 0.25]; // in front of the feet, below everything
  const pin = (r: { id: string; text: string }): Pin => ({ id: r.id, text: r.text, on: `figure:${r.id}`, at: low });
  const pins = huge ? [{ id: "small", text: "Of human size", on: "small", at: low }, ...places.filter((r) => isColossal(r.type)).map(pin)] : places.map(pin);
  return (
    <Stage say={say} floor={0} fallback={fallback} shadow={false} pinned="under" pins={pins} plate={huge ? [total / 2 + 0.3, 3.4] : [total / 2 + 0.1, 0.5]}
      frame={huge ? { middle: [0, 2, 0], half: [total / 2 + 0.4, 2.9] } : { middle: [0, 0.84, 0], half: [total / 2, 1.1] }} from={[0, 0.1, 1]}>
      {places.map((r) => <group key={r.id} name={`figure:${r.id}`} position-x={r.x}>{isColossal(r.type) ? <Colossal type={r.type} amount={1} /> : <group rotation-y={r.type === "fast" ? 0.75 : 0}><StillFigure type={r.type} /></group>}</group>)}
      <group name="small" position-x={small.reduce((n, r) => n + r.x, 0) / small.length} />
    </Stage>
  );
}
