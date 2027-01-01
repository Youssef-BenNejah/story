import { online } from "../online.ts";
import { Navigate, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { difference, sayPath, sayValue, type Edit } from "../data/changes.ts";
import type { Codex } from "../data/schema.ts";
import { replace, save, say, useChanges } from "../data/useCodex.ts";
import { canOpenPapers } from "../data/visibility.ts";
import { Page } from "../knowledge/Shelf.tsx";
import { CardLink, cardName } from "./Desk.tsx";

const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export function Changes() {
  const { seen, viewer, frame } = useSeen(true), [params] = useSearchParams(), who = whoIn(params), edits = useChanges();
  if (!canOpenPapers(viewer)) return <Navigate to={`/${who}`} replace />;
  return (
    <PageFrame {...frame} title="My edits">
      {seen && edits && <Page title="My edits">
        {edits.error && <p role="alert" className="note">{edits.error}</p>}
        {edits.waiting.length === 0 ? !edits.error && <p className="empty">The wiki has all my edits.{edits.done.length === 0 && " When I change a card in the app, the change waits here until I type SYNC."}</p> : <section><h3 className="sign mb-4">Not in the wiki yet</h3><p className="lead">Type SYNC in Claude Code. It shows the wiki lines first, and writes them only after your yes.</p><Edits codex={seen} list={edits.waiting} who={who} undo /></section>}
        {edits.done.length > 0 && <section className="mt-12"><h3 className="sign mb-4">In the wiki</h3><Edits codex={seen} list={edits.done} who={who} /></section>}
      </Page>}
    </PageFrame>
  );
}

export function Edits({ codex, list, who, undo = false }: { codex: Codex; list: Edit[]; who: string; undo?: boolean }) {
  const back = async (e: Edit) => { const r = await save(e.entityId, [replace(e.path, e.to, e.from ?? null)]); if (!r.ok) say(r.conflict ? "This was changed again since, so it was not taken back. Open the card to decide." : r.message); };
  return (
    <ul className="sheet edits">{list.map((e) => { const [from, to] = difference(e.from, e.to); return (
      <li key={e.key}>
        <p><strong><CardLink codex={codex} id={e.entityId} who={who} /></strong>, {sayPath(e.path)}</p>
        <dl><dt>Was</dt><dd>{sayValue(from)}</dd><dt>Now</dt><dd>{sayValue(to)}</dd></dl>
        <p className="edit-foot"><time dateTime={e.date} className="soft">{when(e.date)}</time>{undo && !online && <button type="button" className="quiet" aria-label={`Take back: ${cardName(codex, e.entityId)}, ${sayPath(e.path)}`} onClick={() => void back(e)}>Take back</button>}</p>
      </li>); })}</ul>
  );
}
