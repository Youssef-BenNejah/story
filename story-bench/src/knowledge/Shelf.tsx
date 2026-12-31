// The frame that all knowledge screens share: a second row of links, and what every screen needs.
import type { ReactNode } from "react";
import { Navigate, NavLink, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import type { Codex } from "../data/schema.ts";
import { canOpenPapers, type Viewer } from "../data/visibility.ts";
import { WhoLooks } from "../people/Edit.tsx";
import "../people/people.css";
import "./knowledge.css";

const SCREENS: { to: string; title: string; papers?: boolean }[] = [
  { to: "/map", title: "Map" }, { to: "/groups", title: "Groups" }, { to: "/rules", title: "Rules" }, { to: "/clues", title: "Clues and twists", papers: true }, { to: "/questions", title: "Reader questions" },
  { to: "/undecided", title: "Not decided yet", papers: true }, { to: "/decisions", title: "Decisions", papers: true }, { to: "/love", title: "Love stories" }, { to: "/distant", title: "Distant stories" }, { to: "/notebook", title: "Survival notebook" },
];
export type Seen = { codex: Codex; author: boolean; chapter: number | null; who: string; viewer: Viewer };

/** `papers`: my working notes. A reader who opens such an address goes to the map. */
export function Shelf({ title, papers = false, children }: { title: string | ((codex: Codex) => string); papers?: boolean; children: (seen: Seen) => ReactNode }) {
  const { seen, viewer, frame } = useSeen(true);
  const [params] = useSearchParams(), who = whoIn(params), mine = canOpenPapers(viewer);
  if (papers && !mine) return <Navigate to={`/map${who}`} replace />;
  return (
    <PageFrame {...frame} title={typeof title === "string" ? title : seen ? title(seen) : "Knowledge"}>
      <nav aria-label="Knowledge" className="shelf">{SCREENS.filter((s) => mine || !s.papers).map((s) => <NavLink key={s.to} to={`${s.to}${who}`} className="screen">{s.title}</NavLink>)}</nav>
      <WhoLooks value={viewer}>{seen && children({ codex: seen, author: viewer.mode === "author", chapter: viewer.chapter ?? null, who, viewer })}</WhoLooks>
    </PageFrame>
  );
}
export const Page = ({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) => (
  <main className="know"><h2 className="sign know-title">{title}</h2>{lead && <div className="lead">{lead}</div>}{children}</main>
);
/** An empty screen says how it fills. A reader only hears that there is nothing yet. */
export const Empty = ({ author, children }: { author: boolean; children: ReactNode }) => <p role="status" className="empty">{author ? children : "Nothing here yet."}</p>;

const SIGNS = { planted: "Planted", planned: "Planned", paid: "Paid off", "pay-planned": "Payoff planned" } as const;
/** A closed circle is planted, a hollow one is planned. A cross pays off. */
export function Sign({ kind }: { kind: keyof typeof SIGNS }) {
  return <svg className="mark-sign" data-kind={kind} viewBox="0 0 20 20" width="22" height="22" role="img" aria-label={SIGNS[kind]}>{kind.startsWith("pa") ? <path d="M4 4l12 12M16 4 4 16" /> : <circle cx="10" cy="10" r="7" />}</svg>;
}
export const Legend = () => <ul className="legend">{(Object.keys(SIGNS) as (keyof typeof SIGNS)[]).map((k) => <li key={k}><Sign kind={k} /><span aria-hidden="true">{SIGNS[k]}</span></li>)}</ul>;

/** Percent along the line. Chapter 1 and the last chapter keep some air. */
export const along = (chapter: number, last: number) => 2 + (96 * (chapter - 1)) / Math.max(1, last - 1);
export function Ruler({ last }: { last: number }) {
  const step = last <= 12 ? 1 : last <= 30 ? 5 : last <= 60 ? 10 : 20;
  const numbers = [1, ...Array.from({ length: Math.floor(last / step) }, (_, i) => (i + 1) * step)].filter((n, i, all) => all.indexOf(n) === i && (n === 1 || n >= step));
  return <div className="ruler" aria-hidden="true">{numbers.map((n) => <span key={n} style={{ insetInlineStart: `${along(n, last)}%` }}>{n === 1 ? "Ch. 1" : n}</span>)}</div>;
}
export const Now = ({ chapter, last }: { chapter: number | null; last: number }) => chapter && chapter <= last ? <span className="now-line" style={{ insetInlineStart: `${along(chapter, last)}%` }} aria-hidden="true" /> : null;
