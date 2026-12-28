import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { KINDS, rowsOf, type Status } from "../data/selectors.ts";
import { isNews, useCodex, useNews } from "../data/useCodex.ts";
import { storyFor } from "../data/time.ts";
import { Card } from "../ui/Card.tsx";
import { Sheet } from "../ui/Sheet.tsx";
import { ProblemNote } from "./ProblemNote.tsx";
import { TopBar } from "./TopBar.tsx";
import { useViewer } from "./useViewer.ts";

const FILTERS: { value: Status | "all"; label: string }[] = [
  { value: "all", label: "All" }, { value: "confirmed", label: "Confirmed" }, { value: "for-now", label: "For now" },
  { value: "proposed", label: "Proposed" }, { value: "open", label: "Not decided" }, { value: "to-check", label: "To check" },
];

export function EntityList() {
  const { codex, problem, retry } = useCodex();
  const [viewer, setViewer] = useViewer(), news = useNews();
  const [params, setParams] = useSearchParams();
  const filter = FILTERS.find((f) => f.value === params.get("status"))?.value ?? "all";
  const setFilter = (value: string) => setParams((old) => {
    const next = new URLSearchParams(old);
    if (value === "all") next.delete("status"); else next.set("status", value);
    return next;
  }, { replace: true });

  const mode = viewer.mode, chapter = viewer.chapter;
  const sections = useMemo(() => {
    if (!codex) return [];
    const seen = storyFor(codex, mode === "author" ? { mode, chapter } : { mode, chapter: chapter! });
    return KINDS.map((k) => ({ ...k, rows: rowsOf(seen, k.kind).filter((r) => filter === "all" || r.status === filter) }));
  }, [codex, mode, chapter, filter]);
  const full = sections.filter((s) => s.rows.length > 0);
  const empty = sections.filter((s) => s.rows.length === 0);
  const total = full.reduce((n, s) => n + s.rows.length, 0);

  return (
    <>
      <a href="#list" className="absolute -top-20 left-2 z-20 bg-sail p-3 text-ink focus:top-2">Skip to the list</a>
      <TopBar viewer={viewer} onChange={setViewer}>
        <fieldset className="flex flex-wrap">
          <legend className="sr-only">Show by status</legend>
          {FILTERS.map((f) => (
            <label key={f.value} className="choice">
              <input type="radio" name="status" className="sr-only" value={f.value} checked={filter === f.value} onChange={() => setFilter(f.value)} />{f.label}
            </label>
          ))}
        </fieldset>
      </TopBar>

      {problem && <ProblemNote problem={problem} viewer={viewer} hasOldData={codex !== null} onRetry={retry} />}
      {!codex && !problem && <p role="status" className="p-8">Opening the story data…</p>}

      {codex && (
        <div className="lg:grid lg:grid-cols-[13rem_1fr]">
          <nav aria-label="Types" className="bg-hull-deep px-2 pb-2 lg:sticky lg:top-[4.25rem] lg:h-[calc(100dvh-4.25rem)] lg:overflow-y-auto lg:px-4 lg:pt-4">
            <ul className="flex flex-wrap lg:block">
              {full.map((s) => (
                <li key={s.kind}><a href={`#${s.kind}`} className="flex min-h-11 items-center gap-2 px-3 hover:bg-hull lg:justify-between">{s.title}<span className="text-steel">{s.rows.length}</span></a></li>
              ))}
            </ul>
          </nav>
          <main id="list" tabIndex={-1} className="min-w-0 px-4 pt-6 pb-24 lg:px-10">
            <p role="status" className={total > 0 && filter === "all" ? "sr-only" : "text-steel"}>
              {total === 0 ? (filter !== "all" ? "Nothing here has this status. Choose All to see everything." : mode === "reader" ? "A reader knows nothing yet." : "The story is empty. Characters, events and rules appear here when the writer session adds them to the story data.") : `${total} ${total === 1 ? "entry" : "entries"}${mode === "reader" ? ` a reader knows in chapter ${chapter}` : ""}`}
            </p>
            {full.map((s) => (
              <section key={s.kind} id={s.kind} aria-labelledby={`${s.kind}-title`} className="mt-10">
                <h2 id={`${s.kind}-title`} className="mb-6 font-sign text-5xl leading-none font-extrabold">{s.title}</h2>
                {s.layout === "sheet" ? <Sheet rows={s.rows} viewer={viewer} /> : (
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] items-start gap-x-7 gap-y-9">
                    {s.rows.map((r) => <Card key={r.id} row={r} viewer={viewer} fresh={isNews(r.id, news, mode === "author")} />)}
                  </ul>
                )}
              </section>
            ))}
            {mode === "author" && filter === "all" && empty.length > 0 && (
              <section aria-labelledby="empty-title" className="mt-14 max-w-prose">
                <h2 id="empty-title" className="font-sign text-3xl font-extrabold">Nothing here yet</h2>
                <p className="mt-2">{empty.map((s) => s.title).join(", ")}. They appear here when the story has them.</p>
              </section>
            )}
          </main>
        </div>
      )}
    </>
  );
}
