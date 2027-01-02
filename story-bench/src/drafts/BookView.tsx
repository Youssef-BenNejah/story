// A chapter as a real book. A hidden copy of the text is set in columns as large as a page; what lands in a column is a page.
import { small } from "../data/picture.ts";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { lastOpen, openAt, pageOf, sidesOf, whereIs, type Book, type Item, type Side, type Slice, type Word } from "../data/book.ts";
import "./book.css";

type Picture = { src: string; alt: string };
type Props = { book: Book; number: number; /** As many pages as the manga version, or null. */ goal: number | null; cover: Picture | null; /** A picture of the place, by the number of the part. */ pictures: Map<number, Picture> };
type Size = { wide: boolean; w: number; h: number; tw: number; th: number };
type Print = { font: number; lead: number; words?: number };
type Made = { pages: Slice[][]; items: Item[]; size: Size; print: Print; book: Book };
type View = { at: number; turn: { from: number; to: number } | null };
const GAP = 40, STRIPS = 8, calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function sizeOf(room: HTMLElement): Size {
  const full = document.fullscreenElement !== null, across = room.clientWidth, wide = across >= 900;
  const above = full ? 20 : room.getBoundingClientRect().top + scrollY + 8, tall = Math.max(wide ? 600 : 420, innerHeight - (wide || full ? above + 82 : 130));
  let h = tall, w = wide ? Math.min(h * 0.74, across / 2 - 28) : Math.min(across - 8, h * 0.74);
  w = Math.floor(w / STRIPS) * STRIPS; h = Math.floor(Math.min(h, w * 1.78));
  const tw = Math.floor(w * (wide ? 0.82 : 0.88)), th = h - Math.round(h * 0.075) - Math.round(Math.max(38, h * 0.07));
  return { wide, w, h, tw, th };
}
const isEven = (size: Size, print: Print) => size.tw / print.font >= 24;
const rtl = () => document.documentElement.dir === "rtl";

/** The largest letters that give the book its number of pages. Letters under 12.5 pixels are too small to read: then the book gets longer. */
function printFor(box: HTMLElement, root: HTMLElement, size: Size, goal: number | null): Print {
  const step = size.tw + GAP, right = rtl(), edge = root.getBoundingClientRect(), LEAD = right ? 1.7 : 1.45;
  const count = (print: Print) => {
    box.style.setProperty("--font", `${print.font}px`); box.style.setProperty("--lead", String(print.lead)); box.style.setProperty("--words", `${print.words ?? 0}em`); box.dataset.even = String(isEven(size, print));
    const r = [...(root.lastElementChild?.getClientRects() ?? [])].at(-1);
    return r ? Math.floor(((right ? edge.right - r.right : r.left - edge.left) + 1) / step) + 1 : 0;
  };
  const plain = { font: Math.round(Math.min(20, Math.max(16, size.w / 28)) * 2) / 2, lead: LEAD };
  if (!goal) { count(plain); return plain; }
  let low = 12.5, high = 30;
  if (count({ font: low, lead: LEAD }) >= goal) return { font: low, lead: LEAD };
  while (high - low > 0.04) { const mid = (low + high) / 2; if (count({ font: mid, lead: LEAD }) > goal) high = mid; else low = mid; }
  // One step of the letters may jump over the goal, because every page then loses a whole line. A little more space between the words lands on it.
  let best: Print = { font: low, lead: LEAD }, most = count(best);
  for (let less = 0; less < 0.7 && most < goal; less += 0.12) {
    const font = low - less; if (font < 12.5) break;
    for (let near = 0, far = 0.12; far - near > 0.002 && most < goal;) {
      const words = (near + far) / 2, next = { font, lead: LEAD, words }, n = count(next);
      if (n > goal) far = words; else { near = words; if (n > most) { best = next; most = n; } }
    }
  }
  count(best);
  return best;
}

/** Cuts the hidden columns into pages. A word that the browser cut in two at the end of a page is cut there too. */
function pagesFrom(root: HTMLElement, items: Item[], step: number): { pages: Slice[][]; items: Item[] } {
  const edge = root.getBoundingClientRect(), right = rtl(), column = (r: DOMRect) => Math.max(0, Math.floor(((right ? edge.right - r.right : r.left - edge.left) + 1) / step)), pages: Slice[][] = [], cut = [...items];
  const put = (page: number, slice: Slice) => { while (pages.length <= page) pages.push([]); pages[page]!.push(slice); };
  [...root.children].forEach((el, i) => {
    const item = items[i]!, spots = [...el.getClientRects()].map(column), first = spots[0] ?? 0, last = spots.at(-1) ?? 0;
    if (!("words" in item) || first === last) return put(first, { item: i, from: 0, to: "words" in item ? item.words.length : 0 });
    const nodes: { node: Text; start: number }[] = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange(), words: Word[] = [];
    for (let n = walk.nextNode(), start = 0; n; n = walk.nextNode()) { nodes.push({ node: n as Text, start }); start += (n as Text).length; }
    const spot = (from: number, to: number) => { const n = nodes.findLast((x) => x.start <= from)!; range.setStart(n.node, from - n.start); range.setEnd(n.node, Math.min(n.node.length, to - n.start)); return [...range.getClientRects()].filter((r) => r.width > 0).map(column); };
    let page = first, from = 0, at = 0;
    const next = (p: number) => { put(page, { item: i, from, to: words.length }); page = p; from = words.length; };
    for (const word of item.words) {
      const long = word.t.trimEnd().length, on = long ? spot(at, at + long) : [], end = Math.max(page, ...on), start = on.length ? Math.max(page, Math.min(...on)) : page;
      if (start > page) next(start);
      if (end > page) {
        let k = 1; while (k < long && Math.max(...spot(at + k, at + k + 1), 0) <= page) k++;
        const head = word.t.slice(0, k); words.push({ ...word, t: /[-–—]$/.test(head) ? head : `${head}-` }); next(end); words.push({ ...word, t: word.t.slice(k) });
      } else words.push(word);
      at += word.t.length;
    }
    put(page, { item: i, from, to: words.length }); cut[i] = { ...item, words };
  });
  return { pages: pages.map((p) => p ?? []), items: cut };
}

function Runs({ words }: { words: Word[] }): ReactNode {
  const runs: { style: Word["style"]; text: string }[] = [];
  for (const w of words) { const last = runs.at(-1); if (last && last.style === w.style) last.text += w.t; else runs.push({ style: w.style, text: w.t }); }
  return runs.map((r, i) => r.style === "em" ? <em key={i}>{r.text}</em> : r.style === "strong" ? <strong key={i}>{r.text}</strong> : <span key={i}>{r.text}</span>);
}
function Piece({ item, from, to, picture }: { item: Item; from: number; to: number; picture?: Picture }) {
  if (item.kind === "break") return <div className="bk-break" role="separator"><svg viewBox="0 0 48 18" aria-hidden="true"><path d="M2 16h11v-5h11V6h11V1h11" /></svg></div>;
  if (item.kind === "head") return <header className="bk-head" data-picture={picture !== undefined}>{picture && <img src={small(picture.src, 600)} alt={picture.alt} draggable={false} />}<p>{item.number}</p><h3>{item.title}</h3></header>;
  return <p className={`bk-${item.kind}`} data-opens={from === 0 && item.opens ? item.opens : undefined} data-more={from > 0 || undefined} data-cut={to < item.words.length || undefined}><Runs words={item.words.slice(from, to)} /></p>;
}

const firstPage = (set: Made, part: number) => set.pages.findIndex((s) => s.some((x) => { const i = set.items[x.item]; return i?.kind === "head" && i.number === part; }));
const partAt = (book: Book, set: Made, page: number) => book.parts.findLast((p) => { const first = firstPage(set, p.number); return first >= 0 && first <= page; });
/** What is printed on one side. On the screen `go` turns to a part; on paper the contents are links inside the file. */
function SideOf({ side: s, set, props: { book, number, cover, pictures }, go }: { side: Side; set: Made; props: Omit<Props, "goal">; go?: (page: number) => void }) {
  if (s.kind === "cover") return <div className="bk-cover">{cover && <img src={small(cover.src, 600)} alt={cover.alt} draggable={false} />}<div><p>Chapter {number}</p><h3>{book.title}</h3></div></div>;
  if (s.kind === "back") return <div className="bk-cover bk-behind" />;
  if (s.kind === "lining") return <div className="bk-lining" />;
  if (s.kind === "blank") return <div className="bk-paper" />;
  if (s.kind === "title") return <div className="bk-paper bk-title"><p>Chapter {number}</p><h3>{book.title}</h3></div>;
  if (s.kind === "contents") return <div className="bk-paper bk-contents"><h3>Contents</h3><ol>{book.parts.map((p) => {
    const page = firstPage(set, p.number), line = <><span>{p.number}</span><b>{p.title}</b><i aria-hidden="true" /><span>{page + 1}</span></>;
    return <li key={p.number}>{go ? <button type="button" onClick={() => go(page)}>{line}</button> : <a href={`#paper-${page + 1}`}>{line}</a>}</li>;
  })}</ol></div>;
  if (s.kind !== "page") return null;
  const here = set.pages[s.page] ?? [], opening = set.items[here[0]?.item ?? -1]?.kind === "head";
  return (
    <div className="bk-paper bk-page">
      {!opening && <p className="bk-running" aria-hidden="true">{s.page % 2 ? partAt(book, set, s.page)?.title : book.title}</p>}
      <div className="bk-words" lang={rtl() ? "ar" : "en"}>{here.map((x) => { const item = set.items[x.item]!; return <Piece key={`${x.item}-${x.from}`} item={item} from={x.from} to={x.to} picture={item.kind === "head" ? pictures.get(item.number) : undefined} />; })}</div>
      <p className="bk-folio" aria-hidden="true">{s.page + 1}</p>
    </div>
  );
}
function Measure({ book, pictures, box, inner }: Pick<Props, "book" | "pictures"> & { box: RefObject<HTMLDivElement | null>; inner: RefObject<HTMLDivElement | null> }) {
  return <div ref={box}><div ref={inner} className="bk-measure bk-words" lang={rtl() ? "ar" : "en"} aria-hidden="true" inert>{book.items.map((item, i) => <Piece key={i} item={item} from={0} to={"words" in item ? item.words.length : 0} picture={item.kind === "head" ? pictures.get(item.number) : undefined} />)}</div></div>;
}
const styleOf = (size: Size, print?: Print) => ({ "--w": `${size.w}px`, "--h": `${size.h}px`, "--tw": `${size.tw}px`, "--th": `${size.th}px`, "--font": `${print?.font ?? 16}px`, "--lead": print?.lead ?? 1.5, "--words": `${print?.words ?? 0}em` }) as CSSProperties;
const FONTS = ["16px 'Atkinson Hyperlegible Next Variable'", "italic 16px 'Atkinson Hyperlegible Next Variable'", "16px 'Patrick Hand'", "700 16px 'Big Shoulders Variable'"];
const useFonts = () => { const [on, setOn] = useState(false); useEffect(() => { let live = true; void Promise.allSettled(FONTS.map((f) => document.fonts.load(f))).then(() => { if (live) setOn(true); }); return () => { live = false; }; }, []); return on; };

/** The same book for a PDF: sheets of 148 by 210 mm, one page on each, whatever the size of the window. */
const PAPER: Size = { wide: false, w: 559, h: 793, tw: 456, th: 678 };
export function PaperBook({ onReady, goal, ...props }: Props & { onReady: () => void }) {
  const { book, pictures } = props, box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), fonts = useFonts(), [set, setSet] = useState<Made | null>(null), ready = useEffectEvent(onReady);
  useLayoutEffect(() => { if (!fonts || set || !box.current || !inner.current) return; const print = printFor(box.current, inner.current, PAPER, goal); setSet({ ...pagesFrom(inner.current, book.items, PAPER.tw + GAP), size: PAPER, print, book }); }, [fonts, set, goal, book]);
  useEffect(() => { if (set) ready(); }, [set]);
  return createPortal(
    <div className="bk-print" style={styleOf(PAPER, set?.print)} data-even={set ? isEven(PAPER, set.print) : undefined}>
      <style>{"@page { size: 148mm 210mm; margin: 0; }"}</style>
      {!set && <Measure book={book} pictures={pictures} box={box} inner={inner} />}
      {set && sidesOf(set.pages.length, false).filter((s) => s.kind !== "back").map((s, i) => <section key={i} className="bk-sheet" id={s.kind === "page" ? `paper-${s.page + 1}` : undefined}><SideOf side={s} set={set} props={props} /></section>)}
    </div>, document.body);
}

export function BookView({ book, number, goal: wanted, cover, pictures }: Props) {
  const room = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), measure = useRef<HTMLDivElement>(null), trial = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null), [set, setSet] = useState<Made | null>(null), [full, setFull] = useState(false);
  const [view, setView] = useState<View>({ at: 0, turn: null }), live = useRef(view), frame = useRef(0), t = useRef(0);
  const show = useCallback((v: View) => { live.current = v; setView(v); }, []);
  // The bookmark: two numbers in this browser, never the words of the story.
  const key = `workbench-bookmark-${number}`, place = useRef<[number, number] | null>(null);
  const fonts = useFonts();
  useLayoutEffect(() => {
    const el = room.current!, look = () => setSize((old) => { const now = sizeOf(el); return old && (Object.keys(now) as (keyof Size)[]).every((k) => old[k] === now[k]) ? old : now; });
    look();
    const eye = new ResizeObserver(look), whole = () => { setFull(document.fullscreenElement !== null); look(); };
    eye.observe(el); addEventListener("resize", look); document.addEventListener("fullscreenchange", whole);
    return () => { eye.disconnect(); removeEventListener("resize", look); document.removeEventListener("fullscreenchange", whole); };
  }, []);

  const ready = set !== null && set.size === size && set.book === book, sides = useMemo(() => set ? sidesOf(set.pages.length, set.size.wide) : [], [set]);
  useLayoutEffect(() => {
    if (!fonts || !size || !measure.current || !trial.current || ready) return;
    const print = printFor(trial.current, measure.current, size, wanted), made = pagesFrom(measure.current, book.items, size.tw + GAP), next = sidesOf(made.pages.length, size.wide);
    if (!set) try { const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null"); if (Array.isArray(saved) && saved.length === 2 && saved.every((n) => Number.isInteger(n))) place.current = saved as [number, number]; } catch { /* A broken bookmark is no bookmark. */ }
    cancelAnimationFrame(frame.current);
    show({ at: place.current ? whereIs(next, pageOf(made.pages, ...place.current), size.wide) : set ? Math.min(live.current.at, 2) : 0, turn: null });
    setSet({ ...made, size, print, book });
  }, [fonts, size, book, wanted, ready, set, key, show]);

  const last = set ? lastOpen(sides, set.size.wide) : 0;
  const remember = useCallback((at: number) => {
    if (!set) return;
    const page = openAt(sides, at, set.size.wide).find((s) => s?.kind === "page"), first = page?.kind === "page" ? set.pages[page.page]?.[0] : undefined;
    place.current = first ? [first.item, first.from] : null;
    try { if (place.current) localStorage.setItem(key, JSON.stringify(place.current)); else if (at === 0 || at === last) localStorage.removeItem(key); } catch { /* The book also opens without a bookmark. */ }
  }, [set, sides, key, last]);

  /** 0: the sheet lies on the right. 1: it lies on the left. In between it bends, and its free edge goes first. */
  const lay = (now: number) => {
    t.current = now;
    const s = body.current?.style, lift = Math.sin(Math.PI * now);
    s?.setProperty("--turn", `${-180 * now + 26 * lift}deg`); s?.setProperty("--flat", `${-180 * now}deg`); s?.setProperty("--bend", `${(-52 * lift) / (STRIPS - 1)}deg`);
    s?.setProperty("--lift", String(lift)); s?.setProperty("--left", String(now > 0.5 ? lift : 0)); s?.setProperty("--right", String(now < 0.5 ? lift : 0));
  };
  const land = useCallback((at: number) => { cancelAnimationFrame(frame.current); remember(at); show({ at, turn: null }); }, [remember, show]);
  const glide = useCallback((goal: number, at: number, time = 720) => {
    const from = t.current, start = performance.now(), long = Math.max(160, time * Math.abs(goal - from));
    const step = (now: number) => { const p = Math.min(1, Math.max(0, (now - start) / long)), ease = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2; lay(from + (goal - from) * ease); if (p < 1) frame.current = requestAnimationFrame(step); else land(at); };
    cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(step);
  }, [land]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const begin = useCallback((to: number): boolean => {
    const { at, turn } = live.current, from = turn ? turn.to : at;
    if (turn) land(from);
    if (to < 0 || to > last || to === from) return false;
    lay(to > from ? 0 : 1); show({ at: from, turn: { from, to } });
    return true;
  }, [last, land, show]);
  const go = useCallback((to: number) => { if (calm()) { if (to >= 0 && to <= last) land(to); } else if (begin(to)) glide(to > live.current.turn!.from ? 1 : 0, to); }, [begin, glide, land, last]);
  const by = useCallback((n: number) => go((live.current.turn?.to ?? live.current.at) + n), [go]);

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented || document.querySelector("dialog[open]") || (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]"))) return;
      const on = rtl() ? -1 : 1, to = { ArrowRight: () => by(on), PageDown: () => by(1), ArrowLeft: () => by(-on), PageUp: () => by(-1), Home: () => go(0), End: () => go(last) }[e.key];
      if (to) { e.preventDefault(); to(); }
    };
    addEventListener("keydown", press); return () => removeEventListener("keydown", press);
  }, [by, go, last]);

  // A mouse takes the outer edge of a page. A finger may take the page anywhere.
  const hold = useRef<{ x: number; y: number; when: number; edge: number; way: number } | null>(null);
  const far = (e: PointerEvent, h: NonNullable<typeof hold.current>) => {
    const box = body.current!.getBoundingClientRect(), w = set!.size.w, way = rtl() ? -1 : 1;
    if (set!.size.wide) return Math.acos(Math.max(-1, Math.min(1, way * (e.clientX - box.left - w) / w))) / Math.PI;
    return Math.max(0, Math.min(1, h.way > 0 ? way * (h.x - e.clientX) / w : 1 - way * (e.clientX - h.x) / w));
  };
  const down = (e: PointerEvent) => {
    const at = e.target as Element, edge = Number(at.closest<HTMLElement>(".bk-edge")?.dataset.way ?? 0);
    if (e.button !== 0 || !e.isPrimary || at.closest("button") || (e.pointerType === "mouse" && !edge)) return;
    if (edge) e.preventDefault();
    hold.current = { x: e.clientX, y: e.clientY, when: e.timeStamp, edge, way: 0 };
  };
  const move = (e: PointerEvent) => {
    const h = hold.current; if (!h) return;
    const dx = e.clientX - h.x;
    if (!h.way) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - h.y)) return;
      h.way = (dx < 0) !== rtl() ? 1 : -1;
      if (calm() || !begin((live.current.turn?.to ?? live.current.at) + h.way)) { if (calm()) by(h.way); hold.current = null; return; }
      body.current!.setPointerCapture(e.pointerId);
    }
    lay(far(e, h));
  };
  const up = (e: PointerEvent) => {
    const h = hold.current, turn = live.current.turn; hold.current = null; if (!h) return;
    if (!h.way) { if (h.edge && e.type === "pointerup") by(h.edge); return; }
    if (!turn) return;
    const goal = h.way > 0 ? 1 : 0, gone = Math.abs(t.current - (1 - goal)), quick = e.timeStamp - h.when < 350;
    if (e.type === "pointerup" && (gone > 0.35 || quick)) glide(goal, turn.to, 520); else glide(1 - goal, turn.from, 520);
  };

  const pages = set?.pages ?? [], partOf = (page: number) => set ? partAt(book, set, page) : undefined;
  const side = (s: Side | undefined): ReactNode => s && set ? <SideOf side={s} set={set} props={{ book, number, cover, pictures }} go={(page) => go(whereIs(sides, page, set.size.wide))} /> : null;

  const { at, turn } = view, wide = set?.size.wide ?? true, goal = turn?.to ?? at, low = turn ? Math.min(turn.from, turn.to) : at, high = turn ? Math.max(turn.from, turn.to) : at;
  // While a sheet turns, the pages under it already belong to the other place.
  const under = { left: openAt(sides, low, wide)[0], right: openAt(sides, high, wide)[1] }, leaf = turn && { front: openAt(sides, low, wide)[1], back: wide ? openAt(sides, high, wide)[0] : ({ kind: "blank" } as Side) };
  const hard = turn !== null && (low === 0 || high === last), now = openAt(sides, goal, wide), numbers = now.flatMap((s) => s?.kind === "page" ? [s.page] : []);
  const says = goal === 0 ? "The cover" : goal === last ? "The back of the book" : numbers.length === 0 ? now.some((s) => s?.kind === "title") ? "The title page" : "Contents" : `${numbers.length > 1 ? "Pages" : "Page"} ${numbers.map((n) => n + 1).join(" and ")} of ${pages.length}`, part = numbers.length ? partOf(numbers.at(-1)!) : undefined;
  const name = (s: Side | undefined) => s?.kind === "page" ? `Page ${s.page + 1}` : s?.kind === "cover" ? "Cover" : s?.kind === "title" ? "Title page" : s?.kind === "contents" ? "Contents" : undefined;
  const paper = ready ? set.size : size, style = paper ? { ...styleOf(paper, set?.print), "--strip": `${paper.w / STRIPS}px`, "--read": last ? goal / last : 0 } as CSSProperties : undefined;
  return (
    <div ref={room} className="bk-room" style={style} data-wide={wide} data-ready={ready} data-even={ready ? isEven(set.size, set.print) : undefined}>
      {!ready && fonts && size && <Measure book={book} pictures={pictures} box={trial} inner={measure} />}
      {!ready && <p role="status" className="bk-wait">Opening the book…</p>}
      {ready && <>
        <div className="bk-table">
          <div ref={body} className="bk" role="group" aria-label={`Book: ${book.title}`} data-closed={!wide ? undefined : goal === 0 ? "front" : goal === last ? "back" : undefined} data-turning={turn !== null || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            {(["left", "right"] as const).map((where) => under[where] && (
              <section key={where} className="bk-side" data-where={where} data-hard={under[where].kind === "cover" || under[where].kind === "back" || undefined} aria-label={name(under[where])}>
                {side(under[where])}<span className="bk-shade" />
              </section>
            ))}
            {leaf && <div className="bk-leaf" data-hard={hard || undefined} aria-hidden="true" inert>{hard
              ? <div className="bk-board"><div className="bk-front">{side(leaf.front)}</div><div className="bk-back">{side(leaf.back)}</div></div>
              : <Strip n={0} front={side(leaf.front)} back={side(leaf.back)} />}</div>}
            {goal > 0 && <span className="bk-edge" data-way={-1} />}{goal < last && <span className="bk-edge" data-way={1} />}
          </div>
        </div>
        <div className="bk-bar">
          <button type="button" className="screen" disabled={goal === 0} onClick={() => by(-1)}>Back</button>
          <label className="bk-slide"><span role="status"><b>{says}</b>{part && <span>{part.number}. {part.title}</span>}</span><input type="range" min={0} max={last} value={goal} aria-label="Place in the book" aria-valuetext={says} onChange={(e) => land(Number(e.target.value))} /></label>
          <button type="button" className="screen" disabled={goal === last} onClick={() => by(1)}>{goal === 0 ? "Open the book" : "Next"}</button>
          <button type="button" className="screen" onClick={() => go(wide ? Math.ceil(sides.findIndex((s) => s.kind === "contents") / 2) : 2)}>Contents</button>
          {document.fullscreenEnabled && <button type="button" className="screen" aria-pressed={full} onClick={() => void (full ? document.exitFullscreen() : room.current!.requestFullscreen())}>{full ? "Leave full screen" : "Full screen"}</button>}
        </div>
      </>}
    </div>
  );
}

/** Paper bends: the sheet is a chain of narrow strips, and each one turns a little further than the one before. */
function Strip({ n, front, back }: { n: number; front: ReactNode; back: ReactNode }) {
  return (
    <div className="bk-strip" data-first={n === 0 || undefined}>
      <div className="bk-front"><div style={{ left: `calc(var(--strip) * ${-n})` }}>{front}</div></div>
      <div className="bk-back"><div style={{ left: `calc(var(--strip) * ${n + 1} + 1px - var(--w))` }}>{back}</div></div>
      {n + 1 < STRIPS && <Strip n={n + 1} front={front} back={back} />}
    </div>
  );
}
