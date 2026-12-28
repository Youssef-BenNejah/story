// How the wooden figure stands and walks. Angles only, so that it can be tested without 3D.
import type { Body3D as Kind3D } from "../data/objects.ts";

export const JOINTS = ["spine", "neck", "shoulderL", "shoulderR", "elbowL", "elbowR", "wristL", "wristR", "hipL", "hipR", "kneeL", "kneeR", "ankleL", "ankleR"] as const;
export type Joint = (typeof JOINTS)[number];
export type Pose = Record<Joint, [number, number, number]>;
type Part = Partial<Pose>;

const STAND: Part = { shoulderL: [0, 0, 0.1], shoulderR: [0, 0, -0.1], elbowL: [-0.12, 0, 0], elbowR: [-0.12, 0, 0] };
const TYPE: Record<Kind3D, Part> = {
  human: STAND,
  classic: { spine: [0.26, 0.05, 0.07], neck: [0.22, -0.1, -0.3], shoulderL: [-0.3, 0, 0.12], shoulderR: [0.02, 0, -0.02], elbowL: [-0.5, 0, 0], elbowR: [-0.15, 0, 0], wristL: [0.5, 0, 0], wristR: [0.25, 0, 0], hipL: [-0.12, 0, 0.03], hipR: [0.06, 0, -0.05], kneeL: [0.24, 0, 0], kneeR: [0.12, 0, 0] },
  rock: { spine: [-0.03, 0, 0], neck: [0.1, 0, 0], shoulderL: [-0.06, 0, 0.36], shoulderR: [-0.06, 0, -0.36], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], hipL: [0, 0, 0.11], hipR: [0, 0, -0.11] },
  chemical: { spine: [0.14, 0, -0.03], neck: [0.3, 0.05, 0.08], shoulderL: [-0.12, 0, 0.42], shoulderR: [-0.05, 0, -0.34], elbowL: [-0.35, 0, -0.18], elbowR: [-0.22, 0, 0.12], wristL: [0.15, 0, 0], wristR: [0.1, 0, 0], hipL: [-0.05, 0, 0.06], hipR: [0.03, 0, -0.06], kneeL: [0.14, 0, 0], kneeR: [0.1, 0, 0] },
  fast: { spine: [0.52, 0, 0], neck: [-0.42, 0, 0], shoulderL: [0.75, 0, 0.12], shoulderR: [-0.95, 0, -0.1], elbowL: [-0.95, 0, 0], elbowR: [-1.05, 0, 0], hipL: [-0.95, 0, 0.02], hipR: [0.5, 0, -0.02], kneeL: [0.95, 0, 0], kneeR: [0.55, 0, 0] },
};
/** One step cycle. `turn` goes from 0 to 1 and starts again. */
function step(type: Kind3D, turn: number): Part {
  const a = turn * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
  if (type === "rock") return { hipL: [-0.17 * s, 0, 0], hipR: [0.17 * s, 0, 0], spine: [0, 0.05 * s, 0.085 * c], neck: [0, 0, -0.05 * c], shoulderL: [0.09 * s, 0, 0], shoulderR: [-0.09 * s, 0, 0] };
  // The running pose is already one end of the step, so the run swings back from it and returns.
  if (type === "fast") { const k = (c - 1) / 2; return { hipL: [-1.45 * k, 0, 0], hipR: [1.45 * k, 0, 0], kneeL: [0.4 * k + 0.45 * Math.max(0, -s), 0, 0], kneeR: [-0.4 * k + 0.45 * Math.max(0, s), 0, 0], shoulderL: [1.7 * k, 0, 0], shoulderR: [-1.7 * k, 0, 0], spine: [0, 0.1 * s, 0] }; }
  const bend = (n: number) => 0.55 * Math.max(0, n);
  return { hipL: [-0.4 * s, 0, 0], hipR: [0.4 * s, 0, 0], kneeL: [bend(c), 0, 0], kneeR: [bend(-c), 0, 0], spine: [0.02 * c, 0.09 * s, 0.03 * c], neck: [0, 0, 0.05 * s], shoulderL: [0.14 * s, 0, 0], shoulderR: [-0.2 * s, 0, 0] };
}
/** `amount` goes from a normal person (0) to this type (1). `turn` is null while it stands still. */
export function poseOf(type: Kind3D, amount: number, turn: number | null = null): Pose {
  const walk = turn === null ? {} : step(type, turn), out = {} as Pose;
  for (const j of JOINTS) out[j] = [0, 1, 2].map((i) => { const from = STAND[j]?.[i] ?? 0, to = TYPE[type][j]?.[i] ?? 0; return from + (to - from) * amount + ((walk as Part)[j]?.[i] ?? 0); }) as [number, number, number];
  // The sole follows the ground, as far as the ankle still bends.
  const bends = type === "rock" ? 1 - amount * 0.5 : 1;
  for (const s of ["L", "R"] as const) out[`ankle${s}`] = [-(out[`hip${s}`][0] + out[`knee${s}`][0]) * bends, 0, -out[`hip${s}`][2]];
  return out;
}
export const PACE: Record<Kind3D, number> = { human: 0.8, classic: 0.55, rock: 0.42, chemical: 0.5, fast: 1.7 };
