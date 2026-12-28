import type { Viewer } from "../data/visibility.ts";
import { FactLine, SecrecyNote } from "../ui/FactLine.tsx";
import { Stamp } from "../ui/Stamp.tsx";
import type { Card, Graph, Thread } from "./graph.ts";
import { LOOK } from "./threads.ts";

const KIND = { photo: "Character", tag: "Event", tarp: "Group" };

/** Everything the threads say about one card, in words. */
export function FocusPanel({ card, graph, viewer, folded, onFocus, onFold, onOpen, onClose }: {
  card: Card; graph: Graph; viewer: Viewer; folded: boolean; onFocus: (id: string) => void; onFold: ((id: string) => void) | null; onOpen: (id: string) => void; onClose: () => void;
}) {
  const threads = graph.threads.filter((t) => t.from === card.id || t.to === card.id);
  const members = [...graph.cards.values()].filter((c) => c.groupId === card.id);
  const group = card.groupId ? graph.cards.get(card.groupId) : undefined;
  return (
    <aside aria-label={`About ${card.title}`} className="panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="soft">{KIND[card.kind]}{group && <>, <button type="button" className="link" onClick={() => onFocus(group.id)}>{group.title}</button></>}</p>
          <h2 className="font-title text-3xl leading-tight font-bold">{card.title}</h2>
        </div>
        <button type="button" className="act" onClick={onClose}>Close</button>
      </div>
      <div className="mt-2"><FactLine fact={card.line} viewer={viewer} /></div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 empty:hidden"><Stamp status={card.status} /><SecrecyNote reveal={card.reveal} viewer={viewer} /></div>
      <button type="button" className="act mt-4" onClick={() => onOpen(card.id)}>Open the full page</button>
      {members.length > 0 && onFold && <button type="button" className="act mt-4" onClick={() => onFold(card.id)}>{folded ? "Unfold this group" : "Fold this group"}</button>}

      {members.length > 0 && <PanelList title="Members">{members.map((m) => <li key={m.id}><button type="button" className="row" onClick={() => onFocus(m.id)}><strong>{m.title}</strong></button></li>)}</PanelList>}
      {threads.length > 0 && <PanelList title="Threads">{threads.map((t) => <ThreadRow key={t.id} t={t} me={card.id} graph={graph} viewer={viewer} onFocus={onFocus} />)}</PanelList>}
      {threads.length === 0 && members.length === 0 && <p className="mt-4 soft">No thread is tied to this card yet.</p>}
    </aside>
  );
}

const PanelList = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-5"><h3 className="font-title text-xl font-bold">{title}</h3><ul className="mt-1">{children}</ul></section>
);

function ThreadRow({ t, me, graph, viewer, onFocus }: { t: Thread; me: string; graph: Graph; viewer: Viewer; onFocus: (id: string) => void }) {
  const other = graph.cards.get(t.from === me ? t.to : t.from)!;
  const name = (id: string) => graph.cards.get(id)!.title;
  const symbol = LOOK[t.kind].symbol;
  // In "part" threads the word belongs to the person, whichever way the arrow points.
  const person = graph.cards.get(t.from)!.kind === "tag" ? t.to : t.from;
  const says = t.kind === "part" ? `${name(person)}: ${t.label}` : t.kind === "family" || t.kind === "unknown" || t.mutual ? `${name(t.from)} and ${name(t.to)}: ${t.label}` : `${name(t.from)} ${t.label} ${name(t.to)}`;
  return (
    <li>
      <button type="button" className="row" onClick={() => onFocus(other.id)}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0">{symbol ? <path d={symbol} /> : <path d="M2 8h11M9 4l4 4-4 4" />}</svg>
        <span className="min-w-0">
          <strong className="block">{other.title}</strong>
          <span className="block text-label">{says}</span>
          {t.text && <span className="block text-label">{t.text}</span>}
          <span className="mt-1 flex flex-wrap items-center gap-x-3 empty:hidden"><Stamp status={t.status} /><SecrecyNote reveal={t.reveal} viewer={viewer} /></span>
        </span>
      </button>
    </li>
  );
}
