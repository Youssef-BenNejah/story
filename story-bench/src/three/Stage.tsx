// The one 3D stage of the app. It draws only when something changes.
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { paint } from "./paint.ts";

/** What has to fit in the picture: the middle, and half of the width and the height. */
export type Frame = { middle: [number, number, number]; half: [number, number] };
export type Pin = { id: string; text: string; /** The name of the object, and a point on it. */ on: string; at: [number, number, number]; /** How far its side is from that point. The line ends there, so that it does not cross the model. */ reach?: number };
type Props = { say: string; frame: Frame; floor: number; /** Half of the width and the depth of the plate it stands on, and how far it is moved to the side. */ plate: [number, number, number?]; children: ReactNode; pins?: Pin[]; /** Beside the model with lines, or under it. */ pinned?: "sides" | "right" | "under"; chosen?: string | null; onPin?: (id: string) => void; shadow?: boolean; fallback: ReactNode; from?: [number, number, number] };

function canDraw(): boolean {
  try { return Boolean(document.createElement("canvas").getContext("webgl2")); } catch { return false; }
}
class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onFail(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

export default function Stage({ say, frame, floor, plate, children, pins = [], pinned = "sides", chosen = null, onPin, shadow = true, fallback, from = [0.42, 0.24, 1] }: Props) {
  const [works, setWorks] = useState(canDraw);
  const [view, setView] = useState({ turn: 0, closer: 1 });
  const box = useRef<HTMLDivElement>(null), layer = useRef<HTMLDivElement>(null);
  if (!works) return <div className="stage-flat"><p role="status">This browser cannot show 3D here, so this is the drawing.</p>{fallback}</div>;
  const turn = (by: number) => setView((v) => ({ ...v, turn: v.turn + by })), zoom = (by: number) => setView((v) => ({ ...v, closer: Math.min(2.2, Math.max(0.7, v.closer * by)) }));
  return (
    <div className="stage-box">
      <div className="stage" ref={box} role="img" aria-label={say}>
        <Guard onFail={() => setWorks(false)}>
          <Canvas frameloop="demand" flat dpr={[1, 2]} camera={{ fov: 30, near: 0.1, far: 80, position: from }} onCreated={({ gl }) => { gl.localClippingEnabled = true; }}>
            <Light />
            {children}
            <mesh rotation-x={-Math.PI / 2} position={[plate[2] ?? 0, floor - 0.004, 0]} scale={[plate[0], plate[1], 1]}><circleGeometry args={[1, 72]} /><meshBasicMaterial color={paint("hull")} /></mesh>
            {shadow && <ContactShadows position={[0, floor, 0]} scale={Math.max(...frame.half) * 3} far={frame.half[1] * 2} blur={2} opacity={0.7} resolution={512} />}
            <OrbitControls makeDefault enablePan={false} enableZoom={false} enableDamping={false} minPolarAngle={0.5} maxPolarAngle={1.62} />
            <Aim frame={frame} view={view} margin={pinned !== "under" && pins.length > 0} from={from} />
            <Pins layer={layer} pins={pins} mode={pinned} />
            <Count box={box} />
          </Canvas>
        </Guard>
        <div className="pins" ref={layer} aria-hidden="true" data-mode={pinned}>
          <svg fill="none">{pinned !== "under" && pins.map((p) => <path key={p.id} data-line={p.id} data-on={chosen === p.id} strokeLinecap="round" />)}</svg>
          {pins.map((p) => <span key={p.id} data-pin={p.id} data-on={chosen === p.id} onClick={onPin && (() => onPin(p.id))}>{p.text}</span>)}
        </div>
      </div>
      <div className="stage-tools">
        <button type="button" className="quiet" onClick={() => turn(-Math.PI / 6)}>Turn left</button><button type="button" className="quiet" onClick={() => turn(Math.PI / 6)}>Turn right</button>
        <button type="button" className="quiet" onClick={() => zoom(1.2)}>Closer</button><button type="button" className="quiet" onClick={() => zoom(1 / 1.2)}>Farther</button>
      </div>
    </div>
  );
}

function Light() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl), room = new RoomEnvironment(), map = maker.fromScene(room, 0.04);
    scene.environment = map.texture; scene.environmentIntensity = 0.35; invalidate();
    return () => { scene.environment = null; map.dispose(); maker.dispose(); room.dispose(); };
  }, [gl, scene, invalidate]);
  return <><directionalLight position={[4, 7, 6]} intensity={1.55} /><directionalLight position={[-6, 3, 2]} intensity={0.35} /></>;
}

/** Keeps the whole thing in the picture, from the side I turned it to. */
function Aim({ frame, view, margin, from }: { frame: Frame; view: { turn: number; closer: number }; margin: boolean; from: [number, number, number] }) {
  const { camera, size, invalidate } = useThree(), controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const turned = useRef(0), first = useRef(true);
  const [mx, my, mz] = frame.middle, [hw, hh] = frame.half;
  useEffect(() => {
    if (!controls) return;
    const middle = new THREE.Vector3(mx, my, mz), lens = Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360);
    const free = margin && size.width >= 640 ? (size.width - 330) / size.width : 0.94; // room for the names at the sides
    const far = (Math.max(hh / lens / 0.92, hw / (lens * (size.width / size.height) * free)) + hw * 0.35) / view.closer;
    const way = first.current ? new THREE.Vector3(...from) : camera.position.clone().sub(controls.target);
    first.current = false;
    way.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), view.turn - turned.current);
    turned.current = view.turn;
    camera.position.copy(middle).addScaledVector(way, far);
    controls.target.copy(middle); controls.update(); invalidate();
  }, [controls, camera, size.width, size.height, mx, my, mz, hw, hh, view, margin, invalidate]); // eslint-disable-line
  return null;
}

const spot = new THREE.Vector3(), aside = new THREE.Vector3();
/** Puts the names beside the model, in the order of the things they name, so that they never cover it. */
function Pins({ layer, pins, mode }: { layer: { current: HTMLDivElement | null }; pins: Pin[]; mode: "sides" | "right" | "under" }) {
  const found = useRef(new Map<string, THREE.Object3D>());
  useEffect(() => found.current.clear(), [pins]);
  useFrame(({ camera, scene, size }) => {
    const root = layer.current;
    if (!root || root.offsetParent === null) return;
    root.dataset.placed = "true";
    camera.updateMatrixWorld();
    const all = pins.flatMap((p) => {
      let thing = found.current.get(p.id);
      if (!thing?.parent) { thing = scene.getObjectByName(p.on); if (thing) found.current.set(p.id, thing); }
      const el = root.querySelector<HTMLElement>(`[data-pin="${p.id}"]`);
      if (!thing || !el) return [];
      thing.updateWorldMatrix(true, false);
      spot.set(...p.at).applyMatrix4(thing.matrixWorld).project(camera);
      const x = (spot.x / 2 + 0.5) * size.width;
      aside.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(p.reach ?? 0).add(spot.set(...p.at).applyMatrix4(thing.matrixWorld));
      const reach = Math.abs((aside.project(camera).x / 2 + 0.5) * size.width - x);
      spot.project(camera);
      return [{ p, el, reach, x: (spot.x / 2 + 0.5) * size.width, y: (0.5 - spot.y / 2) * size.height, w: el.offsetWidth, h: el.offsetHeight, top: 0 }];
    });
    if (mode === "under") {
      // A name that would touch another one goes to a lower line.
      const rows: number[] = [];
      for (const a of [...all].sort((p, q) => p.x - q.x)) {
        const x = Math.max(4, Math.min(a.x - a.w / 2, size.width - a.w - 4));
        let row = rows.findIndex((end) => x > end + 6); if (row < 0) row = rows.length;
        rows[row] = x + a.w;
        a.el.style.transform = `translate(${x}px, ${Math.min(a.y, size.height - a.h * 2) + row * a.h}px)`;
      }
      return;
    }
    const byX = [...all].sort((a, b) => a.x - b.x), leftOnes = new Set(mode === "right" ? [] : byX.slice(0, Math.ceil(byX.length / 2)));
    for (const left of [true, false]) {
      const side = all.filter((a) => leftOnes.has(a) === left).sort((a, b) => a.y - b.y);
      let y = 12;
      for (const a of side) { a.top = Math.max(a.y - a.h / 2, y); y = a.top + a.h + 6; }
      const over = y - 6 - (size.height - 12);
      if (over > 0) { let limit = size.height - 12; for (const a of [...side].reverse()) { a.top = Math.min(a.top, limit - a.h); limit = a.top - 6; } }
      for (const a of side) {
        const x = left ? 16 : size.width - 16 - a.w, edge = left ? x + a.w + 6 : x - 6, mid = a.top + a.h / 2;
        a.el.style.transform = `translate(${x}px, ${a.top}px)`;
        root.querySelector(`[data-line="${a.p.id}"]`)?.setAttribute("d", `M${edge} ${mid}H${edge + (left ? 14 : -14)}L${a.x + (left ? -a.reach : a.reach)} ${a.y}h0`);
      }
    }
  });
  return null;
}

/** For the tests: how often it draws, and how much work one picture is. */
function Count({ box }: { box: { current: HTMLDivElement | null } }) {
  const frames = useRef(0), gl = useThree((s) => s.gl);
  useMemo(() => { gl.info.autoReset = false; }, [gl]);
  useFrame(() => { const el = box.current; if (el) { el.dataset.frames = String(++frames.current); el.dataset.calls = String(gl.info.render.calls); } gl.info.reset(); }, -10);
  return null;
}
