import { useEffect, useMemo, type CSSProperties } from "react";
import { Link, useSearchParams, useViewTransitionState } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { figureOf } from "../board/graph.ts";
import { castOf, nameOf, sectionsOf, SORTS, type CastRow, type Sort } from "../data/people.ts";
import { isNews, useNews } from "../data/useCodex.ts";
import type { Viewer } from "../data/visibility.ts";
import { Pin, tiltOf } from "../ui/Card.tsx";
import { FactLine, SecrecyNote } from "../ui/FactLine.tsx";
import { LIFE, Print } from "../ui/Print.tsx";
import { Stamp, STAMP } from "../ui/Stamp.tsx";
import { personLink } from "./Around.tsx";
import { DecidedRing } from "./DecidedRing.tsx";
import "./people.css";

const SORT_NAMES: Record<Sort, string> = { group: "Group", importance: "Importance", chapter: "First chapter", decided: "Least decided" };

export function Cast() {
  const { seen, viewer, frame } = useSeen();
  const [params, setParams] = useSearchParams(), who = whoIn(params);
  const author = viewer.mode === "author", chapter = viewer.chapter ?? null;
  const news = useNews(), sorts = SORTS.filter((s) => s !== "decided" || author);
  const sort = sorts.find((s) => s === params.get("sort")) ?? "group";
  const rows = useMemo(() => (seen ? castOf(seen, chapter) : []), [seen, chapter]);

  // Only what this viewer can see is offered as a filter.
  const filters = useMemo(() => {
    const options = (list: [string, string][]) => [...new Map(list)].map(([value, label]) => ({ value, label }));
    return [
      { key: "group", label: "Group", of: (r: CastRow) => r.groupId ?? "none", options: options(rows.map((r) => [r.groupId ?? "none", r.groupId ? nameOf(seen!.groups.find((g) => g.id === r.groupId)!) : "In no group"])) },
      { key: "state", label: "State", of: (r: CastRow) => r.life as string, options: options(rows.map((r) => [r.life, LIFE[r.life]])) },
      { key: "status", label: "How sure", of: (r: CastRow) => r.person.status as string, options: options(rows.map((r) => [r.person.status, r.person.status === "confirmed" ? "Confirmed" : STAMP[r.person.status][0] + STAMP[r.person.status].slice(1).toLowerCase()])) },
    ].map((f) => ({ ...f, value: f.options.find((o) => o.value === params.get(f.key))?.value ?? "" }));
  }, [rows, seen, params]);
  const choose = (key: string, value: string) => setParams((old) => { const next = new URLSearchParams(old); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  // A hidden name in the address goes away.
  const wrong = seen ? [...filters.filter((f) => params.has(f.key) && !f.value).map((f) => f.key), ...(params.has("sort") && !sorts.some((s) => s === params.get("sort")) ? ["sort"] : [])].join() : "";
  useEffect(() => { if (wrong) setParams((old) => { const next = new URLSearchParams(old); wrong.split(",").forEach((k) => next.delete(k)); return next; }, { replace: true }); }, [wrong, setParams]);

  const shown = rows.filter((r) => filters.every((f) => !f.value || f.of(r) === f.value));
  const sections = seen ? sectionsOf(seen, shown, sort) : [];
  return (
    <PageFrame {...frame} title="People">
      {seen && (
        <main className="px-4 pt-6 pb-24 lg:px-8">
          <h2 className="sr-only">People</h2>
          <div className="asks flex flex-wrap items-end gap-x-6 gap-y-3">
            <label className="ask">Sort by<select value={sort} onChange={(e) => choose("sort", e.target.value === "group" ? "" : e.target.value)}>{sorts.map((s) => <option key={s} value={s}>{SORT_NAMES[s]}</option>)}</select></label>
            {filters.map((f) => f.options.length > 1 && <label key={f.key} className="ask">{f.label}<select value={f.value} onChange={(e) => choose(f.key, e.target.value)}><option value="">All</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>)}
            <p role="status" className={shown.length === rows.length && rows.length > 0 ? "sr-only" : "pb-2.5 text-steel"}>{shown.length === 0 ? (rows.length ? "Nobody fits these filters. Choose All in one of them." : "No people yet. They appear when the story has them.") : shown.length === 1 ? "1 person" : `${shown.length} people`}</p>
          </div>
          {sections.map((s) => (
            <section key={s.title ?? "all"} className="mt-10" aria-label={s.title ?? "Everyone"}>
              {s.title && <h3 className="sign mb-7">{s.title}</h3>}
              <ul className="cast">{s.rows.map((r) => <CastCard key={r.person.id} row={r} viewer={viewer} who={who} fresh={isNews(r.person.id, news, author)} />)}</ul>
            </section>
          ))}
        </main>
      )}
    </PageFrame>
  );
}

function CastCard({ row, viewer, who, fresh }: { row: CastRow; viewer: Viewer; who: string; fresh: boolean }) {
  const p = row.person, to = personLink(p.id, who), opening = useViewTransitionState(to);
  return (
    <li className="photo" data-status={p.status} data-life={row.life} style={{ "--tilt": `${tiltOf(p.id)}deg`, viewTransitionName: opening ? "person" : undefined } as CSSProperties}>
      <Pin fresh={fresh} />
      <Print life={row.life} figure={figureOf(p)} image={p.images.find((i) => i.kind === "portrait") ?? null} />
      <h4 className="title"><Link to={to} viewTransition>{row.title}</Link></h4>
      <div className="line"><FactLine fact={row.line} viewer={viewer} /></div>
      <div className="marks-row mt-auto"><Stamp status={p.status} /><SecrecyNote reveal={p.reveal} viewer={viewer} />{viewer.mode === "author" && <DecidedRing done={row.done} all={row.all} />}</div>
    </li>
  );
}
