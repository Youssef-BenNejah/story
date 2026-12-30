import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { usePapers } from "../data/useCodex.ts";
import { canOpenPapers } from "../data/visibility.ts";
import { People } from "./bits.tsx";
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
  if (!mine) return <Navigate to={`/chapters${who}`} replace />;
  const list = papers?.list ?? [], here = n ? list.find((p) => p.number === Number(n)) : list[0];
  const views = here ? [{ key: "draft", title: "Draft", on: here.draft }, { key: "blueprint", title: "Blueprint", on: here.blueprint }, { key: "test", title: "Reader test", on: here.tests.length }].filter((v) => v.on) : [];
  const now = views.find((v) => v.key === view) ?? views[0], clues = params.get("clues") === "1";
  const to = (k: string) => `/drafts/${here!.number}/${k}${who}`;
  const title = here ? here.draft?.title ?? here.blueprint?.title ?? `Chapter ${here.number}` : "Drafts";
  return (
    <PageFrame {...frame} title={here ? `Draft of chapter ${here.number}` : "Drafts"}>
      {list.length > 1 && <nav aria-label="Chapters with a draft" className="shelf">{list.map((p) => <Link key={p.number} to={`/drafts/${p.number}${who}`} className="screen" aria-current={p === here ? "page" : undefined}>Chapter {p.number}</Link>)}</nav>}
      <main className="dr">
        {papers?.error && <p role="alert" className="note">{papers.error}</p>}
        {!papers && <p role="status">Opening the drafts…</p>}
        {papers && !papers.error && !here && <><h2 className="sign know-title">Drafts</h2><p role="status" className="empty">{n ? `Chapter ${n} has no draft yet.` : "No chapter has a draft yet."} When the writer session saves one in the folder chapters, it appears here by itself.</p></>}
        {here && seen && now && (
          <People value={seen.characters}>
            <header className="dr-head">
              <div><p className="dr-chapter">Chapter {here.number}</p><h2 className="sign know-title">{title}</h2>{here.draft?.status && <p className="dr-status">{here.draft.status}</p>}</div>
              <div className="dr-views">
                <nav aria-label="Papers of this chapter">{views.map((v) => <Link key={v.key} to={to(v.key)} className="screen" aria-current={v === now ? "page" : undefined}>{v.title}</Link>)}</nav>
                {now.key === "draft" && here.blueprint && <label className="tick"><input type="checkbox" checked={clues} onChange={(e) => { const on = e.target.checked; setParams((old) => { const next = new URLSearchParams(old); if (on) next.set("clues", "1"); else next.delete("clues"); return next; }, { replace: true, preventScrollReset: true }); }} />Show the clues</label>}
              </div>
            </header>
            {now.key === "draft" && <Script papers={here} codex={seen} clues={clues} />}
            {now.key === "blueprint" && <Blueprint papers={here} codex={seen} page={(p) => here.draft ? `${to("draft")}#p-${p}` : "#"} />}
            {now.key === "test" && here.tests.map((t, i) => i === 0 ? <ReaderTest key={i} paper={t} /> : <details key={i} className="dr-older"><summary>Older test: {t.title}</summary><ReaderTest paper={t} /></details>)}
          </People>
        )}
      </main>
    </PageFrame>
  );
}
