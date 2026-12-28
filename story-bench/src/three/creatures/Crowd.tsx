// A crowd that was crushed together and healed into one body. The story gives no shape or size: both are only a drawing.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { paint, wood } from "../paint.ts";
import { poseOf, type Pose } from "../pose.ts";
import { bake, rigOf, roughShapes } from "../rig.ts";

export const PEOPLE = 84;
const HALF = [2.5, 4.3, 2.1] as const, KINDS = 4;
const luck = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };
const smooth = (n: number) => { const k = Math.min(1, Math.max(0, n)); return k * k * (3 - 2 * k); };
/** Four ways to stand. Each is one shape with its own colours, and is drawn many times. */
function people(): THREE.BufferGeometry[] {
  const wood = paint("sail"), joint = paint("steel"), base = poseOf("classic", 0.7);
  const poses: Pose[] = [
    { ...base, shoulderL: [-1.5, 0, 0.2], shoulderR: [-1.2, 0, -0.3], elbowL: [-0.3, 0, 0] },
    { ...base, shoulderL: [-2.6, 0, 0.3], hipR: [-0.5, 0, 0], kneeR: [0.8, 0, 0] },
    { ...base, shoulderR: [-1.9, 0, -0.5], elbowR: [-0.6, 0, 0], neck: [0.1, 0.4, 0.3] },
    { ...base, shoulderL: [-0.4, 0, 0.9], shoulderR: [-0.3, 0, -0.9], hipL: [-0.4, 0, 0.15], kneeL: [0.6, 0, 0] },
  ];
  return poses.map((pose) => {
    const parts = bake(rigOf("human", 1), pose, roughShapes());
    const all = mergeGeometries((["body", "joint"] as const).map((k) => { const g = parts[k]!, n = g.attributes.position!.count, c = k === "body" ? wood : joint; g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); return g; }))!;
    return all.translate(0, -0.98, 0); // turns around the hips
  });
}
/** The healed mass between them: a soft, lumpy half ball that ends at the floor. */
function heap(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 72, 44), p = g.attributes.position!, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 9 + v.y * 5) * Math.sin(v.z * 8 - v.y * 7) + 0.03 * Math.sin(v.x * 17 + 2) * Math.sin(v.y * 19) * Math.sin(v.z * 15));
    p.setXYZ(i, v.x, Math.max(0, v.y), v.z);
  }
  g.computeVertexNormals();
  return g;
}
type Spot = { from: THREE.Vector3; to: THREE.Vector3; stand: THREE.Quaternion; lie: THREE.Quaternion; start: number };
const spots = (): Spot[] => Array.from({ length: PEOPLE }, (_, i) => {
  const up = (i + 0.5) / PEOPLE, a = i * 2.39996, r = Math.sqrt(1 - up * up);
  const out = new THREE.Vector3((Math.cos(a) * r) / HALF[0], up / HALF[1], (Math.sin(a) * r) / HALF[2]).normalize();
  const to = new THREE.Vector3(Math.cos(a) * r * HALF[0], Math.max(0.45, up * HALF[1]), Math.sin(a) * r * HALF[2]).addScaledVector(out, 0.05 + 0.18 * luck(i));
  // Most lie along the heap, face outward. Each is turned a different way.
  const along = new THREE.Vector3(luck(i + 7) - 0.5, 0.75, luck(i + 13) - 0.5).applyAxisAngle(out, (luck(i + 3) - 0.5) * 3.4).projectOnPlane(out).normalize(), across = new THREE.Vector3().crossVectors(along, out);
  // Nobody goes through the floor: feet reach 1 m from the hips, raised arms 1.35 m.
  to.y = Math.max(to.y, 0.3 + Math.abs(along.y) * (along.y > 0 ? 1 : 1.35));
  const col = i % 12, row = Math.floor(i / 12);
  return { to, lie: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, along, out)), start: luck(i + 21) * 0.35,
    from: new THREE.Vector3((col - 5.5) * 0.62 + (luck(i) - 0.5) * 0.25, 0.94, (row - 3) * 0.68 + (luck(i + 5) - 0.5) * 0.25), stand: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (luck(i + 9) - 0.5) * 1.6) };
});

export function Crowd({ amount, playing = false }: { amount: number; playing?: boolean }) {
  const invalidate = useThree((s) => s.invalidate), time = useRef(0), core = useRef<THREE.Mesh>(null), meshes = useRef<(THREE.InstancedMesh | null)[]>([]);
  const made = useMemo(() => ({ people: people(), spots: spots(), core: heap(), skin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, map: wood() }), healed: new THREE.MeshStandardMaterial({ roughness: 0.9, color: paint("ink-soft") }) }), []);
  useEffect(() => () => { made.people.forEach((g) => g.dispose()); made.core.dispose(); made.skin.dispose(); made.healed.dispose(); }, [made]);
  const settle = () => {
    const m = new THREE.Matrix4(), at = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color(), dark = paint("steel"), t = time.current;
    made.spots.forEach((s, i) => {
      const k = smooth((amount - s.start) / 0.65), mesh = meshes.current[i % KINDS], breath = playing ? Math.sin(t * 1.7 + s.to.x * 0.9) * 0.06 * k : 0;
      at.lerpVectors(s.from, s.to, k); at.x += breath; at.y += breath * 0.6 * Math.min(1, s.to.y / 2);
      q.slerpQuaternions(s.stand, s.lie, k);
      if (breath) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(t * 2.3 + i) * 0.07));
      mesh?.setMatrixAt(Math.floor(i / KINDS), m.compose(at, q, one));
      mesh?.setColorAt(Math.floor(i / KINDS), c.set("white").lerp(dark, k * (0.45 + 0.5 * luck(i + 31))));
    });
    for (const x of meshes.current) if (x) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; x.computeBoundingSphere(); }
    const k = smooth((amount - 0.35) / 0.65), sway = playing ? Math.sin(t * 1.7) * 0.03 : 0;
    core.current?.scale.set(HALF[0] * 0.95 * k * (1 + sway) + 0.001, HALF[1] * 0.96 * k * (1 - sway) + 0.001, HALF[2] * 0.95 * k + 0.001);
  };
  useEffect(() => { if (!playing) time.current = 0; settle(); invalidate(); }, [amount, playing]); // eslint-disable-line
  useFrame((_, delta) => { if (!playing) return; time.current += Math.min(delta, 0.05); settle(); invalidate(); }, -5);
  return <>{made.people.map((g, i) => <instancedMesh key={i} ref={(el) => { meshes.current[i] = el; }} args={[g, made.skin, PEOPLE / KINDS]} />)}<mesh ref={core} geometry={made.core} material={made.healed} /></>;
}
