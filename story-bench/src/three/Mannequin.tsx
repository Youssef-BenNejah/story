// A jointed wooden artist's mannequin, changed by what happened to it. No faces, no gore.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { Body3D, Lit } from "../data/objects.ts";
import { paint, stained, wood } from "./paint.ts";
import { JOINTS, PACE, poseOf, type Joint } from "./pose.ts";
import { bake, rigOf, shapes, type Bone, type Kind, type Piece } from "./rig.ts";

/** What the wood turns into. */
const AFTER: Record<Body3D, { body: string; joint: string }> = {
  human: { body: "sail", joint: "steel" }, classic: { body: "steel", joint: "ink-soft" }, rock: { body: "ink-soft", joint: "ink-soft" }, chemical: { body: "foam", joint: "hull-deep" }, fast: { body: "coral", joint: "sail" },
};
/** The paints of one figure. */
function usePaints(type: Body3D, amount: number) {
  const invalidate = useThree((s) => s.invalidate);
  const paints = useMemo(() => {
    const own = type === "chemical" ? stained(0) : null, map = own ?? wood();
    return {
      own,
      body: new THREE.MeshStandardMaterial({ roughness: 0.72, map }), joint: new THREE.MeshStandardMaterial({ roughness: 0.6, map: wood() }),
      grown: new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }),
      wet: new THREE.MeshPhysicalMaterial({ roughness: 0.12, iridescence: 1, iridescenceIOR: 1.45, envMapIntensity: 1.3 }),
      lit: new THREE.MeshStandardMaterial({ color: paint("signal"), emissive: paint("signal"), emissiveIntensity: 0.35, roughness: 0.6 }),
    };
  }, [type]);
  useEffect(() => () => Object.values(paints).forEach((m) => m?.dispose()), [paints]);
  useEffect(() => {
    paints.body.color.copy(paint("sail")).lerp(paint(AFTER[type].body), type === "chemical" ? amount * 0.55 : type === "fast" ? amount * 0.6 : amount);
    paints.joint.color.copy(paint("steel")).lerp(paint(AFTER[type].joint), amount);
    paints.grown.color.copy(paint(type === "rock" ? "sail" : "ink-soft"));
    paints.wet.color.copy(paint("hull-deep"));
    if (paints.own) { stained(amount, paints.own); paints.body.roughness = 0.72 - 0.4 * amount; }
    invalidate();
  }, [paints, type, amount, invalidate]);
  return paints;
}
type Paints = ReturnType<typeof usePaints>;
const paintOf = (paints: Paints, p: Pick<Piece, "kind" | "head">, lit: Lit | null) =>
  (lit === "body" && p.kind !== "grown") || (lit === "head" && p.head) || (lit === "joints" && p.kind === "joint") || (lit === "soaked" && p.kind === "wet") ? paints.lit : paints[p.kind];
/** What dripped off it, on the floor. */
const Puddle = ({ amount, paints, lit }: { amount: number; paints: Paints; lit: Lit | null }) => <mesh geometry={shapes().ball} material={paintOf(paints, { kind: "wet" }, lit)} position={[0.05, 0.002, 0.03]} scale={[0.36 * amount + 0.001, 0.006, 0.27 * amount + 0.001]} />;

export type FigureProps = { type: Body3D; amount: number; playing?: boolean; lit?: Lit | null };
export function Mannequin({ type, amount, playing = false, lit = null }: FigureProps) {
  const root = useRef<THREE.Group>(null), joints = useRef<Partial<Record<Joint, THREE.Group | null>>>({}), turn = useRef<number | null>(null);
  const invalidate = useThree((s) => s.invalidate), paints = usePaints(type, amount), rig = useMemo(() => rigOf(type, amount), [type, amount]);
  const settle = () => {
    const pose = poseOf(type, amount, turn.current);
    for (const j of JOINTS) joints.current[j]?.rotation.set(...pose[j]);
    const r = root.current;
    if (!r) return;
    r.position.set(0, 0, 0); r.updateMatrixWorld(true);
    let low = Infinity;
    for (const s of ["ankleL", "ankleR"] as const) for (const z of [-0.06, 0.17]) low = Math.min(low, joints.current[s]!.localToWorld(new THREE.Vector3(0, -0.085, z)).y);
    r.position.y = -low; r.updateMatrixWorld(true);
  };
  useEffect(() => { if (!playing) turn.current = null; settle(); invalidate(); }, [rig, playing]); // eslint-disable-line
  useFrame((_, delta) => {
    if (!playing) return;
    turn.current = ((turn.current ?? 0) + Math.min(delta, 0.05) * PACE[type]) % 1;
    settle(); invalidate();
  }, -5);
  const draw = (b: Bone): ReactNode => (
    <group key={b.id} position={b.at} ref={b.joint && ((el) => { joints.current[b.joint!] = el; })}>
      {b.pieces.map((p, i) => <mesh key={i} geometry={shapes()[p.geo]} material={paintOf(paints, p, lit)} position={p.at} rotation={p.turn} scale={p.size} />)}
      {b.kids.map(draw)}
    </group>
  );
  return <><group ref={root}>{draw(rig)}</group>{type === "chemical" && amount > 0.01 && <Puddle amount={amount} paints={paints} lit={lit} />}</>;
}

/** The same figure standing still, for a line of many. */
export function StillFigure({ type }: { type: Body3D }) {
  const paints = usePaints(type, 1);
  const { parts, low } = useMemo(() => {
    const parts = bake(rigOf(type, 1), poseOf(type, 1));
    let low = Infinity;
    for (const k of ["body", "joint"] as const) { parts[k]!.computeBoundingBox(); low = Math.min(low, parts[k]!.boundingBox!.min.y); }
    return { parts, low };
  }, [type]);
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts]);
  return <><group position-y={-low}>{(Object.keys(parts) as Kind[]).map((k) => <mesh key={k} geometry={parts[k]} material={paints[k]} />)}</group>{type === "chemical" && <Puddle amount={1} paints={paints} lit={null} />}</>;
}
