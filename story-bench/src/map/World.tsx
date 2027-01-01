// The drawn land with the exact street. Loaded only by the map. It draws when something moves, and rests when nobody looks.
import { MapControls } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Component, memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type ReactNode, type Ref, type RefObject } from "react";
import * as THREE from "three";
import { boxOf, HOUSE_CARD, roofOf, type Atlas, type Building, type Eye, type Point } from "../data/atlas.ts";
import { calm, hover, useHover } from "./hover.ts";
import { chance, drape, ground, inland, spread, SPREAD, beside, drawnGround } from "./land.ts";
import { boat, house, INKS, landmark, LAMPS, laundry, stones, tree, type Made } from "./shapes.ts";

export type View = { e: number; n: number; far: number; turn: number; tilt: number };
export type Pin = { id: string; at: Point; /** Small numbers get their room first. */ rank: number; far: boolean; kind: "stop" | "eye" | "flag"; /** Where it stands when the whole city is in the picture. */ wide?: Point; /** For a camera: a point in front of it. */ to?: Point };
export type Api = { fly: (to: Partial<View>, ms?: number) => void; view: () => View; look: (eye: Eye, done: () => void) => void; back: () => void };
type Props = { api: Ref<Api>; atlas: Atlas; pins: Pin[]; layer: RefObject<HTMLDivElement | null>; start: View; night: boolean; before: boolean; shaft: boolean; ways: boolean; chosen: string | null; mark: { at: Point; sure: boolean } | null; open: boolean; /** How much of the picture a sheet covers, in points: from the right, and from below. */ cover: [number, number]; lines: { a: Point; b: Point; free: boolean }[]; stains: { id: string; at: Point }[]; clickable: (building: string) => boolean; onHouse: (building: string) => void; onGround: () => void; onMove: (v: View, settled: boolean) => void; onFail: () => void };

const V = (p: Point, up = 0) => new THREE.Vector3(p.e, p.h + up, -p.n);
export const LIMIT = { near: 9, far: 9500, flat: 0.02, low: 1.52 };
const time = { value: 0 }, dark = { value: 0 }, away = { value: 200 };
const NOISE = `float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return nn(p)*.5+nn(p*2.13+7.)*.3+nn(p*4.37+3.)*.2;}`;
/** Adds the place in the world to a simple material, and lets `body` change its colour. */
function painted(body: string, more: { head?: string; move?: string; light?: string } = {}, options: THREE.MeshLambertMaterialParameters = {}) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...options });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: time, uDark: dark, uAway: away });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt;varying vec3 vUp;uniform float uTime;uniform float uAway;${more.head ?? ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${more.move ?? ""}\nvec4 wAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwAt=instanceMatrix*wAt;\n#endif\nvAt=(modelMatrix*wAt).xyz;vUp=normal;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt;varying vec3 vUp;uniform float uTime;uniform float uDark;uniform float uAway;${(more.head ?? "").replaceAll(/attribute [^;]+;/g, "")}${NOISE}`).replace("#include <color_fragment>", `#include <color_fragment>\n${body}`).replace("#include <opaque_fragment>", `${more.light ?? ""}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => body + (more.move ?? "") + (more.light ?? "");
  return m;
}
const PLASTER = "float w=fb(vAt.xy*.9+vAt.zy*.9);float s=fb(vAt.xz*3.1+vAt.y*2.3);diffuseColor.rgb*=.86+.2*w+.1*s*smoothstep(160.,40.,uAway);";
// Land without a place of the story is grey, as on an old map. The edge is fixed, so it tells a reader nothing.
const LAND = `vec2 q=vAt.xz;float a=fb(q*.012),b=fb(q*.09+4.),c=fb(q*.7)*smoothstep(700.,120.,uAway)+.5*smoothstep(120.,700.,uAway);float steep=1.-vUp.y;
vec3 grass=mix(vec3(.17,.33,.09),vec3(.42,.52,.14),a*.7+b*.5);grass=mix(grass,vec3(.60,.58,.22),smoothstep(.62,.8,b)*.55);grass*=.78+.44*c;
vec3 wood=mix(vec3(.07,.20,.08),vec3(.16,.31,.10),b)*(.75+.5*c);grass=mix(grass,wood,smoothstep(.42,.62,fb(q*.0042+2.)+vAt.y*.0008)*smoothstep(150.,420.,length(q-vec2(0.,-50.))));
vec3 rock=mix(vec3(.46,.34,.22),vec3(.74,.60,.42),fb(vec2(vAt.y*1.1+q.x*.12,q.y*.12)))*(.75+.4*c);float r=smoothstep(.055,.15,steep+.06*(b-.5))*smoothstep(2600.,500.,uAway)+smoothstep(.16,.42,steep)*smoothstep(500.,3000.,uAway);
vec3 col=mix(grass,rock,clamp(r,0.,1.));col=mix(vec3(.80,.68,.46)*(.85+.25*c),col,smoothstep(.12,.75,vAt.y+b*.5));
float city=max(smoothstep(520.,300.,length(q-vec2(2640.,-470.))),smoothstep(330.,200.,length((q-vec2(850.,-735.))*vec2(1.,.9))));col=mix(col,vec3(.66,.60,.48)*(.8+.35*c),city*.8*smoothstep(.45,.2,steep));
float g=smoothstep(2500.,3300.,length((q-vec2(1250.,-950.))*vec2(.86,1.))+(a-.5)*700.);float l=dot(col,vec3(.3,.59,.11));col=mix(col,vec3(l*1.05+.05),g*.92);diffuseColor.rgb=col;`;
const WATER = `vec2 q=vAt.xz;float z=clamp(uAway/220.,1.,26.);float d=-vShore;float a=fb(q*.02/z+uTime*.015),b=fb(q*vec2(.10,.24)/z+vec2(uTime*.05,uTime*.11));
vec3 col=mix(vec3(.16,.60,.60),vec3(.045,.30,.42),smoothstep(0.,26.*z,d+a*10.*z));col=mix(col,vec3(.02,.16,.27),smoothstep(30.*z,170.*z,d+a*60.*z));
float w=smoothstep(.70,.745,b)*smoothstep(.83,.78,b);col+=vec3(.30,.42,.42)*w*.55;float edge=abs(fract((d+b*3.*z)/(5.*z)-uTime*.07)-.5);col=mix(col,vec3(.86,.95,.92),smoothstep(.075,.03,edge)*smoothstep(11.*z,0.,d)*.75);col=mix(col,vec3(.9,.97,.94),smoothstep(1.1*z,0.,d)*.8);
float g=smoothstep(2500.,3300.,length((q-vec2(1250.,-950.))*vec2(.86,1.))+(a-.5)*700.);float l=dot(col,vec3(.3,.59,.11));diffuseColor.rgb=mix(col,vec3(l*.9+.16),g*.8);`;

// The road and the track get wider when I am far, so that I can always follow them. Both lie a little above the land.
const WIDE = (thin: number, by: number, most: number) => `vAcross=across;vRun=run;float wide=clamp(uAway/${by}.,${thin.toFixed(2)},${most}.);transformed.xz+=side*across*wide;transformed.y+=.05+uAway*.002;`, LINE = "attribute vec2 side;attribute float across;attribute float run;varying float vAcross;varying float vRun;";
const ROAD = "float w=abs(vAcross),f=smoothstep(200.,900.,uAway),k=fb(vAt.xz*.8);vec3 stone=mix(vec3(.66,.61,.50)*(.8+.4*k),vec3(1.,.96,.84),f);diffuseColor.rgb=mix(stone,vec3(.34,.25,.18),smoothstep(.74,.84,w));";
const TRACK = "float w=abs(vAcross),z=max(1.,uAway/90.),t=step(.45,fract(vRun/(1.1*z))),f=smoothstep(200.,900.,uAway);vec3 bed=mix(vec3(.50,.44,.36),vec3(.95,.90,.78),f);vec3 col=mix(bed,mix(vec3(.28,.19,.13),vec3(.13,.17,.17),f),t*step(w,mix(.86,1.,f)));float rail=smoothstep(.07,.04,abs(w-.55))*(1.-f);col=mix(col,vec3(.72,.74,.74),rail);diffuseColor.rgb=mix(col,vec3(.13,.17,.17),f*step(.72,w));";

/** The materials of one map. */
function materials() {
  return {
    wall: painted(PLASTER, {}, { vertexColors: true }),
    stone: painted("float k=fb(vAt.xz*1.7+vAt.y);diffuseColor.rgb*=.74+.42*k;"),
    cloth: painted("", { move: "float sway=max(0.,1.-fract(position.y*.01));transformed.z+=sin(uTime*1.7+position.x*1.3+position.z)*.16*(color.r>.2?1.:0.);" }, { vertexColors: true }),
    leaf: painted("diffuseColor.rgb*=.8+.4*fb(vAt.xz*.8+vAt.y);float g=smoothstep(2500.,3300.,length((vAt.xz-vec2(1250.,-950.))*vec2(.86,1.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))*1.1),g*.9);", {}, { vertexColors: true }),
    land: painted(LAND, {}, { side: THREE.FrontSide }),
    water: painted(WATER, { head: "attribute float shore;varying float vShore;", move: "vShore=shore;" }, { side: THREE.FrontSide }),
    road: painted(ROAD, { head: LINE, move: WIDE(1.3, 240, 25) }, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    track: painted(TRACK, { head: LINE, move: WIDE(1.6, 330, 17) }, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }),
    ink: new THREE.LineBasicMaterial({ color: INKS.ink, transparent: true, opacity: 0.75 }),
    lit: new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFC25E") }),
    glass: new THREE.MeshLambertMaterial({ color: "#BFD8DE", transparent: true, opacity: 0.45, depthWrite: false }),
  };
}
type Paints = ReturnType<typeof materials>;

class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onFail(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

export default function World(p: Props) {
  const paints = useMemo(materials, []), box = useRef<HTMLDivElement>(null);
  useEffect(() => () => { for (const m of Object.values(paints)) m.dispose(); }, [paints]);
  const named = useMemo(() => p.atlas.buildings, [p.atlas.buildings]), line = (id: string) => p.atlas.lines.find((l) => l.id === id)?.points ?? null;
  const road = useMemo(() => line("lane"), [p.atlas.lines]), track = useMemo(() => line("funicular"), [p.atlas.lines]); // eslint-disable-line
  return (
    <div ref={box} className="map-world">
      <Guard onFail={p.onFail}>
        <Canvas shadows="percentage" frameloop="demand" flat dpr={[1, 1.75]} camera={{ fov: 32, near: 1, far: 30000 }} onPointerMissed={p.onGround} onCreated={({ gl }) => { gl.domElement.addEventListener("webglcontextlost", p.onFail, { once: true }); gl.domElement.setAttribute("aria-hidden", "true"); }}>
          <Sky night={p.night} redraw={`${p.before}${p.night}`} />
          <Land paints={paints} />
          <Street paints={paints} before={p.before} night={p.night} />
          {named.map((b) => <House key={b.id} building={b} paints={paints} night={p.night} before={p.before} chosen={p.chosen} open={p.open} all={named} clickable={p.clickable(b.id)} onHouse={p.onHouse} />)}
          <Far paints={paints} night={p.night} />
          {road && <Ribbon points={road} paint={paints.road} />}
          {track && <Funicular points={track} paints={paints} night={p.night} />}
          <Trees paints={paints} road={road} track={track} />
          <Clouds night={p.night} />
          {p.ways && p.atlas.lines.filter((l) => !["street", "brick-strip", "lift-tunnel", "lane", "funicular"].includes(l.id)).map((l) => <Way key={l.id} points={l.points} />)}
          {p.shaft && <Shaft />}
          {p.mark && <Mark at={p.mark.at} sure={p.mark.sure} />}
          {p.lines.map((l, i) => <Ray key={i} {...l} />)}
          {p.stains.map((s) => <Stain key={s.id} at={s.at} />)}
          <Hand layer={p.layer} api={p.api} start={p.start} onMove={p.onMove} paints={paints} cover={p.cover} />
          <Pins pins={p.pins} layer={p.layer} cover={p.cover} />
          <Ticker box={box} />
        </Canvas>
      </Guard>
    </div>
  );
}

/** The sea, the laundry and the clouds move a little: 30 pictures a second, and none at all when nobody looks. */
function Ticker({ box }: { box: RefObject<HTMLDivElement | null> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (calm()) return;
    let seen = true; const eye = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; }); if (box.current) eye.observe(box.current);
    const t = setInterval(() => { if (seen && !document.hidden) invalidate(); }, 33);
    return () => { clearInterval(t); eye.disconnect(); };
  }, [invalidate, box]);
  useFrame((_, d) => { if (!calm()) time.value = (time.value + Math.min(d, 0.1)) % 3600; });
  return null;
}

function Sky({ night, redraw }: { night: boolean; redraw: string }) {
  const { gl, scene, invalidate } = useThree(), sun = useRef<THREE.DirectionalLight>(null);
  useEffect(() => { dark.value = night ? 1 : 0; scene.background = new THREE.Color(night ? "#0B1626" : "#BFE0DF"); scene.fog = new THREE.Fog(night ? "#0B1626" : "#CFE5DF", 9000, 26000); invalidate(); }, [night, scene, invalidate]);
  // Nothing that throws a shadow moves, so the shadows are drawn once.
  useEffect(() => { const l = sun.current!; l.target.position.set(0, 8, -50); l.target.updateMatrixWorld(); gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; invalidate(); }, [gl, redraw, invalidate]);
  return <>
    <hemisphereLight args={night ? ["#7FA2DC", "#22304A", 1.5] : ["#DDF0FF", "#8A7A52", 1.55]} />
    <directionalLight ref={sun} castShadow position={[-62, 96, 16]} color={night ? "#8FB0E8" : "#FFE9BF"} intensity={night ? 0.9 : 2.35} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.12}>
      <orthographicCamera attach="shadow-camera" args={[-85, 85, 75, -75, 10, 260]} />
    </directionalLight>
  </>;
}

/** The land and the water share one net of points: small cells at the street, wide ones far away. */
const Land = memo(function Land({ paints }: { paints: Paints }) {
  const { land, water } = useMemo(() => {
    const k = SPREAD.cells + 1, xs = Array.from({ length: k }, (_, i) => spread(i)), a = new Float32Array(k * k * 3), w = new Float32Array(k * k * 3), up = new Float32Array(k * k * 3), shore = new Float32Array(k * k), dry: number[] = [], wet: number[] = [];
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const e = xs[i]!, n = xs[j]! + SPREAD.middle, d = inland(e, n), o = j * k + i; a.set([e, ground(e, n, d), -n], o * 3); w.set([e, -1.2, -n], o * 3); up.set([0, 1, 0], o * 3); shore[o] = d; }
    for (let j = 0; j < k - 1; j++) for (let i = 0; i < k - 1; i++) { const o = j * k + i, q = [o, o + 1, o + k, o + k + 1] as const, f = [q[0], q[1], q[2], q[1], q[3], q[2]], ds = q.map((x) => shore[x]!); if (Math.max(...ds) > -12) dry.push(...f); if (Math.min(...ds) < 25) wet.push(...f); }
    const land = new THREE.BufferGeometry(); land.setAttribute("position", new THREE.BufferAttribute(a, 3)); land.setIndex(dry); land.computeVertexNormals();
    const water = new THREE.BufferGeometry(); water.setAttribute("position", new THREE.BufferAttribute(w, 3)); water.setAttribute("normal", new THREE.BufferAttribute(up, 3)); water.setAttribute("shore", new THREE.BufferAttribute(shore, 1)); water.setIndex(wet);
    return { land, water };
  }, []);
  useEffect(() => () => { land.dispose(); water.dispose(); }, [land, water]);
  return <><mesh geometry={land} material={paints.land} receiveShadow frustumCulled={false} /><mesh geometry={water} material={paints.water} receiveShadow frustumCulled={false} /></>;
});

const Part = ({ made, paints, shadow = true }: { made: Made; paints: Paints; shadow?: boolean }) => <><mesh geometry={made.mesh} material={paints.wall} castShadow={shadow} receiveShadow={shadow} /><lineSegments geometry={made.lines} material={paints.ink} /></>;
const free = (m: Made) => { m.mesh.dispose(); m.lines.dispose(); m.lit?.dispose(); };

/** All 212 steps, each 50 cm deep and 15 cm high, with the red brick strip. */
const Street = memo(function Street({ paints, before, night }: { paints: Paints; before: boolean; night: boolean }) {
  const steps = useRef<THREE.InstancedMesh>(null), bricks = useRef<THREE.InstancedMesh>(null), glow = useGlow();
  const base = useMemo(() => stones(before), [before]), ship = useMemo(boat, []), wash = useMemo(laundry, []);
  useEffect(() => () => free(base), [base]); useEffect(() => () => { free(ship); wash.dispose(); }, [ship, wash]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < 212; i++) {
      o.position.set(0, (i + 1) * 0.15 - 0.5, -(i + 0.5) * 0.5); o.updateMatrix(); steps.current!.setMatrixAt(i, o.matrix); steps.current!.setColorAt(i, c.set(INKS.stone).multiplyScalar(0.84 + chance(i) * 0.28));
      o.position.y += 0.012; o.updateMatrix(); bricks.current!.setMatrixAt(i, o.matrix); bricks.current!.setColorAt(i, c.set("#A8482F").multiplyScalar(0.82 + chance(i, 5) * 0.34));
    }
    for (const m of [steps.current!, bricks.current!]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; m.computeBoundingSphere(); }
  }, []);
  const edges = useMemo(() => { const g = new THREE.BufferGeometry(), a: number[] = []; for (let i = 0; i < 212; i++) a.push(-2.5, (i + 1) * 0.15 + 0.006, -i * 0.5, 2.5, (i + 1) * 0.15 + 0.006, -i * 0.5); g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); return g; }, []);
  const float = useRef<THREE.Group>(null);
  useFrame(() => { if (float.current) { float.current.position.y = -1.05 + Math.sin(time.value * 1.1) * 0.07; float.current.rotation.z = Math.sin(time.value * 0.9) * 0.025; } });
  const lamps = useMemo(() => LAMPS.map(([n, s]) => new THREE.Vector3(s * 1.75, n * 0.3 + 3.9, -n)), []);
  return <>
    <instancedMesh ref={steps} args={[undefined, undefined, 212]} material={paints.stone} receiveShadow castShadow><boxGeometry args={[5, 1, 0.5]} /></instancedMesh>
    <instancedMesh ref={bricks} args={[undefined, undefined, 212]} material={paints.stone} receiveShadow><boxGeometry args={[0.8, 1, 0.508]} /></instancedMesh>
    <lineSegments geometry={edges} material={paints.ink} />
    <Part made={base} paints={paints} />
    <mesh geometry={wash} material={paints.cloth} />
    {before && <group ref={float} position={[-3.1, -1.05, 7]} rotation-y={Math.PI}><Part made={ship} paints={paints} shadow={false} /></group>}
    {night && <><mesh geometry={base.lit!} material={paints.lit} /><Glow at={lamps} size={9} map={glow} /><Glow at={lamps.map((v) => new THREE.Vector3(v.x * 0.5, v.y - 2.2, v.z))} size={12} map={glow} soft /></>}
  </>;
});

function useGlow() {
  const map = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,200,110,.9)"); r.addColorStop(0.25, "rgba(255,170,70,.38)"); r.addColorStop(1, "rgba(255,150,50,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  useEffect(() => () => map.dispose(), [map]); return map;
}
function Glow({ at, size, map, soft = false }: { at: THREE.Vector3[]; size: number; map: THREE.Texture; soft?: boolean }) {
  const g = useMemo(() => new THREE.BufferGeometry().setFromPoints(at), [at]); useEffect(() => () => g.dispose(), [g]);
  const paint = useRef<THREE.PointsMaterial>(null); useFrame(() => { paint.current!.size = size * Math.min(5, Math.max(1, away.value / 95)); }); // seen from far away too
  return <points geometry={g}><pointsMaterial ref={paint} map={map} size={size} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={soft ? 0.4 : 0.95} /></points>;
}

/** One house: it rises a little under the mouse. Its walls open when I look inside. */
const House = memo(function House({ building: b, paints, night, before, chosen, open, all, clickable, onHouse }: { building: Building; paints: Paints; night: boolean; before: boolean; chosen: string | null; open: boolean; all: Building[]; clickable: boolean; onHouse: (id: string) => void }) {
  const group = useRef<THREE.Group>(null), invalidate = useThree((s) => s.invalidate), glow = useGlow(), x = boxOf(b), card = HOUSE_CARD[b.id] ?? b.id;
  const made = useMemo(() => house(b, before, all), [b, before, all]); useEffect(() => () => free(made), [made]);
  const own = useMemo(() => { const m = paints.wall.clone(); m.onBeforeCompile = paints.wall.onBeforeCompile; m.customProgramCacheKey = paints.wall.customProgramCacheKey; const l = paints.ink.clone(); return { wall: m, ink: l }; }, [paints]); useEffect(() => () => { own.wall.dispose(); own.ink.dispose(); }, [own]);
  const hot = useHover((s) => s.id === card), on = chosen !== null && chosen === card, seat = on ? null : all.find((a) => (HOUSE_CARD[a.id] ?? a.id) === chosen && a.id !== "church-tower");
  // A house on the other side of the street must not hide the chosen one.
  const s = seat ? boxOf(seat) : null, hides = s !== null && x.e0 < 0 !== s.e0 < 0 && x.n0 < s.n1 + 9 && x.n1 > s.n0 - 24, ghost = (on && open && b.id !== "lift-upper") || hides;
  useEffect(() => { own.wall.transparent = own.ink.transparent = true; own.wall.opacity = ghost ? (hides ? 0.1 : 0.2) : 1; own.wall.transparent = ghost; own.wall.depthWrite = !ghost; own.wall.needsUpdate = true; invalidate(); }, [ghost, hides, own, invalidate]);
  useEffect(() => invalidate(), [hot, invalidate]);
  useFrame((_, d) => { const g = group.current!, to = hot && !ghost ? 0.55 : 0; own.ink.opacity = ghost ? (hides ? 0.16 : 0.8) : hot || on ? 1 : paints.ink.opacity; if (Math.abs(g.position.y - to) > 0.004) { g.position.y = calm() ? to : THREE.MathUtils.damp(g.position.y, to, 12, Math.min(d, 0.05)); invalidate(); } else g.position.y = to; });
  const at = useMemo(() => { if (!made.lit) return []; made.lit.computeBoundingBox(); const p = made.lit.getAttribute("position"), list: THREE.Vector3[] = []; for (let i = 0; i < p.count; i += 36) { const c = new THREE.Box3(); for (let k = i; k < i + 36; k++) c.expandByPoint(new THREE.Vector3().fromBufferAttribute(p, k)); list.push(c.getCenter(new THREE.Vector3())); } return list; }, [made]);
  const hit = clickable && !hides ? { onPointerOver: (e: ThreeEvent<PointerEvent>) => { if (e.pointerType === "mouse") { e.stopPropagation(); hover(card); document.body.style.cursor = "pointer"; } }, onPointerOut: () => { hover(null); document.body.style.cursor = ""; }, onClick: (e: ThreeEvent<MouseEvent>) => { if (e.delta < 6) { e.stopPropagation(); onHouse(b.id); } } } : {};
  useEffect(() => () => { document.body.style.cursor = ""; }, []);
  const r = roofOf(b.id).rise, w = x.e1 - x.e0, l = x.n1 - x.n0, h = x.h1 - x.h0 + r * 0.6;
  return (
    <group ref={group}>
      <mesh geometry={made.mesh} material={own.wall} castShadow receiveShadow />
      <lineSegments geometry={made.lines} material={own.ink} />
      {b.id === "lift-upper" && <mesh material={paints.glass} position={[(x.e0 + x.e1) / 2, x.h0 + 1.9, -45]}><boxGeometry args={[2, 3.6, 2]} /></mesh>}
      {night && made.lit && !hides && <><mesh geometry={made.lit} material={paints.lit} /><Glow at={at} size={6} map={glow} /></>}
      {on && open && b.floors && Array.from({ length: b.floors }, (_, i) => <mesh key={i} position={[(x.e0 + x.e1) / 2, x.h0 + i * 3.2 + 0.1, -(x.n0 + x.n1) / 2]}><boxGeometry args={[w - 0.8, 0.16, l - 0.8]} /><meshLambertMaterial color="#A9855A" /></mesh>)}
      <mesh visible={false} position={[(x.e0 + x.e1) / 2, x.h0 + h / 2, -(x.n0 + x.n1) / 2]} {...hit}><boxGeometry args={[w, h, l]} /></mesh>
    </group>
  );
});

/** The landmarks stand on their real points. From far away they are drawn larger, so that they can still be seen. */
const Far = memo(function Far({ paints, night }: { paints: Paints; night: boolean }) {
  const all = useRef<THREE.Group>(null);
  // The city is drawn for everybody. Only the names and the pictures wait for their card.
  const spots = useMemo(() => [
    { kind: "lanterna", e: 489.3, n: 61.3, grow: 5 }, { kind: "port", e: 827, n: 720, grow: 2.4 }, { kind: "ferry", e: 940.6, n: 723.1, grow: 1.5 }, { kind: "town", e: 2499.5, n: 584.6, grow: 1.5 }, { kind: "square", e: 2822.8, n: 374.3, grow: 1.5 }, { kind: "hills", e: 39.8, n: 2100, grow: 7 },
  ].map((s) => ({ ...s, h: s.kind === "ferry" ? -1.2 : ground(s.e, s.n), made: landmark[s.kind]!() })), []);
  useEffect(() => () => spots.forEach((s) => free(s.made)), [spots]);
  useFrame(() => { all.current?.children.forEach((g, i) => { const s = spots[i]; if (s) g.scale.setScalar(THREE.MathUtils.clamp(away.value / 1400, 1, s.grow)); }); });
  return <><group ref={all}>{spots.map((s) => <group key={s.kind} position={[s.e, s.h, -s.n]}><Part made={s.made} paints={paints} shadow={false} />{night && s.made.lit && <mesh geometry={s.made.lit} material={paints.lit} />}</group>)}</group></>;
});
/** A flat band that lies on the land. */
function Ribbon({ points, paint }: { points: { e: number; n: number }[]; paint: THREE.Material }) {
  const g = useMemo(() => {
    const list = onLand(points), at: number[] = [], side: number[] = [], across: number[] = [], run: number[] = [], up: number[] = [], face: number[] = []; let far = 0;
    list.forEach((p, i) => { const a = list[Math.max(0, i - 1)]!, b = list[Math.min(list.length - 1, i + 1)]!, l = Math.hypot(b.e - a.e, b.n - a.n) || 1; if (i) far += Math.hypot(p.e - list[i - 1]!.e, p.n - list[i - 1]!.n); for (const s of [-1, 1]) { at.push(p.e, p.h, -p.n); side.push((b.n - a.n) / l, (b.e - a.e) / l); across.push(s); run.push(far); up.push(0, 1, 0); } if (i) { const o = i * 2; face.push(o - 2, o - 1, o, o - 1, o + 1, o); } });
    const g = new THREE.BufferGeometry(); for (const [name, v, k] of [["position", at, 3], ["normal", up, 3], ["side", side, 2], ["across", across, 1], ["run", run, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(v, k)); g.setIndex(face); return g;
  }, [points]); useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={paint} receiveShadow frustumCulled={false} />;
}
/** The corners of a line are rounded, and every point lies on the drawn land. */
const onLand = (points: { e: number; n: number }[]): Point[] => { const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.e, 0, p.n)), false, "centripetal"), k = Math.ceil(c.getLength() / 5); c.arcLengthDivisions = 400; return c.getSpacedPoints(k).map((v) => ({ e: v.x, n: v.z, h: Math.max(0, drawnGround(v.x, v.z)) })); };
/** Two stations, the track, and one car that goes up and down. */
const Funicular = memo(function Funicular({ points, paints, night }: { points: { e: number; n: number }[]; paints: Paints; night: boolean }) {
  const way = useMemo(() => onLand(points), [points]), car = useRef<THREE.Group>(null), ends = useRef<THREE.Group>(null), made = useMemo(() => ({ car: landmark.car!(), station: landmark.station!() }), []);
  useEffect(() => () => { free(made.car); free(made.station); }, [made]);
  const turn = (a: Point, b: Point) => Math.atan2(-(b.e - a.e), b.n - a.n), last = way.length - 1;
  useFrame(() => {
    const s = (0.5 - 0.5 * Math.cos(time.value / 45 + 0.35)) * (last - 8) + 3, i = Math.floor(s), a = way[i]!, b = way[i + 1]!, k = s - i, c = car.current!, size = THREE.MathUtils.clamp(away.value / 330, 1, 13);
    c.position.set(a.e + (b.e - a.e) * k, a.h + (b.h - a.h) * k + 0.05 + away.value * 0.002, -(a.n + (b.n - a.n) * k)); c.rotation.set(Math.atan2(b.h - a.h, Math.hypot(b.e - a.e, b.n - a.n)), turn(a, b), 0, "YXZ"); c.scale.setScalar(size);
    for (const g of ends.current!.children) g.scale.setScalar(THREE.MathUtils.clamp(away.value / 420, 1, 9));
  });
  const part = (m: Made) => <><Part made={m} paints={paints} shadow={false} />{night && m.lit && <mesh geometry={m.lit} material={paints.lit} />}</>;
  return <><Ribbon points={points} paint={paints.track} /><group ref={car}>{part(made.car)}</group><group ref={ends}>{([[0, 2], [last, last - 2]] as const).map(([at, next]) => <group key={at} position={V(way[at]!)} rotation-y={turn(way[at]!, way[next]!)}>{part(made.station)}</group>)}</group></>;
});

type Line = { e: number; n: number }[];
const Trees = memo(function Trees({ paints, road, track }: { paints: Paints; road: Line | null; track: Line | null }) {
  const sets = useMemo(() => {
    const out: Record<"round" | "pine", { m: THREE.Matrix4; c: THREE.Color }[]> = { round: [], pine: [] }, o = new THREE.Object3D(), ways = [[0, 106, 13, 226.6], [13, 226.6, -33, 596.6], [-33, 596.6, -66, 1126.6]] as const;
    const put = (i: number, e: number, n: number, size: number, kind: "round" | "pine", tint: string) => { o.position.set(e, ground(e, n) - 0.15 * size, -n); o.rotation.y = chance(i, 7) * 6.3; o.scale.set(size, size * (0.85 + chance(i, 8) * 0.4), size); o.updateMatrix(); out[kind].push({ m: o.matrix.clone(), c: new THREE.Color(tint).multiplyScalar(0.8 + chance(i, 9) * 0.45) }); };
    const greens = ["#3F6B2E", "#567F35", "#2F5A33", "#7A8B3A", "#4C7440"], autumn = ["#C77A2B", "#B65A28", "#D39A3A"];
    for (let i = 0; i < 3000; i++) { // around the street, never on it
      const e = (chance(i, 1) - 0.5) * 400, n = -12 + chance(i, 2) * 330, near = Math.abs(e); if (road && beside(road, e, n) < 5) continue; if (track && (beside(track, e, n) < 6 || Math.hypot(e - track[0]!.e, n - track[0]!.n) < 17)) continue; // in groves, with open grass between them
      if (Math.sin(e * 0.085 + Math.sin(n * 0.05) * 2) + Math.sin(n * 0.11 + e * 0.03) < chance(i, 15) * 1.7 - 1.45) continue;
      if ((near < 15 && n < 112) || inland(e, n) < 5 || (e > 0 && e < 320 && n < 7) || (e > 2 && e < 24 && n > 42 && n < 56) || (e < 0 && e > -180 && Math.abs(n - 107 - (-e - 14) * 0.25) < 5) || ways.some(([a, b, c, d]) => Math.abs(e - (a + ((c - a) * (n - b)) / (d - b))) < 4 && n > b && n < d)) continue;
      const bush = chance(i, 3) < 0.6; put(i, e, n, bush ? 0.6 + chance(i, 4) * 0.9 : 1.7 + chance(i, 4) * 1.7, !bush && chance(i, 5) > 0.72 ? "pine" : "round", n > 104 && Math.hypot(e, n - 120) < 46 && chance(i, 6) > 0.35 ? autumn[i % 3]! : greens[i % 5]!);
    }
    for (let i = 0; i < 2600; i++) { // the woods of the hills, as large crowns
      const e = -3300 + chance(i, 11) * 8600, n = 130 + Math.pow(chance(i, 12), 0.8) * 4200, far = Math.hypot(e, n - 60); if (far < 330 || inland(e, n) < 50 || (e > 620 && n < 1000) || (road && beside(road, e, n) < 40) || (track && beside(track, e, n) < 46) || ways.some(([a, b, c, d]) => Math.abs(e - (a + ((c - a) * (n - b)) / (d - b))) < 26 && n > b && n < d)) continue;
      put(i, e, n, 9 + chance(i, 14) * 15 + Math.min(14, far / 260), "round", greens[i % 5]!);
    }
    return out;
  }, [road, track]);
  return <><Rocks paints={paints} />{(["round", "pine"] as const).map((k) => <Wood key={k} kind={k} list={sets[k]} paints={paints} />)}</>;
});
/** Rocks along the water near the street. */
function Rocks({ paints }: { paints: Paints }) {
  const ref = useRef<THREE.InstancedMesh>(null), list = useMemo(() => { const out: THREE.Matrix4[] = [], o = new THREE.Object3D(); for (let i = 0; i < 4200 && out.length < 420; i++) { const e = -240 + chance(i, 21) * 560, n = -12 + chance(i, 22) * 90, d = inland(e, n); if (d < -5 || d > 2.5 || (e > -9 && e < 13) || (e > 0 && chance(i, 24) < 0.35)) continue; const s = 0.5 + chance(i, 23) ** 3 * 2.6; o.position.set(e, Math.max(-1.5, ground(e, n, d)) + s * 0.1, -n); o.rotation.set(chance(i, 25) * 3, chance(i, 26) * 6, chance(i, 27) * 3); o.scale.set(s, s * 0.7, s * 0.9); o.updateMatrix(); out.push(o.matrix.clone()); } return out; }, []);
  useLayoutEffect(() => { const c = new THREE.Color(); list.forEach((m, i) => { ref.current!.setMatrixAt(i, m); ref.current!.setColorAt(i, c.set("#A08E72").multiplyScalar(0.7 + chance(i, 29) * 0.5)); }); ref.current!.instanceMatrix.needsUpdate = true; ref.current!.instanceColor!.needsUpdate = true; }, [list]);
  return <instancedMesh ref={ref} args={[undefined, undefined, list.length]} material={paints.stone} castShadow receiveShadow frustumCulled={false}><dodecahedronGeometry args={[1, 0]} /></instancedMesh>;
}
function Wood({ kind, list, paints }: { kind: "round" | "pine"; list: { m: THREE.Matrix4; c: THREE.Color }[]; paints: Paints }) {
  const ref = useRef<THREE.InstancedMesh>(null), shape = useMemo(() => tree(kind), [kind]); useEffect(() => () => shape.dispose(), [shape]);
  useLayoutEffect(() => { list.forEach((t, i) => { ref.current!.setMatrixAt(i, t.m); ref.current!.setColorAt(i, t.c); }); ref.current!.instanceMatrix.needsUpdate = true; ref.current!.instanceColor!.needsUpdate = true; }, [list]);
  return <instancedMesh ref={ref} args={[shape, paints.leaf, list.length]} castShadow receiveShadow frustumCulled={false} />;
}

const Clouds = memo(function Clouds({ night }: { night: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null), paint = useRef<THREE.MeshLambertMaterial>(null);
  const puffs = useMemo(() => [[-900, 330, 1], [1550, 420, 1.1], [1750, 1650, 0.9], [-1300, 1900, 1.2], [520, -650, 0.9], [3500, 900, 1.1]].flatMap(([e, n, s], c) => Array.from({ length: 8 }, (_, i) => ({ e: e! + (i - 3.5) * 62 * s!, n: n! + (chance(i, c) - 0.5) * 90, h: 430 + chance(c, i) * 34, r: (64 - Math.abs(i - 3.5) * 10 + chance(i, c + 4) * 20) * s! }))), []);
  useFrame(() => { const m = ref.current!, o = new THREE.Object3D(), show = THREE.MathUtils.smoothstep(away.value, 1500, 3200); m.visible = show > 0.01; if (!m.visible) return; paint.current!.opacity = show * 0.82; puffs.forEach((p, i) => { o.position.set(p.e + Math.sin(time.value * 0.02 + p.n) * 60, p.h, -p.n); o.scale.set(p.r, p.r * 0.55, p.r * 0.8); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[undefined, undefined, puffs.length]} frustumCulled={false} renderOrder={3}><sphereGeometry args={[1, 14, 10]} /><meshLambertMaterial ref={paint} color={night ? "#51637F" : "#FFFFFF"} emissive={night ? "#1B2638" : "#8FA3A8"} transparent depthWrite={false} /></instancedMesh>;
});

/** A way as white dots: close together when I am near, far apart when I am far. */
function Way({ points }: { points: { e: number; n: number }[] }) {
  const near = useRef<THREE.Points>(null), wide = useRef<THREE.Points>(null), dot = useDot();
  const [a, b] = useMemo(() => [5, 62].map((gap) => new THREE.BufferGeometry().setFromPoints(drape(points, gap).map((p) => V(p, gap === 5 ? 0.5 : 9)))), [points]); useEffect(() => () => { a!.dispose(); b!.dispose(); }, [a, b]);
  useFrame(() => { const far = away.value > 650; near.current!.visible = !far; wide.current!.visible = far; });
  return <><points ref={near} geometry={a}><pointsMaterial map={dot} size={6} sizeAttenuation={false} transparent depthWrite={false} /></points><points ref={wide} geometry={b}><pointsMaterial map={dot} size={6} sizeAttenuation={false} transparent depthWrite={false} /></points></>;
}
function useDot() {
  const map = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!; g.beginPath(); g.arc(16, 16, 12, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 4; g.strokeStyle = "rgba(28,42,44,.75)"; g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  useEffect(() => () => map.dispose(), [map]); return map;
}
/** The shaft inside the hill, seen through the stone. */
function Shaft() {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[2.5, 0.8, -2.5], [3.6, 0.9, -3.6], [4.5, 1, -6], [4.5, 1, -40], [4.5, 1, -44], [4.5, 2.4, -45], [4.5, 13.5, -45]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), false, "catmullrom", 0.1), 90, 0.8, 8), []); useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} renderOrder={5}><meshBasicMaterial color={INKS.lift} transparent opacity={0.7} depthTest={false} wireframe /></mesh>;
}
/** The exact point on the ground. A dashed ring says that the point is a choice. */
function Mark({ at, sure }: { at: Point; sure: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => { ref.current!.scale.setScalar(Math.max(0.8, away.value / 55)); if (!sure && !calm()) ref.current!.rotation.y = time.value * 0.25; });
  return <group ref={ref} position={V(at, 0.25)} renderOrder={6}>{sure ? <mesh rotation-x={-Math.PI / 2} renderOrder={6}><ringGeometry args={[0.72, 1, 40]} /><meshBasicMaterial color="#F2B632" depthTest={false} transparent /></mesh> : Array.from({ length: 10 }, (_, i) => <mesh key={i} rotation-x={-Math.PI / 2} renderOrder={6}><ringGeometry args={[0.72, 1, 4, 1, (i / 10) * Math.PI * 2, 0.36]} /><meshBasicMaterial color="#F2B632" depthTest={false} transparent /></mesh>)}</group>;
}
function Ray({ a, b, free: open }: { a: Point; b: Point; free: boolean }) {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.LineCurve3(V(a, 0.4), V(b, 0.8)), 1, Math.max(0.05, Math.hypot(a.e - b.e, a.n - b.n) / 900), 5), [a, b]); useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} renderOrder={5}><meshBasicMaterial color={open ? "#F2B632" : "#9A4A2A"} depthTest={false} transparent opacity={open ? 0.95 : 0.35} /></mesh>;
}
function Stain({ at }: { at: Point }) {
  const ref = useRef<THREE.Mesh>(null), to = useMemo(() => V(at, 0.6), [at]), invalidate = useThree((s) => s.invalidate);
  useFrame((_, d) => { const m = ref.current!; m.scale.setScalar(Math.max(4, away.value / 16)); if (m.position.distanceTo(to) > 0.1) { if (calm()) m.position.copy(to); else m.position.lerp(to, 1 - Math.exp(-1.6 * Math.min(d, 0.05))); invalidate(); } });
  return <mesh ref={ref} rotation-x={-Math.PI / 2} position={to} renderOrder={4}><circleGeometry args={[1, 24]} /><meshBasicMaterial color={INKS.rust} transparent opacity={0.45} depthTest={false} /></mesh>;
}

type Controls = { target: THREE.Vector3; update: () => void; enabled: boolean };
const BUTTONS = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.ROTATE };
/** Moves the camera: my hand, the buttons, and the flights. */
function Hand({ api, start, onMove, paints, cover, layer }: { layer: Props["layer"]; cover: Props["cover"]; api: Ref<Api>; start: View; onMove: Props["onMove"]; paints: Paints }) {
  const { camera, invalidate, size, gl, setDpr } = useThree(), controls = useRef<Controls>(null), moving = useRef<{ t: number; ms: number; a: View; b: View } | null>(null);
  const shot = useRef<{ t: number; from: THREE.Vector3; turn: THREE.Quaternion; to: THREE.Vector3; aim: THREE.Quaternion; done: (() => void) | null; before: View } | null>(null), last = useRef(""), slow = useRef({ n: 0, ms: 0, dpr: 0 }), rest = useRef(0);
  const now = (): View => { const c = controls.current!, d = camera.position.clone().sub(c.target), far = d.length(); return { e: c.target.x, n: -c.target.z, far, turn: Math.atan2(d.x, d.z), tilt: Math.acos(THREE.MathUtils.clamp(d.y / far, -1, 1)) }; };
  const put = (v: View) => {
    const c = controls.current!; c.target.set(v.e, Math.max(0, ground(v.e, v.n)), -v.n);
    camera.position.set(Math.sin(v.turn) * Math.sin(v.tilt), Math.cos(v.tilt), Math.cos(v.turn) * Math.sin(v.tilt)).multiplyScalar(v.far).add(c.target); camera.up.set(0, 1, 0); camera.lookAt(c.target); c.update(); invalidate();
  };
  useLayoutEffect(() => { put(start); }, []); // eslint-disable-line
  useImperativeHandle(api, () => ({
    view: now,
    fly: (to, ms = 900) => { const a = now(), b = { ...a, ...to }; b.turn = a.turn + Math.atan2(Math.sin(b.turn - a.turn), Math.cos(b.turn - a.turn)); if (shot.current) return; if (calm() || ms === 0) { moving.current = null; put(b); } else { moving.current = { t: 0, ms, a, b }; invalidate(); } },
    look: (eye, done) => {
      const c = camera as THREE.PerspectiveCamera, before = now(), to = V(eye.at), dir = eye.bearing === null ? V(eye.to).sub(to) : new THREE.Vector3(Math.sin((eye.bearing * Math.PI) / 180) * Math.cos((eye.pitch * Math.PI) / 180), Math.sin((eye.pitch * Math.PI) / 180), -Math.cos((eye.bearing * Math.PI) / 180) * Math.cos((eye.pitch * Math.PI) / 180)), m = new THREE.Matrix4().lookAt(to, to.clone().add(dir), Math.abs(dir.normalize().y) > 0.99 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0));
      controls.current!.enabled = false; moving.current = null; shot.current = { t: calm() ? 1 : 0, from: c.position.clone(), turn: c.quaternion.clone(), to, aim: new THREE.Quaternion().setFromRotationMatrix(m), done, before }; invalidate();
    },
    back: () => { const s = shot.current; if (!s) return; shot.current = null; controls.current!.enabled = true; (camera as THREE.PerspectiveCamera).fov = 32; camera.updateProjectionMatrix(); put(s.before); },
  }));
  // The arrow keys and the buttons work on the same view as the mouse.
  useFrame((_, d) => {
    const c = controls.current; if (!c) return; const cam = camera as THREE.PerspectiveCamera;
    if (shot.current) {
      const s = shot.current; s.t = Math.min(1, s.t + Math.min(d, 0.05) / 1.5); const k = THREE.MathUtils.smootherstep(s.t, 0, 1); cam.position.lerpVectors(s.from, s.to, k); cam.quaternion.slerpQuaternions(s.turn, s.aim, THREE.MathUtils.smootherstep(s.t, 0.15, 1)); cam.fov = 32 + 28 * k; cam.near = 0.15; cam.far = 20000; cam.updateProjectionMatrix(); away.value = Math.max(12, cam.position.distanceTo(s.to));
      if (s.t < 1) invalidate(); else if (s.done) { const f = s.done; s.done = null; setTimeout(f, calm() ? 0 : 250); } return;
    }
    if (moving.current) {
      const m = moving.current; m.t = Math.min(1, m.t + (Math.min(d, 0.05) * 1000) / m.ms); const k = THREE.MathUtils.smootherstep(m.t, 0, 1), a = m.a, b = m.b, mix = THREE.MathUtils.lerp; put({ e: mix(a.e, b.e, k), n: mix(a.n, b.n, k), far: Math.exp(mix(Math.log(a.far), Math.log(b.far), k)), turn: mix(a.turn, b.turn, k), tilt: mix(a.tilt, b.tilt, k) }); if (m.t >= 1) moving.current = null; else invalidate();
    } else {
      // The middle of the view stays on the ground, and inside the drawn land.
      const e = THREE.MathUtils.clamp(c.target.x, -6000, 7500), z = THREE.MathUtils.clamp(c.target.z, -6500, 5000), y = Math.max(0, ground(e, -z)), dy = (y - c.target.y) * Math.min(1, d * 7);
      if (Math.abs(dy) > 0.01 || e !== c.target.x || z !== c.target.z) { const by = new THREE.Vector3(e - c.target.x, dy, z - c.target.z); c.target.add(by); camera.position.add(by); invalidate(); }
    }
    const v = now(), floor = Math.max(-1.2, ground(camera.position.x, -camera.position.z)) + 2; if (camera.position.y < floor) camera.position.y = floor;
    away.value = v.far; cam.near = Math.max(0.5, v.far * 0.03); cam.far = Math.max(16000, v.far * 9 + 400); cam.updateProjectionMatrix();
    paints.ink.opacity = THREE.MathUtils.clamp(1.05 - Math.log10(v.far / 40) * 0.62, v.far > 1000 ? 0.16 : 0.2, 0.9);
    const key = [v.e, v.n, v.far, v.turn * 90, v.tilt * 90].map((x) => x.toFixed(1)).join();
    if (key !== last.current) {
      last.current = key; onMove(v, false); clearTimeout(rest.current); rest.current = window.setTimeout(() => onMove(now(), true), 260);
      // A slow computer gets fewer points, not fewer pictures.
      const s = slow.current; if (d < 0.2) { s.n++; s.ms += d * 1000; } if (s.n >= 30) { const old = s.dpr || gl.getPixelRatio(); if (s.ms / s.n > 24 && old > 0.8) { s.dpr = Math.max(0.8, old * 0.8); setDpr(s.dpr); } s.n = 0; s.ms = 0; }
    }
  });
  useEffect(() => () => clearTimeout(rest.current), []);
  // A picture on the map never stops my hand: a drag or the wheel that begins on it moves the map. A plain click still opens the place.
  useEffect(() => {
    const box = layer.current, to = gl.domElement; if (!box) return; let down: PointerEvent | null = null;
    const wheel = (e: WheelEvent) => { e.preventDefault(); to.dispatchEvent(new WheelEvent("wheel", e)); }, press = (e: PointerEvent) => { down = e; }, lift = () => { down = null; }, menu = (e: Event) => e.preventDefault();
    const drag = (e: PointerEvent) => { if (!down || e.pointerId !== down.pointerId || Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 6) return; const first = down; down = null; to.dispatchEvent(new PointerEvent("pointerdown", first)); };
    const all = [["wheel", wheel], ["pointerdown", press], ["pointermove", drag], ["pointerup", lift], ["pointercancel", lift], ["contextmenu", menu]] as [string, EventListener][];
    for (const [name, f] of all) box.addEventListener(name, f, { passive: false }); return () => { for (const [name, f] of all) box.removeEventListener(name, f); };
  }, [layer, gl]);
  // The middle of the map is the middle of the part that I can see.
  useEffect(() => { const c = camera as THREE.PerspectiveCamera; if (cover[0] || cover[1]) c.setViewOffset(size.width, size.height, cover[0] / 2, cover[1] / 2, size.width, size.height); else c.clearViewOffset(); invalidate(); }, [size, cover, camera, invalidate]);
  return <MapControls ref={controls as never} makeDefault enableDamping={!calm()} dampingFactor={0.12} zoomToCursor minDistance={LIMIT.near} maxDistance={LIMIT.far} minPolarAngle={LIMIT.flat} maxPolarAngle={LIMIT.low} mouseButtons={BUTTONS} zoomSpeed={1.5} rotateSpeed={0.9} onStart={() => { moving.current = null; }} />;
}

/** Puts every name beside its point, and finds room for it. Two names never cover each other. */
function Pins({ pins, layer, cover }: { cover: Props["cover"]; pins: Pin[]; layer: RefObject<HTMLDivElement | null> }) {
  const { camera, size, invalidate } = useThree(), last = useRef(new THREE.Matrix4()), dirty = useRef(true), wide = useRef(new Map<string, number>());
  useEffect(() => { dirty.current = true; wide.current.clear(); invalidate(); void document.fonts.ready.then(() => { dirty.current = true; wide.current.clear(); invalidate(); }); }, [pins, size, cover, invalidate]);
  useFrame(() => {
    const m = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); if (!dirty.current && m.equals(last.current)) return; last.current.copy(m); dirty.current = false;
    const box = layer.current; if (!box) return; const far = away.value > 420, dots: [number, number, number][] = [], names: [number, number, number, number][] = [], v = new THREE.Vector3(), R = size.width < 600 ? 19 : 25;
    const hits = (a: [number, number, number, number]) => names.some((b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]), over = (x: number, y: number, r: number) => dots.some(([a, b, s]) => Math.hypot(a - x, b - y) < r + s);
    for (const p of [...pins].sort((a, b) => (far ? Number(b.far) - Number(a.far) : 0) || a.rank - b.rank)) {
      const el = box.querySelector<HTMLElement>(`[data-pin="${p.id}"]`); if (!el) continue;
      const spot = p.wide && away.value > 1500 ? p.wide : p.at; v.set(spot.e, spot.h, -spot.n).project(camera); const x0 = ((v.x + 1) / 2) * size.width, y0 = ((1 - v.y) / 2) * size.height;
      if (v.z > 1 || x0 < -60 || y0 < -60 || x0 > size.width - cover[0] + 60 || y0 > size.height + 60) { el.dataset.show = "no"; continue; }
      if (p.kind === "eye" && p.to) { v.set(p.to.e, p.to.h, -p.to.n).project(camera); el.style.setProperty("--aim", `${Math.atan2(((1 - v.y) / 2) * size.height - y0, ((v.x + 1) / 2) * size.width - x0)}rad`); }
      let w = wide.current.get(p.id); if (w === undefined) { w = el.querySelector<HTMLElement>(".pin-name")?.offsetWidth ?? 0; wide.current.set(p.id, w); }
      let x = x0, y = y0, r = p.kind === "stop" ? R : p.kind === "eye" ? 13 : 0, show = "full";
      if (p.kind === "flag") { let k = 0; y += R + 17; while (k < 8 && hits([x - w / 2, y - 14 + k * 30, x + w / 2, y + 14 + k * 30])) k++; y += k * 30; names.push([x - w / 2, y - 14, x + w / 2, y + 14]); }
      else {
        if (over(x, y, r)) { let found = false; if (p.kind === "stop" && !far) for (const far of [1, 1.6]) for (let i = 0; i < 8 && !found; i++) { const a = (i / 8) * Math.PI * 2, qx = x0 + Math.cos(a) * (R * 2 + 6) * far, qy = y0 + Math.sin(a) * (R * 2 + 6) * far; if (!over(qx, qy, r) && qx > R && qx < size.width - R && qy > R && qy < size.height - R) { x = qx; y = qy; found = true; } } if (!found) { r = 7; show = over(x0, y0, 5) ? "no" : "dot"; } }
        if (show !== "no") dots.push([x, y, r]);
      }
      el.dataset.show = show; el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; const sx = x0 - x, sy = y0 - y; el.style.setProperty("--stem", `${Math.hypot(sx, sy).toFixed(1)}px`); el.style.setProperty("--lean", `${Math.atan2(sy, sx)}rad`);
      if (p.kind === "stop") el.dataset.w = String(w);
    }
    // The names come after the pictures, so that no name covers a picture.
    for (const p of [...pins].sort((a, b) => a.rank - b.rank)) {
      if (p.kind !== "stop") continue; const el = box.querySelector<HTMLElement>(`[data-pin="${p.id}"]`); if (!el || el.dataset.show === "no") continue; if (el.dataset.show === "dot") { el.dataset.name = "off"; continue; }
      const t = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(el.style.transform); if (!t) continue; const x = Number(t[1]), y = Number(t[2]), w = Number(el.dataset.w), free = (b: [number, number, number, number]) => !hits(b) && !dots.some(([a, c, s]) => a + s > b[0] && a - s < b[2] && c + s > b[1] && c - s < b[3] && Math.hypot(a - x, c - y) > 2);
      const sides: [string, [number, number, number, number]][] = [["right", [x + R + 3, y - 14, x + R + 6 + w, y + 14]], ["left", [x - R - 6 - w, y - 14, x - R - 3, y + 14]]], tries: typeof sides = [...(p.at.e < -3 && p.at.e > -40 ? sides.reverse() : sides), ["under", [x - w / 2, y + R + 2, x + w / 2, y + R + 30]]], ok = tries.find(([, b]) => b[0] > 0 && b[2] < size.width - cover[0] && free(b)); el.dataset.name = ok?.[0] ?? "off"; if (ok) names.push(ok[1]);
    }
    for (const p of pins) if (p.kind === "eye") { const el = box.querySelector<HTMLElement>(`[data-pin="${p.id}"]`); if (el) el.dataset.name = "off"; }
  }, 0);
  return null;
}
