import { arabic, speak } from "../i18n/say.ts";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useSearchParams } from "react-router";
import { lookedAt, opened } from "../data/seen.ts";
import { closeNote, undo, useNote, useStory, useWaiting } from "../data/useCodex.ts";
import { PLANNED } from "../data/time.ts";
import { canOpenPapers, type Viewer } from "../data/visibility.ts";
import { whoIn } from "./useViewer.ts";

const Search = lazy(() => import("../desk/Search.tsx"));
const CARD = /^\/(?:people|events|groups|weapons|creatures|twists|love)\/([a-z]+_[a-z0-9_]+)$/;
const KNOWLEDGE = /^\/(map|groups|rules|clues|twists|questions|undecided|decisions|love|distant|notebook)\b/;

export function TopBar({ viewer, onChange, children }: { viewer: Viewer; onChange: (v: Viewer) => void; children?: ReactNode }) {
  const [params] = useSearchParams(), who = whoIn(params), { pathname } = useLocation(), waiting = useWaiting(), author = canOpenPapers(viewer);
  const [searching, setSearching] = useState(false), before = useRef<HTMLElement | null>(null), codex = useStory();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") { e.preventDefault(); setSearching((on) => { if (!on) before.current = document.activeElement as HTMLElement; return !on; }); } };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  // On a phone and a tablet the screens wait behind one button, so that every page keeps its room.
  const [menu, setMenu] = useState(false), opener = useRef<HTMLButtonElement>(null);
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    if (!menu) return;
    const shut = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); opener.current?.focus(); } }, wide = matchMedia("(width >= 64rem)"), grow = () => setMenu(false);
    document.documentElement.classList.add("menu-open"); addEventListener("keydown", shut); wide.addEventListener("change", grow);
    return () => { document.documentElement.classList.remove("menu-open"); removeEventListener("keydown", shut); wide.removeEventListener("change", grow); };
  }, [menu]);
  // A card that I open loses its yellow pin, also when it changes while I look at it.
  const card = CARD.exec(pathname)?.[1], focus = pathname === "/" ? params.get("focus") : null;
  useEffect(() => { if (author && codex && (card ?? focus)) lookedAt(codex, (card ?? focus)!); }, [author, codex, card, focus]);
  useEffect(() => { if (author && card) opened(card); }, [author, card]);
  return (
    <>
    <header className="top-bar sticky top-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-3 min-[121rem]:gap-x-8 bg-hull-deep px-4 py-3 lg:px-8" data-menu={menu}>
      <h1 className="max-lg:-order-1 font-sign text-3xl leading-none min-[97rem]:text-4xl font-extrabold">Workbench</h1>
      <nav id="screens" aria-label="Screens" className="screens flex" onClick={(e) => { if ((e.target as Element).closest("a")) setMenu(false); }}>
        <NavLink to={`/${who}`} end className="screen">Wall</NavLink>
        {author && <NavLink to={`/desk${who}`} className="screen">Desk</NavLink>}
        <NavLink to={`/people${who}`} className="screen">People</NavLink>
        <NavLink to={`/time${who}`} className="screen">Time</NavLink>
        <NavLink to={`/arcs${who}`} className="screen">Arcs</NavLink>
        {author && <NavLink to={`/drafts${who}`} className="screen">Drafts</NavLink>}
        <NavLink to={`/images${who}`} className="screen">Images</NavLink>
        <NavLink to={`/weapons${who}`} className="screen">Weapons</NavLink>
        <NavLink to={`/creatures${who}`} className="screen">Creatures</NavLink>
        <Link to={`/map${who}`} className={KNOWLEDGE.test(pathname) ? "screen active" : "screen"} aria-current={KNOWLEDGE.test(pathname) ? "true" : undefined}>Knowledge</Link>
        <NavLink to={`/list${who}`} className="screen">List</NavLink>
      </nav>
      <button type="button" className="screen cursor-pointer max-lg:-order-1 max-lg:ms-auto" aria-keyshortcuts="Control+K" onClick={(e) => { before.current = e.currentTarget; setMenu(false); setSearching(true); }}>Search</button>
      <button type="button" className="screen cursor-pointer max-lg:-order-1" translate="no" lang={arabic ? "en" : "ar"} aria-label={arabic ? "Read in English" : "اقرأ بالعربية"} onClick={() => speak(arabic ? "en" : "ar")}>{arabic ? "English" : "العربية"}</button>
      <button ref={opener} type="button" className="menu-button max-lg:-order-1 lg:hidden" aria-expanded={menu} aria-controls="screens" onClick={() => setMenu(!menu)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={menu ? "M5 5l14 14M19 5L5 19" : "M3 6h18M3 12h18M3 18h18"} /></svg>{menu ? "Close" : "Menu"}
      </button>
      {!menu && (viewer.mode === "reader" || viewer.chapter !== undefined) && <p className="who-now lg:hidden">{viewer.mode === "reader" ? `Reader, chapter ${viewer.chapter}` : `Chapter ${viewer.chapter}`}</p>}
      <ViewerSwitch viewer={viewer} onChange={onChange} />
      {children}
      {viewer.mode === "author" && waiting > 0 && <Link to={`/changes${who}`} className="tie-link waiting text-steel lg:ms-auto" title="Not in the wiki yet">{waiting === 1 ? "1 edit" : `${waiting} edits`}<span className="long"> not in the wiki yet</span></Link>}
    </header>
    {searching && <Suspense fallback={null}><Search onClose={() => { setSearching(false); requestAnimationFrame(() => before.current?.isConnected && before.current.focus({ preventScroll: true })); }} /></Suspense>}
    {author && <SavedNote />}
    </>
  );
}

function SavedNote() {
  const note = useNote();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest?.("input:not([type=radio],[type=checkbox]), textarea");
      if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey) && !e.shiftKey && !typing) { e.preventDefault(); void undo(); }
    };
    addEventListener("keydown", onKey);
    return () => { removeEventListener("keydown", onKey); closeNote(); };
  }, []);
  useEffect(() => { if (!note) return; const t = setTimeout(closeNote, 8000); return () => clearTimeout(t); }, [note]);
  return <div role="status" className="saved">{note && <p><span>{note.text}</span>{note.undo && <button type="button" className="quiet" onClick={() => void undo()}>Undo</button>}</p>}</div>;
}

function ViewerSwitch({ viewer, onChange }: { viewer: Viewer; onChange: (v: Viewer) => void }) {
  return (
    <div className="who-looks flex flex-wrap items-center gap-3" data-mode={viewer.mode}>
      <fieldset className="flex border border-steel">
        <legend className="sr-only">Who is looking</legend>
        <label className="choice"><input type="radio" name="viewer" className="sr-only" checked={viewer.mode === "author"} onChange={() => onChange({ mode: "author", chapter: viewer.chapter === 1 ? undefined : viewer.chapter })} />Author</label>
        <label className="choice"><input type="radio" name="viewer" className="sr-only" checked={viewer.mode === "reader"} onChange={() => onChange({ mode: "reader", chapter: viewer.chapter ?? 1 })} />Reader</label>
      </fieldset>
      <ChapterSlider viewer={viewer} onChange={onChange} />
      {viewer.mode === "reader" && (
        <label className="flex items-center gap-2"><span className="sr-only">Chapter</span>
          <input type="number" min={1} value={viewer.chapter} className="h-11 w-20 border border-steel bg-hull px-3"
            onChange={(e) => { const n = e.target.valueAsNumber; if (Number.isInteger(n) && n > 0) onChange({ mode: "reader", chapter: n }); }} />
        </label>
      )}
    </div>
  );
}

/** Moves the whole app through the story. On the far left, the author sees the whole story at once. */
function ChapterSlider({ viewer, onChange }: { viewer: Viewer; onChange: (v: Viewer) => void }) {
  const reader = viewer.mode === "reader", now = viewer.chapter ?? 0;
  const [value, setValue] = useState(now);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setValue(now), [now, reader]);
  useEffect(() => () => clearTimeout(wait.current), []);
  const say = value === 0 ? "Whole story" : `Chapter ${value}`;
  return (
    <label className="slider">
      <span className="sr-only">{reader ? "Reader has read up to" : "The story at"}</span>
      <input type="range" min={reader ? 1 : 0} max={Math.max(PLANNED, now)} step={1} value={value} aria-valuetext={say}
        onChange={(e) => {
          const n = e.target.valueAsNumber;
          setValue(n);
          // The browser refuses very fast address changes, so while I drag the page follows a moment later.
          clearTimeout(wait.current);
          wait.current = setTimeout(() => {
            // The address knows first who is looking. An older answer could throw a reader back to the author's view.
            const reading = new URLSearchParams(window.location.search).get("as") === "reader";
            onChange(reading ? { mode: "reader", chapter: Math.max(1, n) } : { mode: "author", chapter: n || undefined });
          }, 40);
        }} />
      <span aria-hidden="true" className="slider-says">{say}</span>
    </label>
  );
}
