// The wooden figure as data: its bones, and the pieces that hang on each. The page moves it, the size line bakes it.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Body3D } from "../data/objects.ts";
import type { Joint, Pose } from "./pose.ts";

export type V3 = [number, number, number];
/** body: wood. joint: balls. grown: what healed over a wound. wet: what soaked it. */
export type Kind = "body" | "joint" | "grown" | "wet";
export type Piece = { geo: Geo; kind: Kind; at?: V3; turn?: V3; size?: V3; head?: true };
export type Bone = { id: string; joint?: Joint; at: V3; pieces: Piece[]; kids: Bone[] };

const profile = (points: [number, number][], fine: number) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(Math.round(18 * fine)), Math.round(28 * fine));
/** A limb that hangs down from its joint, thicker in the middle. */
const limb = (long: number, top: number, belly: number, end: number, fine: number) => profile([[0.001, 0], [top, -long * 0.06], [belly, -long * 0.35], [end, -long * 0.93], [0.001, -long]], fine);
/** A rough lump. Always the same shape for the same number. */
export function lump(seed: number, detail = 1): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position!, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const h = Math.sin(Math.round(v.x * 50) * 12.99 + Math.round(v.y * 50) * 78.23 + Math.round(v.z * 50) * 37.72 + seed * 9.1) * 43758.5;
    v.multiplyScalar(0.8 + (h - Math.floor(h)) * 0.42); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const make = (f: number) => ({
  ball: new THREE.SphereGeometry(1, Math.round(24 * f), Math.round(16 * f)),
  head: profile([[0.001, -0.02], [0.05, -0.005], [0.082, 0.07], [0.098, 0.15], [0.078, 0.225], [0.001, 0.255]], f),
  neck: new THREE.CylinderGeometry(0.042, 0.052, 0.1, Math.round(20 * f)),
  chest: profile([[0.001, -0.01], [0.1, 0.005], [0.15, 0.12], [0.185, 0.25], [0.13, 0.335], [0.001, 0.355]], f),
  hips: profile([[0.001, -0.12], [0.09, -0.1], [0.155, -0.02], [0.13, 0.05], [0.001, 0.07]], f),
  upperArm: limb(0.27, 0.04, 0.05, 0.034, f), foreArm: limb(0.24, 0.034, 0.042, 0.024, f), hand: limb(0.17, 0.022, 0.04, 0.022, f),
  thigh: limb(0.4, 0.062, 0.078, 0.046, f), shin: limb(0.38, 0.044, 0.056, 0.03, f), foot: profile([[0.001, 0], [0.036, 0.03], [0.045, 0.14], [0.036, 0.24], [0.001, 0.265]], f),
  /** A drop that hangs from the wood. */
  drop: profile([[0.001, 0.03], [0.012, 0], [0.005, -0.25], [0.004, -0.5], [0.009, -0.72], [0.0125, -0.86], [0.009, -0.96], [0.001, -1]], f),
  /** Two tight cords, from joint to joint. */
  cords: mergeGeometries([-1, 1].map((s) => new THREE.CylinderGeometry(0.01, 0.01, 1, 8).translate(0.045 * s, -0.5, 0.02)))!,
  lump1: lump(1), lump2: lump(2), lump3: lump(3), lump4: lump(4),
});
export type Shapes = ReturnType<typeof make>;
export type Geo = keyof Shapes;
let fine: Shapes | null = null, rough: Shapes | null = null;
export const shapes = () => (fine ??= make(1));
/** Fewer corners, for a crowd. */
export const roughShapes = () => (rough ??= make(0.36));

type Grown = [seed: 1 | 2 | 3 | 4, at: V3, size: V3, turn?: V3];
/** Bone that grew over healed wounds. The story does not say where, so the places are only a drawing. */
const BONE: Record<string, Grown[]> = {
  head: [[1, [0.06, 0.19, 0.02], [0.06, 0.075, 0.075]]],
  chest: [[2, [0.1, 0.25, 0.07], [0.1, 0.09, 0.05], [0, 0.5, 0.2]], [3, [-0.07, 0.15, 0.09], [0.085, 0.1, 0.035], [0, -0.3, 0]], [1, [0, 0.27, -0.1], [0.13, 0.1, 0.045]]],
  hips: [[4, [-0.11, -0.01, 0.05], [0.07, 0.08, 0.05]]],
  upperArmL: [[3, [0.02, 0.0, 0], [0.085, 0.075, 0.085]]], upperArmR: [[2, [-0.02, 0.01, 0], [0.09, 0.08, 0.09]]],
  foreArmL: [[1, [0.02, -0.12, 0.015], [0.052, 0.115, 0.055]]], foreArmR: [[4, [-0.015, -0.1, 0.02], [0.055, 0.12, 0.055]]],
  thighL: [[2, [0.03, -0.17, 0.035], [0.065, 0.13, 0.055]]], thighR: [[3, [-0.035, -0.24, 0.03], [0.06, 0.1, 0.055]]],
  shinL: [[4, [0, -0.15, 0.035], [0.05, 0.13, 0.04]]], shinR: [[1, [0, -0.17, 0.035], [0.055, 0.14, 0.042]]],
};
/** Places where the body was repaired, but badly. */
const MENDED: Record<string, Grown[]> = {
  head: [[3, [-0.07, 0.13, 0.03], [0.035, 0.055, 0.055]]], chest: [[1, [0.09, 0.12, 0.075], [0.06, 0.085, 0.025], [0, 0.5, 0.5]]],
  foreArmL: [[2, [0.018, -0.1, 0.01], [0.036, 0.055, 0.038]]], upperArmR: [[4, [-0.02, -0.15, 0.01], [0.042, 0.05, 0.045]]], thighR: [[1, [-0.03, -0.2, 0.03], [0.055, 0.075, 0.055]]], shinL: [[3, [0.01, -0.2, 0.02], [0.042, 0.06, 0.042]]],
};
/** Drops: where they hang, and how long and thick they are. */
const DROPS: Record<string, [at: V3, long: number, thick: number][]> = {
  head: [[[0.02, 0.0, 0.07], 0.12, 0.9], [[-0.05, 0.03, 0.05], 0.08, 0.7]], chest: [[[0.09, 0.06, 0.08], 0.15, 1], [[-0.06, 0.02, 0.075], 0.2, 1.1], [[0.02, 0.02, -0.07], 0.14, 0.9]], hips: [[[0.05, -0.1, 0.06], 0.13, 0.9]],
  foreArmL: [[[0.02, -0.08, -0.03], 0.17, 0.9], [[0, -0.17, -0.02], 0.2, 1]], foreArmR: [[[-0.02, -0.1, -0.03], 0.19, 1]], upperArmL: [[[0.02, -0.2, -0.03], 0.12, 0.8]],
  handL: [[[0.0, -0.15, 0.0], 0.17, 1.1]], handR: [[[0.0, -0.15, 0.01], 0.13, 1]], shinL: [[[0, -0.08, 0.05], 0.12, 0.8]], thighR: [[[-0.03, -0.2, 0.065], 0.15, 0.9]],
};

/** The figure of a type. `amount` goes from a normal person (0) to that type (1). */
export function rigOf(type: Body3D, amount: number): Bone {
  const a = type === "fast" ? amount : 0, thin = 1 - 0.4 * a, long = 1 + 0.17 * a, ball = 1 - 0.22 * a;
  const grown = (on: string): Piece[] => amount <= 0.01 ? [] : [
    ...((type === "rock" ? BONE : type === "classic" ? MENDED : {})[on] ?? []).map(([seed, at, size, turn]): Piece => ({ geo: `lump${seed}`, kind: "grown", at, turn, size: size.map((v) => v * (0.25 + 0.75 * amount)) as V3 })),
    ...(type === "chemical" ? DROPS[on] ?? [] : []).map(([at, l, t]): Piece => ({ geo: "drop", kind: "wet", at, size: [t * 1.7, l * 1.15 * amount, t * 1.7] })),
  ];
  const joint = (r: number): Piece => ({ geo: "ball", kind: "joint", size: [r * ball, r * ball, r * ball] });
  const part = (geo: Geo, on: string, length: number): Piece[] => [{ geo, kind: "body", size: [thin, long, thin] }, ...(a > 0.01 ? [{ geo: "cords" as const, kind: "joint" as const, size: [0.9, length * long, 1] as V3 }] : []), ...grown(on)];
  const side = (s: "L" | "R", k: 1 | -1): { arm: Bone; leg: Bone } => ({
    arm: { id: `arm${s}`, joint: `shoulder${s}`, at: [0.215 * k * (1 - 0.2 * a), 0.285, 0], pieces: [joint(0.052), ...part("upperArm", `upperArm${s}`, 0.27)], kids: [
      { id: `elbow${s}`, joint: `elbow${s}`, at: [0, -0.29 * long, 0], pieces: [joint(0.037), ...part("foreArm", `foreArm${s}`, 0.24)], kids: [
        { id: `wrist${s}`, joint: `wrist${s}`, at: [0, -0.255 * long, 0], pieces: [joint(0.027), { geo: "hand", kind: "body", at: [0, -0.012, 0], size: [0.6 * thin, long, 1.05 * thin] }, ...grown(`hand${s}`)], kids: [] }] }] },
    leg: { id: `leg${s}`, joint: `hip${s}`, at: [0.092 * k * (1 - 0.15 * a), -0.075, 0], pieces: [joint(0.062), ...part("thigh", `thigh${s}`, 0.4)], kids: [
      { id: `knee${s}`, joint: `knee${s}`, at: [0, -0.42 * long, 0], pieces: [joint(0.049), ...part("shin", `shin${s}`, 0.38)], kids: [
        { id: `ankle${s}`, joint: `ankle${s}`, at: [0, -0.4 * long, 0], pieces: [joint(0.035), { geo: "foot", kind: "body", at: [0, -0.05, -0.075], turn: [Math.PI / 2, 0, 0], size: [1 - 0.2 * a, 1, 0.78] }], kids: [] }] }] },
  });
  const L = side("L", 1), R = side("R", -1), slim = 1 - 0.28 * a;
  return { id: "hips", at: [0, 0.98, 0], pieces: [{ geo: "hips", kind: "body", size: [slim, 1, 0.72 * slim] }, ...grown("hips")], kids: [L.leg, R.leg,
    { id: "spine", joint: "spine", at: [0, 0.1, 0], pieces: [joint(0.088)], kids: [
      { id: "chest", at: [0, 0.07, 0], pieces: [{ geo: "chest", kind: "body", size: [slim, 1, 0.62 * slim] }, ...grown("chest")], kids: [L.arm, R.arm,
        { id: "neck", joint: "neck", at: [0, 0.36, 0], pieces: [{ geo: "neck", kind: "joint", at: [0, 0.03 + 0.02 * a, 0], size: [thin, long, thin] }], kids: [
          { id: "head", at: [0, 0.09 + 0.03 * a, 0], pieces: [{ geo: "head", kind: "body", size: [0.86 * (1 - 0.14 * a), 1, 1 - 0.1 * a], head: true }, ...grown("head")], kids: [] }] }] }] }] };
}

const place = (at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0], size: V3 = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size));
/** One still figure as one shape for each kind of paint, so that many figures draw fast. */
export function bake(rig: Bone, pose: Pose, from: Shapes = shapes()): Partial<Record<Kind, THREE.BufferGeometry>> {
  const all: Partial<Record<Kind, THREE.BufferGeometry[]>> = {};
  const walk = (b: Bone, parent: THREE.Matrix4) => {
    const here = parent.clone().multiply(place(b.at, b.joint && pose[b.joint]));
    for (const p of b.pieces) (all[p.kind] ??= []).push(from[p.geo].clone().applyMatrix4(here.clone().multiply(place(p.at, p.turn, p.size))));
    b.kids.forEach((k) => walk(k, here));
  };
  walk(rig, new THREE.Matrix4());
  return Object.fromEntries(Object.entries(all).map(([k, list]) => { const g = mergeGeometries(list)!; list.forEach((x) => x.dispose()); return [k, g]; }));
}
