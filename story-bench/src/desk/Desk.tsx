// The Desk answers one question: what should I do next? (BUILD.md 16)
import { useMemo, type ReactNode } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { sayKey, thingsOf, titleOf } from "../data/changes.ts";
import { checkCodex } from "../data/checks.ts";
import { KIND_WORD, kindOf, linkOf } from "../data/facts.ts";
import { sayJob, todo } from "../data/knowledge.ts";
import type { Codex } from "../data/schema.ts";
import { rowsOf } from "../data/selectors.ts";
import { lookedAt, lookedAtAll, useSeenStore } from "../data/seen.ts";
import { useChanges, useClues, useNews } from "../data/useCodex.ts";
import { canOpenPapers } from "../data/visibility.ts";
import { CopyPrompt } from "../knowledge/Questions.tsx";
import { Edits } from "./Changes.tsx";
import "../people/people.css";
import "../knowledge/knowledge.css";

export function Desk() {
  const { seen, viewer, frame } = useSeen(true), [params] = useSearchParams(), who = whoIn(params);
  if (!canOpenPapers(viewer)) return <Navigate to={`/${who}`} replace />;
  return <PageFrame {...frame} title="The Desk">{seen && <Top codex={seen} who={who} />}</PageFrame>;
}

/** The name of a card, as every list shows it. */
export function cardName(codex: Codex, id: string): string {
  const kind = kindOf(codex, id), row = kind && rowsOf(codex, kind).find((r) => r.id === id);
  return row ? (["rules", "questions", "tips"].includes(kind!) && row.line ? row.line.text : row.title) : titleOf(thingsOf(codex).get(id));
}
export function CardLink({ codex, id, who, onClick }: { codex: Codex; id: string; who: string; onClick?: () => void }) {
  const kind = kindOf(codex, id);
  return kind ? <Link className="tie-link" to={linkOf(codex, kind, id, who)} onClick={onClick}>{cardName(codex, id)}</Link> : <span>{cardName(codex, id)}</span>;
}
const Paper = ({ title, children, side }: { title: string; children: ReactNode; side?: ReactNode }) => <section className="desk-part"><header><h3 className="sign">{title}</h3>{side}</header>{children}</section>;

function Top({ codex, who }: { codex: Codex; who: string }) {
  const { open } = todo(codex), news = useNews(), edits = useChanges(), clues = useClues(true), opened = useSeenStore((s) => s.opened);
  const warnings = useMemo(() => checkCodex(codex, clues && !clues.error ? clues.list.map((c) => ({ id: c.id, planted: c.planted, resolved: c.resolved })) : null), [codex, clues]);
  const changed = [...news.cards].filter(([id]) => kindOf(codex, id)), last = opened.filter((id) => kindOf(codex, id)).slice(0, 5);
  const waiting = edits?.waiting ?? [];
  // A message names cards by their title, not by an ID.
  const say = (m: string) => m.replace(/\b(char|group|event|arc|place|creature|weapon|rel|rule|question|love|chapter|twist|line|tip|move|decision|contradiction)_[a-z0-9_]+/g, (id) => kindOf(codex, id) ? `“${cardName(codex, id)}”` : id);
  return (
    <main className="know desk">
      <h2 className="sign know-title">What should I do next?</h2>
      <div className="desk-top">
        <div>
          <Paper title="Decide one of these" side={open.length > 5 && <Link className="quiet" to={`/undecided${who}`}>All {open.length} open questions</Link>}>
            {open.length === 0 ? <p>No open question. Everything on the list is decided.</p> : <ol className="sheet next">{open.slice(0, 5).map((q) => (
              <li key={q.id}><div><h4 className="name"><Link to={`/undecided${who}#${q.id}`}>{q.question.text}</Link></h4><p className="soft">{q.blocks.length ? `Holds up: ${q.blocks.map(sayJob).join(", ")}` : "Holds up nothing"}</p></div><CopyPrompt q={q} /></li>))}</ol>}
          </Paper>
          <Paper title="Check these">
            {warnings.length === 0 ? <p>The check finds nothing wrong.</p> : <ul className="sheet minds">{warnings.slice(0, 8).map((w) => <li key={`${w.id}${w.message}`} className="py-3"><strong>{w.level === "error" ? "Broken: " : ""}<CardLink codex={codex} id={w.id} who={who} /></strong><p>{say(w.message)}</p></li>)}</ul>}
            {warnings.length > 8 && <p className="mt-2">And {warnings.length - 8} more. <code>npm run check:codex</code> shows them all.</p>}
          </Paper>
        </div>
        <div>
          <Paper title="Changed since you looked" side={changed.length + news.removed > 0 && <button type="button" className="quiet" onClick={() => lookedAtAll(codex)}>I have seen them all</button>}>
            {changed.length + news.removed === 0 ? <p>Nothing new.</p> : <ul className="news">{changed.slice(0, 8).map(([id, fields]) => <li key={id}><span className="pin" aria-hidden="true" /><CardLink codex={codex} id={id} who={who} onClick={() => lookedAt(codex, id)} /><p className="text-steel">{fields === null ? `New: ${KIND_WORD[kindOf(codex, id)!].toLowerCase()}` : fields.map(sayKey).join(", ")}</p></li>)}</ul>}
            {changed.length > 8 && <p className="mt-2 text-steel">And {changed.length - 8} more. They have a yellow pin on the wall and in the lists.</p>}
            {news.removed > 0 && <p className="mt-2 text-steel">{news.removed === 1 ? "1 card is" : `${news.removed} cards are`} no longer in the story data.</p>}
          </Paper>
          <Paper title="Not in the wiki yet" side={<Link className="quiet" to={`/changes${who}`}>All my edits</Link>}>
            {edits?.error ? <p role="alert">{edits.error}</p> : waiting.length === 0 ? <p>The wiki has all my edits.</p> : <><Edits codex={codex} list={waiting.slice(0, 3)} who={who} /><p className="mt-3">Type SYNC in Claude Code to bring {waiting.length === 1 ? "it" : "them"} to the wiki.</p></>}
          </Paper>
          <Paper title="Last opened">{last.length === 0 ? <p>The cards you open appear here.</p> : <ul className="last">{last.map((id) => <li key={id}><CardLink codex={codex} id={id} who={who} /></li>)}</ul>}</Paper>
          <Paper title="Show it to somebody"><Link className="act inline-flex items-center" to={`/share${who}`}>Share safely</Link></Paper>
        </div>
      </div>
    </main>
  );
}
