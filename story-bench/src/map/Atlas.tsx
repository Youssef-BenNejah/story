// The map: the land in 3D, the names over it, the tools, and everything about a chosen place.
import { small } from "../data/picture.ts";
import { lazy, memo, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { atlasOf, atStep, eyeGroups, findOn, HOUSE_CARD, measure, seenFrom, stepOf, DEEP, STEPS, type Eye, type Point, type Stop } from "../data/atlas.ts";
import { homesOf, own, staysAt, type Home, type Place } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import { useGps } from "../data/useCodex.ts";
import { Empty, Page, Shelf, type Seen } from "../knowledge/Shelf.tsx";
import { personLink } from "../people/Around.tsx";
import { say } from "../i18n/say.ts";
import { Large } from "../ui/Large.tsx";
import { FlatMap } from "./FlatMap.tsx";
import { calm, hover, useHover } from "./hover.ts";
import { ground, LIGHT } from "./land.ts";
import { Face, PlacePanel } from "./PlacePanel.tsx";
import { StepRuler, useStep } from "./StepRuler.tsx";
import type { Api, Pin, View } from "./World.tsx";
import "./map.css";

const World = memo(lazy(() => import("./World.tsx")));
const SYMBOL: Record<Place["kind"], string> = {
  home: "M-11 11V-1L0-12 11-1V11ZM-3 11V4H3V11", city: "M-13 12V-3H-5V-12H4V2H13V12Z", nature: "M0-12 13 11H-13ZM0 3.5v.1", road: "M-8 12-3-12M8 12 3-12M0 9V5M0 0V-4",
  sea: "M0-6V12M-10 3C-9 10-4 12 0 12S9 10 10 3M-6-2H6M0-12a3 3 0 1 0 .1 0", enemy: "M-11-11 11 11M11-11-11 11", unknown: "M0-9A9 9 0 1 0 .1-9",
};
const STREET: View = { e: 0, n: 44, far: 176, turn: 0.1, tilt: 0.98 }, CITY: View = { e: 1180, n: 760, far: 6300, turn: 0, tilt: 0.86 };
const canDraw = (() => { let yes: boolean | null = null; return () => { if (yes === null) try { yes = Boolean(document.createElement("canvas").getContext("webgl2")); } catch { yes = false; } return yes; }; })();
const sayStay = (codex: Seen["codex"], s: { kind: string; groupId: string | null }) => { const g = codex.groups.find((x) => x.id === s.groupId), name = g && nameOf(g); return s.kind === "group" ? name ?? "" : name ? `Horde behind ${name}` : "Horde"; };

export const Atlas = () => <Shelf title="Map">{(seen) => own(seen.codex.places).length === 0 ? <Page title="Map"><Empty author={seen.author}>No places yet. The map is drawn when the story has its first place.</Empty></Page> : <Sheet {...seen} />}</Shelf>;

/** The address keeps the view, so that a link opens the same map. Anything wrong in it is ignored. */
function useAddress() {
  const [params, setParams] = useSearchParams();
  const set = useCallback((values: Record<string, string>) => setParams((old) => { const next = new URLSearchParams(location.search || old); for (const [k, v] of Object.entries(values)) if (v) next.set(k, v); else next.delete(k); return next; }, { replace: true }), [setParams]);
  return [params, set] as const;
}
const readView = (text: string | null): View | null => { const v = (text ?? "").split(",").map(Number); return v.length === 5 && v.every(Number.isFinite) && v[2]! >= 9 && v[2]! <= 9500 && Math.abs(v[0]!) < 7500 && Math.abs(v[1]!) < 6500 ? { e: v[0]!, n: v[1]!, far: v[2]!, turn: v[3]!, tilt: Math.max(0.02, Math.min(1.52, v[4]!)) } : null; };

function Sheet({ codex, author, chapter, who }: Seen) {
  const positions = useGps(), [params, put] = useAddress(), [broken, setBroken] = useState(false);
  const atlas = useMemo(() => positions?.gps ? atlasOf(positions.gps, codex, author) : { stops: [], waiting: own(codex.places), eyes: [], buildings: [], lines: [] }, [positions, codex, author]);
  const places = own(codex.places), at = params.get("place") ?? "", chosen = places.find((p) => p.id === at) ?? null, stop = atlas.stops.find((s) => s.id === at) ?? null;
  const night = params.get("light") === "night", dock = atlas.stops.some((s) => s.id === "place_dock"), before = dock && params.get("then") === "before", cameras = params.get("cameras") === "on", shaft = params.get("shaft") === "on", ways = params.get("ways") !== "off", names = params.get("names") !== "off", open = params.get("inside") === "yes" && stop !== null;
  const works = canDraw() && !broken, flat = params.get("map") === "flat" || !works;
  const homes = useMemo(() => homesOf(codex).filter((h) => author || h.lives || h.works), [codex, author]), stays = useMemo(() => staysAt(codex, chapter), [codex, chapter]), groups = useMemo(() => eyeGroups(atlas.eyes), [atlas]);
  const api = useRef<Api>(null), layer = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), side = useRef<HTMLDivElement>(null);
  const [start] = useState<View>(() => readView(params.get("view")) ?? (innerWidth < 700 ? { ...STREET, far: 330, turn: 0.16 } : STREET));
  const [measuring, setMeasuring] = useState(false), [ends, setEnds] = useState<Stop[]>([]), [watch, setWatch] = useState<{ id: string; name: string; at: Point } | null>(null), [found, setFound] = useState<Point | null>(null), [large, setLarge] = useState<Eye[] | null>(null), [shown, setShown] = useState(0), [house, setHouse] = useState<string | null>(null), [many, setMany] = useState<Eye[] | null>(null);
  const sight = useMemo(() => watch && seenFrom(atlas, watch.at), [atlas, watch]), neighbours = atlas.buildings.find((b) => b.id === house) ?? null;

  const flyTo = useCallback((s: Stop) => {
    const b = atlas.buildings.find((x) => x.id === s.house), v = api.current?.view(); if (!v) return;
    if (s.id === "place_road" || s.id === "place_funicular") { api.current!.fly(s.id === "place_road" ? { e: 190, n: 20, far: 420, turn: -0.35, tilt: 1.02 } : { e: 40, n: 170, far: 330, turn: -0.25, tilt: 1.02 }, 1400); return; }
    if (s.far) { api.current!.fly({ e: s.at.e, n: s.at.n, far: s.id === "place_sea" ? 1700 : 1150, turn: 0, tilt: 0.95 }, 1400); return; }
    // I look at the front of a house, from the other side of the street.
    const turn = !b ? 0 : b.id === "workshop" ? -0.2 : s.at.e < 0 ? 0.95 : -0.95; api.current!.fly({ e: b ? (b.cornersLocal[0]![0] + b.cornersLocal[2]![0]) / 2 : s.at.e, n: b ? (b.cornersLocal[0]![1] + b.cornersLocal[2]![1]) / 2 : s.at.n, far: b ? 46 : Math.min(95, v.far), turn, tilt: 1.02 }, 1100);
  }, [atlas]);
  // A link with a place, and the other screens, open the map at that place.
  const first = useRef(!params.get("view")); useEffect(() => { if (first.current && stop && api.current) { first.current = false; flyTo(stop); } });
  const openStop = useCallback((id: string, from: "map" | "list" = "map") => {
    const s = atlas.stops.find((x) => x.id === id);
    if (measuring && s) { setEnds((e) => (e.length === 1 && e[0]!.id !== id ? [e[0]!, s] : [s])); return; }
    first.current = false; setHouse(null); setMany(null); setFound(null); if (watch?.id !== id) setWatch(null);
    const same = id === at && from === "map"; put({ place: same ? "" : id, inside: "" }); if (same) return;
    if (s) flyTo(s);
    if (from === "list") top.current?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  }, [atlas, measuring, watch, at, put, flyTo]);
  const close = () => { const id = at; put({ place: "", inside: "" }); setWatch(null); setHouse(null); document.getElementById(`pin-${id}`)?.focus({ preventScroll: true }); };
  const clickable = useCallback((b: string) => { const card = HOUSE_CARD[b]; return card ? atlas.stops.some((s) => s.id === card) : author; }, [atlas, author]);
  const onHouse = useCallback((b: string) => { const card = HOUSE_CARD[b]; if (card) openStop(card); else if (!measuring) { put({ place: "", inside: "" }); setHouse(b); } }, [openStop, put, measuring]);
  const onMove = useCallback((v: View, settled: boolean) => { const s = Math.round(Math.min(STEPS, Math.max(0, v.n / DEEP))); if (!document.activeElement?.matches(".step-side input") && useStep.getState().step !== s) useStep.setState({ step: s }); if (settled) { const next = new URLSearchParams(location.search); next.set("view", [v.e.toFixed(1), v.n.toFixed(1), v.far.toFixed(0), v.turn.toFixed(2), v.tilt.toFixed(2)].join(",")); history.replaceState(history.state, "", `?${next}`); } }, []);
  const [flying, setFlying] = useState(false), [hint, setHint] = useState(true);
  const look = (list: Eye[]) => { setShown(0); setMany(null); if (!flat) setFlying(true); if (flat || !api.current) setLarge(list); else api.current.look(list[0]!, () => setLarge(list)); };
  const fail = useCallback(() => setBroken(true), []), ground0 = useCallback(() => { setMany(null); }, []);

  const covered = Boolean(chosen || stop || neighbours), [small, setSmall] = useState(innerWidth < 768);
  useEffect(() => { const on = () => setSmall(innerWidth < 768); addEventListener("resize", on); return () => removeEventListener("resize", on); }, []);
  const cover = useMemo((): [number, number] => (!covered ? [0, 0] : small ? [0, 300] : [400, 0]), [covered, small]);
  // From far away, the picture of the road and of the funicular stands in the middle of its line.
  const middle = useCallback((id: string): Point | null => { const l = atlas.lines.find((x) => x.id === (id === "place_road" ? "lane" : id === "place_funicular" ? "funicular" : "")), p = l?.points[Math.floor(l.points.length / 2)]; return p ? { ...p, h: Math.max(0, ground(p.e, p.n)) } : null; }, [atlas]);
  const pins = useMemo((): Pin[] => [
    ...atlas.stops.map((s, i): Pin => { const b = atlas.buildings.find((x) => x.id === s.house); return { id: s.id, kind: "stop", far: s.far || s.id === "place_neighbourhood", rank: s.id === at ? -2 : s.house ? i : 40 + i, ...(middle(s.id) ? { wide: middle(s.id)! } : {}), at: b ? { e: s.at.e < 0 ? b.cornersLocal[0]![0] - 1.5 : Math.max(b.cornersLocal[1]![0], b.cornersLocal[2]![0]) + 1.5, n: (b.cornersLocal[0]![1] + b.cornersLocal[2]![1]) / 2, h: b.baseAboveDock + b.wallHeight } : { ...s.at, h: (s.far ? Math.max(0, ground(s.at.e, s.at.n)) : s.at.h) + 1 } }; }),
    ...(cameras ? groups.map((g, i): Pin => ({ id: g[0]!.id, kind: "eye", far: Math.abs(g[0]!.at.n) > 400, rank: 100 + i, at: g[0]!.at, ...(g[0]!.bearing === null ? {} : { to: ahead(g[0]!) }) })) : []),
    ...stays.flatMap((s, i): Pin[] => { const p = atlas.stops.find((x) => x.id === s.placeId); return p ? [{ id: s.key, kind: "flag", far: true, rank: -1 - i / 100, at: { ...p.at, h: p.at.h - 1 } }] : []; }),
  ], [atlas, at, cameras, groups, stays, middle]);
  const mark = useMemo(() => (found ? { at: found, sure: true } : stop && !stop.far ? { at: stop.at, sure: stop.accuracy === "exact" } : null), [found, stop]);
  const lines = useMemo(() => ends.length === 2 ? [{ a: ends[0]!.at, b: ends[1]!.at, free: true }] : watch && sight ? sight.filter((s) => s.stop.id !== watch.id).map((s) => ({ a: watch.at, b: s.stop.at, free: s.free })) : [], [ends, watch, sight]);
  const stains = useMemo(() => stays.flatMap((s) => { const p = s.kind === "horde" && atlas.stops.find((x) => x.id === s.placeId); return p ? [{ id: s.key, at: p.at }] : []; }), [stays, atlas]);
  const away = stays.filter((s) => !atlas.stops.some((x) => x.id === s.placeId)), rooms = open && stop ? atlas.eyes.filter((e) => e.accuracy === "room" && e.place.id === stop.id) : [], result = ends.length === 2 ? measure(ends[0]!.at, ends[1]!.at) : null;

  const pin = (s: Stop, style?: React.CSSProperties) => <StopPin key={s.id} stop={s} style={style} homes={homes} on={s.id === at || ends.includes(s)} onOpen={openStop} />;
  const keys = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget || !api.current) return; const v = api.current.view(), by = v.far * 0.12, go: Record<string, Partial<View>> = { ArrowUp: { n: v.n + by }, ArrowDown: { n: v.n - by }, ArrowLeft: { e: v.e - by }, ArrowRight: { e: v.e + by }, "+": { far: v.far / 1.35 }, "=": { far: v.far / 1.35 }, "-": { far: v.far * 1.35 } };
    if (go[e.key]) { e.preventDefault(); zoomSafe(api.current, go[e.key]!); }
  };
  const toggle = (key: string, on: boolean, value: string) => () => put({ [key]: on ? "" : value });
  return (
    <main className="map-page">
      <h2 className="sr-only">Map</h2>
      {positions?.error !== null && positions && <p role="alert" className="note map-note">{author ? `The positions in wiki/places/gps.json cannot be read. ${positions.error} Ask the writer session to repair the file. The map then opens by itself.` : "The map cannot be opened now."}</p>}
      <div ref={top} className="map-tools">
          <Finder atlas={atlas} codex={codex} onPick={(f) => { if (f.stop) openStop(f.stop); else if (f.at) { setFound(f.at); put({ place: "", inside: "" }); api.current?.fly({ e: f.at.e, n: f.at.n, far: Math.min(api.current.view().far, 90) }); } }} />
          <div className="map-rows">
          {!flat && <div role="group" aria-label="View">
            <button type="button" className="act" onClick={() => api.current?.fly({ ...STREET, far: innerWidth < 700 ? 330 : STREET.far })}>Whole street</button>
            <button type="button" className="act" onClick={() => api.current?.fly({ ...CITY, far: innerWidth < 700 ? 9400 : CITY.far }, 1700)}>City</button>
            <button type="button" className="act" onClick={() => api.current?.fly({ turn: 0 }, 500)}>North up</button>
            <button type="button" className="act" aria-label="Turn left" onClick={() => api.current?.fly({ turn: api.current.view().turn - 0.5 }, 400)}>↶</button>
            <button type="button" className="act" aria-label="Turn right" onClick={() => api.current?.fly({ turn: api.current.view().turn + 0.5 }, 400)}>↷</button>
            <button type="button" className="act" aria-label="Smaller" data-far onClick={() => api.current && zoomSafe(api.current, { far: api.current.view().far * 1.5 })}>−</button>
            <button type="button" className="act" aria-label="Larger" data-far onClick={() => api.current && zoomSafe(api.current, { far: api.current.view().far / 1.5 })}>+</button>
          </div>}
          <div role="group" aria-label="Show on the map">
            <button type="button" className="act" aria-pressed={night} onClick={toggle("light", night, "night")}>Night</button>
            {dock && <button type="button" className="act" aria-pressed={before} onClick={toggle("then", before, "before")}>One year before</button>}
            {!flat && <><button type="button" className="act" aria-pressed={cameras} onClick={toggle("cameras", cameras, "on")}>Cameras</button>
            <button type="button" className="act" aria-pressed={ways} onClick={toggle("ways", !ways, "off")}>Ways</button>
            {atlas.stops.some((s) => s.id === "place_lift") && <button type="button" className="act" aria-pressed={shaft} onClick={toggle("shaft", shaft, "on")}>Lift shaft</button>}
            <button type="button" className="act" aria-pressed={names} onClick={toggle("names", !names, "off")}>Names</button></>}
            <button type="button" className="act" aria-pressed={measuring} onClick={() => { setMeasuring(!measuring); setEnds([]); }}>Measure</button>
            {works && <button type="button" className="act" aria-pressed={flat} onClick={toggle("map", flat, "flat")}>Flat map</button>}
          </div>
          </div>
      </div>
      <div className="map-stage" data-night={night} data-panel={covered}>
        <div className="map-view" tabIndex={flat ? undefined : 0} role="region" aria-label="Map of the places" onKeyDown={keys} onPointerDownCapture={() => setHint(false)} onWheelCapture={() => setHint(false)}>
          {flat ? <FlatMap atlas={atlas} night={night} before={before} pin={pin} /> : atlas.buildings.length > 0 && <Suspense fallback={<p role="status" className="map-wait">Drawing the map…</p>}>
            <World api={api} atlas={atlas} pins={pins} layer={layer} start={start} night={night} before={before} shaft={shaft} ways={ways} chosen={stop ? stop.id : house} mark={mark} open={open} cover={cover} lines={lines} stains={stains} clickable={clickable} onHouse={onHouse} onGround={ground0} onMove={onMove} onFail={fail} />
          </Suspense>}
          {!flat && <div ref={layer} className="map-pins" data-names={names} hidden={flying}>
            {atlas.stops.map((s) => pin(s))}
            {cameras && groups.map((g) => <button key={g[0]!.id} type="button" className="pin-eye" data-pin={g[0]!.id} data-show="no" data-round={g[0]!.bearing === null} aria-label={`Camera: ${g[0]!.picture.alt}`} title={say(g[0]!.picture.alt)} onClick={() => (g.length > 1 ? setMany(g) : look(g))}>{g.length > 1 && <span>{g.length}</span>}</button>)}
            {stays.map((s) => atlas.stops.some((x) => x.id === s.placeId) && (s.kind === "group" ? <Link key={s.key} to={`/groups/${s.groupId}${who}`} className="pin-flag" data-pin={s.key} data-show="no"><span className="pin-name">{sayStay(codex, s)}</span></Link> : <span key={s.key} className="pin-flag horde" data-pin={s.key} data-show="no"><span className="pin-name">{sayStay(codex, s)}</span></span>))}
          </div>}
          {!flat && !flying && <div className="map-thumb" role="group" aria-label="Zoom and turn">
            <button type="button" aria-label="Larger" onClick={() => api.current && zoomSafe(api.current, { far: api.current.view().far / 1.6 })}>+</button>
            <button type="button" aria-label="Smaller" onClick={() => api.current && zoomSafe(api.current, { far: api.current.view().far * 1.6 })}>−</button>
            <button type="button" aria-label="Turn right" onClick={() => api.current?.fly({ turn: api.current.view().turn + 0.5 }, 400)}>↷</button>
          </div>}
          {!flat && hint && <p className="map-hint">{LIGHT ? "One finger moves the map. Two fingers zoom, turn and tilt it." : "Drag to move. Hold the right button to turn and tilt. Use the wheel to zoom."}</p>}
          {many && <div className="map-many sheet" role="group" aria-label="Pictures from this camera"><p className="sub">Pictures from this camera</p>{many.map((e) => <button key={e.id} type="button" className="to-place" onClick={() => look([e])}>{e.picture.alt}</button>)}<button type="button" className="act" onClick={() => setMany(null)}>Close</button></div>}
          {(measuring || watch) && <div className="map-says sheet" role="status">{measuring ? result ? <><strong>{ends[0]!.name}</strong> <span aria-hidden="true">–</span> <strong>{ends[1]!.name}</strong><p>{`${result.metres < 1000 ? result.metres.toFixed(1) : Math.round(result.metres)} metres in a straight line`}</p>{result.steps !== null && <p>{result.steps === 1 ? "1 step" : `${result.steps} steps`}</p>}{result.steps !== null && <p>{`${Math.abs(result.up).toFixed(1)} metres ${result.up >= 0 ? "higher" : "lower"}`}</p>}</> : <p>{ends.length === 1 ? "Now click the second place." : "Click two places."}</p> : <p>Yellow lines are free. Dark lines meet a wall.</p>}</div>}
          {rooms.length > 0 && <div className="map-says sheet rooms"><p className="sub">Rooms with a picture</p>{rooms.map((e) => <button key={e.id} type="button" className="to-place" onClick={() => look([e])}>{e.picture.alt}</button>)}</div>}
        </div>
        {flying ? null : (chosen || stop) ? <div ref={side} className="map-panel"><PlacePanel key={at} stop={stop} place={chosen} atlas={atlas} eyes={atlas.eyes.filter((e) => e.place.id === at)} open={open} sight={watch && watch.id === at ? sight : null} onSight={() => setWatch(watch || !stop ? null : { id: stop.id, name: stop.name, at: { ...stop.at, h: stop.at.h + 1.5, e: stop.at.e - Math.sign(stop.at.e) * (Math.abs(stop.at.e) > 2 ? 0.3 : 0) } })} onOpen={() => put({ inside: open ? "" : "yes" })} onGo={openStop} onEye={(e) => look([e])} onClose={close} codex={codex} author={author} chapter={chapter} who={who} /></div>
          : neighbours && <div className="map-panel"><aside className="sheet place-panel" aria-label="A house of the neighbours"><div className="flex items-start justify-between gap-3"><h3 className="place-name">A house of the neighbours</h3><button type="button" className="act" onClick={close}>Close</button></div><p className="mt-3">{neighbours.floors === null ? "" : `${neighbours.floors} floors`}</p><p>{`Steps ${stepOf({ e: 0, n: Math.min(...neighbours.cornersLocal.map((c) => c[1])), h: 0 })} to ${stepOf({ e: 0, n: Math.max(...neighbours.cornersLocal.map((c) => c[1])), h: 0 })}`}</p><p className="mt-3 soft">Who lives here is not decided yet</p></aside></div>}
      </div>
      {atlas.buildings.length > 0 && <StepRuler atlas={atlas} codex={codex} onStep={(s) => api.current?.fly({ e: 0, n: atStep(s).n, far: Math.min(api.current.view().far, 120) }, 0)} />}
      <div className="map-below">
        <p className="text-steel">The street, its houses and every place stand on their exact points. Trees, lamps, chimneys, laundry, clouds and the coast are only a drawing. Far landmarks are drawn larger. Grey land has no place of the story.</p>
        {author && own(codex.movements).length > 0 && <p className="mt-1 text-steel">{`${chapter ? `Groups and hordes as they stand in chapter ${chapter}.` : "Groups and hordes where they stand last."} Move the slider to follow them.`}</p>}
        {away.length > 0 && <p className="mt-1 text-steel">Not on the map: {away.map((s) => sayStay(codex, s)).join(", ")}</p>}
        {homes.length > 0 && <section className="mt-8" aria-labelledby="homes"><h3 id="homes" className="sign">Who lives where</h3>
          <ul className="homes">{homes.map((h) => <li key={h.person.id} data-open={!h.lives}>
            <Face home={h} />
            <div className="min-w-0"><Link className="tie-link name" to={personLink(h.person.id, who)}>{nameOf(h.person)}</Link>
              {h.lives ? <p>Lives in <button type="button" className="to-place" onClick={() => openStop(h.lives!.id, "list")}>{nameOf(h.lives)}</button></p> : author && <p className="soft">House not decided yet</p>}
              {h.works && <p>Works at <button type="button" className="to-place" onClick={() => openStop(h.works!.id, "list")}>{nameOf(h.works)}</button></p>}</div>
          </li>)}</ul>
        </section>}
        {atlas.stops.length > 0 && <section className="mt-8" aria-labelledby="all-places"><h3 id="all-places" className="sign">All places</h3><ul className="mt-4 flex flex-wrap gap-3">{atlas.stops.map((s) => <li key={s.id}><button type="button" className="unplaced placed" aria-pressed={s.id === at} onClick={() => openStop(s.id, "list")}>{s.name}</button></li>)}</ul></section>}
        {atlas.waiting.length > 0 && <section className="mt-8" aria-labelledby="loose"><h3 id="loose" className="sign">{author ? "Position not decided yet" : "Other places"}</h3>
          <ul className="mt-4 flex flex-wrap gap-3">{atlas.waiting.map((p) => <li key={p.id}><button type="button" className="unplaced" data-status={p.status} aria-pressed={p.id === at} onClick={() => openStop(p.id, "list")}>{nameOf(p)}</button></li>)}</ul>
        </section>}
      </div>
      {large && <Large title={nameOf(large[shown]!.place)} shots={large.map((e) => e.picture)} shot={large[shown]!.picture} turn={(by) => setShown((shown + by + large.length) % large.length)} onClose={() => { setLarge(null); setFlying(false); api.current?.back(); }} />}
    </main>
  );
}
const ahead = (e: Eye): Point => { const a = (e.bearing! * Math.PI) / 180; return { e: e.at.e + Math.sin(a) * 2, n: e.at.n + Math.cos(a) * 2, h: e.at.h }; };
const zoomSafe = (api: Api, to: Partial<View>) => api.fly({ ...to, ...(to.far ? { far: Math.min(9500, Math.max(9, to.far)) } : {}) }, 260);

const StopPin = memo(function StopPin({ stop: s, style, homes, on, onOpen }: { stop: Stop; style?: React.CSSProperties | undefined; homes: Home[]; on: boolean; onOpen: (id: string) => void }) {
  const [gone, setGone] = useState(false), hot = useHover((h) => h.id === s.id), image = s.place?.images[0], here = homes.filter((h) => h.lives?.id === s.id).slice(0, 3);
  return (
    <button type="button" id={`pin-${s.id}`} className="map-pin" data-pin={s.id} data-show={style ? "full" : "no"} data-hot={hot} data-sure={s.accuracy === "exact" || s.accuracy === "real"} style={style} aria-pressed={on} aria-label={s.name} onClick={() => onOpen(s.id)} onPointerEnter={() => hover(s.id)} onPointerLeave={() => hover(null)} onFocus={() => hover(s.id)} onBlur={() => hover(null)}>
      <i className="pin-stem" />
      <span className="pin-photo">{image && !gone ? <img src={small(image.src, 120)} alt="" draggable={false} decoding="async" onError={() => setGone(true)} /> : <svg viewBox="-24 -24 48 48" aria-hidden="true"><path d={SYMBOL[s.place?.kind ?? "unknown"]} /></svg>}</span>
      {here.length > 0 && <span className="pin-faces">{here.map((h) => <Face key={h.person.id} home={h} />)}</span>}
      <span className="pin-name">{s.name}</span>
    </button>
  );
});

function Finder({ atlas, codex, onPick }: { atlas: ReturnType<typeof atlasOf>; codex: Seen["codex"]; onPick: (f: ReturnType<typeof findOn>[number]) => void }) {
  const [words, setWords] = useState(""), late = useDeferredValue(words), list = useMemo(() => findOn(atlas, codex, late, say), [atlas, codex, late]);
  const pick = (f: (typeof list)[number]) => { onPick(f); setWords(""); };
  return (
    <form className="map-find" role="search" onSubmit={(e) => { e.preventDefault(); if (list[0]) pick(list[0]); }} onKeyDown={(e) => { if (e.key === "Escape") setWords(""); }}>
      <input type="search" aria-label="Find on the map" placeholder="Person, place, step or GPS" value={words} onChange={(e) => setWords(e.target.value)} />
      {words.trim() && <ul>{list.map((f) => <li key={f.key}><button type="button" onClick={() => pick(f)}>{f.text}</button></li>)}{list.length === 0 && <li><p role="status">Nothing found</p></li>}</ul>}
    </form>
  );
}
