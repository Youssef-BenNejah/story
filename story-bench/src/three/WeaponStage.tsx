import { useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { movedBy, type Part, type Weapon } from "../data/objects.ts";
import type { Sketch } from "../objects/lamp.ts";
import { paint } from "./paint.ts";
import Stage, { type Pin } from "./Stage.tsx";
import { demoLampModel } from "./weapons/demo-lamp.tsx";

/** One file for each weapon. Its name is the `model` of the weapon. */
const MODELS: Record<string, Record<string, (look: Look) => ReactNode>> = { "demo-lamp": demoLampModel };
type Feel = { roughness?: number; metalness?: number; emissive?: string; emissiveIntensity?: number; transparent?: boolean; opacity?: number; depthWrite?: boolean; side?: THREE.Side };
/** Gives the material of one piece, in the state that the part is in now. */
export type Look = (colour: string, feel?: Feel) => ReactNode;

const cut = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)]; // takes the front half away
/** An everyday thing next to it, to see how large it is. */
export type Beside = "hand" | "notebook" | null;
type Props = { weapon: Weapon; sketch: Sketch; apart: number; xray: boolean; section: boolean; beside: Beside; chosen: string | null; onChoose: (id: string) => void; fallback: ReactNode };
export default function WeaponStage({ weapon, sketch, apart, xray, section, beside, chosen, onChoose, fallback }: Props) {
  const model = MODELS[weapon.model!];
  const pins = useMemo<Pin[]>(() => weapon.parts.map((p) => ({ id: p.id, text: p.name, on: `part:${p.id}`, at: [0, 0, 0], reach: sketch[p.id]!.wide * 0.86 })), [weapon.parts, sketch]);
  if (!model) return fallback;
  // The picture follows the parts, because the first ones are far away before the last ones move.
  const spots = weapon.parts.map((p) => { const [x, y] = movedBy(p, weapon.parts, apart), s = sketch[p.id]!; return { side: Math.abs(s.at[0] + x) + s.wide, top: s.at[1] + y + 0.55 }; });
  const wide = Math.max(1.15, ...spots.map((s) => s.side)), top = Math.max(2.95, ...spots.map((s) => s.top)), left = beside ? -wide - 1.9 : -wide;
  return (
    <Stage fallback={fallback} pins={pins} chosen={chosen} onPin={onChoose} floor={0} plate={beside ? [(wide - left) / 2 + 0.2, 1.3, (left + wide) / 2] : [1.3, 1.3]} pinned={beside ? "right" : "sides"}
      say={`${weapon.name ?? weapon.label} in 3D, ${apart < 0.02 ? "put together" : apart > 0.98 ? "taken apart" : "partly taken apart"}. The parts are listed below.`}
      frame={{ middle: [(left + wide) / 2, top / 2 - 0.05, 0], half: [(wide - left) / 2, top / 2 + 0.1] }}>
      {weapon.parts.map((p) => <Piece key={p.id} part={p} at={sketch[p.id]!.at} moved={movedBy(p, weapon.parts, apart)} draw={model[p.id]!} xray={xray && p.shell} section={section && p.shell} chosen={chosen === p.id} onChoose={onChoose} />)}
      {beside === "hand" && <Hand x={-wide - 0.85} />}
      {beside === "notebook" && <Book x={-wide - 0.85} />}
    </Stage>
  );
}

function Piece({ part, at, moved, draw, xray, section, chosen, onChoose }: { part: Part; at: [number, number, number]; moved: [number, number, number]; draw: (look: Look) => ReactNode; xray: boolean; section: boolean; chosen: boolean; onChoose: (id: string) => void }) {
  const look: Look = (colour, { emissive, ...feel } = {}) => (
    <meshStandardMaterial key={`${xray}${section}`} color={paint(colour)} {...feel}
      emissive={chosen ? paint("signal") : emissive ? paint(emissive) : "black"} emissiveIntensity={chosen ? 0.3 : feel.emissiveIntensity ?? 0}
      {...(xray ? { transparent: true, opacity: 0.16, depthWrite: false } : {})} {...(section ? { clippingPlanes: cut, side: THREE.DoubleSide } : {})} />
  );
  return (
    <group name={`part:${part.id}`} position={[at[0] + moved[0], at[1] + moved[1], at[2] + moved[2]]}
      onClick={(e) => { if (e.delta > 4 || xray) return; e.stopPropagation(); onChoose(part.id); }}
      onPointerOver={(e) => { if (!xray) { e.stopPropagation(); document.body.style.cursor = "pointer"; } }} onPointerOut={() => { document.body.style.cursor = ""; }}>
      {draw(look)}
    </group>
  );
}

/** A school notebook, 15 by 21 cm, standing a little open. */
function Book({ x }: { x: number }) {
  const cover = <meshStandardMaterial color={paint("coral")} roughness={0.8} />, paper = <meshStandardMaterial color={paint("sail")} roughness={0.95} />;
  return (
    <group position={[x, 1.05, 0]} rotation-y={0.25}>
      {[0.32, -0.32].map((open) => <group key={open} rotation-y={open} position-x={-0.7}><mesh position-x={0.74}><boxGeometry args={[1.48, 2.1, 0.03]} />{cover}</mesh><mesh position={[0.72, 0, open > 0 ? -0.04 : 0.04]}><boxGeometry args={[1.42, 2.02, 0.05]} />{paper}</mesh></group>)}
    </group>
  );
}

/** A wooden hand, 19 cm long, to see how large the thing is. */
function Hand({ x }: { x: number }) {
  const m = <meshStandardMaterial color={paint("sail")} roughness={0.8} />, joint = <meshStandardMaterial color={paint("steel")} roughness={0.7} />;
  const fingers: [number, number, number][] = [[-0.3, 0.72, 0.1], [-0.1, 0.82, 0.03], [0.1, 0.78, -0.03], [0.29, 0.62, -0.1]];
  return (
    <group position={[x, 0.12, 0]} rotation-y={0.35}>
      <mesh position-y={0.02}><cylinderGeometry args={[0.24, 0.3, 0.22, 24]} />{joint}</mesh>
      <mesh position-y={0.55} scale={[0.43, 0.5, 0.16]}><sphereGeometry args={[1, 28, 20]} />{m}</mesh>
      {fingers.map(([fx, long, tilt]) => (
        <group key={fx} position={[fx, 0.93, 0]} rotation-z={tilt}>
          <mesh><sphereGeometry args={[0.095, 16, 12]} />{joint}</mesh>
          <mesh position-y={long * 0.3}><capsuleGeometry args={[0.085, long * 0.35, 6, 14]} />{m}</mesh>
          <mesh position-y={long * 0.6}><sphereGeometry args={[0.08, 16, 12]} />{joint}</mesh>
          <mesh position-y={long * 0.86}><capsuleGeometry args={[0.074, long * 0.3, 6, 14]} />{m}</mesh>
        </group>
      ))}
      <group position={[-0.38, 0.45, 0.04]} rotation-z={0.75}><mesh><sphereGeometry args={[0.11, 16, 12]} />{joint}</mesh><mesh position-y={0.27}><capsuleGeometry args={[0.095, 0.3, 6, 14]} />{m}</mesh></group>
    </group>
  );
}
