// The demo hand lamp, built from simple shapes. One entry for each part in its data.
import { useMemo, type ReactNode } from "react";
import * as THREE from "three";
import type { Look } from "../WeaponStage.tsx";

const turned = (points: [number, number][], smooth = 40) => <latheGeometry args={[points.map(([x, y]) => new THREE.Vector2(x, y)), smooth]} />;
function Wire({ points, r = 0.028, look }: { points: [number, number, number][]; r?: number; look: Look }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal"), []); // eslint-disable-line
  return <mesh><tubeGeometry args={[curve, 28, r, 8]} />{look("steel", { metalness: 0.85, roughness: 0.35 })}</mesh>;
}
const ring = (n: number, r: number, y: number, draw: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => <group key={i} position={[Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r]}>{draw(i)}</group>);

export const demoLampModel: Record<string, (look: Look) => ReactNode> = {
  base: (look) => <>
    <mesh>{turned([[0, -0.06], [0.66, -0.06], [0.7, -0.03], [0.7, 0.03], [0.66, 0.06], [0, 0.06]])}{look("ink-soft", { roughness: 0.9 })}</mesh>
    {ring(6, 0.6, 0.07, () => <mesh><cylinderGeometry args={[0.045, 0.045, 0.04, 6]} />{look("steel", { metalness: 0.85, roughness: 0.4 })}</mesh>)}
  </>,
  battery: (look) => <>
    <mesh><boxGeometry args={[0.7, 0.78, 0.5]} />{look("ink-soft", { roughness: 0.6 })}</mesh>
    <mesh position-y={0.05}><boxGeometry args={[0.71, 0.36, 0.51]} />{look("sail", { roughness: 0.8 })}</mesh>
    {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 0.43, 0]}><cylinderGeometry args={[0.07, 0.07, 0.09, 16]} />{look("steel", { metalness: 0.9, roughness: 0.3 })}</mesh>)}
    <Wire look={look} r={0.022} points={[[-0.17, 0.46, 0], [-0.17, 0.52, 0.12], [-0.3, 0.44, 0.28], [-0.3, 0.1, 0.29]]} />
  </>,
  housing: (look) => <>
    <mesh>{turned([[0.6, -0.48], [0.62, -0.44], [0.62, -0.32], [0.6, -0.3], [0.6, 0.3], [0.62, 0.32], [0.62, 0.44], [0.5, 0.48], [0.46, 0.48], [0.56, 0.42], [0.56, -0.48], [0.6, -0.48]], 56)}{look("foam", { roughness: 0.45, metalness: 0.15 })}</mesh>
    <mesh position-y={-0.1}><cylinderGeometry args={[0.607, 0.607, 0.17, 56, 1, true]} />{look("sail", { roughness: 0.95 })}</mesh>
  </>,
  switch: (look) => <>
    <mesh><boxGeometry args={[0.16, 0.32, 0.26]} />{look("ink-soft", { roughness: 0.8 })}</mesh>
    <mesh position={[0.1, 0.03, 0]} rotation-z={-0.35}><boxGeometry args={[0.09, 0.16, 0.12]} />{look("sail", { roughness: 0.6 })}</mesh>
    {[-0.12, 0.12].map((y) => <mesh key={y} position={[0.08, y, 0.09]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.02, 0.02, 0.03, 8]} />{look("steel", { metalness: 0.9, roughness: 0.3 })}</mesh>)}
  </>,
  seal: (look) => <mesh rotation-x={Math.PI / 2}><torusGeometry args={[0.5, 0.055, 12, 48]} />{look("ink", { roughness: 0.95 })}</mesh>,
  bulb: (look) => <>
    <mesh position-y={-0.18}><cylinderGeometry args={[0.13, 0.13, 0.24, 24]} />{look("steel", { metalness: 0.9, roughness: 0.35 })}</mesh>
    {[-0.24, -0.17, -0.1].map((y) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[0.13, 0.014, 6, 24]} />{look("steel", { metalness: 0.9, roughness: 0.35 })}</mesh>)}
    <mesh position-y={0.12}><sphereGeometry args={[0.24, 32, 20]} />{look("sail", { roughness: 0.25, emissive: "sail", emissiveIntensity: 0.35 })}</mesh>
  </>,
  glass: (look) => <mesh>{turned([[0.42, -0.44], [0.44, -0.4], [0.44, 0.26], [0.36, 0.41], [0.28, 0.44]], 48)}{look("sail", { roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })}</mesh>,
  cage: (look) => <>
    {[-0.42, 0, 0.42].map((y) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[0.55, 0.03, 8, 48]} />{look("steel", { metalness: 0.85, roughness: 0.35 })}</mesh>)}
    {ring(8, 0.55, 0, () => <mesh><cylinderGeometry args={[0.026, 0.026, 0.86, 8]} />{look("steel", { metalness: 0.85, roughness: 0.35 })}</mesh>)}
  </>,
  cap: (look) => <>
    <mesh>{turned([[0, -0.1], [0.62, -0.1], [0.64, -0.06], [0.62, 0], [0.32, 0.13], [0.3, 0.17], [0, 0.17]], 56)}{look("foam", { roughness: 0.45, metalness: 0.15 })}</mesh>
    {ring(4, 0.46, 0.08, () => <mesh><cylinderGeometry args={[0.045, 0.045, 0.05, 6]} />{look("steel", { metalness: 0.85, roughness: 0.4 })}</mesh>)}
  </>,
  handle: (look) => <>
    <Wire look={look} r={0.038} points={[[-0.4, -0.12, 0], [-0.42, 0.1, 0], [-0.3, 0.38, 0], [0, 0.47, 0], [0.3, 0.38, 0], [0.42, 0.1, 0], [0.4, -0.12, 0]]} />
    <mesh position-y={0.465} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.075, 0.075, 0.34, 20]} />{look("ink", { roughness: 0.95 })}</mesh>
  </>,
};
