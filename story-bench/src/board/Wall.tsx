import { ReactFlow, ReactFlowProvider, useReactFlow, useViewport, useReactFlowStoreApi, ViewportPortal, type NodeChangeset, type Viewport } from "@xyflow/react";
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode, type RefObject } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ProblemNote } from "../app/ProblemNote.tsx";
import { TopBar } from "../app/TopBar.tsx";
import { useViewer, whoIn } from "../app/useViewer.ts";
import { isNews, say, useCodex, useNews } from "../data/useCodex.ts";
import { nameOf } from "../data/people.ts";
import { believedBy, differences, storyFor } from "../data/time.ts";
import type { Viewer } from "../data/visibility.ts";
import { eventLink, personLink } from "../people/Around.tsx";
import { EventTag } from "../time/bits.tsx";
import { nodeTypes, TarpSign, type CardNode, type SignNode } from "./cards.tsx";
import { FocusPanel } from "./FocusPanel.tsx";
import { buildGraph, fold, LENSES, look, pathBetween, type Graph, type Lens } from "./graph.ts";
import { boxOf, firstLayout, plainLayout, shelve, tarpBox, type Box, type Positions } from "./layout.ts";
import { places as placeWords, routes, type Spot } from "./routes.ts";
import { tidy, TIDY_MOST } from "./tidy.ts";
import { edgeTypes, sameThread, type ThreadEdgeType } from "./ThreadEdge.tsx";
import { SavePicture } from "./SavePicture.tsx";
import { useBoard, type Board, type Undone } from "./useBoard.ts";
import "@xyflow/react/base.css";
import "./wall.css";

const LENS_NAMES: Record<Lens, string> = { all: "All", love: "Love", blood: "Blood", family: "Family", secrets: "Secrets", groups: "Groups", mystery: "Mystery", causes: "Causes" };
const EMPTY: Record<Lens, string> = {
  all: "Nothing hangs here yet. Characters, groups and events appear when the story has them.", love: "No love story is known yet.", blood: "Nobody is lost, killed or betrayed yet.",
  family: "No family ties are known yet.", secrets: "Nobody hides anything yet.", groups: "No groups are known yet.", mystery: "Nothing is marked as missing or unknown.", causes: "No event is linked to its result yet.",
};
const DEPTHS = [1, 2, 3, Infinity];
const TOO_MANY = 60, MANY_CARDS = 80;
const ARIA = { "node.a11yDescription.default": "Press Enter to open a person or an event, or F to focus this card. Arrow keys go to connected cards. Shift and an arrow key moves the card. Control Z takes the last move back.", "node.a11yDescription.keyboardDisabled": "Press Enter to open a person or an event, or F to focus this card. Arrow keys go to connected cards. Shift and an arrow key moves the card." };

/** A good place for every card. The page stays alive while it works. */
async function arrange(graph: Graph): Promise<Positions> {
  if (graph.cards.size <= TIDY_MOST) return tidy(graph, () => new Promise((go) => setTimeout(go))).catch(() => plainLayout(graph));
  const [{ default: Elk }, { default: workerUrl }] = await Promise.all([import("elkjs/lib/elk-api.js"), import("elkjs/lib/elk-worker.min.js?url")]);
  const elk = new Elk({ workerUrl });
  const tooLong = new Promise<never>((_, no) => setTimeout(() => no(new Error("The layout took too long.")), 10_000));
  const positions = await Promise.race([firstLayout(graph, elk), tooLong]).catch(() => plainLayout(graph));
  elk.terminateWorker();
  return positions;
}

export function Wall() {
  const { codex, problem, retry } = useCodex();
  const { board, trouble, save, change, undo } = useBoard();
  const [viewer, setViewer] = useViewer();
  const mode = viewer.mode, chapter = viewer.chapter ?? null;
  const [params] = useSearchParams(), who = whoIn(params);
  const comparing = mode === "author" && params.get("compare") === "on" ? chapter ?? 1 : null;

  // The first layout uses the whole story, so that cards never jump between Author and Reader.
  const whole = useMemo(() => codex && buildGraph(codex, null), [codex]);
  const busy = useRef(false);
  useEffect(() => {
    if (!whole || !board || trouble || busy.current || Object.keys(board.positions).length > 0 || whole.cards.size === 0) return;
    busy.current = true;
    void (async () => {
      await save({ ...board, positions: await arrange(whole) });
      busy.current = false;
    })();
  }, [whole, board, trouble, save]);

  const seen = useMemo(() => codex && storyFor(codex, mode === "reader" ? { mode, chapter: chapter! } : { mode, chapter: comparing ?? chapter ?? undefined }), [codex, mode, chapter, comparing]);
  // At one chapter, an event that no chapter tells is not forced into it. It waits in the drawer.
  const waiting = useMemo(() => (seen && mode === "author" && chapter !== null && comparing === null ? seen.events.filter((e) => !e.sample && e.chapters.length === 0) : []), [seen, mode, chapter, comparing]);
  const graph = useMemo(() => seen && buildGraph(waiting.length ? { ...seen, events: seen.events.filter((e) => !waiting.includes(e)) } : seen, comparing ?? chapter), [seen, waiting, comparing, chapter]);
  const believed = useMemo(() => (codex && comparing !== null ? buildGraph(believedBy(codex, comparing), comparing) : null), [codex, comparing]);
  const missed = useMemo(() => (codex && comparing !== null ? differences(codex, comparing) : null), [codex, comparing]);
  const pair = useRef<Pair>({});
  const ready = graph && board && (Object.keys(board.positions).length > 0 || graph.cards.size === 0);
  return (
    <div className="flex h-dvh flex-col">
      <TopBar viewer={viewer} onChange={setViewer} />
      {problem && <ProblemNote problem={problem} viewer={viewer} hasOldData={codex !== null} onRetry={retry} />}
      {trouble && !problem && <p role="alert" className="bg-sail px-4 py-3 text-ink lg:px-8">{trouble}</p>}
      {ready ? <ReactFlowProvider key={`${mode}${comparing !== null}`}><Hanging graph={graph} whole={whole} board={board} viewer={viewer} save={trouble || mode === "reader" || comparing !== null ? null : change} undo={undo} pair={comparing === null ? null : pair} side={comparing === null ? null : "truth"} known={believed}
          beside={believed && <section className="half" aria-label="What the reader believes"><h3>What the reader believes in chapter {comparing}</h3><ReactFlowProvider><Hanging graph={believed} board={board} viewer={READER} save={null} pair={pair} side="reader" /></ReactFlowProvider></section>}
          drawer={waiting.length > 0 ? <details className="drawer"><summary>{waiting.length === 1 ? "1 event is" : `${waiting.length} events are`} not placed in a chapter yet</summary><div><ul className="shelf-row">{waiting.map((e) => <li key={e.id}><EventTag event={e} note={e.dateText?.text} /></li>)}</ul></div></details>
            : missed && <Differences missed={missed} who={who} />} /></ReactFlowProvider>
        : !problem && !trouble && <p role="status" className="p-8">{codex && board ? "Hanging the cards for the first time…" : "Opening the story data…"}</p>}
    </div>
  );
}

/** The two halves of a comparison move together. */
type Pair = { reader?: (v: Viewport) => void; truth?: (v: Viewport) => void };
const READER: Viewer = { mode: "reader", chapter: 1 }; // only to leave out the author's marks: this half was filtered before

function Differences({ missed, who }: { missed: ReturnType<typeof differences>; who: string }) {
  const { people, groups, events, wrong } = missed;
  const count = (n: number, one: string, many: string) => (n === 0 ? [] : [n === 1 ? `1 ${one}` : `${n} ${many}`]);
  const parts = [...count(people.length, "person", "people"), ...count(groups.length, "group", "groups"), ...count(events.length, "event", "events")];
  return (
    <details className="drawer">
      <summary>{parts.length ? `The reader does not know ${parts.join(", ")}` : "The reader knows every card"}{wrong.length > 0 && `. The truth behind ${count(wrong.length, "event", "events")} is hidden`}</summary>
      <div className="grid gap-5">
        {wrong.length > 0 && <section><h4 className="sub">The truth behind what the reader sees</h4><ul>{wrong.map((e) => <li key={e.id} className="mt-2 max-w-prose"><Link className="name" to={eventLink(e.id, who)}>{nameOf(e)}</Link><p>{e.readerBelieves ? "The reader believes" : "The reader sees"}: {(e.readerBelieves ?? e.action).text}</p><p>The truth: {e.truth?.text ?? "Not decided yet"}</p></li>)}</ul></section>}
        {people.length + groups.length > 0 && <section><h4 className="sub">People and groups</h4><p>{[...people.map((p) => <Link key={p.id} className="tie-link" to={personLink(p.id, who)}>{nameOf(p)}</Link>), ...groups.map((g) => <span key={g.id}>{nameOf(g)}</span>)].flatMap((x, i) => (i ? [", ", x] : [x]))}</p></section>}
        {events.length > 0 && <section><h4 className="sub mb-2">Events</h4><ul className="shelf-row">{events.map((e) => <li key={e.id}><EventTag event={e} note={e.dateText?.text} /></li>)}</ul></section>}
      </div>
    </details>
  );
}

const zoomName = (z: number) => (z < 0.36 ? "far" : z < 0.95 ? "middle" : "near");

/** Words are 14 px or more on the screen. Their size changes in steps, so that they do not dance while I zoom. */
/** With so few arrows on the wall, every word is shown, also one that touches the edge of a card. */
const FEW = 14;
const wordSize = (z: number) => Math.max(16, Math.round(14.2 / 1.12 ** Math.floor(Math.log(z) / Math.log(1.12) + 1e-6)));

/** Names and words change size in small steps. A new size at every moment of a zoom would restyle the whole wall each time. */
const nameStep = (z: number) => (1.08 ** Math.floor(Math.log(z) / Math.log(1.08) + 1e-6)).toFixed(3);

/** How near I am, once the zoom rests. While it runs, the wall only grows or shrinks as one picture: names and words are not placed again at every moment. */
function useCalmZoom(): number {
  const now = useReactFlowStoreApi().viewportStore, [calm, setCalm] = useState(() => now.getState().transform[2]);
  useEffect(() => {
    let z = now.getState().transform[2], last = -Infinity, wait: ReturnType<typeof setTimeout> | undefined;
    setCalm(z);
    const stop = now.subscribe((s) => {
      if (s.transform[2] === z) return;
      z = s.transform[2];
      const t = performance.now(), jump = t - last > 250; // a single step, or the start of a zoom
      last = t;
      clearTimeout(wait);
      if (jump) setCalm(z); else wait = setTimeout(() => setCalm(z), 120);
    });
    return () => { stop(); clearTimeout(wait); };
  }, [now]);
  return calm;
}

/** The same function for as long as the wall hangs. A new one at every drawing would make every card and thread draw again. */
function useSteady<A extends unknown[]>(does: (...a: A) => void): (...a: A) => void {
  const newest = useRef(does);
  useLayoutEffect(() => { newest.current = does; });
  return useCallback((...a: A) => newest.current(...a), []);
}

type Hung = { graph: Graph; /** Every card of the story, also those not in this view: they move too when I tidy up. */ whole?: Graph | null; board: Board; viewer: Viewer; save: ((b: Board, tidied?: boolean) => void) | null; undo?: () => Undone | "empty" | null; pair: RefObject<Pair> | null; side: "reader" | "truth" | null; known?: Graph | null; beside?: ReactNode; drawer?: ReactNode };
function Hanging({ graph, whole = null, board, viewer, save, undo, pair, side, known = null, beside, drawer }: Hung) {
  const [params, setParams] = useSearchParams();
  const flow = useReactFlow();
  const near = useCalmZoom(), zoom = zoomName(near), size = wordSize(near);
  const wall = useRef<HTMLDivElement>(null);

  // What I look at is part of the address. A name in the address that this viewer may not know is removed.
  const lenses = LENSES.filter((l) => l !== "secrets" || viewer.mode === "author");
  const lens = lenses.find((l) => l === params.get("lens")) ?? "all";
  const depth = params.get("depth") === "all" ? Infinity : DEPTHS.find((d) => String(d) === params.get("depth")) ?? 1;
  const wanted = params.get("focus");
  const focus = wanted && graph.cards.has(wanted) ? wanted : null;
  const choose = useCallback((changes: Record<string, string | null>) => setParams((old) => {
    const next = new URLSearchParams(old);
    for (const [k, v] of Object.entries(changes)) if (v === null) next.delete(k); else next.set(k, v);
    return next;
  }, { replace: true }), [setParams]);
  // "path=a~b" shows only the threads that connect two cards.
  const asked = params.get("path"), way = useMemo(() => { const [a, b] = (asked ?? "").split("~"); return a && b ? pathBetween(graph, a, b) : null; }, [graph, asked]);
  const news = useNews();
  const follows = side === "reader";
  useEffect(() => {
    if (follows) return;
    if (wanted && !focus) choose({ focus: null });
    if (asked && !way) choose({ path: null });
    if (params.get("lens") && lens === "all") choose({ lens: null });
  }, [wanted, focus, asked, way, lens, params, choose, follows]);
  useEffect(() => {
    if (!pair || !side) return;
    pair.current[side] = (v) => { const now = flow.getViewport(); if (now.x !== v.x || now.y !== v.y || now.zoom !== v.zoom) void flow.setViewport(v); };
    return () => { pair.current[side] = undefined; };
  }, [pair, side, flow]);

  const [moved, setMoved] = useState<Positions | null>(null); // while I drag
  const places = moved ?? board.positions;
  const latest = useRef(places);
  latest.current = places;
  useEffect(() => setMoved(null), [board]);

  const folded = useMemo(() => new Set(board.folded.filter((id) => graph.cards.has(id))), [board.folded, graph]);
  const { shown, lit } = useMemo(() => {
    if (way) { const cards = new Set(way.cards); for (const id of way.cards) { const g = graph.cards.get(id)!.groupId; if (g) cards.add(g); } return { shown: { cards, threads: way.threads }, lit: null }; }
    const seen = look(graph, { lens, depth, focus });
    return { shown: fold(graph, seen.shown, folded), lit: seen.lit && fold(graph, seen.lit, folded) };
  }, [graph, lens, depth, focus, folded, way]);
  const { all, shelf, sign } = useMemo(() => shelve(graph, places), [graph, places]);

  const datas = useMemo(() => new Map([...graph.cards.values()].map((card) => [card.id, {
    card, viewer, focused: card.id === focus, faded: lit !== null && !lit.cards.has(card.id), unseen: known !== null && !known.cards.has(card.id), folded: folded.has(card.id), fresh: isNews(card.id, news, viewer.mode === "author"),
    members: [...graph.cards.values()].filter((c) => c.groupId === card.id).length,
  }])), [graph, viewer, focus, lit, folded, known, news]);
  // New cards wait on the shelf in every view, until I give them a place.
  const visible = useMemo(() => new Set([...shown.cards, ...(lens === "all" && !way ? shelf : [])]), [shown, shelf, lens, way]);
  const boxes = useMemo(() => {
    const inView = (id: string) => visible.has(id) && !shelf.has(id);
    return new Map<string, Box>([...graph.cards.values()].map((c) => [c.id, c.kind === "tarp" ? tarpBox(graph, c, all, folded.has(c.id), folded.has(c.id) ? () => true : inView) : boxOf(c, all[c.id]!)]));
  }, [graph, all, folded, shelf, visible]);
  const hungBefore = useRef(new Map<string, CardNode>());
  const nodes = useMemo(() => {
    const kept: typeof hungBefore.current = new Map();
    const list: (CardNode | SignNode)[] = [...visible].map((id) => {
      const b = boxes.get(id)!, data = datas.get(id)!, zIndex = data.card.kind === "tarp" ? 0 : id === focus ? 30 : 20;
      // Only a card that moved or changed is drawn again.
      const old = hungBefore.current.get(id);
      const node: CardNode = old && old.data === data && old.zIndex === zIndex && old.position.x === b.x && old.position.y === b.y && old.width === b.w && old.height === b.h ? old : {
        id, type: data.card.kind, position: { x: b.x, y: b.y }, width: b.w, height: b.h, measured: { width: b.w, height: b.h }, zIndex, data,
        ariaLabel: `${{ photo: "Character", tag: "Event", tarp: "Group" }[data.card.kind]}: ${data.card.title}${data.fresh ? ", changed" : ""}`,
      };
      kept.set(id, node);
      return node;
    });
    hungBefore.current = kept;
    if (sign && lens === "all" && viewer.mode === "author") list.push({ id: "shelf-sign", type: "sign", position: sign, width: 600, height: 50, measured: { width: 600, height: 50 }, draggable: false, focusable: false, data: {} });
    return list;
  }, [visible, boxes, datas, sign, lens, viewer.mode, focus]);

  const [named, setNamed] = useState<string | null>(null);
  // On a very large wall, what nobody can see from here is left out, not only hidden.
  const large = visible.size > MANY_CARDS, sees = useDeferredValue(zoom);
  const blocks = useMemo(() => [...visible].filter((id) => graph.cards.get(id)!.kind !== "tarp").map((id) => ({ id, box: boxes.get(id)! })), [visible, graph, boxes]);
  const ways = useMemo(() => routes(graph, shown.threads, (id) => boxes.get(id)!, blocks, !large), [graph, shown, boxes, blocks, large]);
  // While I drag, a word stays at the same part of its thread, so nothing jumps.
  const settled = useRef(new Map<string, Spot>());
  const spots = useMemo(() => {
    if (moved || large) return settled.current;
    const signs = [...visible].filter((id) => graph.cards.get(id)!.kind === "tarp").map((id) => { const b = boxes.get(id)!; return { x: b.x + 40, y: b.y + 36, w: Math.min(b.w - 80, graph.cards.get(id)!.title.length * 25), h: 64 }; });
    const seen = lit ? lit.threads.filter((t) => ways.has(t.id)) : shown.threads;
    const found = placeWords(seen, ways, [...blocks.filter((b) => !lit || lit.cards.has(b.id)).map((b) => b.box), ...signs], size);
    if (shown.threads.length <= FEW) for (const s of found.values()) s.free = true;
    return (settled.current = found);
  }, [moved, large, visible, graph, boxes, lit, shown, ways, blocks, size]);
  const drawn = useRef(new Map<string, ThreadEdgeType>());
  const threads = useMemo(() => {
    const bright = lit && new Set(lit.threads.map((t) => t.id)), next: typeof drawn.current = new Map();
    const list = shown.threads.map((thread): ThreadEdgeType => {
      const faded = bright !== null && !bright.has(thread.id), isNamed = way !== null || named === thread.id || (bright !== null && !faded);
      const data = {
        thread, route: ways.get(thread.id)!, spot: spots.get(thread.id) ?? { t: 0.5, dx: 0, dy: 0, free: false }, size: large ? 16 : size, faded, named: isNamed,
        tarps: graph.cards.get(thread.from)!.kind === "tarp" || graph.cards.get(thread.to)!.kind === "tarp", label: !large || isNamed || sees === "near",
      };
      // Only a thread that changed is drawn again.
      const old = drawn.current.get(thread.id);
      const edge = old?.data && sameThread(old.data, data) ? old : { id: thread.id, type: "thread" as const, source: thread.from, target: thread.to, zIndex: isNamed ? 11 : 10, focusable: false, data };
      next.set(thread.id, edge);
      return edge;
    });
    drawn.current = next;
    return list;
  }, [shown, lit, graph, named, ways, spots, way, large, sees, size]);
  // The threads of a card on the shelf would cross the whole wall. They appear when I focus the card, or pin it.
  const pinning = save !== null && focus === null && way === null;
  const edges = useMemo(() => threads.filter((t) => !(large && sees === "far" && !focus && !t.data!.tarps) && !(pinning && (shelf.has(t.source) || shelf.has(t.target)))), [threads, large, sees, focus, pinning, shelf]);

  const move = useCallback((id: string, dx: number, dy: number): Positions => {
    const card = graph.cards.get(id)!, from = shelve(graph, latest.current).all;
    const members = card.kind === "tarp" ? [...graph.cards.values()].filter((c) => c.groupId === id).map((c) => c.id) : [];
    const next = { ...latest.current };
    for (const m of members.length > 0 ? members : [id]) next[m] = { x: from[m]!.x + dx, y: from[m]!.y + dy };
    return next;
  }, [graph]);
  const onNodesChange = useSteady((changes: NodeChangeset<CardNode | SignNode>) => {
    if (!save) return;
    for (const c of changes) if (c.type === "position" && c.position && c.dragging) {
      const box = boxes.get(c.id);
      if (box) { latest.current = move(c.id, c.position.x - box.x, c.position.y - box.y); setMoved(latest.current); }
    }
  });

  // Show the whole view when the view changes, but on a small screen photos and threads come before "all of it".
  // A click on a card never moves the wall.
  const show = useCallback((ids: Iterable<string>, duration = 300, minZoom = 0.25) => {
    const list = [...ids].map((id) => ({ id }));
    if (list.length > 0) void flow.fitView({ nodes: list, padding: "36px", minZoom, maxZoom: 1.1, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration });
  }, [flow]);
  // A phone is too narrow for the whole first view, so it opens on the leads.
  const opening = useMemo(() => {
    const leads = [...visible].filter((id) => graph.cards.get(id)!.lead);
    return lens === "all" && leads.length > 0 && innerWidth < 640 ? leads : save && shelf.size < visible.size ? [...visible].filter((id) => !shelf.has(id)) : [...visible];
  }, [visible, graph, lens, shelf, save]);
  const view = `${lens} ${depth} ${way ? asked : ""}`, lastView = useRef("");
  useEffect(() => {
    if (follows || lastView.current === view) return;
    const first = lastView.current === "";
    const wait = requestAnimationFrame(() => { lastView.current = view; show(way ? visible : first && lit ? lit.cards : opening, first ? 0 : 300, !way && Number.isFinite(depth) ? (shown.threads.length <= FEW && innerWidth >= 640 ? 0.365 : 0.4) : 0.25); });
    return () => cancelAnimationFrame(wait);
  }, [view, depth, opening, lit, show, follows, way, visible]);

  // Choosing a card keeps the wall still, unless some of its cards are out of sight. The wait leaves room for a double click.
  const framed = useRef<string | null>(null);
  useEffect(() => {
    if (follows || !focus || !lit || framed.current === `${focus} ${depth} ${lens}`) { if (!focus) framed.current = null; return; }
    const wait = setTimeout(() => {
      framed.current = `${focus} ${depth} ${lens}`;
      const v = flow.getViewport(), frame = wall.current?.getBoundingClientRect();
      const hidden = frame && [...lit.cards].some((id) => { const b = boxes.get(id); return b && (b.x * v.zoom + v.x < 0 || b.y * v.zoom + v.y < 0 || (b.x + b.w) * v.zoom + v.x > frame.width || (b.y + b.h) * v.zoom + v.y > frame.height); });
      if (!hidden || !frame) return;
      // Everything at once when names and words can still be read. Otherwise the chosen card stands in the middle.
      const all = [...lit.cards].map((id) => boxes.get(id)!), wide = Math.max(...all.map((b) => b.x + b.w)) - Math.min(...all.map((b) => b.x)), high = Math.max(...all.map((b) => b.y + b.h)) - Math.min(...all.map((b) => b.y));
      if (Math.min((frame.width - 72) / wide, (frame.height - 72) / high) >= 0.33) return show(lit.cards);
      const b = boxes.get(focus)!;
      void flow.setCenter(b.x + b.w / 2, b.y + b.h / 2, { zoom: 0.42, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300 });
    }, 380);
    return () => clearTimeout(wait);
  }, [focus, depth, lens, lit, boxes, flow, show, follows]);

  // "Tidy up" moves every card, so the old places stay at hand until I leave the page.
  const [tidying, setTidying] = useState(false), [before, setBefore] = useState<Positions | null>(null);
  const tidyUp = async () => {
    if (!save || !whole) return;
    setTidying(true);
    const old = board.positions, positions = await arrange(whole);
    save({ ...board, positions }, true);
    setBefore(old); setTidying(false);
    lastView.current = ""; // the new wall is shown as a whole
  };

  // The notice about new cards goes away when I have seen them, because it would lie over them.
  const [shelfSeen, setShelfSeen] = useState(false);
  const showShelf = () => { show(visible); setShelfSeen(true); wall.current?.querySelector<HTMLElement>(`.react-flow__node[data-id="${[...shelf][0]}"]`)?.focus({ preventScroll: true }); };

  const goTo = useCallback((id: string, moveKeyboard = false) => {
    const box = boxes.get(id);
    if (!box) return;
    const z = Math.max(flow.getZoom(), 0.6);
    void flow.setCenter(box.x + box.w / 2, box.y + box.h / 2, { zoom: z, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300 });
    if (moveKeyboard) requestAnimationFrame(() => wall.current?.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)?.focus({ preventScroll: true }));
  }, [boxes, flow]);

  /** The keyboard can reach a card that is outside the window. Then the wall comes to it. */
  const follow = (e: FocusEvent) => {
    const node = (e.target as HTMLElement).closest<HTMLElement>(".react-flow__node"), frame = wall.current?.getBoundingClientRect();
    const b = boxes.get(node?.dataset.id ?? ""), v = flow.getViewport();
    if (!node || !frame || !b || !node.matches(":focus-visible")) return;
    // Not the card's place on the screen: the browser has just scrolled it, and the board takes that back.
    const left = b.x * v.zoom + v.x, top = b.y * v.zoom + v.y;
    if (left < 0 || top < 0 || left + b.w * v.zoom > frame.width || top + b.h * v.zoom > frame.height) goTo(node.dataset.id!);
  };

  /** The photo leaves the wall and becomes the picture on the person's page. */
  const navigate = useNavigate();
  const open = (id: string) => {
    if (graph.cards.get(id)?.kind === "tag") { void navigate(eventLink(id, whoIn(params))); return; }
    if (graph.cards.get(id)?.kind === "tarp") { void navigate(`/groups/${id}${whoIn(params)}`); return; }
    const photo = wall.current?.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"] .photo`);
    if (photo) photo.style.viewTransitionName = "person";
    void navigate(`/people/${id}${whoIn(params)}`, { viewTransition: true });
  };

  // Ctrl Z takes back what I did on the wall. Only when I moved nothing here does it reach the edits of the story.
  useEffect(() => {
    const onUndo = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "z" || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || !save || !undo) return;
      if ((e.target as HTMLElement | null)?.closest?.("dialog, textarea, input:not([type=radio], [type=checkbox], [type=range])")) return;
      const done = moved ? "empty" : undo(); // not in the middle of a drag
      if (done === null) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (moved) return;
      if (done === "empty") return say("Nothing more to take back on the wall.");
      if (done.tidied) { setBefore(null); lastView.current = ""; }
      const cards = done.ids.map((id) => graph.cards.get(id)?.title);
      say(done.ids.length === 0 ? "The group is as it was." : cards.length === 1 && cards[0] ? `${cards[0]} is back in its place.` : "The cards are back in their places.");
    };
    addEventListener("keydown", onUndo, true); // before the undo of the story, which listens too
    return () => removeEventListener("keydown", onUndo, true);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (el?.closest("dialog")) return;
      if (e.ctrlKey || e.metaKey || e.altKey || (el instanceof HTMLInputElement && el.type !== "radio") || el instanceof HTMLSelectElement) return;
      const mine = wall.current?.contains(el) ?? false;
      if (follows ? !mine : side && !mine && el?.closest(".wall")) return; // one half answers, not both
      const at = el?.closest<HTMLElement>(".react-flow__node")?.dataset.id;
      const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      const digit = /^[1-8]$/.test(e.key) ? lenses.find((l) => l === LENSES[Number(e.key) - 1]) : undefined;
      if (e.key === "Escape") choose({ focus: null, path: null });
      else if (digit) choose({ lens: digit === "all" ? null : digit });
      else if (at && e.key === "Enter" && graph.cards.has(at) && graph.cards.get(at)!.kind !== "tarp") open(at);
      else if (at && graph.cards.has(at) && (e.key === "Enter" || e.key.toLowerCase() === "f")) choose({ focus: at });
      else if (at && way && e.shiftKey) { if (save) { latest.current = move(at, way[0]! * 20, way[1]! * 20); save({ ...board, positions: latest.current }); } } // the next key press may come before the next drawing
      else if (at && way) {
        const here = boxes.get(at)!;
        const best = shown.threads.flatMap((t) => (t.from === at ? [t.to] : t.to === at ? [t.from] : [])).map((id) => {
          const b = boxes.get(id)!, dx = b.x + b.w / 2 - here.x - here.w / 2, dy = b.y + b.h / 2 - here.y - here.h / 2;
          return { id, far: Math.hypot(dx, dy), along: dx * way[0]! + dy * way[1]! };
        }).filter((c) => c.along > c.far * 0.5).sort((a, b) => a.far / a.along - b.far / b.along || a.far - b.far)[0];
        if (best) goTo(best.id, true);
      } else return;
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  const onMove = useSteady((e: unknown, v: Viewport) => { if (pair && side && (e || !follows)) pair.current[follows ? "truth" : "reader"]?.(v); });
  const onDrop = useSteady(() => { if (save) save({ ...board, positions: latest.current }); });
  const onCard = useSteady((_: unknown, n: CardNode | SignNode) => { if (n.type !== "sign") choose({ focus: n.id }); });
  const onCardTwice = useSteady((_: unknown, n: CardNode | SignNode) => { if (n.type === "photo" || n.type === "tag") open(n.id); });
  const onWall = useSteady(() => { choose({ focus: null }); setNamed(null); });
  const onThread = useSteady((_: unknown, t: ThreadEdgeType) => setNamed(t.id)), offThread = useSteady(() => setNamed(null));
  const signs = useMemo(() => <ViewportPortal>{[...visible].filter((id) => graph.cards.get(id)!.kind === "tarp").map((id) => { const b = boxes.get(id)!; return <TarpSign key={id} data={datas.get(id)!} x={b.x} y={b.y} width={b.w} />; })}</ViewportPortal>, [visible, graph, boxes, datas]);

  const card = focus ? graph.cards.get(focus)! : null;
  const isEmpty = shown.cards.size === 0;
  const hanging = (
        <div ref={wall} className="wall min-h-0 min-w-0 flex-1" data-zoom={zoom} data-focus={lit !== null} style={{ "--zoom": nameStep(near) } as CSSProperties} onFocus={follow}>
          <Plywood />
          <ReactFlow<CardNode | SignNode, ThreadEdgeType>
            id={side ?? "wall"} onMove={onMove}
            nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} onNodeDragStop={onDrop}
            onNodeClick={onCard} onNodeDoubleClick={onCardTwice} onPaneClick={onWall} onEdgeClick={onThread} onEdgeMouseEnter={onThread} onEdgeMouseLeave={offThread}
            nodesDraggable={save !== null} nodesConnectable={false} elementsSelectable={false} edgesFocusable={false} disableKeyboardA11y
            zIndexMode="manual" minZoom={0.25} maxZoom={2} zoomOnDoubleClick={false} deleteKeyCode={null} nodeDragThreshold={4} ariaLabelConfig={ARIA} onlyRenderVisibleElements={large}
          >
            {signs}
          </ReactFlow>
          {isEmpty && <p role="status" className="absolute inset-x-0 top-1/3 px-6 text-center text-xl">{EMPTY[lens]}</p>}
          {save && lens === "all" && !way && shelf.size > 0 && !shelfSeen && <button type="button" className="act absolute bottom-4 left-4" onClick={showShelf}>{shelf.size === 1 ? "1 new card waits" : `${shelf.size} new cards wait`} below the wall. Show</button>}
          {shown.threads.length > TOO_MANY && lens === "all" && !focus && <p role="status" className="absolute top-4 start-4 bg-sail px-4 py-2 text-ink">{shown.threads.length} threads are hard to read. Choose one kind below, for example Family.</p>}
        </div>
  );
  if (follows) return hanging;
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <h2 className="sr-only">The wall</h2>
      {way && <p role="status" className="path-note">From {graph.cards.get(way.cards[0]!)!.title} to {graph.cards.get(way.cards.at(-1)!)!.title}<button type="button" className="quiet" onClick={() => choose({ path: null })}>Show the whole wall</button></p>}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {beside}
        {side ? <section className="half" aria-label="The truth"><h3>The truth</h3>{hanging}</section> : hanging}
        {card && <FocusPanel card={card} graph={graph} viewer={viewer} folded={folded.has(card.id)} onOpen={open} onClose={() => choose({ focus: null })}
          onFocus={(id) => { choose({ focus: id }); goTo(id); }}
          onFold={save && ((id) => save({ ...board, folded: folded.has(id) ? board.folded.filter((g) => g !== id) : [...board.folded, id] }))} />}
      </div>
      {drawer}
      <div className="controls">
        <Choices name="lens" legend="Show" options={lenses.map((l) => ({ value: l, label: LENS_NAMES[l] }))} value={lens} onChange={(v) => choose({ lens: v === "all" ? null : v })} />
        <Choices name="depth" legend="Steps" disabled={lens !== "all" && !focus} options={DEPTHS.map((d) => ({ value: String(d), label: Number.isFinite(d) ? String(d) : "Everything" }))} value={String(depth)}
          onChange={(v) => choose({ depth: v === "1" ? null : v === "Infinity" ? "all" : v })} />
        {viewer.mode === "author" && <label className={side ? "choice" : "choice max-md:hidden"}><input type="checkbox" className="sr-only" checked={side !== null} onChange={() => choose(side ? { compare: null } : { compare: "on", at: params.get("at") ?? "1" })} />Compare with the reader</label>}
        <div className="flex lg:ms-auto">
          <button type="button" className="choice sign-button" aria-label="Zoom out" onClick={() => void flow.zoomOut({ duration: 150 })}>−</button>
          <button type="button" className="choice sign-button" aria-label="Zoom in" onClick={() => void flow.zoomIn({ duration: 150 })}>+</button>
          <button type="button" className="choice" onClick={() => show(lit ? lit.cards : visible)}>Fit</button>
          {save && side === null && !isEmpty && (before
            ? <button type="button" className="choice" onClick={() => { save({ ...board, positions: before }); setBefore(null); lastView.current = ""; }}>Put the cards back</button>
            : <button type="button" className="choice" disabled={tidying} onClick={() => void tidyUp()}>{tidying ? "Tidying…" : "Tidy up"}</button>)}
          {side === null && !isEmpty && <SavePicture name={`wall-${lens}${viewer.chapter ? `-chapter-${viewer.chapter}` : ""}${viewer.mode === "reader" ? "-reader" : ""}`} shot={() => ({ cards: [...visible].map((id) => ({ data: datas.get(id)!, box: boxes.get(id)! })), threads: threads.map((e) => e.data!),
            caption: `${lens === "all" ? "The wall" : LENS_NAMES[lens]}${viewer.mode === "reader" ? `, as a reader knows it in chapter ${viewer.chapter}` : `${viewer.chapter ? `, chapter ${viewer.chapter}` : ""}. Author's copy, with secrets`}` })} />}
        </div>
      </div>
    </main>
  );
}

function Choices({ name, legend, disabled = false, options, value, onChange }: { name: string; legend: string; disabled?: boolean; options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="float-start pe-2 text-steel">{legend}</legend>
      {options.map((o) => <label key={o.value} className="choice"><input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />{o.label}</label>)}
    </fieldset>
  );
}

const SHEET = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="960"><path d="M0 1H1500M1 0V960" stroke="#000" stroke-opacity=".16" stroke-width="3"/><g fill="#000" fill-opacity=".2"><circle cx="34" cy="34" r="6"/><circle cx="1466" cy="34" r="6"/><circle cx="34" cy="926" r="6"/><circle cx="1466" cy="926" r="6"/><circle cx="760" cy="34" r="6"/></g><g fill="none" stroke="#fff" stroke-opacity=".022" stroke-width="5"><path d="M0 130C420 90 700 190 1500 120M0 300C500 360 900 250 1500 310M0 520C380 480 860 600 1500 500M0 700C520 660 980 770 1500 690M0 850C450 890 1000 800 1500 870"/></g></svg>`)}")`;
/** The painted plywood moves with the cards, because they hang on it. */
function Plywood() {
  const { x, y, zoom } = useViewport();
  return <div className="plywood" aria-hidden="true" style={{ backgroundImage: SHEET, backgroundSize: `${1500 * zoom}px ${960 * zoom}px`, backgroundPosition: `${x}px ${y}px` } as CSSProperties} />;
}
