import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { usePapers } from "../data/useCodex.ts";
import { canOpenPapers } from "../data/visibility.ts";
import { pictureFor, type Papers } from "../data/drafts.ts";
import { say } from "../i18n/say.ts";
import type { Codex } from "../data/schema.ts";
import { People, Words } from "./bits.tsx";
import { BookView, PaperBook } from "./BookView.tsx";
import { exportPdf } from "./pdf.ts";
import { Blueprint } from "./Blueprint.tsx";
import { ReaderTest } from "./ReaderTest.tsx";
import { Script } from "./Script.tsx";
import "../people/people.css";
import "../knowledge/knowledge.css";
import "./drafts.css";

/** The chapters while they are being written. They hold secrets, so a reader goes to the chapters that are out. */
export function Drafts() {
  const { seen, viewer, frame } = useSeen(true), mine = canOpenPapers(viewer), papers = usePapers(mine);
  const [params, setParams] = useSearchParams(), who = whoIn(params), { n, view } = useParams();
  if (!mine) return <Navigate to={`/arcs${who}`} replace />;
  const list = papers?.list ?? [], here = n ? list.find((p) => p.number === Number(n)) : list[0];
  const views = here ? [{ key: "draft", title: "Draft", on: here.draft }, { key: "blueprint", title: "Blueprint", on: here.blueprint }, { key: "test", title: "Reader test", on: here.tests.length }].filter((v) => v.on) : [];
  // The final versions always have their place, so I can see which one is still missing.
  const finals = here ? [{ key: "manga", title: "Manga" }, { key: "book", title: "Book" }] : [];
  const now = [...views, ...finals].find((v) => v.key === view) ?? views[0] ?? finals[0], clues = params.get("clues") === "1";
  const to = (k: string) => `/drafts/${here!.number}/${k}${who}`;
  const title = here ? here.draft?.title ?? here.book?.title ?? here.manga?.title ?? here.blueprint?.title ?? `Chapter ${here.number}` : "Drafts";
  // The book first lays itself out on paper, and then calls `print`.
  const [making, setMaking] = useState(false), key = now?.key, number = here?.number, there = key === "book" ? here?.book : key === "manga" ? here?.manga : now;
  const print = useCallback(() => { void exportPdf(`${say(title)}, ${say(`chapter ${number}`)}, ${say(now?.title ?? "")}`).finally(() => setMaking(false)); }, [title, number, now?.title]);
  const start = useCallback(() => { setMaking(true); if (key !== "book") print(); }, [key, print]);
  useEffect(() => { if (!there) return; const press = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "p") { e.preventDefault(); if (!making) start(); } }; addEventListener("keydown", press); return () => removeEventListener("keydown", press); }, [there, start, making]);
  return (
    <PageFrame {...frame} title={here ? now?.key === "book" || now?.key === "manga" ? `Chapter ${here.number}, ${now.title.toLowerCase()}` : `Draft of chapter ${here.number}` : "Drafts"}>
      {list.length > 1 && <nav aria-label="Chapters with a draft" className="shelf">{list.map((p) => <Link key={p.number} to={`/drafts/${p.number}${who}`} className="screen" aria-current={p === here ? "page" : undefined}>Chapter {p.number}</Link>)}</nav>}
      <main className="dr" data-view={now?.key}>
        {papers?.error && <p role="alert" className="note">{papers.error}</p>}
        {!papers && <p role="status">Opening the drafts…</p>}
        {papers && !papers.error && !here && <><h2 className="sign know-title">Drafts</h2><p role="status" className="empty">{n ? `Chapter ${n} has no draft yet.` : "No chapter has a draft yet."} When the writer session saves one in the folder chapters, it appears here by itself.</p></>}
        {here && seen && now && (
          <People value={seen.characters}>
            <header className="dr-head">
              <div><p className="dr-chapter">Chapter {here.number}</p><h2 className="sign know-title">{title}</h2>{now.key !== "book" && (now.key === "manga" ? here.manga : here.draft)?.status && <p className="dr-status"><Words text={(now.key === "manga" ? here.manga : here.draft)!.status!} /></p>}</div>
              <div className="dr-views">
                <nav aria-label="Papers of this chapter">{views.map((v) => <Link key={v.key} to={to(v.key)} className="screen" aria-current={v === now ? "page" : undefined}>{v.title}</Link>)}</nav>
                <nav aria-label="Final versions"><span className="dr-final">Final</span>{finals.map((v) => <Link key={v.key} to={to(v.key)} className="screen" aria-current={v === now ? "page" : undefined}>{v.title}</Link>)}</nav>
                {now.key === "draft" && here.blueprint && <label className="tick"><input type="checkbox" checked={clues} onChange={(e) => { const on = e.target.checked; setParams((old) => { const next = new URLSearchParams(old); if (on) next.set("clues", "1"); else next.delete("clues"); return next; }, { replace: true, preventScrollReset: true }); }} />Show the clues</label>}
                {there && <button type="button" className="screen dr-pdf" disabled={making} onClick={start}>{making ? "Making the PDF…" : "Save as PDF"}</button>}
              </div>
            </header>
            {here.old.has(now.key) && <p role="note" className="dr-help">The English text changed after this translation. It may be a little old.</p>}
            {now.key === "draft" && <Script papers={here} codex={seen} clues={clues} />}
            {now.key === "blueprint" && <Blueprint papers={here} codex={seen} page={(p) => here.draft ? `${to("draft")}#p-${p}` : "#"} />}
            {now.key === "manga" && (here.manga ? <Script papers={{ ...here, draft: here.manga }} codex={seen} clues={false} /> : <Missing n={here.number} version="manga" />)}
            {now.key === "book" && (here.book ? <ChapterBook key={here.number} papers={here} codex={seen} onPaper={making ? print : undefined} /> : <Missing n={here.number} version="book" />)}
            {now.key === "test" && here.tests.map((t, i) => i === 0 ? <ReaderTest key={i} paper={t} /> : <details key={i} className="dr-older"><summary>Older test: {t.title}</summary><ReaderTest paper={t} /></details>)}
          </People>
        )}
      </main>
    </PageFrame>
  );
}

function Missing({ n, version }: { n: number; version: "manga" | "book" }) {
  return <p role="status" className="empty">Chapter {n} has no {version} version yet. When the writer session saves it in the folder final, it appears here by itself.</p>;
}

/** The pictures are my own places. Each one is used once, at the part whose first page shows it. */
function ChapterBook({ papers, codex, onPaper }: { papers: Papers; codex: Codex; /** Set while a PDF is being made. */ onPaper?: () => void }) {
  const book = papers.book!;
  const { cover, pictures } = useMemo(() => {
    const places = codex.places.filter((p) => !p.sample), cover = pictureFor(papers.scenes.get(0) ?? "", places), used = new Set([cover?.src]), pictures = new Map<number, { src: string; alt: string }>();
    for (const part of book.parts) {
      const picture = pictureFor(papers.scenes.get(part.number) ?? part.title, places);
      if (picture && !used.has(picture.src)) { used.add(picture.src); pictures.set(part.number, picture); }
    }
    return { cover, pictures };
  }, [book, papers, codex]);
  const all = { book, number: papers.number, goal: papers.manga ? Math.max(0, ...papers.manga.parts.flatMap((p) => p.pages.map((x) => x.number))) || null : null, cover, pictures };
  return <><BookView {...all} />{onPaper && <PaperBook {...all} onReady={onPaper} />}</>;
}
