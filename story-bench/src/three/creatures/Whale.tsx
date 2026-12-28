// A wooden whale made of jointed pieces, like the mannequin. The story says "a turned whale or another huge animal": the kind and the places of the wounds are only a drawing.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { paint, wood } from "../paint.ts";
import { lump } from "../rig.ts";

/** Length and thickness of every piece, from the chest to the tail. One unit is a metre: about 14 m, like a real large whale. */
const PIECES: [long: number, start: number, end: number][] = [[2.5, 1.62, 1.6], [2.2, 1.55, 1.36], [1.9, 1.3, 0.98], [1.6, 0.92, 0.6], [1.3, 0.55, 0.34]];
const around = (points: [number, number][]) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(26), 44).rotateZ(Math.PI / 2);
const barrel = ([l, a, b]: (typeof PIECES)[number]) => around([[0.001, 0], [a * 0.8, 0.03], [a, l * 0.16], [(a + b) / 2 + 0.05, l * 0.5], [b, l * 0.82], [b * 0.8, l * 0.97], [0.001, l]]);
/** How the healed body stays bent, and how far each joint moves. */
const BENT = [0.02, -0.05, -0.09, -0.12, -0.2], SWING = [0.02, 0.05, 0.08, 0.12, 0.16];
const WOUNDS: [on: number, seed: number, at: [number, number, number], size: [number, number, number]][] = [[0, 1, [-1.2, 0.95, 1.15], [0.7, 0.5, 0.35]], [1, 2, [-0.9, 1.3, 0.35], [0.75, 0.3, 0.6]], [1, 4, [-1.5, -0.2, 1.42], [0.45, 0.5, 0.2]], [2, 3, [-0.8, 0.35, 1.1], [0.55, 0.5, 0.22]], [3, 1, [-0.7, 0.65, 0.2], [0.5, 0.28, 0.4]], [-1, 3, [1.6, 1.0, 0.95], [0.75, 0.5, 0.3]], [-1, 2, [2.7, 0.35, 1.05], [0.5, 0.55, 0.25]]];

export function Whale({ amount, playing = false }: { amount: number; playing?: boolean }) {
  const invalidate = useThree((s) => s.invalidate), time = useRef(0), spine = useRef<(THREE.Group | null)[]>([]), fins = useRef<(THREE.Group | null)[]>([]), jaw = useRef<THREE.Group>(null);
  const made = useMemo(() => ({
    barrels: PIECES.map(barrel), ball: new THREE.SphereGeometry(1, 32, 20), lumps: [1, 2, 3, 4].map((n) => lump(n)),
    head: around([[0.001, 0], [1.3, 0.03], [1.6, -0.45], [1.5, -1.6], [1.05, -3.0], [0.5, -3.75], [0.001, -3.95]]),
    body: new THREE.MeshStandardMaterial({ roughness: 0.72, map: wood() }), joint: new THREE.MeshStandardMaterial({ roughness: 0.6 }), grown: new THREE.MeshStandardMaterial({ roughness: 0.88, flatShading: true, color: paint("ink-soft") }),
  }), []);
  useEffect(() => () => { [...made.barrels, ...made.lumps, made.ball, made.head, made.body, made.joint, made.grown].forEach((x) => x.dispose()); }, [made]);
  const settle = () => {
    const t = time.current;
    BENT.forEach((b, i) => { const s = playing ? Math.sin(t * 1.5 - i * 0.7) * SWING[i]! : 0; spine.current[i]?.rotation.set(0, b * amount * 1.4, (i > 2 ? -0.05 : 0) * amount + s); });
    fins.current.forEach((f, i) => f?.rotation.set((i ? -1 : 1) * (0.55 + (playing ? Math.sin(t * 1.5) * 0.12 : 0)), (i ? 1 : -1) * 0.5, 0));
    jaw.current?.rotation.set(0, 0, -0.06 - 0.1 * amount);
  };
  useEffect(() => {
    if (!playing) time.current = 0;
    made.body.color.copy(paint("sail")).lerp(paint("steel"), amount); made.joint.color.copy(paint("steel")).lerp(paint("ink-soft"), amount);
    settle(); invalidate();
  }, [amount, playing]); // eslint-disable-line
  useFrame((_, delta) => { if (!playing) return; time.current += Math.min(delta, 0.05); settle(); invalidate(); }, -5);
  const wounds = (on: number) => amount > 0.01 && WOUNDS.filter((w) => w[0] === on).map(([, seed, at, size], i) => <mesh key={i} geometry={made.lumps[seed - 1]} material={made.grown} position={at} scale={size.map((v) => v * (0.2 + 0.8 * amount)) as [number, number, number]} />);
  const piece = (i: number): ReactNode => i === PIECES.length
    ? <group><mesh geometry={made.ball} material={made.joint} scale={0.3} />{[1, -1].map((s) => <mesh key={s} geometry={made.ball} material={made.body} position={[-0.62, 0, 0.92 * s]} rotation-y={0.5 * s} scale={[0.52, 0.11, 1.15]} />)}</group>
    : <group ref={(el) => { spine.current[i] = el; }}>
        <mesh geometry={made.ball} material={made.joint} scale={PIECES[i]![1] * 0.86} />
        <mesh geometry={made.barrels[i]} material={made.body} position-x={-0.04} />{wounds(i)}
        <group position-x={-PIECES[i]![0] - 0.08}>{piece(i + 1)}</group>
      </group>;
  return (
    <group position={[2.9, 1.66, 0]}>
      <mesh geometry={made.head} material={made.body} position-x={0.06} scale={[1, 0.92, 1]} />{wounds(-1)}
      <group ref={jaw} position={[0.35, -0.75, 0]}><mesh geometry={made.head} material={made.joint} scale={[0.88, 0.42, 0.9]} /></group>
      {[1, -1].map((s, i) => <group key={s} ref={(el) => { fins.current[i] = el; }} position={[-0.7, -0.75, 1.35 * s]}><mesh geometry={made.ball} material={made.joint} scale={0.3} /><mesh geometry={made.ball} material={made.body} position={[-0.35, 0, 1.0 * s]} rotation-y={-0.35 * s} scale={[0.5, 0.12, 1.15]} /></group>)}
      {piece(0)}
    </group>
  );
}
